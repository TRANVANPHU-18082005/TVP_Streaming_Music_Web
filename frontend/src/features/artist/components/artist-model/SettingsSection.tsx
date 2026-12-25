import React from "react";
import { type UseFormReturn } from "react-hook-form";
import { Check, ShieldCheck, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ArtistFormValues } from "@/features/artist/schemas/artist.schema";

interface SettingsSectionProps {
  form: UseFormReturn<ArtistFormValues>;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ form }) => {
  const isVerified = Boolean(form.watch("isVerified"));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2.5 border-b border-border/60">
        <ShieldAlert className="size-4 text-primary" aria-hidden="true" />
        <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">
          Trạng thái xác minh
        </h4>
      </div>

      <button
        type="button"
        aria-pressed={isVerified}
        onClick={() =>
          form.setValue("isVerified", !isVerified, { shouldDirty: true })
        }
        className={cn(
          "w-full text-left flex flex-col gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer group select-none relative overflow-hidden",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isVerified
            ? "bg-info/10 border-info/45 shadow-raised"
            : "bg-surface-1/60 border-border/70 hover:border-border-strong hover:bg-surface-2",
        )}
      >
        <div className="flex justify-between items-start w-full">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "size-10 rounded-xl flex items-center justify-center transition-colors",
                isVerified
                  ? "bg-info/15 text-info"
                  : "bg-surface-2 text-muted-foreground",
              )}
            >
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <div>
              <span
                className={cn(
                  "font-display font-bold text-sm block",
                  isVerified ? "text-info" : "text-foreground",
                )}
              >
                Nghệ sĩ chính thức
              </span>
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                Trạng thái xác minh
              </span>
            </div>
          </div>

          <div
            className={cn(
              "size-6 border-2 rounded-full flex items-center justify-center transition-all duration-300",
              isVerified
                ? "bg-info border-info shadow-raised scale-105"
                : "bg-transparent border-muted-foreground/40",
            )}
          >
            <Check
              className={cn(
                "size-3.5 text-primary-foreground stroke-[3] transition-transform",
                isVerified ? "scale-100" : "scale-0",
              )}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-foreground/85 leading-relaxed font-medium">
            Kích hoạt huy hiệu{" "}
            <span className="text-info font-bold">Tích xanh</span> cho hồ sơ
            nghệ sĩ này.
          </p>
          <div className="text-[11px] text-muted-foreground bg-card/70 p-3 rounded-xl border border-border/60">
            <ul className="list-disc list-inside space-y-1">
              <li>Tăng độ uy tín hiển thị trên toàn hệ thống.</li>
              <li>Ưu tiên trong kết quả tìm kiếm và gợi ý.</li>
              <li>Bảo vệ bản quyền nội dung nghệ sĩ.</li>
            </ul>
          </div>
        </div>

        {isVerified && (
          <div
            aria-hidden="true"
            className="absolute -bottom-6 -right-6 size-24 bg-info/15 rounded-full blur-2xl pointer-events-none"
          />
        )}
      </button>
    </div>
  );
};

export default SettingsSection;
