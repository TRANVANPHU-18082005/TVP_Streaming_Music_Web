import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  AlbumSheet,
  PlaylistSheet,
  ArtistSheet,
  GenreSheet,
  TrackSheet,
  AddToPlaylistSheet,
  SleepTimerSheet,
} from "@/app/context/SheetContext";

import {
  ContextSheetContextValue,
  ContextSheetPayload,
  ContextSheetProviderProps,
} from "@/types/sheet.types";
import { IAlbumDetail } from "@/features/album";
import { IArtistDetail } from "@/features/artist";
import { IGenreDetail } from "@/features/genre";
import { ITrack } from "@/features/track";
import { IPlaylistDetail } from "@/features/playlist";

// ─────────────────────────────────────────────────────────────────────────────
// CONTEXT
// ─────────────────────────────────────────────────────────────────────────────

const ContextSheetContext = createContext<ContextSheetContextValue>({
  openAlbumSheet: () => {},
  openPlaylistSheet: () => {},
  openArtistSheet: () => {},
  openGenreSheet: () => {},
  openAddToPlaylistSheet: () => {},
  openTrackSheet: () => {},
  openSleepTimerSheet: () => {},
  closeContextSheet: () => {},
  hasActiveSheet: false,
});

export function useContextSheet() {
  return useContext(ContextSheetContext);
}

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER
// ─────────────────────────────────────────────────────────────────────────────

export function ContextSheetProvider({
  children,
  zIndexBase = 90,

  onPlaylistEdit,
  onPlaylistDelete,
}: ContextSheetProviderProps) {
  // use zIndexBase to avoid unused var lint; sheets themselves use their own zIndex values
  void zIndexBase;
  const [active, setActive] = useState<ContextSheetPayload>(null);
  // Keep entity alive during exit animation (220ms)
  const [frozen, setFrozen] = useState<ContextSheetPayload>(null);
  const user = useSelector((state: any) => state.auth.user);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const closeContextSheet = useCallback(() => {
    setActive(null);
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setFrozen(null), 400);
  }, []);

  // Cleanup timer on unmount
  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  const openAlbumSheet = useCallback((entity: IAlbumDetail) => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "album", entity });
    setActive({ type: "album", entity });
  }, []);

  const openAddToPlaylistSheet = useCallback(
    (
      sourceEntity?: IAlbumDetail | IArtistDetail | IGenreDetail,
      tracks?: ITrack[] | null,
    ) => {
      if (!user) {
        toast.error("Vui lòng đăng nhập");
        return;
      }
      clearTimeout(closeTimerRef.current);
      setFrozen({
        type: "addToPlaylist",
        sourceEntity,
        tracks: tracks ?? null,
      });
      setActive({
        type: "addToPlaylist",
        sourceEntity,
        tracks: tracks ?? null,
      });
    },
    [user],
  );

  const openPlaylistSheet = useCallback((entity: IPlaylistDetail) => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "playlist", entity });
    setActive({ type: "playlist", entity });
  }, []);

  const openTrackSheet = useCallback((track?: ITrack | null) => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "track", track: track ?? null } as ContextSheetPayload);
    setActive({ type: "track", track: track ?? null } as ContextSheetPayload);
  }, []);

  const openArtistSheet = useCallback((entity: IArtistDetail) => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "artist", entity });
    setActive({ type: "artist", entity });
  }, []);

  const openGenreSheet = useCallback((entity: IGenreDetail) => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "genre", entity });
    setActive({ type: "genre", entity });
  }, []);

  const openSleepTimerSheet = useCallback(() => {
    clearTimeout(closeTimerRef.current);
    setFrozen({ type: "sleepTimer" } as ContextSheetPayload);
    setActive({ type: "sleepTimer" } as ContextSheetPayload);
  }, []);

  // Resolve mỗi entity từ frozen (giữ data sống trong animation exit)
  const display = active ?? frozen;

  // Capture concrete entities so delayed callbacks don't read a null `active` later
  const albumEntity =
    display?.type === "album" ? (display.entity as IAlbumDetail) : undefined;
  const playlistEntity =
    display?.type === "playlist" ? display.entity : undefined;
  const artistEntity = display?.type === "artist" ? display.entity : undefined;
  const genreEntity = display?.type === "genre" ? display.entity : undefined;
  const addToPlaylistEntity =
    display?.type === "addToPlaylist" ? display : undefined;
  const trackEntity =
    display?.type === "track"
      ? (display as { type: "track"; track: ITrack | null })
      : undefined;

  return (
    <ContextSheetContext.Provider
      value={{
        openAlbumSheet,
        openPlaylistSheet,
        openArtistSheet,
        openGenreSheet,
        openTrackSheet,
        openAddToPlaylistSheet,
        openSleepTimerSheet,
        closeContextSheet,
        hasActiveSheet: Boolean(active),
      }}
    >
      {children}

      {/* ── Sheets rendered once, outside tree ── */}
      <AlbumSheet
        album={albumEntity}
        isOpen={active?.type === "album"}
        onClose={closeContextSheet}
        onOpenAddToPlaylistSheet={
          albumEntity
            ? (tracks) => openAddToPlaylistSheet(albumEntity, tracks)
            : undefined
        }
      />

      <PlaylistSheet
        playlist={playlistEntity}
        isOpen={active?.type === "playlist"}
        onClose={closeContextSheet}
        onEdit={onPlaylistEdit}
        onDelete={onPlaylistDelete}
      />

      <ArtistSheet
        artist={artistEntity}
        isOpen={active?.type === "artist"}
        onClose={closeContextSheet}
        onOpenAddToPlaylistSheet={
          artistEntity
            ? (tracks) => openAddToPlaylistSheet(artistEntity, tracks)
            : undefined
        }
      />

      <GenreSheet
        genre={genreEntity}
        isOpen={active?.type === "genre"}
        onClose={closeContextSheet}
        onOpenAddToPlaylistSheet={
          genreEntity
            ? (tracks) => openAddToPlaylistSheet(genreEntity, tracks)
            : undefined
        }
      />

      {/* Track Sheet (global) */}
      {trackEntity && (
        <TrackSheet
          track={trackEntity.track ?? null}
          isOpen={active?.type === "track"}
          onClose={closeContextSheet}
          onAddToPlaylist={(t: ITrack) => {
            // Close track sheet, then open AddToPlaylistSheet after exit animation
            closeContextSheet();
            setTimeout(() => openAddToPlaylistSheet(undefined, [t]), 220);
          }}
        />
      )}

      {/* Add to Playlist Sheet */}
      {addToPlaylistEntity && (
        <AddToPlaylistSheet
          tracks={addToPlaylistEntity.tracks ?? null}
          isOpen={active?.type === "addToPlaylist"}
          onClose={closeContextSheet}
        />
      )}

      {/* Sleep Timer Sheet */}
      <SleepTimerSheet
        isOpen={active?.type === "sleepTimer"}
        onClose={closeContextSheet}
      />
    </ContextSheetContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// USAGE HOOK — convenience shortcuts
// ─────────────────────────────────────────────────────────────────────────────
