"use client";

import React, { useState, useCallback, useEffect } from "react";
import { UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoUploadZoneProps {
  value?: File | string | null;
  onChange: (file: File | null) => void;
  error?: string;
}

export const VideoUploadZone = ({
  value,
  onChange,
  error,
}: VideoUploadZoneProps) => {
  const [preview, setPreview] = useState<string | null>(
    typeof value === "string" ? value : null,
  );

  useEffect(() => {
    if (value instanceof File) {
      const url = URL.createObjectURL(value);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreview(typeof value === "string" && value ? value : null);
  }, [value]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onChange(file);
    },
    [onChange],
  );

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "relative rounded-2xl border-2 border-dashed transition-all",
          error
            ? "border-destructive/60 bg-destructive/5"
            : "border-border hover:border-primary/50 bg-surface-1/60",
          preview
            ? "aspect-[9/16] w-48 mx-auto overflow-hidden bg-media-bg"
            : "p-8 text-center",
        )}
      >
        {preview ? (
          <>
            <video
              src={preview}
              className="size-full object-cover"
              muted
              autoPlay
              loop
              playsInline
            />
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Gỡ video"
              className="absolute top-2 right-2 p-1.5 rounded-full bg-overlay/75 text-media-fg hover:bg-overlay transition-colors"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <label className="flex flex-col items-center cursor-pointer">
            <div className="p-3 rounded-full bg-primary/10 border border-primary/20 mb-3">
              <UploadCloud className="size-6 text-primary" aria-hidden="true" />
            </div>
            <span className="text-sm font-bold text-foreground">
              Kéo thả hoặc chọn video Canvas
            </span>
            <span className="text-xs text-muted-foreground mt-1">
              MP4, MOV, WebM (Tối đa 20MB)
            </span>
            <input
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        )}
      </div>
      {error && (
        <p className="text-xs text-destructive font-medium">{error}</p>
      )}
    </div>
  );
};
