import React, { useState, useEffect } from "react";
import { type UseFormReturn } from "react-hook-form";
import { X, Upload, AlertCircle, Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AlbumFormValues } from "@/features/album/schemas/album.schema";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface CoverUploadProps {
  form: UseFormReturn<AlbumFormValues>;
  isEditMode?: boolean;
}

const CoverUpload: React.FC<CoverUploadProps> = ({ form, isEditMode = false }) => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = form;
  const coverValue = watch("coverImage");
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (coverValue instanceof File) {
      const url = URL.createObjectURL(coverValue);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    if (typeof coverValue === "string" && coverValue.length > 0) {
      setPreview(coverValue);
    } else {
      setPreview(null);
    }
  }, [coverValue]);

  const applyFile = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Chỉ hỗ trợ định dạng JPG, PNG hoặc WebP");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Dung lượng ảnh bìa phải nhỏ hơn 5MB");
    }
    setValue("coverImage", file, { shouldValidate: true, shouldDirty: true });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    applyFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Ảnh bìa đĩa nhạc
        </h4>
        <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
          1:1 · JPG/PNG/WebP
        </span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative group aspect-square w-full rounded-2xl border-2 border-dashed transition-all overflow-hidden flex items-center justify-center cursor-pointer bg-surface-1/70",
          isDragging
            ? "border-primary bg-primary/10"
            : errors.coverImage
              ? "border-destructive bg-destructive/5"
              : "border-border/70 hover:bg-surface-2 hover:border-primary/50",
          preview && "border-solid border-border/60",
        )}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt="Xem trước ảnh bìa"
              className={cn(
                "w-full h-full object-cover relative z-10",
                errors.coverImage && "opacity-50",
              )}
            />
            <div className="absolute inset-0 z-20 bg-media-bg/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px] pointer-events-none">
              <Camera className="size-6 text-media-fg" aria-hidden="true" />
              <span className="text-xs font-bold text-media-fg uppercase tracking-wider">
                Đổi ảnh bìa
              </span>
            </div>
          </>
        ) : (
          <div className="text-center p-5 flex flex-col items-center">
            <div className="size-12 bg-card rounded-xl shadow-raised border border-border/60 flex items-center justify-center mb-3 group-hover:text-primary transition-colors">
              <Upload className="size-5 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
            </div>
            <span className="text-xs font-bold text-foreground">
              {isDragging ? "Thả ảnh vào đây" : "Kéo thả hoặc nhấn tải ảnh"}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground mt-1">
              Tối đa 5MB
            </span>
          </div>
        )}

        <input
          type="file"
          accept="image/jpeg, image/png, image/webp"
          aria-label="Chọn ảnh bìa đĩa nhạc"
          className="absolute inset-0 opacity-0 cursor-pointer z-20"
          onChange={handleFileChange}
        />

        {preview && (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            aria-label="Xóa ảnh bìa"
            className="absolute top-2.5 right-2.5 z-30 size-7 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-raised"
            onClick={(e) => {
              e.stopPropagation();
              setValue("coverImage", isEditMode ? null : undefined, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }}
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>

      {errors.coverImage && (
        <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          {errors.coverImage.message as string}
        </p>
      )}
    </div>
  );
};

export default CoverUpload;
