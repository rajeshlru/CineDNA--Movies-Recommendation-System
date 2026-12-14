import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";

export default function HorizontalShelf({
  title,
  subtitle = null,
  movies = [],
  seedMovie = null,
  showTrailerAction = false,
  onRemoveItem = null,
  onClearAll = null,
  actionSlot = null,
  headerBottomSlot = null,
  emptyState = null,
  variant = "default", // "default" | "ranked" | "spotlight"
}) {
  const scrollRef = useRef(null);

  const scrollByAmount = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  const isSpotlight = variant === "spotlight";
  const isRanked = variant === "ranked";

  return (
    <section className="group/shelf relative w-full overflow-x-clip">
      <div
        className={
          isSpotlight
            ? "relative overflow-x-clip rounded-3xl border border-white/10 bg-gradient-to-br from-[#131c36]/80 via-[#0e1324]/75 to-[#090b12]/90 py-7 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] backdrop-blur-xl"
            : "space-y-4"
        }
      >
        {isSpotlight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 h-64 w-96 rounded-full bg-sky-500/15 blur-[90px]"
          />
        )}

        {/* Section Header */}
        <div
          className={`flex flex-wrap items-end justify-between gap-4 ${
            isSpotlight ? "px-5 sm:px-7" : ""
          }`}
        >
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#f4f5f7] sm:text-2xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[#9ca3af] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actionSlot}
            {movies.length > 0 && onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:bg-white/15 hover:text-white"
              >
                Clear All
              </button>
            )}
            {movies.length > 0 && (
              <div className="hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollByAmount(-1)}
                  aria-label={`Scroll ${title} left`}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[#e4e6eb] backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByAmount(1)}
                  aria-label={`Scroll ${title} right`}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[#e4e6eb] backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Sub-header Slot */}
        {headerBottomSlot && (
          <div className={isSpotlight ? "mt-3 px-5 sm:px-7" : ""}>
            {headerBottomSlot}
          </div>
        )}

        {/* Fixed-Height Horizontal Cards Rail */}
        {movies.length === 0 ? (
          emptyState ? (
            <div className={isSpotlight ? "mt-5 px-5 sm:px-7" : ""}>
              {emptyState}
            </div>
          ) : null
        ) : (
          <div
            className={`relative overflow-x-clip py-3 ${isSpotlight ? "mt-3 px-5 sm:px-7" : ""}`}
          >
            <div
              ref={scrollRef}
              className={`no-scrollbar flex items-center overflow-x-auto overflow-y-hidden scroll-smooth py-3 ${
                isRanked ? "gap-5 pl-3 sm:gap-6 sm:pl-4" : "gap-4 sm:gap-5"
              }`}
            >
              {movies.map((movie, idx) => (
                <div
                  key={`${movie.index ?? "m"}-${movie.title}-${idx}`}
                  className={`relative h-[340px] shrink-0 sm:h-[385px] lg:h-[420px] ${
                    isRanked
                      ? "w-[162px] sm:w-[194px] lg:w-[216px]"
                      : "w-[166px] sm:w-[198px] lg:w-[224px]"
                  }`}
                >
                  {/* Compact Sleek Rank Number */}
                  {isRanked && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-3 bottom-12 z-20 select-none font-display text-[50px] font-black leading-none tracking-tighter text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)] sm:-left-3.5 sm:bottom-14 sm:text-[62px]"
                      style={{
                        WebkitTextStroke: "1.5px rgba(255,255,255,0.28)",
                      }}
                    >
                      {idx + 1}
                    </span>
                  )}

                  <MovieCard
                    movie={movie}
                    seedMovie={seedMovie}
                    index={idx}
                    showTrailerAction={showTrailerAction}
                    onRemove={onRemoveItem}
                    removeLabel={
                      onRemoveItem ? `Remove ${movie.title}` : undefined
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
