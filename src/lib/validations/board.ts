import { z } from "zod";

export const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "제목을 입력해주세요")
    .max(200, "제목은 200자 이내로 입력해주세요"),
  content: z
    .string()
    .trim()
    .min(1, "내용을 입력해주세요")
    .max(50000, "내용은 50,000자 이내로 입력해주세요"),
});

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "댓글을 입력해주세요")
    .max(5000, "댓글은 5,000자 이내로 입력해주세요"),
});

export type PostFormData = z.infer<typeof postSchema>;
export type CommentFormData = z.infer<typeof commentSchema>;
