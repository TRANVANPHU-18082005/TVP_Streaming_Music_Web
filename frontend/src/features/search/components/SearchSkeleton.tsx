export const SearchSkeleton = () => {
  return (
    <div className="space-y-10 mt-2 w-full" aria-busy="true" aria-label="Đang tải kết quả tìm kiếm">
      {/* Top Result + Songs list (matches SearchResults grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr] gap-6 lg:gap-8">
        <div className="space-y-3">
          <div className="skeleton h-4 w-36 rounded-md" />
          <div className="h-[228px] w-full bg-card border border-border/60 rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="skeleton size-24 sm:size-28 rounded-2xl shrink-0" />
              <div className="skeleton h-6 w-16 rounded-full" />
            </div>
            <div className="space-y-2">
              <div className="skeleton h-7 w-3/4 rounded-md" />
              <div className="skeleton h-4 w-1/2 rounded-md" />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="skeleton h-4 w-28 rounded-md" />
          <div className="flex flex-col gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
              >
                <div className="skeleton size-5 rounded shrink-0" />
                <div className="skeleton size-11 rounded-lg shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-2/3 rounded" />
                  <div className="skeleton h-3 w-1/3 rounded" />
                </div>
                <div className="hidden sm:block skeleton h-3.5 w-10 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Artists + Albums grids */}
      {[
        { round: true, count: 6 },
        { round: false, count: 5 },
      ].map((section, idx) => (
        <div key={idx} className="space-y-4">
          <div className="skeleton h-4 w-32 rounded-md" />
          <div
            className={
              section.round
                ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
                : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5"
            }
          >
            {Array.from({ length: section.count }).map((_, item) => (
              <div
                key={item}
                className="p-3.5 rounded-2xl bg-card/60 border border-border/50 space-y-3"
              >
                <div
                  className={
                    section.round
                      ? "skeleton w-full aspect-square rounded-full"
                      : "skeleton w-full aspect-square rounded-xl"
                  }
                />
                <div className="space-y-1.5">
                  <div className="skeleton h-3.5 w-3/4 rounded" />
                  <div className="skeleton h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
export default SearchSkeleton;
