import React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { AlertCircle, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";
import { cn } from "@/lib/utils";
import type { AlbumFormValues } from "@/features/album/schemas/album.schema";

const SUGGESTED_TAGS = [
  "V-Pop",
  "Ballad",
  "Indie",
  "Rap",
  "Remix",
  "Acoustic",
  "Lo-fi",
  "EDM",
] as const;

const MAX_TAGS = 10;

interface LegalInfoSectionProps {
  form: UseFormReturn<AlbumFormValues>;
}

const LegalInfoSection: React.FC<LegalInfoSectionProps> = ({ form }) => {
  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const currentTags = watch("tags") || [];

  const handleToggleSuggestion = (tag: string) => {
    const exists = currentTags.some(
      (t) => t.toLowerCase() === tag.toLowerCase(),
    );
    if (exists) {
      setValue(
        "tags",
        currentTags.filter((t) => t.toLowerCase() !== tag.toLowerCase()),
        { shouldDirty: true, shouldValidate: true },
      );
      return;
    }
    if (currentTags.length >= MAX_TAGS) {
      toast.error(`Chỉ được thêm tối đa ${MAX_TAGS} thẻ`);
      return;
    }
    setValue("tags", [...currentTags, tag], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const tagErrorMessage =
    typeof errors.tags?.message === "string"
      ? errors.tags.message
      : Array.isArray(errors.tags)
        ? (errors.tags.find((item) => item?.message)?.message as
            | string
            | undefined)
        : undefined;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-border/60">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
            <Tag className="size-4 text-primary" aria-hidden="true" />
            Thẻ tìm kiếm & Khám phá
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Gắn từ khóa để người nghe dễ tìm thấy đĩa nhạc hơn (tối đa 10 thẻ,
            mỗi thẻ tối đa 15 ký tự).
          </p>
        </div>
        <span
          className={cn(
            "text-[11px] font-mono tabular-nums font-bold px-2.5 py-0.5 rounded-full border shrink-0",
            currentTags.length >= MAX_TAGS
              ? "bg-destructive/10 text-destructive border-destructive/25"
              : "bg-primary/10 text-primary border-primary/25",
          )}
        >
          {currentTags.length} / {MAX_TAGS}
        </span>
      </div>

      <div className="space-y-2">
        <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
          Thẻ hiện tại
        </Label>
        <Controller
          name="tags"
          control={control}
          render={({ field }) => (
            <div
              className={cn(
                "rounded-xl border border-border/70 bg-surface-1/60 focus-within:ring-1 focus-within:ring-primary/30 focus-within:border-primary",
                tagErrorMessage && "border-destructive",
              )}
            >
              <TagInput
                value={field.value || []}
                onChange={(newTags) => {
                  setValue("tags", newTags, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                placeholder="Nhập thẻ rồi nhấn Enter…"
                className="border-none shadow-none focus-visible:ring-0"
              />
            </div>
          )}
        />
        {tagErrorMessage && (
          <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {tagErrorMessage}
          </p>
        )}
      </div>

      {/* 1-Click Suggested Tags */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
          Gợi ý nhanh
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_TAGS.map((tag) => {
            const active = currentTags.some(
              (t) => t.toLowerCase() === tag.toLowerCase(),
            );
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => handleToggleSuggestion(tag)}
                className={cn(
                  "inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-raised"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {!active && <Plus className="size-3" aria-hidden="true" />}
                #{tag}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LegalInfoSection;
