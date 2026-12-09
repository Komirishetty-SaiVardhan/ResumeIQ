import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { logger } from "./utils/logger.js";
import { executeNlpPipeline } from "./services/pythonNlpService.js";
import mongoose from "mongoose";

async function startServer() {
  await connectDB();

  // Pre-warm persistent Python NLP worker in background so initial UI requests are fast
  executeNlpPipeline({ mode: "probe" })
    .then((res) => {
      logger.info("NLP pipeline initialized", {
        tfidfActive: res.tfidf?.active,
        tfidfEngine: res.tfidf?.engine || "unavailable",
        spacyActive: res.spacy?.active,
        nltkActive: res.nltk?.active,
        semanticActive: res.semantic?.active,
      });
    })
    .catch(() => {});

  const server = app.listen(env.port, () => {
    logger.info(`Server running on http://localhost:${env.port}`, {
      environment: env.nodeEnv,
    });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer();
