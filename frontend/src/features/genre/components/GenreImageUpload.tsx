import React, { useState } from "react";
import { Camera, AlertCircle, Image as ImageIcon, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  imagePreview: string | null;
  onImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFileSelected?: (file: File) => void;
  onRemoveImage?: () => void;
  imageFileError?: string | null;
  error?: any;
  disabled?: boolean;
}

const GenreImageUpload: React.FC<Props> = ({
  imagePreview,
  onImageChange,
  onFileSelected,
  onRemoveImage,
  imageFileError,
  error,
  disabled,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file && onFileSelected) {
      onFileSelected(file);
    }
  };

  return (
    <div className="flex flex-col gap-2 shrink-0">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative group size-36 sm:size-40 rounded-2xl border-2 border-dashed overflow-hidden flex items-center justify-center cursor-pointer transition-all duration-200",
          error || imageFileError
            ? "border-destructive/60 bg-destructive/5"
            : isDragging
              ? "border-primary bg-primary/10 scale-[1.02]"
              : "border-border bg-surface-1 hover:border-primary/50 hover:bg-primary/5 shadow-raised",
        )}
      >
        {imagePreview ? (
          <>
            <img
              src={imagePreview}
              alt="Xem trước ảnh thể loại"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-overlay/70 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center text-media-fg backdrop-blur-[2px]">
              <div className="p-2.5 rounded-full bg-surface-2/25 backdrop-blur-md border border-media-border mb-1.5">
                <Camera className="size-5" aria-hidden="true" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide">
                Đổi ảnh bìa
              </span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-muted-foreground transition-colors group-hover:text-primary px-3 text-center">
            <div className="p-3 rounded-full bg-card shadow-raised mb-2 border border-border/60 group-hover:border-primary/30 transition-all">
              <ImageIcon className="size-6" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wide leading-tight">
              Kéo thả / Chọn ảnh
              <br />
              <span className="text-[9px] font-medium normal-case tracking-normal opacity-75">
                JPG · PNG · WEBP · SVG
              </span>
            </span>
          </div>
        )}

        <input
          type="file"
          accept={[
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/svg+xml",
          ].join(",")}
          aria-label="Tải ảnh thể loại"
          className="absolute inset-0 opacity-0 cursor-pointer z-10"
          onChange={onImageChange}
          disabled={disabled}
        />

        {(error || imageFileError) && (
          <div className="absolute bottom-2 right-2 bg-destructive/95 backdrop-blur px-2 py-0.5 rounded-md text-[10px] text-destructive-foreground font-bold flex items-center gap-1 z-20">
            <AlertCircle className="size-3" aria-hidden="true" />
            Lỗi ảnh
          </div>
        )}
      </div>

      {imagePreview && onRemoveImage && (
        <button
          type="button"
          onClick={onRemoveImage}
          disabled={disabled}
          className="inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-lg border border-border/60 bg-surface-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive hover:border-destructive/30 hover:bg-destructive/10 transition-colors disabled:opacity-50"
        >
          <Trash2 className="size-3" aria-hidden="true" />
          Gỡ ảnh
        </button>
      )}

      {imageFileError && (
        <p className="text-[11px] text-destructive font-medium max-w-40 leading-snug">
          {imageFileError}
        </p>
      )}
    </div>
  );
};

export default GenreImageUpload;
