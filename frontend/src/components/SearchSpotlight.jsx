import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Clock, Eye, Trash2, ArrowUpRight } from "lucide-react";
import AutocompleteInput from "./AutocompleteInput";
import PosterArtwork from "./PosterArtwork";
import ConfirmDialog from "./ConfirmDialog";
import { useMovieContext } from "../context/MovieContext";

export default function SearchSpotlight() {
  const {
    searchOpen,
    setSearchOpen,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    recentlyViewed,
    removeRecentlyViewed,
    clearRecentlyViewed,
  } = useMovieContext();
  const navigate = useNavigate();
  const [confirmClearViewed, setConfirmClearViewed] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, setSearchOpen]);

  if (!searchOpen) return null;

  const handleSelectMovie = (title) => {
    addRecentSearch(title);
    setSearchOpen(false);
    navigate(`/recommendations?title=${encodeURIComponent(title)}`);
  };

  const handleOpenDetail = (movie) => {
    setSearchOpen(false);
    navigate(`/movie/${encodeURIComponent(movie.title)}`, {
      state: { movie },
    });
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search CineMatch"
        onClick={() => setSearchOpen(false)}
        className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-20 backdrop-blur-xl sm:pt-24"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="animate-modal-in w-full max-w-2xl rounded-2xl border border-white/12 bg-[#14151a]/98 p-5 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.98)] sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8e94a4]">
              Search Catalog
            </span>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[#b4b9c4] transition hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <AutocompleteInput
            autoFocus
            onSelect={handleSelectMovie}
            placeholder="Search 45,000+ movies to explore recommendations..."
          />

          <div className="mt-6 space-y-6">
            {/* Recent Searches */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#8e94a4]">
                  <Clock className="h-3.5 w-3.5" />
                  Recent Searches
                </span>
                {recentSearches.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearRecentSearches();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8e94a4] transition hover:text-[#f4f5f7]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear All
                  </button>
                )}
              </div>

              {recentSearches.length === 0 ? (
                <p className="text-xs text-[#8e94a4]">
                  No recent searches saved.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((title) => (
                    <div
                      key={title}
                      className="group inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] py-1 pl-3 pr-1.5 text-xs text-[#e4e6eb] transition hover:border-white/25 hover:bg-white/[0.12]"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectMovie(title)}
                        className="font-medium hover:text-white"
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
                        className="flex h-5 w-5 items-center justify-center rounded-full text-[#8e94a4] transition hover:bg-white/15 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recently Viewed */}
            {recentlyViewed.length > 0 && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#8e94a4]">
                    <Eye className="h-3.5 w-3.5" />
                    Recently Viewed
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmClearViewed(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8e94a4] transition hover:text-[#f4f5f7]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear All
                  </button>
                </div>

                <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {recentlyViewed.slice(0, 6).map((movie) => (
                    <div
                      key={movie.title}
                      onClick={() => handleOpenDetail(movie)}
                      className="group flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] p-2 transition hover:border-white/20 hover:bg-white/[0.08]"
                    >
                      <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg bg-black">
                        <PosterArtwork
                          movie={movie}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#f4f5f7]">
                          {movie.title}
                        </p>
                        <p className="truncate text-[11px] text-[#8e94a4]">
                          {[
                            movie.release_year,
                            movie.imdb_rating || movie.vote_average
                              ? `★ ${movie.imdb_rating || movie.vote_average}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecentlyViewed(movie.title);
                        }}
                        aria-label={`Remove ${movie.title} from recently viewed`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8e94a4] transition hover:bg-white/15 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#8e94a4] transition group-hover:text-[#f4f5f7]" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearViewed}
        title="Clear viewing history?"
        description="This removes all recently viewed movies from your browsing history. Your saved Watchlist will not be affected."
        confirmLabel="Clear History"
        onConfirm={clearRecentlyViewed}
        onCancel={() => setConfirmClearViewed(false)}
      />
    </>
  );
}
