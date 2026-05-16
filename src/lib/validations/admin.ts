import { z } from "zod";

export const artworkSchema = z.object({
  title: z.string().trim().min(1, "제목을 입력해주세요").max(200, "제목은 200자 이내로 입력해주세요"),
  artist: z.string().trim().max(100, "작가명은 100자 이내로 입력해주세요").optional().or(z.literal("")),
  description: z.string().trim().max(5000, "설명은 5,000자 이내로 입력해주세요").optional().or(z.literal("")),
  image_url: z.string().trim().min(1, "이미지를 업로드해주세요").max(2000, "이미지 URL이 너무 깁니다"),
  category_id: z.string().optional().or(z.literal("")),
  medium: z.string().trim().max(100, "재료는 100자 이내로 입력해주세요").optional().or(z.literal("")),
  dimensions: z.string().trim().max(100, "크기는 100자 이내로 입력해주세요").optional().or(z.literal("")),
  year: z.string().trim().max(20, "연도는 20자 이내로 입력해주세요").optional().or(z.literal("")),
  is_sold_out: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "카테고리 이름을 입력해주세요").max(50, "카테고리 이름은 50자 이내로 입력해주세요"),
});

export const studioSectionSchema = z.object({
  title: z.string().trim().max(200, "제목은 200자 이내로 입력해주세요").optional().or(z.literal("")),
  content: z.string().trim().max(10000, "내용은 10,000자 이내로 입력해주세요").optional().or(z.literal("")),
  image_url: z.string().trim().max(2000, "이미지 URL이 너무 깁니다").optional().or(z.literal("")),
});