import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-super-secret-jwt-key-at-least-32-chars";

import app from "../app.js";
import { User } from "../models/User.js";
import { signAuthToken } from "../middleware/authMiddleware.js";

describe("Phase 2: Authentication Endpoints & Middleware", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /api/auth/register validates input fields", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "invalid-email",
      password: "123",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
  });

  it("POST /api/auth/register creates a user and returns a JWT", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    vi.spyOn(User, "findOne").mockResolvedValue(null);
    vi.spyOn(User, "create").mockResolvedValue({
      _id: fakeId,
      name: "Sai Vardhan",
      email: "sai@example.com",
      createdAt: new Date(),
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Sai Vardhan",
      email: "SAI@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe("sai@example.com");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("POST /api/auth/register rejects duplicate emails with 409", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({ _id: new mongoose.Types.ObjectId() });

    const res = await request(app).post("/api/auth/register").send({
      name: "Sai Vardhan",
      email: "sai@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_RESOURCE");
  });

  it("POST /api/auth/login verifies credentials and returns token", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const passwordHash = await bcrypt.hash("Password123!", 6);

    vi.spyOn(User, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: fakeId,
        name: "Sai Vardhan",
        email: "sai@example.com",
        passwordHash,
        createdAt: new Date(),
      }),
    });

    const okRes = await request(app).post("/api/auth/login").send({
      email: "sai@example.com",
      password: "Password123!",
    });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post("/api/auth/login").send({
      email: "sai@example.com",
      password: "WrongPassword!",
    });

    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("GET /api/auth/me requires a valid Bearer token", async () => {
    const unauthRes = await request(app).get("/api/auth/me");
    expect(unauthRes.status).toBe(401);

    const invalidRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");
    expect(invalidRes.status).toBe(401);

    const fakeId = new mongoose.Types.ObjectId();
    const token = signAuthToken(fakeId);
    vi.spyOn(User, "findById").mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: fakeId,
        name: "Sai Vardhan",
        email: "sai@example.com",
        createdAt: new Date(),
      }),
    });

    const okRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.email).toBe("sai@example.com");
  });
});
