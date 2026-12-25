import { cn } from "@/lib/utils";

export const UploadLabel = ({ field, onChange, label, icon, isRound }: any) => (
  <label
    className={cn(
      "cursor-pointer bg-media-surface/75 hover:bg-media-surface backdrop-blur-md border border-media-border/25 text-media-fg transition-all flex items-center gap-2 font-medium shadow-raised",
      isRound
        ? "px-3 py-1.5 rounded-full text-xs"
        : "px-4 py-2 rounded-lg text-sm",
    )}
  >
    {icon}
    <span>{label}</span>
    <input
      type="file"
      className="hidden"
      accept="image/*"
      onChange={(e) => onChange(e, field)}
    />
  </label>
);

export const SocialInput = ({ icon, placeholder, reg, error }: any) => (
  <div className="group">
    <div
      className={cn(
        "flex items-center gap-3 bg-surface-1/60 border border-border/70 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary transition-all shadow-raised",
        error &&
          "border-destructive focus-within:border-destructive focus-within:ring-destructive/20",
      )}
    >
      <div className="shrink-0 opacity-70 grayscale group-focus-within:grayscale-0 group-focus-within:opacity-100 transition-all">
        {icon}
      </div>
      <input
        {...reg}
        className="bg-transparent text-sm w-full outline-none placeholder:text-muted-foreground/60"
        placeholder={placeholder}
      />
    </div>
    {error && (
      <span className="text-[11px] font-semibold text-destructive mt-1 ml-1 block">
        {error.message}
      </span>
    )}
  </div>
);
