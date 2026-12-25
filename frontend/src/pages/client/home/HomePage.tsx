import { Suspense, lazy, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import HeroSelector from "./HeroSelector";
import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";
import MusicResult from "@/components/ui/Result";
import { isChunkLoadError } from "@/utils/chunkError";

const FeaturedAlbums = lazy(() => import("./FeaturedAlbums"));
const FeaturedPlaylists = lazy(() => import("./FeaturedPlaylists"));
const ArtistSpotlight = lazy(() => import("./ArtistSpotlight"));
const FeaturedGenres = lazy(() => import("./FeaturedGenres"));
const TopFeaturedTracks = lazy(() => import("./TopFeaturedTracks"));
const RecentlyListenedTrack = lazy(() => import("./RecentlyListenedTrack"));
const LibrarySection = lazy(() => import("./LibrarySection"));
const TrackSection = lazy(() => import("./TrackSection"));
const ContinueShelf = lazy(() =>
  import("@/features/for-me/components/ContinueShelf").then((mod) => ({
    default: mod.ContinueShelf,
  })),
);
const HiddenGemsSection = lazy(() =>
  import("@/features/for-me/components/HiddenGemsSection").then((mod) => ({
    default: mod.HiddenGemsSection,
  })),
);
const TopSevenSection = lazy(() => import("./TopSevenSection"));
const HomeSignatureStrip = lazy(() => import("./HomeSignatureStrip"));
const MashupHomeSection = lazy(() =>
  import("@/features/mashup/components/MashupHomeSection").then((mod) => ({
    default: mod.MashupHomeSection,
  })),
);

export type SectionSkeletonVariant =
  | "card"
  | "artist"
  | "track"
  | "genre"
  | "strip"
  | "custom";

export interface SectionSkeletonProps {
  name?: string;
  variant?: SectionSkeletonVariant;
  cardCount?: number;
  height?: number;
  altBackground?: boolean;
}

export function SectionSkeleton({
  name,
  variant = "card",
  cardCount = 6,
  height,
  altBackground = false,
}: SectionSkeletonProps) {
  return (
    <>
      <div
        className="h-px w-full"
        style={{
          background: `linear-gradient(
            to right,
            transparent,
            hsl(var(--border) / 0.5) 25%,
            hsl(var(--border) / 0.5) 75%,
            transparent
          )`,
        }}
      />
      <section
        className={cn(
          "section-block relative overflow-hidden",
          altBackground ? "section-block--alt" : "section-block--base",
        )}
        aria-busy="true"
        aria-label={name ? `Đang tải ${name}` : "Đang tải nội dung"}
      >
        {/* Ambient glow placeholder */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-44 w-2/3 max-w-2xl rounded-full bg-muted/20 blur-3xl" />
        </div>

        <div className="section-container relative z-[1]">
          {/* Section Header Skeleton */}
          <div
            className="flex items-start justify-between gap-4 mb-7 sm:mb-8"
            aria-hidden="true"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="skeleton size-6 rounded-md shrink-0" />
                <div className="skeleton skeleton-text w-16 sm:w-20" />
              </div>
              <div className="skeleton skeleton-title w-40 sm:w-56" />
              <div className="skeleton skeleton-text w-52 sm:w-72 hidden sm:block" />
            </div>
            <div className="skeleton skeleton-pill w-20 sm:w-24 shrink-0 mt-1" />
          </div>

          {/* Variant-specific body */}
          {variant === "card" && (
            <>
              {/* Mobile horizontal scroll strip */}
              <div
                className="flex gap-4 overflow-hidden lg:hidden"
                aria-hidden="true"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[168px] sm:w-[200px] shrink-0 space-y-2.5"
                  >
                    <div className="skeleton skeleton-cover w-full rounded-2xl" />
                    <div className="skeleton skeleton-text w-3/4" />
                    <div className="skeleton skeleton-text w-1/2" />
                  </div>
                ))}
              </div>
              {/* Desktop responsive grid */}
              <div
                className="hidden lg:grid grid-cols-3 xl:grid-cols-6 gap-5 xl:gap-6"
                aria-hidden="true"
              >
                {Array.from({ length: cardCount }).map((_, i) => (
                  <div key={i} className="space-y-2.5">
                    <div className="skeleton skeleton-cover w-full rounded-2xl" />
                    <div className="skeleton skeleton-text w-3/4" />
                    <div className="skeleton skeleton-text w-1/2" />
                  </div>
                ))}
              </div>
            </>
          )}

          {variant === "artist" && (
            <>
              {/* Mobile horizontal scroll strip */}
              <div
                className="flex gap-5 overflow-hidden lg:hidden"
                aria-hidden="true"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[160px] sm:w-[180px] shrink-0 space-y-3"
                  >
                    <div className="skeleton skeleton-avatar w-full aspect-square" />
                    <div className="skeleton skeleton-text w-2/3 mx-auto" />
                    <div className="skeleton skeleton-text w-1/3 mx-auto" />
                  </div>
                ))}
              </div>
              {/* Desktop 5-col grid */}
              <div
                className="hidden lg:grid grid-cols-3 xl:grid-cols-5 gap-5 xl:gap-6"
                aria-hidden="true"
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="skeleton skeleton-avatar w-full aspect-square" />
                    <div className="skeleton skeleton-text w-2/3 mx-auto" />
                    <div className="skeleton skeleton-text w-1/3 mx-auto" />
                  </div>
                ))}
              </div>
            </>
          )}

          {variant === "track" && (
            <div className="space-y-6" aria-hidden="true">
              {/* Tab Pills */}
              <div className="flex items-center gap-2">
                <div className="skeleton skeleton-pill w-28" />
                <div className="skeleton skeleton-pill w-24" />
                <div className="skeleton skeleton-pill w-28" />
              </div>
              {/* Track rows */}
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3.5 p-2.5 rounded-xl border border-border/20 bg-card/20"
                  >
                    <div className="skeleton size-10 rounded-lg shrink-0" />
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="skeleton skeleton-text w-2/5 sm:w-1/3" />
                      <div className="skeleton skeleton-text w-1/4 sm:w-1/5" />
                    </div>
                    <div className="skeleton skeleton-text w-24 hidden md:block" />
                    <div className="skeleton skeleton-text w-10 shrink-0" />
                    <div className="skeleton size-8 rounded-full shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {variant === "genre" && (
            <>
              {/* Mobile horizontal scroll strip */}
              <div
                className="flex gap-4 overflow-hidden lg:hidden"
                aria-hidden="true"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[240px] sm:w-[280px] shrink-0 space-y-2.5"
                  >
                    <div className="skeleton skeleton-cover w-full aspect-square rounded-2xl" />
                    <div className="skeleton skeleton-text w-2/3" />
                    <div className="skeleton skeleton-text w-1/2" />
                  </div>
                ))}
              </div>
              {/* Desktop 4-col grid */}
              <div
                className="hidden lg:grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 xl:gap-6"
                aria-hidden="true"
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="space-y-2.5">
                    <div className="skeleton skeleton-cover w-full aspect-square rounded-2xl" />
                    <div className="skeleton skeleton-text w-2/3" />
                    <div className="skeleton skeleton-text w-1/2" />
                  </div>
                ))}
              </div>
            </>
          )}

          {variant === "strip" && (
            <div className="flex gap-4 overflow-hidden" aria-hidden="true">
              <div className="skeleton h-72 w-64 shrink-0 rounded-3xl" />
              <div className="skeleton h-72 w-64 shrink-0 rounded-3xl" />
              <div className="skeleton h-72 w-72 shrink-0 rounded-3xl" />
              <div className="skeleton h-72 w-44 shrink-0 rounded-3xl" />
              <div className="skeleton h-72 w-64 shrink-0 rounded-3xl" />
            </div>
          )}

          {variant === "custom" && (
            <div
              className="skeleton rounded-2xl w-full"
              style={{ height: height ? `${height}px` : "220px" }}
              aria-hidden="true"
            />
          )}
        </div>
      </section>
    </>
  );
}

