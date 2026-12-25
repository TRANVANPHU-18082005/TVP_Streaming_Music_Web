import { useMemo, useEffect } from "react";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  albumCreateSchema,
  albumEditSchema,
  type AlbumCreateFormValues,
  type AlbumEditFormValues,
} from "../schemas/album.schema";
import type { IAlbum } from "@/features/album/types";
import { mapEntityToForm } from "../utils/formMapper";
import { buildAlbumPayload } from "../utils/payloadBuilder";

interface UseAlbumFormCreateProps {
  mode: "create";
  albumToEdit?: never;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

interface UseAlbumFormEditProps {
  mode: "edit";
  albumToEdit: IAlbum;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

type UseAlbumFormProps = UseAlbumFormCreateProps | UseAlbumFormEditProps;

type FormValues<TMode extends "create" | "edit"> = TMode extends "edit"
  ? AlbumEditFormValues
  : AlbumCreateFormValues;

export const useAlbumForm = <TMode extends "create" | "edit">({
  mode,
  albumToEdit,
  onSubmit,
  onInvalid,
}: UseAlbumFormProps & { mode: TMode }) => {
  const isEditMode = mode === "edit";
  const schema = isEditMode ? albumEditSchema : albumCreateSchema;

  const defaultValues = useMemo(
    () => mapEntityToForm(isEditMode ? albumToEdit : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [albumToEdit?._id, isEditMode],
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
        const hasFile = values.coverImage instanceof File;
        const hasDirtyFields = Object.keys(dirtyFields).length > 0;

        if (!hasDirtyFields && !hasFile) {
          toast.info("Chưa có thay đổi nào để lưu");
          return;
        }
      }

      const payload = buildAlbumPayload(values, dirtyFields, isEditMode);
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
