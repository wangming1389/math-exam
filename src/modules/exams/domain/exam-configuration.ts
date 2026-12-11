import { z } from "zod";

export const durationMinutesSchema = z.number().int().min(1).max(300);

export const examConfigurationSchema = z.object({
  durationMinutes: durationMinutesSchema,
  published: z.boolean(),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
});
