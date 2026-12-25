import { type AlbumFormValues } from "../schemas/album.schema";
import { IAlbum } from "../types";

export const ALBUM_DEFAULT_THEME_COLOR = "#7c3aed";

export const ALBUM_DEFAULT_VALUES: AlbumFormValues = {
  title: "",
  type: "album",
  description: "",
  releaseDate: new Date().toISOString().split("T")[0],
  isPublic: false,
  artist: "",
  tags: [],
  coverImage: undefined,
  themeColor: ALBUM_DEFAULT_THEME_COLOR,
};

export const mapEntityToForm = (album?: IAlbum | null): AlbumFormValues => {
  if (!album) return ALBUM_DEFAULT_VALUES;

  const artistId =
    typeof album.artist === "object" && album.artist !== null
      ? album.artist._id
      : album.artist || "";

  let formattedDate = new Date().toISOString().split("T")[0];
  if (album.releaseDate) {
    try {
      formattedDate = new Date(album.releaseDate).toISOString().split("T")[0];
    } catch {
      /* ignore */
    }
  }

  return {
    ...ALBUM_DEFAULT_VALUES,
    title: album.title,
    type: album.type || "album",
    description: album.description || "",
    releaseDate: formattedDate,
    isPublic: album.isPublic,
    artist: artistId,
    tags: Array.isArray(album.tags) ? album.tags : [],
    coverImage: album.coverImage || undefined,
    themeColor: album.themeColor || ALBUM_DEFAULT_THEME_COLOR,
  };
};
