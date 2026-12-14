import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, Link, Navigate } from "react-router-dom";
import {
  Bookmark,
  History,
  ArrowRight,
  Sparkles,
  Pause,
  Play,
  Loader2,
} from "lucide-react";
import HeroBanner, { DEFAULT_FEATURED_MOVIES } from "../components/HeroBanner";
import HorizontalShelf from "../components/HorizontalShelf";
import ConfirmDialog from "../components/ConfirmDialog";
import { getRecommendations, fetchFeatured } from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

/* Keeps shelf cards aligned on a fixed row height with zero vertical jump */
const SHELF_POPUP_SAFE_CLASS =
  "[&_.mc-popup-card]:!h-[380px] sm:[&_.mc-popup-card]:!h-[410px] [&_.mc-popup-card:hover]:!translate-y-0 [&_.mc-popup-card:focus-within]:!translate-y-0";

/* Reduces oversized rank numbers (1, 2, 3, 4...) inside Top 10 Ranked Matches */
const RANK_NUMBER_SMALLER_CLASS =
  "[&_[class*='text-5xl']]:!text-3xl [&_[class*='text-6xl']]:!text-4xl [&_[class*='text-7xl']]:!text-4xl [&_[class*='text-8xl']]:!text-5xl [&_[class*='text-9xl']]:!text-5xl sm:[&_[class*='text-7xl']]:!text-5xl sm:[&_[class*='text-8xl']]:!text-5xl sm:[&_[class*='text-9xl']]:!text-6xl";

