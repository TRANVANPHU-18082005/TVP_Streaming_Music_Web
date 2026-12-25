import { z } from "zod";
import { objectIdSchema, emptyToUndefined } from "./common.validate";

// --- CONSTANTS ---
const likedTargetTypeValues = ["track", "album", "playlist"] as const;

// -----------------------------------------------------------------------------
// 📊 1. GET LIKED CONTENT SCHEMA (Query Validation)
// -----------------------------------------------------------------------------
export const getLikedContentSchema = z.object({
  query: z
    .object({
      type: z
        .enum(likedTargetTypeValues)
        .describe("Loại nội dung yêu thích: track, album hoặc playlist"),

      page: z.preprocess(
        (val) => (val ? parseInt(val as string, 10) : 1),
        z.number().min(1).default(1),
      ),

      limit: z.preprocess(
        (val) => (val ? parseInt(val as string, 10) : 20),
        z.number().min(1).max(50).default(20),
      ),
    })
    .strict(),
});

// -----------------------------------------------------------------------------
// 📝 2. UPDATE PROFILE SCHEMA (Body Validation)
// -----------------------------------------------------------------------------
export const updateProfileSchema = z.object({
  body: z
    .object({
      fullName: z.preprocess(
        emptyToUndefined,
        z
          .string()
          .trim()
          .min(2, "Tên hiển thị phải có ít nhất 2 ký tự")
          .max(50, "Tên hiển thị không được vượt quá 50 ký tự")
          .optional(),
      ),

      name: z.preprocess(
        emptyToUndefined,
        z
          .string()
          .trim()
          .min(2, "Tên hiển thị phải có ít nhất 2 ký tự")
          .max(50, "Tên hiển thị không được vượt quá 50 ký tự")
          .optional(),
      ),

      bio: z
        .string()
        .trim()
        .max(500, "Tiểu sử không được vượt quá 500 ký tự")
        .optional(),

      avatar: z.preprocess(
        emptyToUndefined,
        z.string().url("Đường dẫn ảnh đại diện không hợp lệ").optional(),
      ),
    })
    .strict(),
});

// -----------------------------------------------------------------------------
// 📈 3. GET ANALYTICS SCHEMA
// -----------------------------------------------------------------------------
export const getAnalyticsSchema = z.object({
  query: z
    .object({
      range: z.enum(["7d", "30d"]).default("7d"),
    })
    .strict(),
});
export const getRecentlyTrackSchema = z.object({
  query: z
    .object({
      // 1. Phân trang: Kiểm soát chặt chẽ limit để tránh Overload RAM khi serialize
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(50, "Limit too high")
        .default(12),
    })
    .strict(),
});
export const getFavouriteTrackSchema = z.object({
  query: z
    .object({
      // 1. Phân trang: Kiểm soát chặt chẽ limit để tránh Overload RAM khi serialize
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(50, "Limit too high")
        .default(12),
    })
    .strict(),
});
// -----------------------------------------------------------------------------
// 🔥 TYPES EXPORT
// -----------------------------------------------------------------------------
export type GetLikedContentInput = z.infer<
  typeof getLikedContentSchema
>["query"];
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>["body"];
export type GetAnalyticsInput = z.infer<typeof getAnalyticsSchema>["query"];
