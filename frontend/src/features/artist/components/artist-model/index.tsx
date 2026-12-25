import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { FieldErrors } from "react-hook-form";
import {
  BadgeCheck,
  Images,
  Link2,
  Mic2,
  Settings2,
  Sparkles,
  UserCircle2,
} from "lucide-react";

import { acquireScrollLock } from "@/utils/scrollLock";
import { cn } from "@/lib/utils";
import { useArtistForm } from "@/features/artist/hooks/useArtistForm";
import { buildPalette } from "@/utils/color";
import ModalHeader from "./ModalHeader";
import ModalFooter from "./ModalFooter";
import ImageSection from "./ImageSection";
import InfoSection from "./InfoSection";
import SocialSection from "./SocialSection";
import SettingsSection from "./SettingsSection";
import GallerySection from "./GallerySection";
import { IArtist } from "../../types";

type StudioTab = "basic" | "advanced" | "social" | "gallery";

const TAB_ORDER: StudioTab[] = ["basic", "advanced", "social", "gallery"];

const TAB_META: Record<
  StudioTab,
  { label: string; description: string; icon: React.ElementType }
> = {
  basic: {
    label: "Cơ bản",
    description: "Ảnh, màu & tên",
    icon: UserCircle2,
  },
  advanced: {
    label: "Nâng cao",
    description: "Biệt danh & liên kết",
    icon: Settings2,
  },
  social: {
    label: "Mạng xã hội",
    description: "6 nền tảng MXH",
    icon: Link2,
  },
  gallery: {
    label: "Thư viện ảnh",
    description: "Tối đa 10 ảnh",
    icon: Images,
  },
};

const FIELD_TAB_MAP: Record<string, StudioTab> = {
  name: "basic",
  nationality: "basic",
  bio: "basic",
  avatar: "basic",
  coverImage: "basic",
  themeColor: "basic",
  aliases: "advanced",
  userId: "advanced",
  isVerified: "advanced",
  facebook: "social",
  instagram: "social",
  twitter: "social",
  spotify: "social",
  youtube: "social",
  website: "social",
  images: "gallery",
};

function countErrorsByTab(errors: FieldErrors): Record<StudioTab, number> {
  const counts: Record<StudioTab, number> = {
    basic: 0,
    advanced: 0,
    social: 0,
    gallery: 0,
  };
  for (const key of Object.keys(errors)) {
    const tab = FIELD_TAB_MAP[key];
    if (tab) counts[tab] += 1;
  }
  return counts;
}

interface LivePreviewCardProps {
  name: string;
  nationality: string;
  bio: string;
  isVerified: boolean;
  themeColor: string;
  avatarValue: unknown;
  coverValue: unknown;
  socialCount: number;
  galleryCount: number;
}

