export const LiveBadge = () => (
  <div className="flex items-center gap-2 rounded-full border border-success/25 bg-success/10 px-2.5 py-1">
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
    </span>
    <span className="text-[10px] font-bold uppercase tracking-wider text-success">
      Trực tiếp
    </span>
  </div>
);
