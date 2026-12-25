const ArtistGridSkeleton = ({ count = 10 }: { count?: number }) => (
  <div
    className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6"
    role="status"
    aria-busy="true"
    aria-label="Đang tải danh sách nghệ sĩ"
  >
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="bg-card border border-border/60 rounded-2xl overflow-hidden flex flex-col shadow-raised"
      >
        <div className="skeleton h-28 w-full rounded-none" />
        <div className="flex flex-col items-center px-4 pb-5 -mt-9">
          <div className="skeleton size-18 rounded-full border-4 border-card" />
          <div className="skeleton h-4 w-28 rounded-full mt-3" />
          <div className="skeleton h-3 w-20 rounded-full mt-2" />
          <div className="grid grid-cols-2 gap-3 w-full mt-4 pt-3 border-t border-border/50">
            <div className="skeleton h-8 rounded-lg" />
            <div className="skeleton h-8 rounded-lg" />
          </div>
        </div>
      </div>
    ))}
    <span className="sr-only">Đang tải danh sách nghệ sĩ…</span>
  </div>
);

export default ArtistGridSkeleton;
