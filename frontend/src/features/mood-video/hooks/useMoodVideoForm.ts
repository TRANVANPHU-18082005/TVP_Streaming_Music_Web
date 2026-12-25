import { useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  moodVideoCreateSchema,
  moodVideoEditSchema,
  type MoodVideoFormValues,
} from "../schemas/moodVideo.schema";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { mapMoodVideoToForm } from "../utils/formMapper";
import { buildMoodVideoPayload } from "../utils/payloadBuilder";
import { IMoodVideo } from "../types";

interface UseMoodVideoFormProps {
  videoToEdit?: IMoodVideo | null;
  onSubmit: (formData: FormData) => Promise<void>;
}

function findFirstError(errors: unknown): string | null {
  if (!errors || typeof errors !== "object") return null;
  const obj = errors as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message.trim()) {
    return obj.message;
  }
  for (const key of Object.keys(obj)) {
    const found = findFirstError(obj[key]);
    if (found) return found;
  }
  return null;
}

export const useMoodVideoForm = ({
  videoToEdit,
  onSubmit,
}: UseMoodVideoFormProps) => {
  const isEditMode = Boolean(videoToEdit);
  const schema = isEditMode ? moodVideoEditSchema : moodVideoCreateSchema;

  const defaultValues = useMemo(() => {
    return mapMoodVideoToForm(videoToEdit);
  }, [videoToEdit]);

  const form = useForm<MoodVideoFormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  const handleSubmit = form.handleSubmit(
    async (values) => {
      const { dirtyFields } = form.formState;

      const hasNewVideo = values.video instanceof File;
      const hasChanges = Object.keys(dirtyFields).length > 0;

      if (isEditMode && !hasChanges && !hasNewVideo) {
        toast.info("Không có thay đổi nào để lưu");
        return;
      }

      const payload = buildMoodVideoPayload(
        values,
        dirtyFields as any,
        isEditMode,
      );

      try {
        await onSubmit(payload);
      } catch (error) {
        applyServerErrors(error, form.setError, {
          knownFields: Object.keys(form.getValues()),
        });
      }
    },
    (errors) => {
      const msg = findFirstError(errors);
      toast.error(msg || "Vui lòng kiểm tra lại thông tin bị lỗi");
    },
  );

  return {
    form,
    handleSubmit,
    isSubmitting: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
    errors: form.formState.errors,
  };
};
