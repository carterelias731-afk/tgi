import { describe, it, expect, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("edits router", () => {
  describe("edits.edit", () => {
    it("should fail if generation does not exist", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.edits.edit({
          generationId: 99999,
          prompt: "Edit this image",
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
        expect(error.message).toContain("Generation not found");
      }
    });

    it("should fail if prompt is empty", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.edits.edit({
          generationId: 1,
          prompt: "",
        });
        expect.fail("Should have thrown validation error");
      } catch (error: any) {
        expect(error.code).toBe("BAD_REQUEST");
      }
    });

    it("should fail if prompt exceeds max length", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);
      const longPrompt = "a".repeat(1001);

      try {
        await caller.edits.edit({
          generationId: 1,
          prompt: longPrompt,
        });
        expect.fail("Should have thrown validation error");
      } catch (error: any) {
        expect(error.code).toBe("BAD_REQUEST");
      }
    });

    it("should handle image generation errors gracefully", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Mock generateImage to throw an error
      vi.mock("./_core/imageGeneration", () => ({
        generateImage: vi.fn().mockRejectedValue(new Error("Generation failed")),
      }));

      try {
        await caller.edits.edit({
          generationId: 1,
          prompt: "Edit this image",
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("INTERNAL_SERVER_ERROR");
      }
    });
  });

  describe("edits.list", () => {
    it("should return empty array if generation does not exist", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const edits = await caller.edits.list({
        generationId: 99999,
      });

      expect(edits).toEqual([]);
    });

    it("should return empty array if user does not own generation", async () => {
      const { ctx: ctx1 } = createAuthContext(1);
      const { ctx: ctx2 } = createAuthContext(2);

      const caller1 = appRouter.createCaller(ctx1);
      const caller2 = appRouter.createCaller(ctx2);

      // User 1 tries to get edits for a generation they don't own
      const edits = await caller2.edits.list({
        generationId: 1,
      });

      expect(edits).toEqual([]);
    });

    it("should enforce authentication", async () => {
      const ctx: TrpcContext = {
        user: null,
        req: {
          protocol: "https",
          headers: {},
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(ctx);

      try {
        await caller.edits.list({
          generationId: 1,
        });
        expect.fail("Should have thrown authentication error");
      } catch (error: any) {
        expect(error.code).toBe("UNAUTHORIZED");
      }
    });
  });

  describe("Authorization", () => {
    it("should prevent users from editing other users' generations", async () => {
      const { ctx: ctx1 } = createAuthContext(1);
      const { ctx: ctx2 } = createAuthContext(2);

      const caller2 = appRouter.createCaller(ctx2);

      try {
        // User 2 tries to edit a generation belonging to User 1
        await caller2.edits.edit({
          generationId: 1,
          prompt: "Malicious edit",
        });
        expect.fail("Should have thrown authorization error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });

    it("should require authentication for edit mutations", async () => {
      const ctx: TrpcContext = {
        user: null,
        req: {
          protocol: "https",
          headers: {},
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(ctx);

      try {
        await caller.edits.edit({
          generationId: 1,
          prompt: "Edit this",
        });
        expect.fail("Should have thrown authentication error");
      } catch (error: any) {
        expect(error.code).toBe("UNAUTHORIZED");
      }
    });
  });
});
