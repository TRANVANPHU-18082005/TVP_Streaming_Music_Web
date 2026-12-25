import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChevronLeft, Scissors, Sparkles } from "lucide-react";
import { CLIENT_PATHS } from "@/config/paths";
import { useCreateShort } from "../hooks/useShorts";
import {
  ShortStudio,
  type ShortStudioPayload,
} from "../components/ShortStudio";

export const CreateShortPage = () => {
  const navigate = useNavigate();
  const createShort = useCreateShort();

  const handleSubmit = (payload: ShortStudioPayload) => {
    createShort.mutate(payload, {
      onSuccess: () => {
        toast.success("Đã gửi short. Admin sẽ duyệt trước khi lên feed.");
        navigate("/profile?tab=shorts");
      },
      onError: (err: unknown) => {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Không gửi được short";
        toast.error(message);
      },
    });
  };

  return (
    <div className="section-container max-w-6xl py-6 md:py-10 relative z-10 min-h-[calc(100dvh-8rem)]">
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none absolute top-0 left-0 w-full h-[420px] overflow-hidden -z-10"
        aria-hidden="true"
      >
        <div className="absolute -top-24 -left-16 w-[50%] h-[90%] rounded-full bg-primary/10 blur-[120px]" />
      </div>

      {/* Compact Studio Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="size-10 rounded-2xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Scissors className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight text-foreground flex items-center gap-2">
                Short Studio
                <Sparkles className="size-5 text-primary" />
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground">
                Chọn bài, cắt nhanh 10–60 giây và xem trước trực tiếp 9:16.
              </p>
            </div>
          </div>
        </div>

        <Link
          to={`/${CLIENT_PATHS.SHORTS}`}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs md:text-sm font-medium text-muted-foreground hover:text-foreground bg-surface-1/85 border border-border/70 hover:border-primary/35 transition-colors w-fit"
        >
          <ChevronLeft className="size-4" />
          Quay lại Shorts
        </Link>
      </header>

      <ShortStudio
        mode="client"
        onSubmit={handleSubmit}
        isSubmitting={createShort.isPending}
      />
    </div>
  );
};

export default CreateShortPage;
