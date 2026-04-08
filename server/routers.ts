import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { saveGeneration, getUserGenerations, getGenerationById, deleteGeneration, saveEdit, getEditsByGenerationId } from "./db";
import { generateImage } from "./_core/imageGeneration";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  generations: router({
    generate: protectedProcedure
      .input(z.object({ prompt: z.string().min(1).max(1000) }))
      .mutation(async ({ input, ctx }) => {
        try {
          // Call the built-in image generation API
          const { url: imageUrl } = await generateImage({ prompt: input.prompt });

          if (!imageUrl) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Image generation failed to produce URL",
            });
          }

          // Save the generation to the database
          const generation = await saveGeneration({
            userId: ctx.user.id,
            prompt: input.prompt,
            imageUrl,
          });

          if (!generation) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Failed to save generation to database",
            });
          }

          return generation;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("[Image Generation] Error:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to generate image",
          });
        }
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      try {
        const generations = await getUserGenerations(ctx.user.id);
        return generations;
      } catch (error) {
        console.error("[Generations] Error fetching list:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch generations",
        });
      }
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        try {
          const generation = await getGenerationById(input.id, ctx.user.id);
          if (!generation) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Generation not found",
            });
          }
          return generation;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("[Generations] Error fetching by id:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch generation",
          });
        }
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        try {
          const success = await deleteGeneration(input.id, ctx.user.id);
          if (!success) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Generation not found or unauthorized",
            });
          }
          return { success: true };
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("[Generations] Error deleting:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to delete generation",
          });
        }
      }),
  }),

  edits: router({
    edit: protectedProcedure
      .input(z.object({ generationId: z.number(), prompt: z.string().min(1).max(1000) }))
      .mutation(async ({ input, ctx }) => {
        try {
          // Verify generation exists and belongs to user
          const generation = await getGenerationById(input.generationId, ctx.user.id);
          if (!generation) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Generation not found",
            });
          }

          // Call the image generation API with the original image for editing
          const { url: imageUrl } = await generateImage({
            prompt: input.prompt,
            originalImages: [
              {
                url: generation.imageUrl,
                mimeType: "image/png",
              },
            ],
          });

          if (!imageUrl) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Image editing failed to produce URL",
            });
          }

          // Save the edit to the database
          const edit = await saveEdit({
            generationId: input.generationId,
            userId: ctx.user.id,
            prompt: input.prompt,
            imageUrl,
          });

          if (!edit) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: "Failed to save edit to database",
            });
          }

          return edit;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error("[Image Editing] Error:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to edit image",
          });
        }
      }),

    list: protectedProcedure
      .input(z.object({ generationId: z.number() }))
      .query(async ({ input, ctx }) => {
        try {
          const edits = await getEditsByGenerationId(input.generationId, ctx.user.id);
          return edits;
        } catch (error) {
          console.error("[Edits] Error fetching list:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch edits",
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
