import { SlidersHorizontal, RotateCcw } from "lucide-react";
import SelectDropdown from "./SelectDropdown";

const GENRES = [
  "All",
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Romance",
  "Science",
  "Thriller",
];

const RANKING_OPTIONS = [
  { value: "pure_similarity", label: "Pure Cosine" },
  { value: "weighted_rating", label: "Rating Boost" },
  { value: "popularity_boost", label: "Popularity Boost" },
];

const RATING_OPTIONS = [
  { value: 0, label: "Any Rating" },
  { value: 5, label: "5.0+" },
  { value: 6, label: "6.0+" },
  { value: 7, label: "7.0+" },
  { value: 7.5, label: "7.5+" },
  { value: 8, label: "8.0+" },
];

const YEAR_OPTIONS = [
  { value: "all", label: "All Years" },
  { value: "2020+", label: "2020 & Newer" },
  { value: "2010s", label: "2010 – 2019" },
  { value: "2000s", label: "2000 – 2009" },
  { value: "classic", label: "Before 2000" },
];

const SORT_OPTIONS = [
  { value: "engine", label: "Engine Rank" },
  { value: "similarity", label: "Highest Match %" },
  { value: "rating", label: "Highest Rated" },
  { value: "year", label: "Newest Release" },
  { value: "title", label: "Title A–Z" },
];

const COUNT_OPTIONS = [
  { value: 8, label: "8 Movies" },
  { value: 12, label: "12 Movies" },
  { value: 16, label: "16 Movies" },
  { value: 20, label: "20 Movies" },
];

export default function FilterBar({
  rankingMode,
  setRankingMode,
  minRating,
  setMinRating,
  topN,
  setTopN,
  genreFilter,
  setGenreFilter,
  sortBy = "engine",
  setSortBy = null,
  yearFilter = "all",
  setYearFilter = null,
  onClearFilters = null,
  loading = false,
}) {
  const hasActiveFilters =
    rankingMode !== "pure_similarity" ||
    Number(minRating) > 0 ||
    genreFilter !== "" ||
    sortBy !== "engine" ||
    yearFilter !== "all";

  return (
    <div className="relative z-20 space-y-4 rounded-2xl border border-white/[0.08] bg-[#14151a] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#e4e6eb]">
          <SlidersHorizontal className="h-4 w-4 text-[#60a5fa]" />
          <span>Recommendation Controls</span>
          {loading && (
            <span className="animate-pulse rounded-full border border-[#3b82f6]/30 bg-[#2563eb]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#93c5fd]">
              Updating...
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop segmented ranking mode */}
          <div className="hidden items-center rounded-xl border border-white/10 bg-[#0d0e12] p-1 text-xs lg:flex">
            {RANKING_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRankingMode(opt.value)}
                className={`rounded-lg px-3.5 py-1.5 font-medium transition ${
                  rankingMode === opt.value
                    ? "bg-[#2563eb] font-semibold text-white"
                    : "text-[#8e94a4] hover:text-[#f4f5f7]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Compact ranking dropdown for tablet/mobile */}
          <div className="lg:hidden">
            <SelectDropdown
              label="Mode"
              value={rankingMode}
              options={RANKING_OPTIONS}
              onChange={setRankingMode}
            />
          </div>

          {setYearFilter && (
            <SelectDropdown
              label="Year"
              value={yearFilter}
              options={YEAR_OPTIONS}
              onChange={setYearFilter}
              align="right"
            />
          )}

          <SelectDropdown
            label="Rating"
            value={Number(minRating)}
            options={RATING_OPTIONS}
            onChange={(val) => setMinRating(Number(val) || 0)}
            align="right"
          />

          {setSortBy && (
            <SelectDropdown
              label="Sort"
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
              align="right"
            />
          )}

          <SelectDropdown
            label="Show"
            value={Number(topN)}
            options={COUNT_OPTIONS}
            onChange={(val) => setTopN(parseInt(val, 10))}
            align="right"
          />

          {onClearFilters && hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-medium text-[#b4b9c4] transition hover:bg-white/12 hover:text-[#f4f5f7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Genre Pills */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
        {GENRES.map((g) => {
          const value = g === "All" ? "" : g;
          const active = genreFilter === value;
          return (
            <button
              key={g}
              type="button"
              onClick={() => setGenreFilter(value)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-[#3b82f6] bg-[#2563eb] font-semibold text-white"
                  : "border-white/10 bg-white/[0.04] text-[#b4b9c4] hover:border-white/25 hover:bg-white/[0.08] hover:text-[#f4f5f7]"
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>
    </div>
  );
}
