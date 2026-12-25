import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Globe,
  Link as LinkIcon,
  ListMusic,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SectionAmbient from "@/components/SectionAmbient";
import { cn } from "@/lib/utils";
import { CLIENT_PATHS } from "@/config/paths";
import { useImportPlaylist } from "@/features/playlist";
import type { PlaylistImportResult } from "@/features/playlist";

const MAX_LINES = 200;
const MAX_BYTES = 50_000;

const SAMPLE_LIST = [
  "Sơn Tùng M-TP - Nơi này có anh",
  "Sơn Tùng M-TP - Lạc trôi",
  "Chúng ta của hiện tại",
  "Đen - Mang tiền về cho mẹ",
].join("\n");

type Visibility = "private" | "public" | "unlisted";

const VISIBILITY_PILLS: {
  value: Visibility;
  label: string;
  icon: React.ElementType;
}[] = [
  { value: "private", label: "Riêng tư", icon: Lock },
  { value: "public", label: "Công khai", icon: Globe },
  { value: "unlisted", label: "Bảo mật link", icon: LinkIcon },
];

type ImportView = {
  playlist: PlaylistImportResult["playlist"] | null;
  matched: PlaylistImportResult["matched"];
  missed: { line: string }[];
};

const readLines = (value: string) =>
  value
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 2);

const ImportPlaylistPage = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const importPlaylist = useImportPlaylist();
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [text, setText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<ImportView | null>(null);

  const lines = useMemo(() => readLines(text), [text]);
  const tooMany = lines.length > MAX_LINES;
  const pending = importPlaylist.isPending;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error("Tệp vượt quá 50KB.");
      return;
    }
    const content = await file.text();
    setText(content);
    setResult(null);
    setTitle((current) => {
      if (current.trim()) return current;
      const fromName = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim();
      return fromName.slice(0, 100);
    });
  };

  const submit = () => {
    if (!lines.length || tooMany || pending) return;
    setResult(null);
    importPlaylist.mutate(
      {
        text,
        title: title.trim() || undefined,
        visibility,
      },
      {
        onSuccess: (response) => setResult(response.data),
        onError: (error: unknown) => {
          const missed = (
            error as {
              response?: { data?: { data?: { missed?: { line: string }[] } } };
            }
          ).response?.data?.data?.missed;
          if (Array.isArray(missed) && missed.length > 0) {
            setResult({ playlist: null, matched: [], missed });
          }
        },
      },
    );
  };

  return (
    <div className="relative min-h-screen pb-28">
      <SectionAmbient />
      <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 text-primary">
            <ListMusic className="size-4" aria-hidden="true" />
          </div>
          <span className="text-overline text-primary">Danh sách phát</span>
        </div>
        <h1 className="font-display text-display-xl text-foreground mb-2">
          Tạo playlist từ danh sách
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Mỗi dòng là một tên bài hát. Có thể dán văn bản hoặc kéo thả tệp{" "}
          <code className="font-mono text-foreground">.txt</code> /{" "}
          <code className="font-mono text-foreground">.csv</code>. Định dạng{" "}
          <span className="font-semibold text-foreground">
            &quot;Nghệ sĩ - Tên bài&quot;
          </span>{" "}
          giúp hệ thống khớp chính xác hơn.
        </p>
      </header>

      <main className="section-container grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Form Card */}
        <section className="space-y-5 rounded-2xl border border-border/60 bg-card shadow-raised p-5 sm:p-6">
          <div className="space-y-2">
            <Label
              htmlFor="import-title"
              className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              Tên playlist
            </Label>
            <Input
              id="import-title"
              value={title}
              maxLength={100}
              placeholder="Để trống nếu muốn đặt tên tự động…"
              onChange={(event) => setTitle(event.target.value)}
              className="h-11 rounded-xl bg-surface-1/60 border-border/70 font-semibold"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Chế độ hiển thị
            </Label>
            <div
              role="group"
              aria-label="Chọn chế độ hiển thị"
              className="grid grid-cols-3 gap-2"
            >
              {VISIBILITY_PILLS.map((opt) => {
                const Icon = opt.icon;
                const active = visibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setVisibility(opt.value)}
                    className={cn(
                      "h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all",
                      active
                        ? "bg-primary text-primary-foreground border-primary shadow-brand"
                        : "bg-surface-1/60 text-muted-foreground border-border/70 hover:bg-surface-2 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label
                htmlFor="import-text"
                className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                Danh sách bài hát
              </Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setText(SAMPLE_LIST);
                    setResult(null);
                  }}
                  className="h-8 px-2.5 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg"
                >
                  <Sparkles className="size-3.5 mr-1" aria-hidden="true" />
                  Điền mẫu nhanh
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  className="h-8 px-3 text-xs font-semibold rounded-lg border-border/60"
                >
                  <FileUp className="size-3.5 mr-1.5" aria-hidden="true" />
                  Tải tệp .txt
                </Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,text/plain,.csv,text/csv"
                className="hidden"
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void onFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "rounded-xl transition-all",
                isDragging && "ring-2 ring-primary ring-offset-2 ring-offset-card",
              )}
            >
              <Textarea
                id="import-text"
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setResult(null);
                }}
                placeholder={
                  "Nơi này có anh\nSơn Tùng M-TP - Lạc trôi\n1. Chúng ta của hiện tại\n(Hoặc kéo thả tệp .txt/.csv vào đây)"
                }
                className="min-h-64 font-mono text-sm rounded-xl bg-surface-1/60 border-border/70 focus-visible:ring-primary/30"
              />
            </div>

            <p
              className={cn(
                "text-xs font-medium",
                tooMany ? "text-destructive font-semibold" : "text-muted-foreground",
              )}
            >
              <span className="font-mono tabular-nums font-bold text-foreground">
                {lines.length}
              </span>{" "}
              dòng
              {tooMany
                ? ` — tối đa ${MAX_LINES} dòng mỗi lần.`
                : " · Bài trùng tên chỉ được thêm một lần."}
            </p>
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto rounded-xl font-bold shadow-brand px-7"
            disabled={lines.length === 0 || tooMany || pending}
            onClick={submit}
          >
            {pending && (
              <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />
            )}
            {pending ? "Đang tìm bài hát…" : "Tạo playlist"}
          </Button>
        </section>

        {/* Preview & Report */}
        <section className="space-y-4 rounded-2xl border border-border/60 bg-card shadow-raised p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/60">
            <h2 className="font-display font-bold text-base text-foreground">
              Xem trước & Kết quả
            </h2>
            {lines.length > 0 && (
              <Badge
                variant="secondary"
                className="font-mono tabular-nums text-[11px] bg-primary/10 text-primary border border-primary/20"
              >
                {lines.length} dòng
              </Badge>
            )}
          </div>

          {lines.length === 0 ? (
            <div className="py-12 text-center rounded-xl bg-surface-1/60 border border-dashed border-border/60 px-4">
              <FileUp
                className="size-8 text-muted-foreground/35 mx-auto mb-2.5"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-foreground">
                Chưa có dữ liệu xem trước
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Dán danh sách, bấm <strong>Điền mẫu nhanh</strong> hoặc kéo thả
                tệp văn bản để bắt đầu.
              </p>
            </div>
          ) : (
            <ol className="max-h-72 space-y-1.5 overflow-auto custom-scrollbar pr-1">
              {lines.slice(0, 12).map((line, index) => (
                <li
                  key={`${line}-${index}`}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-1/70 border border-border/50 text-xs text-foreground"
                >
                  <span className="font-mono tabular-nums text-muted-foreground font-bold w-5 shrink-0">
                    {index + 1}.
                  </span>
                  <span className="truncate">{line}</span>
                </li>
              ))}
              {lines.length > 12 && (
                <li className="text-xs text-muted-foreground text-center py-1 font-medium">
                  và {lines.length - 12} dòng khác…
                </li>
              )}
            </ol>
          )}

          {result && <ImportReport result={result} />}
        </section>
      </main>
    </div>
  );
};