const LivePreviewCard: React.FC<LivePreviewCardProps> = ({
  name,
  nationality,
  bio,
  isVerified,
  themeColor,
  avatarValue,
  coverValue,
  socialCount,
  galleryCount,
}) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (avatarValue instanceof File) {
      const url = URL.createObjectURL(avatarValue);
      setAvatarUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setAvatarUrl(typeof avatarValue === "string" ? avatarValue : null);
  }, [avatarValue]);

  useEffect(() => {
    if (coverValue instanceof File) {
      const url = URL.createObjectURL(coverValue);
      setCoverUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setCoverUrl(typeof coverValue === "string" ? coverValue : null);
  }, [coverValue]);

  const palette = useMemo(
    () => buildPalette(themeColor || "#7c3aed"),
    [themeColor],
  );

  return (
    <div className="rounded-2xl overflow-hidden border border-border/60 bg-card shadow-raised">
      <div className="relative h-22 w-full bg-surface-2 overflow-hidden">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full"
            style={{ background: palette.heroGradient }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent"
        />
        <span className="absolute top-2 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-media-bg/65 border border-media-border/20 text-media-fg backdrop-blur-sm">
          <Sparkles className="size-2.5" aria-hidden="true" />
          Xem trước
        </span>
      </div>

      <div className="px-3.5 pb-4 -mt-8 relative z-10 flex flex-col items-center text-center">
        <div
          className="size-16 rounded-full border-4 border-card bg-surface-2 overflow-hidden shadow-raised flex items-center justify-center shrink-0"
          style={{ boxShadow: `0 0 0 2px ${palette.r(0.45)}` }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name || "Nghệ sĩ mới"}
              className="size-full object-cover"
            />
          ) : (
            <Mic2
              className="size-6 text-muted-foreground/50"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-1 max-w-full">
          <p className="font-display font-bold text-sm text-foreground truncate">
            {name?.trim() || "Tên nghệ sĩ"}
          </p>
          {isVerified && (
            <BadgeCheck
              className="size-4 fill-info text-card shrink-0"
              aria-label="Đã xác minh"
            />
          )}
        </div>

        <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
          {nationality || "VN"}
        </p>

        {bio?.trim() && (
          <p className="text-[11px] text-muted-foreground/85 line-clamp-2 mt-2 leading-relaxed">
            {bio}
          </p>
        )}

        <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-border/50 w-full justify-center text-[10px] font-mono tabular-nums text-muted-foreground">
          <span>{socialCount} MXH</span>
          <span className="size-1 rounded-full bg-border" aria-hidden="true" />
          <span>{galleryCount}/10 ảnh</span>
        </div>
      </div>
    </div>
  );
};

interface ArtistModalProps {
  isOpen: boolean;
  onClose: () => void;
  artistToEdit?: IArtist | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

const ArtistModal: React.FC<ArtistModalProps> = ({
  isOpen,
  onClose,
  artistToEdit,
  onSubmit,
  isPending,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>("basic");

  const handleInvalid = (errors: FieldErrors) => {
    const firstKey = Object.keys(errors)[0];
    const targetTab = firstKey ? FIELD_TAB_MAP[firstKey] : undefined;
    if (targetTab) setActiveTab(targetTab);
  };

  const {
    form,
    handleSubmit,
    isSubmitting: isFormSubmitting,
    isDirty,
  } = useArtistForm(
    artistToEdit
      ? {
          mode: "edit",
          artistToEdit,
          onSubmit,
          onInvalid: handleInvalid,
        }
      : {
          mode: "create",
          onSubmit,
          onInvalid: handleInvalid,
        },
  );

  const isBusy = isPending || isFormSubmitting;

  // Reset tab whenever modal opens
  useEffect(() => {
    if (isOpen) setActiveTab("basic");
  }, [isOpen, artistToEdit?._id]);

  useEffect(() => {
    if (!isOpen) return;
    const releaseLock = acquireScrollLock("artist-modal", {
      compensateScrollbar: true,
    });

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) onClose();
    };
    document.addEventListener("keydown", handler);

    return () => {
      releaseLock();
      document.removeEventListener("keydown", handler);
    };
  }, [isOpen, isBusy, onClose]);

  const errorCounts = countErrorsByTab(form.formState.errors);
  const currentTabIndex = TAB_ORDER.indexOf(activeTab);

  // Live preview values
  const watchedName = form.watch("name") || "";
  const watchedNationality = form.watch("nationality") || "VN";
  const watchedBio = form.watch("bio") || "";
  const watchedVerified = Boolean(form.watch("isVerified"));
  const watchedThemeColor = form.watch("themeColor") || "#7c3aed";
  const watchedAvatar = form.watch("avatar");
  const watchedCover = form.watch("coverImage");
  const watchedImages = form.watch("images") || [];
  const socialCount = [
    form.watch("facebook"),
    form.watch("instagram"),
    form.watch("twitter"),
    form.watch("spotify"),
    form.watch("youtube"),
    form.watch("website"),
  ].filter((v) => typeof v === "string" && v.trim().length > 0).length;

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-5">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-overlay/75 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => {
          if (!isBusy) onClose();
        }}
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          artistToEdit ? "Chỉnh sửa hồ sơ nghệ sĩ" : "Tạo nghệ sĩ mới"
        }
        className="relative z-[101] w-full max-w-5xl max-h-[94dvh] bg-card border border-border/70 rounded-2xl shadow-floating flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
      >
        <ModalHeader
          title={artistToEdit ? "Chỉnh sửa hồ sơ Nghệ sĩ" : "Tạo Nghệ sĩ mới"}
          subtitle={
            artistToEdit
              ? `Đang chỉnh sửa: ${artistToEdit.name}`
              : "Chỉ cần hoàn tất tab Cơ bản để tạo nhanh nghệ sĩ."
          }
          isDirty={isDirty}
          onClose={() => {
            if (!isBusy) onClose();
          }}
        />

        {/* Mobile horizontal tabs */}
        <div className="lg:hidden shrink-0 flex gap-1.5 px-4 py-2.5 border-b border-border/60 bg-surface-1/60 overflow-x-auto no-scrollbar">
          {TAB_ORDER.map((tabId) => {
            const meta = TAB_META[tabId];
            const Icon = meta.icon;
            const active = activeTab === tabId;
            const errCount = errorCounts[tabId];
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all shrink-0",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-raised"
                    : "bg-card text-muted-foreground border-border/60 hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {meta.label}
                {errCount > 0 && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-mono tabular-nums font-bold",
                      active
                        ? "bg-primary-foreground text-primary"
                        : "bg-destructive text-destructive-foreground",
                    )}
                  >
                    {errCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 2-Column Studio Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_1fr] overflow-hidden">
          {/* Left rail — Live Preview + Tabs (Desktop) */}
          <aside className="hidden lg:flex flex-col gap-5 p-5 border-r border-border/60 bg-surface-1/50 overflow-y-auto custom-scrollbar">
            <LivePreviewCard
              name={watchedName}
              nationality={watchedNationality}
              bio={watchedBio}
              isVerified={watchedVerified}
              themeColor={watchedThemeColor}
              avatarValue={watchedAvatar}
              coverValue={watchedCover}
              socialCount={socialCount}
              galleryCount={watchedImages.length}
            />

            <nav aria-label="Các mục hồ sơ nghệ sĩ" className="space-y-1.5">
              {TAB_ORDER.map((tabId) => {
                const meta = TAB_META[tabId];
                const Icon = meta.icon;
                const active = activeTab === tabId;
                const errCount = errorCounts[tabId];
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left border transition-all",
                      active
                        ? "bg-primary/10 border-primary/30 text-primary shadow-raised"
                        : "bg-transparent border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                    )}
                  >
                    <div
                      className={cn(
                        "size-8 rounded-lg flex items-center justify-center shrink-0",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface-2 text-muted-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-xs font-bold truncate",
                          active ? "text-primary" : "text-foreground",
                        )}
                      >
                        {meta.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {meta.description}
                      </p>
                    </div>
                    {errCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full text-[10px] font-mono tabular-nums font-bold bg-destructive text-destructive-foreground shrink-0">
                        {errCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Form Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-background/60 p-4 sm:p-6">
            <form
              id="artist-form"
              onSubmit={handleSubmit}
              className="max-w-3xl mx-auto space-y-6 pb-4"
            >
              <div className={cn(activeTab !== "basic" && "hidden", "space-y-6")}>
                <ImageSection form={form} initialData={artistToEdit} />
                <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                  <InfoSection
                    form={form}
                    artistToEdit={artistToEdit}
                    section="basic"
                  />
                </div>
              </div>

              <div className={cn(activeTab !== "advanced" && "hidden", "space-y-6")}>
                <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                  <InfoSection
                    form={form}
                    artistToEdit={artistToEdit}
                    section="advanced"
                  />
                </div>
                <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                  <SettingsSection form={form} />
                </div>
              </div>

              <div className={cn(activeTab !== "social" && "hidden")}>
                <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                  <SocialSection form={form} />
                </div>
              </div>

              <div className={cn(activeTab !== "gallery" && "hidden")}>
                <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                  <GallerySection form={form} />
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="border-t border-border/60 bg-card z-20 shrink-0">
          <ModalFooter
            onClose={() => {
              if (!isBusy) onClose();
            }}
            isPending={isBusy}
            submitLabel={artistToEdit ? "Lưu thay đổi" : "Tạo nghệ sĩ"}
            onPrevTab={
              currentTabIndex > 0
                ? () => setActiveTab(TAB_ORDER[currentTabIndex - 1])
                : undefined
            }
            onNextTab={
              currentTabIndex < TAB_ORDER.length - 1
                ? () => setActiveTab(TAB_ORDER[currentTabIndex + 1])
                : undefined
            }
          />
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ArtistModal;
