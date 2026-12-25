import React, { useEffect, useState } from "react";
import { Plus, X, AlertCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ArtistFormValues } from "@/features/artist/schemas/artist.schema";
import { UseFormReturn } from "react-hook-form";
import { cn } from "@/lib/utils";

const MAX_IMAGES = 10;

interface GalleryItemThumbProps {
  item: File | string;
  index: number;
  errorMessage?: string;
  onRemove: () => void;
}

const GalleryItemThumb: React.FC<GalleryItemThumbProps> = ({
  item,
  index,
  errorMessage,
  onRemove,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string>("");

  useEffect(() => {
    if (item instanceof File) {
      const url = URL.createObjectURL(item);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(item);
  }, [item]);

  return (
    <div
      className={cn(
        "group relative aspect-square rounded-xl border bg-surface-1 overflow-hidden shadow-raised",
        errorMessage ? "border-destructive bg-destructive/10" : "border-border/60",
      )}
    >
      {previewUrl && (
        <img
          src={previewUrl}
          className={cn(
            "w-full h-full object-cover",
            errorMessage && "opacity-50",
          )}
          alt={`Ảnh thư viện ${index + 1}`}
        />
      )}

      <div className="absolute inset-0 bg-media-bg/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

      {errorMessage && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center text-destructive-foreground bg-destructive/85 backdrop-blur-sm z-10">
          <AlertCircle className="size-5 mb-1" aria-hidden="true" />
          <span className="text-[10px] font-bold leading-tight">
            {errorMessage}
          </span>
        </div>
      )}

      <Button
        type="button"
        variant="destructive"
        size="icon"
        aria-label={`Xóa ảnh ${index + 1}`}
        className="absolute top-2 right-2 size-7 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all shadow-raised z-20"
        onClick={onRemove}
      >
        <X className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
};

interface GallerySectionProps {
  form: UseFormReturn<ArtistFormValues>;
}

const GallerySection: React.FC<GallerySectionProps> = ({ form }) => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = form;
  const images = watch("images") || [];
  const [isDragging, setIsDragging] = useState(false);

  const appendFiles = (incoming: File[]) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    const filtered = incoming.filter((f) => validTypes.includes(f.type));
    if (filtered.length < incoming.length) {
      toast.error("Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP");
    }
    if (filtered.length === 0) return;

    if (images.length + filtered.length > MAX_IMAGES) {
      toast.error(`Bạn chỉ được tải lên tối đa ${MAX_IMAGES} hình ảnh.`);
      return;
    }

    setValue("images", [...images, ...filtered], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleAddImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    appendFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    appendFiles(Array.from(e.dataTransfer.files || []));
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_: File | string, i: number) => i !== index);
    setValue("images", newImages, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3 pb-2.5 border-b border-border/60">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-foreground">
            Thư viện ảnh nghệ sĩ
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Kéo thả hoặc chọn ảnh để hiển thị ở dải thư viện trên trang nghệ sĩ.
          </p>
        </div>
        <div
          className={cn(
            "text-[11px] font-mono tabular-nums font-bold px-3 py-1 rounded-full border shrink-0",
            images.length === MAX_IMAGES
              ? "bg-destructive/10 text-destructive border-destructive/25"
              : images.length > 0
                ? "bg-primary/10 text-primary border-primary/25"
                : "bg-surface-2 text-muted-foreground border-border/60",
          )}
        >
          {images.length} / {MAX_IMAGES}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
        {images.map((img: File | string, index: number) => {
          const itemError = Array.isArray(errors.images)
            ? (errors.images[index]?.message as string | undefined)
            : undefined;
          return (
            <GalleryItemThumb
              key={typeof img === "string" ? `${img}-${index}` : `${img.name}-${img.lastModified}-${index}`}
              item={img}
              index={index}
              errorMessage={itemError}
              onRemove={() => removeImage(index)}
            />
          );
        })}

        {images.length < MAX_IMAGES && (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "aspect-square flex flex-col items-center justify-center border-2 border-dashed rounded-xl cursor-pointer transition-all group p-3 text-center",
              isDragging
                ? "border-primary bg-primary/10"
                : "border-border/70 bg-surface-1/60 hover:bg-surface-2 hover:border-primary/50",
            )}
          >
            <div className="p-2.5 bg-card rounded-xl shadow-raised border border-border/60 mb-2 group-hover:text-primary transition-colors">
              {isDragging ? (
                <Upload className="size-5 text-primary" aria-hidden="true" />
              ) : (
                <Plus
                  className="size-5 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              )}
            </div>
            <span className="text-[11px] font-bold uppercase text-muted-foreground group-hover:text-primary tracking-wide">
              {isDragging ? "Thả ảnh vào đây" : "Thêm ảnh"}
            </span>
            <input
              type="file"
              multiple
              className="hidden"
              accept="image/jpeg, image/png, image/webp"
              onChange={handleAddImages}
            />
          </label>
        )}
      </div>

      {errors.images?.message && typeof errors.images.message === "string" && (
        <p className="text-xs font-semibold text-destructive mt-2 flex items-center gap-1.5">
          <AlertCircle className="size-4" aria-hidden="true" />
          {errors.images.message}
        </p>
      )}
    </div>
  );
};

export default GallerySection;
