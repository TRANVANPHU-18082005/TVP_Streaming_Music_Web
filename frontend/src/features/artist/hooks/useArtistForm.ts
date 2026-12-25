import { useMemo, useEffect } from "react";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  artistCreateSchema,
  artistEditSchema,
  type ArtistCreateFormValues,
  type ArtistEditFormValues,
} from "../schemas/artist.schema";
import { mapEntityToForm } from "../utils/formMapper";
import { buildArtistPayload } from "../utils/payloadBuilder";
import { IArtist } from "../types";

interface UseArtistFormCreateProps {
  mode: "create";
  artistToEdit?: never;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

interface UseArtistFormEditProps {
  mode: "edit";
  artistToEdit: IArtist;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

type UseArtistFormProps = UseArtistFormCreateProps | UseArtistFormEditProps;

type FormValues<TMode extends "create" | "edit"> = TMode extends "edit"
  ? ArtistEditFormValues
  : ArtistCreateFormValues;

export const useArtistForm = <TMode extends "create" | "edit">({
  mode,
  artistToEdit,
  onSubmit,
  onInvalid,
}: UseArtistFormProps & { mode: TMode }) => {
  const isEditMode = mode === "edit";
  const schema = isEditMode ? artistEditSchema : artistCreateSchema;

  const defaultValues = useMemo(
    () => mapEntityToForm(isEditMode ? artistToEdit : undefined),
    [artistToEdit?._id, isEditMode],
  );

  const form = useForm<FormValues<TMode>>({
    resolver: zodResolver(schema) as any,
    defaultValues: defaultValues as any,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    form.reset(defaultValues as any);
  }, [defaultValues, form]);

  const handleSubmit = form.handleSubmit(
    async (values) => {
      const { dirtyFields } = form.formState;

      if (isEditMode) {
        const hasNewFiles =
          values.avatar instanceof File ||
          values.coverImage instanceof File ||
          values.images?.some((img) => img instanceof File);

        const hasChanges = Object.keys(dirtyFields).length > 0;

        if (!hasChanges && !hasNewFiles) {
          toast.info("Chưa có thay đổi nào để lưu");
          return;
        }
      }

      const payload = buildArtistPayload(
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
