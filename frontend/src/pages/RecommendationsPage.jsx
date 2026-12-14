import { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Clock,
  Film,
  X,
  Trash2,
  Star,
  Bookmark,
  BookmarkCheck,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import AutocompleteInput from "../components/AutocompleteInput";
import FilterBar from "../components/FilterBar";
import MovieCard from "../components/MovieCard";
import PosterArtwork from "../components/PosterArtwork";
import SkeletonGrid from "../components/SkeletonGrid";
import ConfirmDialog from "../components/ConfirmDialog";
import { getRecommendations } from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

const numRating = (m) => parseFloat(m.imdb_rating || m.vote_average) || 0;
const numYear = (m) => parseInt(String(m.release_year || "").slice(0, 4), 10) || 0;

export default function RecommendationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    isSaved,
    toggleWatchlist,
    activeSeedMovie,
    setActiveSeedMovie,
  } = useMovieContext();

  const activeTitle =
    searchParams.get("title") || activeSeedMovie?.title || "Avatar";

  const [seedMovie, setSeedMovie] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rankingMode, setRankingMode] = useState("pure_similarity");
  const [minRating, setMinRating] = useState(0);
  const [topN, setTopN] = useState(12);
  const [genreFilter, setGenreFilter] = useState("");
  const [sortBy, setSortBy] = useState("engine");
  const [yearFilter, setYearFilter] = useState("all");
  const [confirmClearRecent, setConfirmClearRecent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setLoading(true);
        setError("");
      }
    });

    getRecommendations({
      title: activeTitle,
      top_n: Number(topN),
      ranking_mode: rankingMode,
      min_rating: Number(minRating),
      genre_filter: genreFilter || null,
    })
      .then((res) => {
        if (cancelled) return;
        setSeedMovie(res.seed_movie);
        setActiveSeedMovie(res.seed_movie);
        setRecommendations(res.recommendations || []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.detail || "Could not load recommendations.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTitle, topN, rankingMode, minRating, genreFilter, setActiveSeedMovie]);

  const handleSelectTitle = (title) => {
    addRecentSearch(title);
    setSearchParams({ title });
  };

  const handleClearFilters = () => {
    setRankingMode("pure_similarity");
    setMinRating(0);
    setGenreFilter("");
    setSortBy("engine");
    setYearFilter("all");
    setTopN(12);
  };

  const visibleRecommendations = useMemo(() => {
    let list = [...recommendations];

    if (yearFilter !== "all") {
      list = list.filter((m) => {
        const y = numYear(m);
        if (!y) return false;
        if (yearFilter === "2020+") return y >= 2020;
        if (yearFilter === "2010s") return y >= 2010 && y <= 2019;
        if (yearFilter === "2000s") return y >= 2000 && y <= 2009;
        if (yearFilter === "classic") return y < 2000;
        return true;
      });
    }

    if (sortBy === "similarity") {
      list.sort(
        (a, b) => (b.similarity_score || 0) - (a.similarity_score || 0),
      );
    } else if (sortBy === "rating") {
      list.sort((a, b) => numRating(b) - numRating(a));
    } else if (sortBy === "year") {
      list.sort((a, b) => numYear(b) - numYear(a));
    } else if (sortBy === "title") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [recommendations, sortBy, yearFilter]);

  const seedSaved = seedMovie ? isSaved(seedMovie.title) : false;

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-5 pt-20 pb-24 sm:px-10 md:pt-10 lg:px-12">
      {/* Page Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Search &amp; Discovery Engine</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#f4f5f7] sm:text-4xl lg:text-5xl">
          Recommendations
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#b4b9c4]">
          Search any movie across the catalog to compute live TF-IDF cosine
          similarity matches, filter by genre or rating, and compare candidates.
        </p>
      </div>

      {/* Search Bar & Recent Search History */}
      <div className="space-y-3">
        <AutocompleteInput
          onSelect={handleSelectTitle}
          placeholder="Search 45,000+ movies (e.g., Avatar, Inception, The Dark Knight)... Press '/'"
        />

        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8e94a4]">
            <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto pb-1">
              <span className="flex shrink-0 items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Recent Searches
              </span>
              {recentSearches.map((title) => {
                const active =
                  title.toLowerCase() === activeTitle.toLowerCase();
                return (
                  <div
                    key={title}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border py-1 pl-3 pr-1.5 transition ${
                      active
                        ? "border-[#3b82f6] bg-[#2563eb] font-semibold text-white"
                        : "border-white/10 bg-[#14151a] text-[#b4b9c4] hover:border-white/25 hover:text-[#f4f5f7]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTitle(title)}
                      className="font-medium"
                    >
                      {title}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRecentSearch(title);
                      }}
                      aria-label={`Remove ${title} from recent searches`}
                      className={`flex h-4 w-4 items-center justify-center rounded-full transition ${
                        active
                          ? "text-white/80 hover:bg-black/20 hover:text-white"
                          : "text-[#8e94a4] hover:bg-white/15 hover:text-white"
                      }`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setConfirmClearRecent(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#8e94a4] transition hover:bg-white/10 hover:text-[#f4f5f7]"
            >
              <Trash2 className="h-3 w-3" />
              Clear Recent
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="animate-fade-up rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Selected Seed Movie Banner */}
      {seedMovie && (
        <section className="animate-fade-up flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#14151a] p-5 sm:flex-row sm:items-center sm:p-6">
          <div
            onClick={() =>
              navigate(`/movie/${encodeURIComponent(seedMovie.title)}`, {
                state: { movie: seedMovie, seedMovie },
              })
            }
            className="aspect-[2/3] w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-black sm:w-32"
          >
            <PosterArtwork
              movie={seedMovie}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#2563eb]/20 px-2.5 py-0.5 font-semibold text-[#93c5fd]">
                Selected Seed Film
              </span>
              {seedMovie.release_year && (
                <span className="text-[#8e94a4]">{seedMovie.release_year}</span>
              )}
              {seedMovie.runtime && (
                <span className="text-[#8e94a4]">· {seedMovie.runtime}</span>
              )}
              {(seedMovie.imdb_rating || seedMovie.vote_average) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 font-semibold text-[#e4e6eb]">
                  <Star className="h-3 w-3 fill-[#e4e6eb]" />
                  {seedMovie.imdb_rating || seedMovie.vote_average}
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl font-bold text-[#f4f5f7]">
              {seedMovie.title}
            </h2>

            {seedMovie.genres?.length > 0 && (
              <p className="text-xs font-medium text-[#8e94a4]">
                {seedMovie.genres.join(" · ")}
              </p>
            )}

            <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-[#b4b9c4] sm:text-sm">
              {seedMovie.overview || "No overview available."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            <button
              type="button"
              onClick={() =>
                navigate(`/movie/${encodeURIComponent(seedMovie.title)}`, {
                  state: { movie: seedMovie, seedMovie },
                })
              }
              className="btn-cinema-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
            >
              Open Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleWatchlist(seedMovie)}
              className="btn-cinema-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
            >
              {seedSaved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  Watchlist
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Filter & Sorting Controls */}
      <FilterBar
        rankingMode={rankingMode}
        setRankingMode={setRankingMode}
        minRating={minRating}
        setMinRating={setMinRating}
        topN={topN}
        setTopN={setTopN}
        genreFilter={genreFilter}
        setGenreFilter={setGenreFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        yearFilter={yearFilter}
        setYearFilter={setYearFilter}
        onClearFilters={handleClearFilters}
        loading={loading}
      />

      {/* Recommended Results Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#e4e6eb] sm:text-2xl">
              Similar to “{seedMovie?.title || activeTitle}”
            </h2>
            <p className="mt-0.5 text-xs text-[#8e94a4]">
              Ranked by TF-IDF cosine vector alignment
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-[#14151a] px-3.5 py-1 text-xs font-medium text-[#b4b9c4]">
            Showing {visibleRecommendations.length} of Top {topN}
          </span>
        </div>

        {loading ? (
          <SkeletonGrid count={topN} />
        ) : visibleRecommendations.length === 0 ? (
          <div className="cinema-surface animate-fade-up flex flex-col items-center gap-3 rounded-2xl py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[#e4e6eb]">
              <Film className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#f4f5f7]">
              No matches with these filters
            </p>
            <p className="max-w-sm text-xs text-[#8e94a4]">
              Try lowering the minimum rating, clearing the release era, or
              switching genre to “All”.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-cinema-secondary mt-1 rounded-full px-4 py-2 text-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            key={`${rankingMode}-${genreFilter}-${minRating}-${topN}-${activeTitle}-${sortBy}-${yearFilter}`}
            className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6"
          >
            {visibleRecommendations.map((movie, idx) => (
              <MovieCard
                key={`${movie.index}-${movie.title}-${topN}`}
                movie={movie}
                seedMovie={seedMovie}
                index={idx}
                showTrailerAction
              />
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmClearRecent}
        title="Clear recent searches?"
        description="This clears your recent search queries. Your Watchlist and viewing history remain unchanged."
        confirmLabel="Clear Searches"
        onConfirm={clearRecentSearches}
        onCancel={() => setConfirmClearRecent(false)}
      />
    </div>
  );
}