export interface HomeSectionProps {
  name?: string;
  variant?: SectionSkeletonVariant;
  cardCount?: number;
  height?: number;
  altBackground?: boolean;
  children: ReactNode;
}

/** Mỗi section tự bắt lỗi + loading: một section lỗi không làm hỏng cả trang chủ. */
export function HomeSection({
  name,
  variant = "card",
  cardCount = 6,
  height,
  altBackground = false,
  children,
}: HomeSectionProps) {
  return (
    <ErrorBoundary
      name={name}
      size="sm"
      fallback={({ error, reset }) => {
        const isChunk = isChunkLoadError(error);
        return (
          <section
            className={cn(
              "section-block relative overflow-hidden",
              altBackground ? "section-block--alt" : "section-block--base",
            )}
            role="region"
            aria-label={name ? `Lỗi tải ${name}` : "Lỗi tải nội dung"}
          >
            <div className="section-container py-6">
              <MusicResult
                variant="error"
                size="sm"
                title={
                  isChunk
                    ? "Ứng dụng vừa cập nhật"
                    : name
                      ? `Không thể hiển thị ${name}`
                      : "Đã có lỗi xảy ra"
                }
                description={
                  isChunk
                    ? "Trình duyệt đang tải bản cũ. Vui lòng làm mới trang để tiếp tục."
                    : "Phần này tạm thời gặp sự cố. Bạn có thể thử tải lại mà không ảnh hưởng các phần khác."
                }
                action={{
                  label: isChunk ? "Làm mới trang" : "Thử lại",
                  onClick: isChunk ? () => window.location.reload() : reset,
                  variant: "outline",
                }}
              />
            </div>
          </section>
        );
      }}
    >
      <Suspense
        fallback={
          <SectionSkeleton
            name={name}
            variant={variant}
            cardCount={cardCount}
            height={height}
            altBackground={altBackground}
          />
        }
      >
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

export function HomePage() {
  const { user } = useAppSelector((state) => state.auth); // Ensure we have user data before showing library

  const personal = user ? (
    <>
      <HomeSection name="Gần đây" variant="card">
        <RecentlyListenedTrack />
      </HomeSection>
      <HomeSection name="Nghe tiếp" variant="card">
        <ContinueShelf />
      </HomeSection>
      <HomeSection name="Thư viện" variant="card" altBackground>
        <LibrarySection />
      </HomeSection>
    </>
  ) : null;

  return (
    <>
      {user ? personal : <HeroSelector />}
      <HomeSection name="Đặc sắc" variant="strip">
        <HomeSignatureStrip />
      </HomeSection>
      {user ? <HeroSelector /> : null}
      <HomeSection name="Bài hát" variant="track" altBackground>
        <TrackSection />
      </HomeSection>

      <HomeSection name="Kho báu từ thư viện" variant="card">
        <HiddenGemsSection />
      </HomeSection>

      <HomeSection name="Bảng xếp hạng" variant="track" altBackground>
        <TopSevenSection />
      </HomeSection>

      <HomeSection name="Album nổi bật" variant="card">
        <FeaturedAlbums />
      </HomeSection>

      <HomeSection name="Playlist nổi bật" variant="card">
        <FeaturedPlaylists />
      </HomeSection>

      <HomeSection name="Mashup thịnh hành" variant="card">
        <MashupHomeSection />
      </HomeSection>

      <HomeSection name="Nghệ sĩ" variant="artist">
        <ArtistSpotlight />
      </HomeSection>

      <HomeSection name="Thể loại" variant="genre">
        <FeaturedGenres />
      </HomeSection>

      <HomeSection name="Bài hát tuyển chọn" variant="track" altBackground>
        <TopFeaturedTracks />
      </HomeSection>
    </>
  );
}

export default HomePage;