export default function DiscoverPage() {
  const [searchParams] = useSearchParams();
  const urlTitle = searchParams.get("title");
  const navigate = useNavigate();

  const {
    recentlyViewed,
    removeRecentlyViewed,
    clearRecentlyViewed,
    watchlist,
    isSaved,
    toggleWatchlist,
    activeSeedMovie,
    setActiveSeedMovie,
    openTrailer,
  } = useMovieContext();

  const [seedMovie, setSeedMovie] = useState(null);
  const [topMatches, setTopMatches] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const [autoSyncWithHero, setAutoSyncWithHero] = useState(true);
  const [forcedBannerTitle, setForcedBannerTitle] = useState(null);

  const recCacheRef = useRef({});
  const pillBarRef = useRef(null);
  const pillRefs = useRef({});

  const seedTitle = activeSeedMovie?.title || "Avatar";

  useEffect(() => {
    if (urlTitle) return;
    let cancelled = false;

    const cached = recCacheRef.current[seedTitle.toLowerCase()];
    if (cached) {
      setSeedMovie(cached.seed_movie);
      setTopMatches(cached.recommendations || []);
      setLoading(false);
      setMatchesLoading(false);
    } else {
      setMatchesLoading(true);
    }

    Promise.all([
      featured.length > 0
        ? Promise.resolve(featured)
        : fetchFeatured(15).catch(() => []),
      cached
        ? Promise.resolve(cached)
        : getRecommendations({
            title: seedTitle,
            top_n: 10,
            ranking_mode: "pure_similarity",
          }).catch(() => null),
    ])
      .then(([featuredMovies, recRes]) => {
        if (cancelled) return;
        if (featuredMovies?.length) setFeatured(featuredMovies);
        if (recRes) {
          recCacheRef.current[seedTitle.toLowerCase()] = recRes;
          setSeedMovie(recRes.seed_movie);
          if (!activeSeedMovie) setActiveSeedMovie(recRes.seed_movie);
          setTopMatches(recRes.recommendations || []);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setMatchesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [urlTitle, seedTitle]);

  const heroSlides = useMemo(() => {
    const defaultMap = new Map(
      DEFAULT_FEATURED_MOVIES.map((m) => [m.title.toLowerCase(), m]),
    );

    const seen = new Set();
    const list = [];

    for (const raw of [...featured, ...DEFAULT_FEATURED_MOVIES]) {
      if (!raw?.title) continue;
      const key = raw.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const fallback = defaultMap.get(key);
      list.push({
        ...fallback,
        ...raw,
        youtube_video_id:
          raw.youtube_video_id || fallback?.youtube_video_id || null,
        trailer_url: raw.trailer_url || fallback?.trailer_url || null,
        poster_url: fallback?.poster_url || raw.poster_url || null,
        backdrop_url: fallback?.backdrop_url || raw.backdrop_url || null,
      });

      if (list.length >= 15) break;
    }
    return list;
  }, [featured]);

  useEffect(() => {
    const container = pillBarRef.current;
    const activeBtn = pillRefs.current[seedTitle.toLowerCase()];
    if (!container || !activeBtn) return;

    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const scrollTarget =
      container.scrollLeft +
      (btnRect.left - containerRect.left) -
      containerRect.width / 2 +
      btnRect.width / 2;

    container.scrollTo({
      left: Math.max(0, scrollTarget),
      behavior: "smooth",
    });
  }, [seedTitle, heroSlides.length]);

  const handleHeroSlideChange = useCallback(
    (bannerMovie) => {
      if (!bannerMovie?.title) return;
      setActiveSeedMovie(bannerMovie);
    },
    [setActiveSeedMovie],
  );

  const handleUserStopAuto = useCallback(
    (clickedMovie) => {
      setAutoSyncWithHero(false);
      if (clickedMovie?.title) {
        setForcedBannerTitle(clickedMovie.title);
        setActiveSeedMovie(clickedMovie);
      }
    },
    [setActiveSeedMovie],
  );

  const handleSelectQuickSeed = (movieObj) => {
    setAutoSyncWithHero(false);
    setForcedBannerTitle(movieObj.title);
    setActiveSeedMovie(movieObj);
  };

  const discoverMoreMovies = useMemo(() => {
    const matchTitles = new Set(topMatches.map((m) => m.title.toLowerCase()));
    const remaining = heroSlides.filter(
      (m) => !matchTitles.has(m.title.toLowerCase()),
    );
    return remaining.length > 0 ? remaining : heroSlides;
  }, [heroSlides, topMatches]);

  if (urlTitle) {
    return (
      <Navigate
        to={`/recommendations?title=${encodeURIComponent(urlTitle)}`}
        replace
      />
    );
  }

  const openMovieDetail = (m) => {
    setAutoSyncWithHero(false);
    navigate(`/movie/${encodeURIComponent(m.title)}`, {
      state: { movie: m, seedMovie },
    });
  };

  return (
    <div className="pb-24">
      {/* 1. Full-Bleed Hero Banner */}
      {heroSlides.length > 0 ? (
        <HeroBanner
          slides={heroSlides}
          selectedTitle={forcedBannerTitle}
          autoAdvance={autoSyncWithHero}
          alwaysPlayTrailer
          onSlideChange={handleHeroSlideChange}
          onUserInteract={handleUserStopAuto}
          sectionLabel="Up Next on CineMatch"
          enablePreview
          onOpenModal={openMovieDetail}
          onWatchTrailer={(m) => {
            setAutoSyncWithHero(false);
            openTrailer(m);
          }}
          isSaved={isSaved}
          onToggleWatchlist={toggleWatchlist}
        />
      ) : (
        loading && (
          <div className="skeleton min-h-[72vh] w-full sm:min-h-[78vh]" />
        )
      )}

      {/* Movie shelves shifted slightly higher (-mt-12 / sm:-mt-14) */}
      <div className="relative z-20 -mt-6 space-y-10 px-4 pt-0 sm:-mt-14 sm:space-y-11 sm:px-8 md:pl-[92px] lg:pl-[104px] lg:pr-12">
        {/* 2. Top 10 Ranked Matches */}
        <div
          className={`py-4 transition-opacity duration-300 ${SHELF_POPUP_SAFE_CLASS} ${RANK_NUMBER_SMALLER_CLASS} ${
            matchesLoading ? "animate-pulse opacity-60" : "opacity-100"
          }`}
        >
          <HorizontalShelf
            variant="ranked"
            title={
              seedMovie
                ? `Top  Matches for ${seedMovie.title}`
                : `Top  Matches for ${seedTitle}`
            }
            subtitle={
              matchesLoading
                ? `Fetching semantic matches for ${seedTitle}...`
                : autoSyncWithHero
                  ? "Auto-synced live with Hero Banner · Click any pill or Up Next card to lock"
                  : "Synced to your selection · Click Resume Sync to auto-cycle Hero Banner"
            }
            movies={topMatches}
            seedMovie={seedMovie}
            showTrailerAction={false}
            actionSlot={
              <div className="flex flex-wrap items-center gap-2">
                {matchesLoading && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-md">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                    Syncing Matches...
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAutoSyncWithHero((prev) => {
                      const next = !prev;
                      if (next) setForcedBannerTitle(null);
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    autoSyncWithHero
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                      : "border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  }`}
                >
                  {autoSyncWithHero ? (
                    <>
                      <Pause className="h-3 w-3" />
                      Stop Auto-Sync
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      Resume Sync
                    </>
                  )}
                </button>

                <Link
                  to={`/recommendations?title=${encodeURIComponent(seedTitle)}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:bg-white/15 hover:text-white"
                >
                  Explore All
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            }
            headerBottomSlot={
              <div className="flex items-center gap-2.5 pt-1">
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9ca3af]">
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  Because you liked:
                </span>

                <div
                  ref={pillBarRef}
                  className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1"
                >
                  {heroSlides.map((item) => {
                    const key = item.title.toLowerCase();
                    const active = seedTitle.toLowerCase() === key;
                    return (
                      <button
                        key={item.title}
                        ref={(el) => {
                          if (el) pillRefs.current[key] = el;
                        }}
                        type="button"
                        onClick={() => handleSelectQuickSeed(item)}
                        className={`shrink-0 rounded-full border px-3.5 py-1 text-xs font-medium transition-all duration-300 ${
                          active
                            ? "scale-105 border-sky-400/60 bg-sky-500/25 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                            : "border-white/10 bg-white/[0.04] text-[#9ca3af] hover:border-white/25 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {item.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            }
            emptyState={
              !loading &&
              !matchesLoading && (
                <div className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
                  <div>
                    <p className="text-sm font-semibold text-[#e4e6eb]">
                      No recommendation matches loaded yet
                    </p>
                    <p className="mt-0.5 text-xs text-[#8e94a4]">
                      Search any film in Recommendations to generate
                      personalized TF-IDF matches.
                    </p>
                  </div>
                  <Link
                    to="/recommendations"
                    className="btn-cinema-primary rounded-full px-4 py-2 text-xs"
                  >
                    Open Recommendations
                  </Link>
                </div>
              )
            }
          />
        </div>

        {/* 3. Spotlight Featured Shelf */}
        <div className={`py-4 ${SHELF_POPUP_SAFE_CLASS}`}>
          <HorizontalShelf
            variant="spotlight"
            title="Curated For You"
            subtitle="Watch top-rated cinema picks & blockbusters, non-stop"
            movies={discoverMoreMovies}
            seedMovie={seedMovie}
            showTrailerAction={false}
          />
        </div>

        {/* 4. Recently Viewed */}
        <div className={`py-4 ${SHELF_POPUP_SAFE_CLASS}`}>
          <HorizontalShelf
            title="Recently Viewed"
            subtitle="Films you opened recently"
            movies={recentlyViewed}
            seedMovie={seedMovie}
            showTrailerAction={false}
            onRemoveItem={removeRecentlyViewed}
            onClearAll={() => setConfirmClearHistory(true)}
            actionSlot={
              recentlyViewed.length > 0 && (
                <Link
                  to="/history"
                  className="rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:bg-white/15 hover:text-white"
                >
                  Manage History
                </Link>
              )
            }
            emptyState={
              <div className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#8e94a4]">
                    <History className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#e4e6eb]">
                      No recently viewed movies yet
                    </p>
                    <p className="mt-0.5 text-xs text-[#8e94a4]">
                      Open any film to watch its trailer, inspect Semantic DNA,
                      and track your viewing history.
                    </p>
                  </div>
                </div>
                <Link
                  to="/recommendations"
                  className="btn-cinema-secondary rounded-full px-4 py-2 text-xs"
                >
                  Browse Recommendations
                </Link>
              </div>
            }
          />
        </div>

        {/* 5. Your Watchlist */}
        <div className={`py-4 ${SHELF_POPUP_SAFE_CLASS}`}>
          <HorizontalShelf
            title="Your Watchlist"
            subtitle={
              watchlist.length > 0
                ? `${watchlist.length} saved title${watchlist.length === 1 ? "" : "s"}`
                : "Save films to watch later"
            }
            movies={watchlist}
            seedMovie={seedMovie}
            showTrailerAction={false}
            actionSlot={
              watchlist.length > 0 && (
                <Link
                  to="/watchlist"
                  className="rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition hover:bg-white/15 hover:text-white"
                >
                  View All
                </Link>
              )
            }
            emptyState={
              <div className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#8e94a4]">
                    <Bookmark className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#e4e6eb]">
                      Your Watchlist is empty
                    </p>
                    <p className="mt-0.5 text-xs text-[#8e94a4]">
                      Save movies from any row, Recommendations, Blend, or Vibe
                      AI.
                    </p>
                  </div>
                </div>
                <Link
                  to="/recommendations"
                  className="btn-cinema-secondary rounded-full px-4 py-2 text-xs"
                >
                  Find Movies
                </Link>
              </div>
            }
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearHistory}
        title="Clear all viewing history?"
        description="This removes all recently viewed movies from your history. Your Watchlist will remain untouched."
        confirmLabel="Clear History"
        onConfirm={clearRecentlyViewed}
        onCancel={() => setConfirmClearHistory(false)}
      />
    </div>
  );
}
