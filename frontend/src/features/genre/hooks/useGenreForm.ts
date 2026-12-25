import { useMemo, useEffect } from "react";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  genreCreateSchema,
  genreEditSchema,
  type GenreCreateFormValues,
  type GenreEditFormValues,
} from "../schemas/genre.schema";
import { mapEntityToForm } from "../utils/formMapper";
import { buildGenrePayload } from "../utils/payloadBuilder";
import { IGenre } from "../types";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
interface UseGenreFormCreateProps {
  mode: "create";
  genreToEdit?: never;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

interface UseGenreFormEditProps {
  mode: "edit";
  genreToEdit: IGenre;
  onSubmit: (formData: FormData) => Promise<void>;
  onInvalid?: (errors: FieldErrors) => void;
}

type UseGenreFormProps = UseGenreFormCreateProps | UseGenreFormEditProps;

type FormValues<TMode extends "create" | "edit"> = TMode extends "edit"
  ? GenreEditFormValues
  : GenreCreateFormValues;

// ─────────────────────────────────────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────────────────────────────────────
export const useGenreForm = <TMode extends "create" | "edit">({
  mode,
  genreToEdit,
  onSubmit,
  onInvalid,
}: UseGenreFormProps & { mode: TMode }) => {
  const isEditMode = mode === "edit";
  const schema = isEditMode ? genreEditSchema : genreCreateSchema;

  const defaultValues = useMemo(
    () => mapEntityToForm(isEditMode ? genreToEdit : undefined),
    [genreToEdit, isEditMode],
  );

  const form = useForm<FormValues<TMode>>({
    resolver: zodResolver(schema) as any,
    defaultValues: defaultValues as any,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    form.reset(defaultValues as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultValues]);

  const handleSubmit = form.handleSubmit(
    async (values) => {
      const { dirtyFields } = form.formState;

      if (isEditMode) {
        const dirtyCount = Object.keys(dirtyFields).length;
        let hasChanges = dirtyCount > 0;

        if (!hasChanges) {
          const orig = defaultValues as any;
          const cur = values as any;

          const serialize = (v: any) => {
            if (v === null || v === undefined) return null;
            if (v instanceof File) return "__FILE__";
            if (typeof v === "boolean") return v ? "true" : "false";
            return String(v);
          };

          const normalizeParent = (v: any) => {
            if (v === null || v === undefined) return "root";
            const s = String(v).trim();
            return s === "" || s === "null" || s === "undefined" || s === "root"
              ? "root"
              : s;
          };

          for (const key of Object.keys(cur)) {
            if (key === "image") {
              if (cur.image instanceof File) {
                hasChanges = true;
                break;
              }
              if ((dirtyFields as any).image && cur.image === null) {
                hasChanges = true;
                break;
              }
              continue;
            }

            if (key === "parentId") {
              if (
                normalizeParent(cur.parentId) !==
                normalizeParent(orig.parentId)
              ) {
                hasChanges = true;
                break;
              }
              continue;
            }

            if (serialize(cur[key]) !== serialize(orig[key])) {
              hasChanges = true;
              break;
            }
          }
        }

        if (!hasChanges) {
          toast.info("Không có thay đổi để lưu.");
          return;
        }
      }

      const payload = buildGenrePayload(
        values as any,
        dirtyFields as any,
        isEditMode,
      );

      try {
        await onSubmit(payload);
      } catch (err) {
        applyServerErrors(err, form.setError, {
          knownFields: [...Object.keys(defaultValues as any), "image"],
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
