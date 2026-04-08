import { describe, expect, it, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";
import * as db from "./db";

// Mock the database functions
vi.mock("./db", () => ({
  saveGeneration: vi.fn(),
  getUserGenerations: vi.fn(),
  getGenerationById: vi.fn(),
  deleteGeneration: vi.fn(),
  getDb: vi.fn(),
}));

// Mock the image generation function
vi.mock("./_core/imageGeneration", () => ({
  generateImage: vi.fn(),
}));

function createAuthContext(userId: number = 1): TrpcContext {
  const user: User = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("generations router", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generate", () => {
    it("should generate an image and save it to the database", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const mockGeneration = {
        id: 1,
        userId: 1,
        prompt: "A beautiful sunset",
        imageUrl: "https://example.com/image.png",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(db.saveGeneration).mockResolvedValueOnce(mockGeneration);

      // Mock the image generation
      const { generateImage } = await import("./_core/imageGeneration");
      vi.mocked(generateImage).mockResolvedValueOnce({
        url: "https://example.com/image.png",
      });

      const result = await caller.generations.generate({
        prompt: "A beautiful sunset",
      });

      expect(result).toEqual(mockGeneration);
      expect(db.saveGeneration).toHaveBeenCalledWith({
        userId: 1,
        prompt: "A beautiful sunset",
        imageUrl: "https://example.com/image.png",
      });
    });

    it("should reject empty prompts", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.generations.generate({ prompt: "" })
      ).rejects.toThrow();
    });

    it("should reject prompts longer than 1000 characters", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const longPrompt = "a".repeat(1001);

      await expect(
        caller.generations.generate({ prompt: longPrompt })
      ).rejects.toThrow();
    });

    it("should handle image generation failures", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const { generateImage } = await import("./_core/imageGeneration");
      vi.mocked(generateImage).mockRejectedValueOnce(
        new Error("Image generation failed")
      );

      await expect(
        caller.generations.generate({ prompt: "A test image" })
      ).rejects.toThrow();
    });

    it("should handle database save failures", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const { generateImage } = await import("./_core/imageGeneration");
      vi.mocked(generateImage).mockResolvedValueOnce({
        url: "https://example.com/image.png",
      });

      vi.mocked(db.saveGeneration).mockResolvedValueOnce(null);

      await expect(
        caller.generations.generate({ prompt: "A test image" })
      ).rejects.toThrow();
    });
  });

  describe("list", () => {
    it("should return all generations for the authenticated user", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const mockGenerations = [
        {
          id: 1,
          userId: 1,
          prompt: "First image",
          imageUrl: "https://example.com/1.png",
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
        },
        {
          id: 2,
          userId: 1,
          prompt: "Second image",
          imageUrl: "https://example.com/2.png",
          createdAt: new Date("2024-01-02"),
          updatedAt: new Date("2024-01-02"),
        },
      ];

      vi.mocked(db.getUserGenerations).mockResolvedValueOnce(mockGenerations);

      const result = await caller.generations.list();

      expect(result).toEqual(mockGenerations);
      expect(db.getUserGenerations).toHaveBeenCalledWith(1);
    });

    it("should return empty array when user has no generations", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.getUserGenerations).mockResolvedValueOnce([]);

      const result = await caller.generations.list();

      expect(result).toEqual([]);
    });

    it("should handle database errors gracefully", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.getUserGenerations).mockRejectedValueOnce(
        new Error("Database error")
      );

      await expect(caller.generations.list()).rejects.toThrow();
    });
  });

  describe("getById", () => {
    it("should return a generation by id for the authenticated user", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const mockGeneration = {
        id: 1,
        userId: 1,
        prompt: "A test image",
        imageUrl: "https://example.com/image.png",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(db.getGenerationById).mockResolvedValueOnce(mockGeneration);

      const result = await caller.generations.getById({ id: 1 });

      expect(result).toEqual(mockGeneration);
      expect(db.getGenerationById).toHaveBeenCalledWith(1, 1);
    });

    it("should reject if generation does not exist", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.getGenerationById).mockResolvedValueOnce(null);

      await expect(caller.generations.getById({ id: 999 })).rejects.toThrow(
        "Generation not found"
      );
    });

    it("should prevent access to other users' generations", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      // Simulate another user's generation
      const otherUserGeneration = {
        id: 1,
        userId: 2,
        prompt: "Another user's image",
        imageUrl: "https://example.com/image.png",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(db.getGenerationById).mockResolvedValueOnce(null);

      await expect(caller.generations.getById({ id: 1 })).rejects.toThrow(
        "Generation not found"
      );
    });
  });

  describe("delete", () => {
    it("should delete a generation owned by the authenticated user", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.deleteGeneration).mockResolvedValueOnce(true);

      const result = await caller.generations.delete({ id: 1 });

      expect(result).toEqual({ success: true });
      expect(db.deleteGeneration).toHaveBeenCalledWith(1, 1);
    });

    it("should reject deletion of non-existent generation", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.deleteGeneration).mockResolvedValueOnce(false);

      await expect(caller.generations.delete({ id: 999 })).rejects.toThrow(
        "Generation not found or unauthorized"
      );
    });

    it("should prevent deletion of other users' generations", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.deleteGeneration).mockResolvedValueOnce(false);

      await expect(caller.generations.delete({ id: 1 })).rejects.toThrow(
        "Generation not found or unauthorized"
      );
    });

    it("should handle database errors during deletion", async () => {
      const ctx = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      vi.mocked(db.deleteGeneration).mockRejectedValueOnce(
        new Error("Database error")
      );

      await expect(caller.generations.delete({ id: 1 })).rejects.toThrow();
    });
  });

  describe("authentication", () => {
    it("should require authentication for all generation procedures", async () => {
      const publicCtx: TrpcContext = {
        user: null,
        req: {
          protocol: "https",
          headers: {},
        } as TrpcContext["req"],
        res: {
          clearCookie: vi.fn(),
        } as unknown as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(publicCtx);

      await expect(
        caller.generations.generate({ prompt: "test" })
      ).rejects.toThrow();

      await expect(caller.generations.list()).rejects.toThrow();

      await expect(caller.generations.getById({ id: 1 })).rejects.toThrow();

      await expect(caller.generations.delete({ id: 1 })).rejects.toThrow();
    });
  });
});
