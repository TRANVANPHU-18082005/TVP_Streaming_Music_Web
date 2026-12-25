import { useMemo, useEffect } from "react";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  playlistCreateSchema,
  playlistEditSchema,
  type PlaylistCreateFormValues,
  type PlaylistEditFormValues,
} from "../schemas/playlist.schema";
import { mapEntityToForm } from "../utils/formMapper";
import { buildPlaylistPayload } from "../utils/payloadBuilder";
import { IPlaylist } from "../types";

interface UsePlaylistFormCreateProps {
  mode: "create";
  playlistToEdit?: never;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

interface UsePlaylistFormEditProps {
  mode: "edit";
  playlistToEdit: IPlaylist;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

type UsePlaylistFormProps =
  | UsePlaylistFormCreateProps
  | UsePlaylistFormEditProps;

export const usePlaylistForm = ({
  mode,
  playlistToEdit,
  onSubmit,
  onInvalid,
}: UsePlaylistFormProps) => {
  const isEditMode = mode === "edit";
  const schema = isEditMode ? playlistEditSchema : playlistCreateSchema;

  const defaultValues = useMemo(
    () => mapEntityToForm(isEditMode ? playlistToEdit : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isEditMode, playlistToEdit?._id],
  );

  const form = useForm<PlaylistCreateFormValues | PlaylistEditFormValues>({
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

      if (isEditMode) {
        const hasFile = values.coverImage instanceof File;
        const hasDirtyFields = Object.keys(dirtyFields).length > 0;

        if (!hasDirtyFields && !hasFile) {
          toast.info("Chưa có thay đổi nào để lưu");
          return;
        }
      }

      const payload = buildPlaylistPayload(values, dirtyFields, isEditMode);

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
      toast.error("Vui lòng kiểm tra các trường còn thiếu hoặc chưa hợp lệ");
      onInvalid?.(errors as FieldErrors);
    },
  );

  return {
    form,
    handleSubmit,
    isSubmitting: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
    isEditMode,
  };
};
