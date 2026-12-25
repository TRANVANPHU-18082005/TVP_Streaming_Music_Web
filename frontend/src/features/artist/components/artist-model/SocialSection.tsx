import React from "react";
import { type UseFormReturn } from "react-hook-form";
import {
  Facebook,
  Globe,
  Instagram,
  Music2,
  Twitter,
  Youtube,
  Link2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ArtistFormValues } from "@/features/artist/schemas/artist.schema";
import { cn } from "@/lib/utils";

interface SocialSectionProps {
  form: UseFormReturn<ArtistFormValues>;
}

const SOCIAL_FIELDS = [
  {
    name: "facebook" as const,
    icon: Facebook,
    iconClass: "text-info",
    placeholder: "https://facebook.com/...",
    label: "Facebook",
  },
  {
    name: "instagram" as const,
    icon: Instagram,
    iconClass: "text-primary",
    placeholder: "https://instagram.com/...",
    label: "Instagram",
  },
  {
    name: "twitter" as const,
    icon: Twitter,
    iconClass: "text-info",
    placeholder: "https://x.com/...",
    label: "Twitter (X)",
  },
  {
    name: "spotify" as const,
    icon: Music2,
    iconClass: "text-success",
    placeholder: "https://open.spotify.com/artist/...",
    label: "Spotify",
  },
  {
    name: "youtube" as const,
    icon: Youtube,
    iconClass: "text-destructive",
    placeholder: "https://youtube.com/@...",
    label: "YouTube",
  },
  {
    name: "website" as const,
    icon: Globe,
    iconClass: "text-muted-foreground",
    placeholder: "https://website-cua-nghe-si.com",
    label: "Website chính thức",
  },
] as const;

const SocialSection: React.FC<SocialSectionProps> = ({ form }) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2.5 border-b border-border/60">
        <Link2 className="size-4 text-primary" aria-hidden="true" />
        <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">
          Liên kết mạng xã hội
        </h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SOCIAL_FIELDS.map((field) => {
          const Icon = field.icon;
          const val = watch(field.name) || "";
          const fieldError = errors[field.name];
          return (
            <div key={field.name} className="space-y-1.5">
              <Label
                htmlFor={`social-${field.name}`}
                className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                {field.label}
              </Label>
              <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center size-5 pointer-events-none">
                  <Icon className={cn("size-4", field.iconClass)} aria-hidden="true" />
                </div>

                <Input
                  id={`social-${field.name}`}
                  {...register(field.name)}
                  placeholder={field.placeholder}
                  className={cn(
                    "pl-10 pr-8 h-10 text-sm rounded-xl bg-surface-1/60 border-border/70 transition-all",
                    "focus-visible:ring-2 focus-visible:ring-primary/25",
                    "placeholder:text-muted-foreground/60",
                    fieldError &&
                      "border-destructive focus-visible:ring-destructive/20 bg-destructive/5",
                  )}
                />

                {val && (
                  <button
                    type="button"
                    aria-label={`Xóa liên kết ${field.label}`}
                    onClick={() =>
                      setValue(field.name, "", {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {fieldError && (
                <p className="text-[11px] font-semibold text-destructive ml-0.5">
                  {fieldError.message as string}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SocialSection;
