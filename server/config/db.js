import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

const RECONNECT_INTERVAL_MS = 10000;
let reconnectTimer = null;
let listenersRegistered = false;

function isTestRuntime() {
  return Boolean(process.env.VITEST) || env.nodeEnv === "test";
}

function scheduleReconnect() {
  if (isTestRuntime() || reconnectTimer || mongoose.connection.readyState === 1) {
    return;
  }

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }
  }, RECONNECT_INTERVAL_MS);

  if (typeof reconnectTimer.unref === "function") {
    reconnectTimer.unref();
  }
}

function registerConnectionListeners() {
  if (listenersRegistered || isTestRuntime()) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected. Scheduling reconnect check.");
    scheduleReconnect();
  });

  mongoose.connection.on("connected", () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  });
}

function ensureSrvDnsResolvers(force = false) {
  if (isTestRuntime() || !env.mongoUri.startsWith("mongodb+srv://")) {
    return;
  }

  const currentServers = dns.getServers();
  const loopbackOnly =
    currentServers.length === 0 ||
    currentServers.every((s) => s === "127.0.0.1" || s === "::1");

  if (force || loopbackOnly) {
    // Work around Windows Node.js c-ares SRV lookups failing against loopback DNS
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
}

/**
 * Connects to MongoDB using Mongoose.
 * Returns a status object instead of crashing during initial local setup
 * when MONGO_URI is not configured yet or MongoDB is temporarily stopped.
 */
export async function connectDB() {
  if (
    !env.mongoUri ||
    env.mongoUri.includes("<username>") ||
    env.mongoUri.includes("<password>") ||
    env.mongoUri.includes("<db_password>")
  ) {
    logger.warn(
      "MONGO_URI is not configured yet. Running without a live MongoDB connection."
    );
    return { connected: false, reason: "MONGO_URI not configured" };
  }

  registerConnectionListeners();
  ensureSrvDnsResolvers();

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    logger.info("MongoDB connected successfully", {
      host: conn.connection.host,
      database: conn.connection.name,
    });

    return { connected: true, host: conn.connection.host };
  } catch (error) {
    if (
      env.mongoUri.startsWith("mongodb+srv://") &&
      /querySrv\s+(ECONNREFUSED|ESERVFAIL|ETIMEOUT)/i.test(error.message)
    ) {
      try {
        ensureSrvDnsResolvers(true);
        const retryConn = await mongoose.connect(env.mongoUri, {
          serverSelectionTimeoutMS: 10000,
        });
        logger.info("MongoDB connected successfully", {
          host: retryConn.connection.host,
          database: retryConn.connection.name,
        });
        return { connected: true, host: retryConn.connection.host };
      } catch (retryError) {
        logger.error("MongoDB connection failed", { message: retryError.message });
        scheduleReconnect();
        return { connected: false, reason: retryError.message };
      }
    }

    logger.error("MongoDB connection failed", { message: error.message });
    scheduleReconnect();
    return { connected: false, reason: error.message };
  }
}

export function getDatabaseStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  return {
    status: states[mongoose.connection.readyState] || "unknown",
    name: mongoose.connection.name || null,
  };
}