const ImportReport = ({ result }: { result: ImportView }) => (
  <div className="space-y-4 border-t border-border/60 pt-4">
    {result.playlist ? (
      <div className="p-4 rounded-xl bg-success/10 border border-success/25 space-y-3">
        <div className="flex items-center gap-2 text-success font-bold text-sm">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          Đã tạo &quot;{result.playlist.title}&quot; ({result.matched.length} bài)
        </div>
        <Button asChild size="sm" className="rounded-lg font-bold shadow-raised">
          <Link to={CLIENT_PATHS.PLAYLIST_DETAIL(result.playlist._id)}>
            Mở playlist ngay
          </Link>
        </Button>
      </div>
    ) : (
      <div className="p-4 rounded-xl bg-warning/10 border border-warning/25 flex items-center gap-2 text-warning text-sm font-semibold">
        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
        Không tìm thấy bài hát nào khớp trong kho nhạc.
      </div>
    )}

    <div className="flex flex-wrap gap-2">
      <Badge
        variant="outline"
        className="bg-success/12 text-success border-success/25 font-mono tabular-nums font-bold"
      >
        Đã khớp: {result.matched.length}
      </Badge>
      <Badge
        variant="outline"
        className="bg-warning/12 text-warning border-warning/25 font-mono tabular-nums font-bold"
      >
        Chưa tìm thấy: {result.missed.length}
      </Badge>
    </div>

    {result.matched.length > 0 && (
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Đã thêm vào playlist
        </h3>
        <ul className="max-h-56 space-y-1.5 overflow-auto custom-scrollbar pr-1">
          {result.matched.map((item) => (
            <li
              key={item.trackId}
              className="px-3 py-2 rounded-xl bg-surface-1/70 border border-border/50 text-xs"
            >
              <span className="font-bold text-foreground">{item.title}</span>
              {item.artistName && (
                <span className="text-muted-foreground">
                  {" "}
                  · {item.artistName}
                </span>
              )}
              <span className="block truncate text-[11px] text-muted-foreground mt-0.5">
                {item.line}
              </span>
            </li>
          ))}
        </ul>
      </div>
    )}

    {result.missed.length > 0 && (
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Không tìm thấy
        </h3>
        <ul className="max-h-40 space-y-1 overflow-auto custom-scrollbar pr-1 text-xs text-muted-foreground">
          {result.missed.map((item, index) => (
            <li
              key={`${item.line}-${index}`}
              className="px-3 py-1.5 rounded-lg bg-warning/8 border border-warning/20"
            >
              {item.line}
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

export default ImportPlaylistPage;
