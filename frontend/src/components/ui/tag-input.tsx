import React, { useState, useRef } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagInputProps {
  placeholder?: string;
  value?: string[];
  onChange: (tags: string[]) => void;
  maxTags?: number;
  className?: string;
  disabled?: boolean;
  suggestions?: readonly string[];
  suggestionLabel?: string;
  lowercase?: boolean;
}

export const TagInput: React.FC<TagInputProps> = ({
  placeholder = "Nhập thẻ...",
  value = [],
  onChange,
  maxTags = 10,
  className,
  disabled = false,
  suggestions,
  suggestionLabel = "Gợi ý nhanh:",
  lowercase = false,
}) => {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const normalize = (raw: string) => {
    const trimmed = raw.trim();
    return lowercase ? trimmed.toLowerCase() : trimmed;
  };

  const handleContainerClick = () => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  };

  const addTag = (raw: string) => {
    const normalized = normalize(raw);
    if (normalized && !value.includes(normalized) && value.length < maxTags) {
      onChange([...value, normalized]);
      setInputValue("");
    } else if (normalized && value.includes(normalized)) {
      setInputValue("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (disabled) return;
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const toggleSuggestion = (suggestion: string) => {
    if (disabled) return;
    const normalized = normalize(suggestion);
    if (value.includes(normalized)) {
      removeTag(normalized);
    } else if (value.length < maxTags) {
      onChange([...value, normalized]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
      e.preventDefault();
      onChange(value.slice(0, -1));
    }
  };

  const handleBlur = () => {
    if (inputValue.trim()) {
      addTag(inputValue);
    }
  };

  const canAddCurrent = Boolean(inputValue.trim()) && value.length < maxTags;

  return (
    <div className="space-y-2.5">
      <div
        onClick={handleContainerClick}
        className={cn(
          "flex w-full flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-surface-1/60 px-3 py-2 text-sm transition-colors",
          "min-h-11",
          "focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20 focus-within:bg-background",
          disabled && "cursor-not-allowed opacity-50",
          className,
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-full bg-primary/12 text-primary border border-primary/25 text-xs font-semibold animate-in fade-in zoom-in-95 duration-150"
          >
            <span className="opacity-60">#</span>
            <span>{tag}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                removeTag(tag);
              }}
              className="flex items-center justify-center size-4 rounded-full hover:bg-destructive/15 hover:text-destructive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-2.5" aria-hidden="true" />
              <span className="sr-only">Xóa thẻ {tag}</span>
            </button>
          </span>
        ))}

        <div className="flex flex-1 items-center gap-1.5 min-w-[140px]">
          <input
            ref={inputRef}
            type="text"
            className={cn(
              "flex-1 bg-transparent outline-none placeholder:text-muted-foreground text-sm",
              "disabled:cursor-not-allowed",
            )}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            placeholder={
              value.length >= maxTags
                ? "Đã đạt giới hạn"
                : value.length === 0
                  ? placeholder
                  : "Thêm thẻ..."
            }
            disabled={disabled || value.length >= maxTags}
          />
          {canAddCurrent && !disabled && (
            <button
              type="button"
              aria-label="Thêm thẻ"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                addTag(inputValue);
              }}
              className="inline-flex items-center justify-center size-6 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">
            {suggestionLabel}
          </span>
          {suggestions.map((item) => {
            const normalized = normalize(item);
            const active = value.includes(normalized);
            const atLimit = !active && value.length >= maxTags;
            return (
              <button
                key={normalized}
                type="button"
                disabled={disabled || atLimit}
                onClick={() => toggleSuggestion(item)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                  active
                    ? "bg-primary/15 text-primary border-primary/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/30",
                  (disabled || atLimit) && "opacity-50 cursor-not-allowed",
                )}
              >
                #{normalized}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
