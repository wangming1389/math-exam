import { z } from "zod";

export const startSchema = z.object({
  examId: z.string().min(1).max(100),
  studentName: z
    .string()
    .trim()
    .min(2, "Nhập họ và tên, ít nhất 2 ký tự.")
    .max(100, "Họ tên tối đa 100 ký tự."),
  studentClass: z.string().trim().min(1, "Vui lòng nhập lớp.").max(40, "Tên lớp tối đa 40 ký tự."),
});
export const reviewSchema = z.object({
  revision: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        questionId: z.string().max(30),
        points: z.number().min(0).max(3).nullable(),
        feedback: z.string().trim().max(2000),
      }),
    )
    .max(100),
});

export const attemptListSchema = z.object({
  search: z
    .string()
    .default("")
    .transform((value) => value.slice(0, 100)),
  status: z.enum(["all", "active", "pending", "reviewed"]).catch("all"),
  page: z.preprocess(
    (value) => Math.max(1, Math.min(10000, Number.parseInt(String(value ?? "1"), 10) || 1)),
    z.number().int(),
  ),
});
