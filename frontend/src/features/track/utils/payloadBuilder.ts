import { TrackEditFormValues } from "../schemas/track.schema";

const cleanAiMetadata = (raw: unknown): Record<string, unknown> | null => {
  if (!raw || typeof raw !== "object") return null;
  const cleaned: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "number" && Number.isNaN(v)) continue;
    if (Array.isArray(v)) {
      const items = v.filter((item) => item !== undefined && item !== null && String(item).trim() !== "");
      if (items.length === 0) continue;
      cleaned[k] = items;
      continue;
    }
    cleaned[k] = typeof v === "string" ? v.trim() : v;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : null;
};

export const buildTrackPayload = (
  values: TrackEditFormValues,
  dirtyFields: Partial<Record<keyof TrackEditFormValues, unknown>>,
  isEditMode: boolean,
): FormData => {
  const formData = new FormData();

  (Object.keys(values) as Array<keyof TrackEditFormValues>).forEach((key) => {
    const value = values[key];
    const isFile = value instanceof File;
    const isDirty = Boolean(dirtyFields[key]);

    // Gửi nếu: Tạo mới OR Có thay đổi OR Là file mới
    const shouldSend = !isEditMode || isDirty || isFile;
    if (!shouldSend) return;

    // 1. Không gửi plainLyrics khi lyricType là "none"
    if (key === "plainLyrics" && values.lyricType === "none") {
      if (isEditMode && isDirty) {
        formData.append(key, "");
      }
      return;
    }

    // 2. Xử lý Files
    if (isFile) {
      formData.append(key, value as File);
      return;
    }

    // 3. Bỏ qua các URL cũ trong Edit Mode
    if (
      isEditMode &&
      typeof value === "string" &&
      (key === "audio" || key === "coverImage")
    ) {
      return;
    }

    // 4. Làm sạch aiMetadata trước khi gửi
    if (key === "aiMetadata") {
      const cleaned = cleanAiMetadata(value);
      if (cleaned) {
        formData.append(key, JSON.stringify(cleaned));
      }
      return;
    }

    // 5. Xử lý giá trị NULL/Rỗng (Để Backend xóa liên kết)
    if (value === null || value === undefined || value === "") {
      formData.append(key, "");
      return;
    }

    // 6. Xử lý Array (tags, genres...) hoặc Object
    if (
      Array.isArray(value) ||
      (typeof value === "object" &&
        value !== null &&
        !(value instanceof File) &&
        !(value instanceof Date))
    ) {
      formData.append(key, JSON.stringify(value));
    }
    // 7. Xử lý Date
    else if (key === "releaseDate") {
      formData.append(key, new Date(value as string).toISOString());
    }
    // 8. Các trường còn lại
    else {
      formData.append(key, String(value));
    }
  });

  return formData;
};
