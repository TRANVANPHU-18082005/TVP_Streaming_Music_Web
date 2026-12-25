import { useMemo, useEffect, useState, useCallback } from "react";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  trackCreateSchema,
  trackEditSchema,
  type TrackCreateFormValues,
  type TrackEditFormValues,
} from "../schemas/track.schema";
import { mapTrackToForm } from "../utils/formMapper";
import { buildTrackPayload } from "../utils/payloadBuilder";
import { ITrack } from "@/features/track/types";

export interface AudioFileMeta {
  size: number;
  duration: number | null;
}

interface UseTrackFormCreateProps {
  mode: "create";
  trackToEdit?: never;
  onSubmit: (formData: FormData) => Promise<void>;
  onValidationError?: (
    errors: FieldErrors<TrackCreateFormValues | TrackEditFormValues>,
  ) => void;
}

interface UseTrackFormEditProps {
  mode: "edit";
  trackToEdit: ITrack;
  onSubmit: (formData: FormData) => Promise<void>;
  onValidationError?: (
    errors: FieldErrors<TrackCreateFormValues | TrackEditFormValues>,
  ) => void;
}

type UseTrackFormProps = UseTrackFormCreateProps | UseTrackFormEditProps;

function findFirstErrorMessage(errors: unknown): string | null {
  if (!errors || typeof errors !== "object") return null;
  const obj = errors as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message.trim()) {
    return obj.message;
  }
  for (const key of Object.keys(obj)) {
    const found = findFirstErrorMessage(obj[key]);
    if (found) return found;
  }
  return null;
}

function formatTitleFromFilename(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const useTrackForm = ({
  mode,
  trackToEdit,
  onSubmit,
  onValidationError,
}: UseTrackFormProps) => {
  const isEditMode = mode === "edit";
  const schema = isEditMode ? trackEditSchema : trackCreateSchema;

  const defaultValues = useMemo(
    () => mapTrackToForm(isEditMode ? trackToEdit : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trackToEdit?._id, isEditMode],
  );

  const form = useForm<TrackCreateFormValues | TrackEditFormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: defaultValues as any,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  // ── PREVIEWS LOGIC ────────────────────────────────────────────────────────
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioMeta, setAudioMeta] = useState<AudioFileMeta | null>(null);

  const coverValue = form.watch("coverImage" as any);
  const audioValue = form.watch("audio" as any);

  useEffect(() => {
    if (coverValue instanceof File) {
      const url = URL.createObjectURL(coverValue);
      setImagePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setImagePreview(typeof coverValue === "string" ? coverValue : null);
  }, [coverValue]);

  useEffect(() => {
    if (audioValue instanceof File) {
      setAudioName(audioValue.name);
      const url = URL.createObjectURL(audioValue);
      setAudioPreviewUrl(url);
      setAudioMeta({ size: audioValue.size, duration: null });

      const probe = new Audio();
      probe.preload = "metadata";
      probe.src = url;
      const handleLoaded = () => {
        if (Number.isFinite(probe.duration) && probe.duration > 0) {
          const rounded = Math.round(probe.duration);
          setAudioMeta({ size: audioValue.size, duration: rounded });
          if (!isEditMode) {
            form.setValue("duration" as any, rounded, { shouldDirty: false });
          }
        }
      };
      probe.addEventListener("loadedmetadata", handleLoaded);

      return () => {
        probe.removeEventListener("loadedmetadata", handleLoaded);
        probe.src = "";
        URL.revokeObjectURL(url);
      };
    }

    setAudioPreviewUrl(null);
    setAudioMeta(null);
    if (typeof audioValue === "string" && audioValue) {
      setAudioName("Tệp âm thanh hiện tại (giữ nguyên)");
    } else {
      setAudioName(null);
    }
  }, [audioValue, form, isEditMode]);

  // ── AUDIO HANDLERS ────────────────────────────────────────────────────────
  const handleAudioFile = useCallback(
    (file: File | null) => {
      if (!file) return;

      const currentTitle = form.getValues("title" as any);
      if (!currentTitle || !String(currentTitle).trim()) {
        const suggested = formatTitleFromFilename(file.name);
        if (suggested) {
          form.setValue("title" as any, suggested, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
      }

      form.setValue("audio" as any, file, {
        shouldValidate: true,
        shouldDirty: true,
      });
    },
    [form],
  );

  const handleAudioChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] ?? null;
      handleAudioFile(file);
      // Reset input so selecting the same file again still triggers onChange
      e.target.value = "";
    },
    [handleAudioFile],
  );

  // ── SUBMIT HANDLER ────────────────────────────────────────────────────────
  const handleSubmit = form.handleSubmit(
    async (values) => {
      const { dirtyFields } = form.formState;

      if (isEditMode) {
        const hasNewAudio = values.audio instanceof File;
        const hasNewImage = (values as any).coverImage instanceof File;
        const hasDirtyFields = Object.keys(dirtyFields).length > 0;

        if (!hasDirtyFields && !hasNewAudio && !hasNewImage) {
          toast.info("Không có thay đổi nào để lưu");
          return;
        }
      }

      const payload = buildTrackPayload(
        values as any,
        dirtyFields as any,
        isEditMode,
      );

      try {
        await onSubmit(payload);
      } catch (err) {
        applyServerErrors(err, form.setError, {
          knownFields: Object.keys(form.getValues()),
        });
        return;
      }
    },
    (errors) => {
      const firstMessage = findFirstErrorMessage(errors);
      toast.error(
        firstMessage || "Vui lòng kiểm tra lại các trường thông tin bị lỗi!",
      );
      onValidationError?.(errors);
    },
  );

  return {
    form,
    handleSubmit,
    handleAudioChange,
    handleAudioFile,
    imagePreview,
    audioName,
    audioPreviewUrl,
    audioMeta,
    isSubmitting: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
    isEditMode,
  };
};
