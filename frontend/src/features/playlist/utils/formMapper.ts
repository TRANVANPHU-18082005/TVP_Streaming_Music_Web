import { PlaylistEditFormValues } from "../schemas/playlist.schema";
import { IPlaylist } from "../types";

export const PLAYLIST_DEFAULT_THEME_COLOR = "#7c3aed";

export const PLAYLIST_DEFAULT_VALUES: PlaylistEditFormValues = {
  title: "",
  description: "",
  visibility: "public",
  type: "playlist",
  themeColor: PLAYLIST_DEFAULT_THEME_COLOR,
  isSystem: false,
  tags: [],
  collaborators: [],
  coverImage: undefined,
  publishAt: undefined,
  userId: undefined,
};

export const mapEntityToForm = (
  playlist?: IPlaylist | null,
): PlaylistEditFormValues => {
  if (!playlist) return PLAYLIST_DEFAULT_VALUES;

  const parsePublishAt = (iso?: string | Date | null): string | undefined => {
    if (!iso) return undefined;
    const date = typeof iso === "string" ? new Date(iso) : iso;
    if (Number.isNaN(date.getTime())) return undefined;
    const tzOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
  };

  return {
    title: playlist.title,
    description: playlist.description || "",
    visibility: playlist.visibility || "public",
    type: playlist.type || "playlist",
    themeColor: playlist.themeColor || PLAYLIST_DEFAULT_THEME_COLOR,
    isSystem: playlist.isSystem || false,
    coverImage: playlist.coverImage || undefined,
    tags: playlist.tags || [],
    collaborators:
      playlist.collaborators?.map((u: any) =>
        typeof u === "object" ? u._id : u,
      ) || [],
    publishAt: parsePublishAt((playlist as any).publishAt),
    userId:
      playlist.user &&
      (typeof playlist.user === "string"
        ? playlist.user
        : (playlist.user as any)?._id),
  };
};
