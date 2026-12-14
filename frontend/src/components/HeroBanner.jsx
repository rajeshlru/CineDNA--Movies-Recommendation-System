import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Bookmark, BookmarkCheck, Info, Star } from "lucide-react";
import { fetchMovieDetails } from "../api/movieApi";

const PREVIEW_DURATION_MS = 22000;
const AUTO_SLIDE_INTERVAL_MS = 10000;
const TOTAL_CAROUSEL_MOVIES = 15;

export const DEFAULT_FEATURED_MOVIES = [
  {
    title: "Avatar",
    genres: ["Action", "Adventure", "Fantasy"],
    release_year: "2009",
    runtime: "162 min",
    imdb_rating: "7.9",
    vote_average: 7.9,
    youtube_video_id: "5PSNL1qE6VY",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BZDA0OGQxNTItMDZkMC00N2UyLTg3MzMtYTJmNjg3Nzk5MzRiXkEyXkFqcGdeQXVyMjUzOTY1NTc@._V1_SX1000.jpg",
    overview:
      "A paraplegic Marine dispatched to the moon Pandora on a unique mission becomes torn between following his orders and protecting the world he feels is his home.",
  },
  {
    title: "Inception",
    genres: ["Action", "Adventure", "Sci-Fi"],
    release_year: "2010",
    runtime: "148 min",
    imdb_rating: "8.8",
    vote_average: 8.8,
    youtube_video_id: "YoHD9XEInc0",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_SX1000.jpg",
    overview:
      "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
  },
  {
    title: "Interstellar",
    genres: ["Adventure", "Drama", "Sci-Fi"],
    release_year: "2014",
    runtime: "169 min",
    imdb_rating: "8.7",
    vote_average: 8.7,
    youtube_video_id: "zSWdZVtXT7E",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BZjdkOTU3MDktN2IxOS00OGEyLWFmMjktY2FiMmZkNWIyODZiXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX1000.jpg",
    overview:
      "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans.",
  },
  {
    title: "The Dark Knight",
    genres: ["Action", "Crime", "Drama"],
    release_year: "2008",
    runtime: "152 min",
    imdb_rating: "9.0",
    vote_average: 9.0,
    youtube_video_id: "EXeTwQWrcwY",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_SX1000.jpg",
    overview:
      "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
  },
  {
    title: "The Avengers",
    genres: ["Action", "Adventure", "Sci-Fi"],
    release_year: "2012",
    runtime: "143 min",
    imdb_rating: "8.0",
    vote_average: 8.0,
    youtube_video_id: "eOrNdBpGMv8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNDYxNjQyMjAtNTdiOS00NGYwLWFmNTAtNThmYjU5ZGI2YTI1XkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX1000.jpg",
    overview:
      "Earth's mightiest heroes must come together and learn to fight as a team if they are going to stop the mischievous Loki and his alien army from enslaving humanity.",
  },
  {
    title: "Mad Max: Fury Road",
    genres: ["Action", "Adventure", "Sci-Fi"],
    release_year: "2015",
    runtime: "120 min",
    imdb_rating: "8.1",
    vote_average: 8.1,
    youtube_video_id: "hEJnMQG9ev8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BN2EwM2I5OWMtMGQyMi00Zjg1LWJkNTctZTdjYTA4OGUwZjMyXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX1000.jpg",
    overview:
      "In a post-apocalyptic wasteland, a woman rebels against a tyrannical ruler in search for her homeland with the aid of a group of female prisoners and a drifter named Max.",
  },
  {
    title: "The Lord of the Rings: The Return of the King",
    genres: ["Action", "Adventure", "Drama"],
    release_year: "2003",
    runtime: "201 min",
    imdb_rating: "9.0",
    vote_average: 9.0,
    youtube_video_id: "r5X-hFf6Bwo",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNzA5ZDNlZWMtM2NhNS00NDJjLTk4NDItYTRmY2EwMWZlMTY3XkEyXkFqcGdeQXVyNzkwMjQ5NzM@._V1_SX1000.jpg",
    overview:
      "Gandalf and Aragorn lead the World of Men against Sauron's army to draw his gaze from Frodo and Sam as they approach Mount Doom with the One Ring.",
  },
  {
    title: "Titanic",
    genres: ["Drama", "Romance"],
    release_year: "1997",
    runtime: "194 min",
    imdb_rating: "7.9",
    vote_average: 7.9,
    youtube_video_id: "kVrqfYjkTdQ",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMDdmZGU3NDQtY2E5My00ZTliLWIzOTUtMTY4ZGI1YjdiNjk3XkEyXkFqcGdeQXVyNTA4NzY1MzY@._V1_SX1000.jpg",
    overview:
      "A seventeen-year-old aristocrat falls in love with a kind but poor artist aboard the luxurious, ill-fated R.M.S. Titanic.",
  },
  {
    title: "The Matrix",
    genres: ["Action", "Sci-Fi"],
    release_year: "1999",
    runtime: "136 min",
    imdb_rating: "8.7",
    vote_average: 8.7,
    youtube_video_id: "vKQi3bBA1y8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNzQzOTk3OTAtNDQ0Zi00ZTVkLWI0MTEtMDllZjNkYzNjNTc4L2ltYWdlXkEyXkFqcGdeQXVyNjU0OTQ0OTY@._V1_SX1000.jpg",
    overview:
      "When a beautiful stranger leads computer hacker Neo to a forbidding underworld, he discovers the shocking truth—the life he knows is the elaborate deception of an evil cyber-intelligence.",
  },
  {
    title: "Jurassic World",
    genres: ["Action", "Adventure", "Sci-Fi"],
    release_year: "2015",
    runtime: "124 min",
    imdb_rating: "6.9",
    vote_average: 6.9,
    youtube_video_id: "RFinNxS5KN4",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNzQ3OTY4NjAtNzM5OS00N2ZhLWJlOWUtYzYwZjNmOWRiMzcyXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX1000.jpg",
    overview:
      "A new theme park, built on the original site of Jurassic Park, creates a genetically modified hybrid dinosaur, the Indominus Rex, which escapes containment and goes on a killing spree.",
  },
  {
    title: "Gladiator",
    genres: ["Action", "Adventure", "Drama"],
    release_year: "2000",
    runtime: "155 min",
    imdb_rating: "8.5",
    vote_average: 8.5,
    youtube_video_id: "owK1qxDselE",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMDliMmNhNDEtODUyOS00MjNlLTgxODEtN2U3NzIxMGVkZTA1L2ltYWdlXkEyXkFqcGdeQXVyNjU0OTQ0OTY@._V1_SX1000.jpg",
    overview:
      "A former Roman General sets out to exact vengeance against the corrupt emperor who murdered his family and sent him into slavery.",
  },
  {
    title: "The Revenant",
    genres: ["Action", "Adventure", "Drama"],
    release_year: "2015",
    runtime: "156 min",
    imdb_rating: "8.0",
    vote_average: 8.0,
    youtube_video_id: "LoebZZ8K5N0",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMDE5OWMzM2QtOTU2ZS00NzAyLWI2MDEtOTRlYjIxZGM0OWRjXkEyXkFqcGdeQXVyODE5NzE3OTE@._V1_SX1000.jpg",
    overview:
      "A frontiersman on a fur trading expedition in the 1820s fights for survival after being mauled by a bear and left for dead by members of his own hunting team.",
  },
  {
    title: "Gravity",
    genres: ["Drama", "Sci-Fi", "Thriller"],
    release_year: "2013",
    runtime: "91 min",
    imdb_rating: "7.7",
    vote_average: 7.7,
    youtube_video_id: "OiTiKOy59o4",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNjE5MzYwMzYxMF5BMl5BanBnXkFtZTcwOTk4MTk0OQ@@._V1_SX1000.jpg",
    overview:
      "Two astronauts work together to survive after an accident leaves them stranded in space with no connection to Earth and limited oxygen.",
  },
  {
    title: "Guardians of the Galaxy",
    genres: ["Action", "Adventure", "Comedy"],
    release_year: "2014",
    runtime: "121 min",
    imdb_rating: "8.0",
    vote_average: 8.0,
    youtube_video_id: "d96cjJhvlMA",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNDIzMTk4NDYtMjg5OS00ZGI0LWJhZDYtMzdmZGY1YWU5ZGNkXkEyXkFqcGdeQXVyMTI5NzUyMTIz._V1_SX1000.jpg",
    overview:
      "A group of intergalactic criminals must pull together to stop a fanatical warrior with plans to purge the universe.",
  },
  {
    title: "Dune: Part Two",
    genres: ["Action", "Adventure", "Sci-Fi"],
    release_year: "2024",
    runtime: "166 min",
    imdb_rating: "8.5",
    vote_average: 8.5,
    youtube_video_id: "Way9Dexny3w",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BN2QyZGU4ZDctOWMzMy00NTc5LThlOGQtODhmNDI1NmY5YzAwXkEyXkFqcGdeQXVyMDM2NDM2MQ@@._V1_SX1000.jpg",
    overview:
      "Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.",
  },
];

const DEFAULT_MOVIE_LOOKUP = new Map(
  DEFAULT_FEATURED_MOVIES.map((m) => [m.title.toLowerCase(), m]),
);

function upgradePosterResolution(url) {
  if (!url) return url;
  return url
    .replace(/_V1_SX\d+\.jpg/i, "_V1_SX3840.jpg")
    .replace("600x600bb", "3840x3840bb")
    .replace("100x100bb", "3840x3840bb");
}

function getMovieAccent(movie) {
  const title = (movie?.title || "").toLowerCase();
  const genres = (movie?.genres || []).join(" ").toLowerCase();

  if (title.includes("avatar") || title.includes("gravity")) {
    return {
      text: "text-cyan-300",
      badge: "border-cyan-400/45 bg-cyan-500/20 text-cyan-100",
      glow: "rgba(6, 182, 212, 0.28)",
      dot: "bg-cyan-400",
      button:
        "bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-[0_6px_22px_-6px_rgba(6,182,212,0.42)] hover:from-cyan-400 hover:to-teal-400",
    };
  }
  if (title.includes("matrix") || title.includes("jurassic")) {
    return {
      text: "text-emerald-300",
      badge: "border-emerald-400/45 bg-emerald-500/20 text-emerald-100",
      glow: "rgba(16, 185, 129, 0.28)",
      dot: "bg-emerald-400",
      button:
        "bg-gradient-to-r from-emerald-500 to-lime-500 text-slate-950 shadow-[0_6px_22px_-6px_rgba(16,185,129,0.42)] hover:from-emerald-400 hover:to-lime-400",
    };
  }
  if (
    title.includes("mad max") ||
    title.includes("gladiator") ||
    title.includes("interstellar") ||
    title.includes("dune")
  ) {
    return {
      text: "text-amber-300",
      badge: "border-amber-400/45 bg-amber-500/20 text-amber-100",
      glow: "rgba(245, 158, 11, 0.28)",
      dot: "bg-amber-400",
      button:
        "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_6px_22px_-6px_rgba(245,158,11,0.42)] hover:from-amber-300 hover:to-orange-400",
    };
  }
  if (title.includes("guardians") || title.includes("titanic")) {
    return {
      text: "text-rose-300",
      badge: "border-rose-400/45 bg-rose-500/20 text-rose-100",
      glow: "rgba(244, 63, 94, 0.28)",
      dot: "bg-rose-400",
      button:
        "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-[0_6px_22px_-6px_rgba(244,63,94,0.42)] hover:from-rose-400 hover:to-pink-500",
    };
  }
  if (genres.includes("crime") || title.includes("dark knight")) {
    return {
      text: "text-sky-300",
      badge: "border-sky-400/45 bg-sky-500/20 text-sky-100",
      glow: "rgba(56, 189, 248, 0.28)",
      dot: "bg-sky-400",
      button:
        "bg-gradient-to-r from-sky-400 to-blue-600 text-white shadow-[0_6px_22px_-6px_rgba(56,189,248,0.42)] hover:from-sky-300 hover:to-blue-500",
    };
  }
  return {
    text: "text-violet-300",
    badge: "border-violet-400/45 bg-violet-500/20 text-violet-100",
    glow: "rgba(139, 92, 246, 0.28)",
    dot: "bg-violet-400",
    button:
      "bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white shadow-[0_6px_22px_-6px_rgba(139,92,246,0.42)] hover:from-violet-400 hover:to-fuchsia-500",
  };
}

const HERO_FX_CSS = `
@keyframes hero-kenburns {
  0%   { transform: scale(1.04) translate3d(0,0,0); }
  100% { transform: scale(1.14) translate3d(-1.2%, -1%, 0); }
}
@keyframes hero-rise {
  0%   { opacity: 0; transform: translateY(14px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes hero-stage-reveal {
  0%   { opacity: 0; transform: scale(1.06); filter: blur(12px) brightness(0.75); }
  100% { opacity: 1; transform: scale(1); filter: blur(0px) brightness(1); }
}
@keyframes hero-aurora-drift {
  0%, 100% { transform: translate3d(-4%, -2%, 0) scale(1); opacity: 0.72; }
  50%      { transform: translate3d(6%, 4%, 0) scale(1.14); opacity: 1; }
}
@keyframes hero-shimmer-sweep {
  0%   { transform: translateX(-100%) skewX(-18deg); opacity: 0; }
  35%  { opacity: 0.55; }
  100% { transform: translateX(220%) skewX(-18deg); opacity: 0; }
}
@keyframes hero-content-glide {
  0%   { opacity: 0; transform: translate3d(0, 18px, 0); filter: blur(4px); }
  100% { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0); }
}
@keyframes hero-pulse-ring {
  0%, 100% { transform: scale(1); opacity: 0.5; }
  50%      { transform: scale(1.18); opacity: 0.95; }
}
.hero-kenburns { animation: hero-kenburns 22s ease-out forwards; will-change: transform; }
.hero-stage-reveal { animation: hero-stage-reveal 950ms cubic-bezier(.16,1,.3,1) both; }
.hero-aurora { animation: hero-aurora-drift 9s ease-in-out infinite; will-change: transform, opacity; }
.hero-shimmer { animation: hero-shimmer-sweep 2.8s cubic-bezier(.4,0,.2,1) infinite; }
.hero-content-glide { animation: hero-content-glide 650ms cubic-bezier(.16,1,.3,1) both; }
.hero-pulse-ring { animation: hero-pulse-ring 2.6s ease-in-out infinite; }
.hero-parallax {
  transform: translate3d(calc(var(--hx, 0) * -14px), calc(var(--hy, 0) * -10px), 0);
  transition: transform 700ms cubic-bezier(.2,.8,.2,1);
}
.hero-title-grad {
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 60%, rgba(255,255,255,.78) 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.hero-grain {
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.55'/></svg>");
  mix-blend-mode: overlay; opacity: .09;
}
.hero-thumb {
  transition: transform 320ms cubic-bezier(.2,.8,.2,1), box-shadow 320ms, border-color 320ms, opacity 320ms;
}
.hero-thumb:hover {
  transform: translateY(-7px) scale(1.06);
  border-color: rgba(255, 255, 255, 0.42);
  box-shadow: 0 16px 34px -8px rgba(0, 0, 0, 0.78), 0 0 18px -4px rgba(255, 255, 255, 0.14);
}
.hero-rise { animation: hero-rise 600ms cubic-bezier(.2,.8,.2,1) both; }
@media (prefers-reduced-motion: reduce) {
  .hero-kenburns, .hero-rise, .hero-stage-reveal, .hero-aurora, .hero-shimmer, .hero-content-glide, .hero-pulse-ring { animation: none !important; }
  .hero-parallax, .hero-thumb { transition: none !important; transform: none !important; }
}
`;

export default function HeroBanner({
  slides = [],
  movie = null,
  selectedTitle = null,
  autoAdvance = true,
  onSlideChange,
  onUserInteract,
  onOpenModal,
  onWatchTrailer,
  isSaved,
  onToggleWatchlist,
  sectionLabel = "Up Next on CineMatch",
  enablePreview = true,
}) {
  const slideList = useMemo(() => {
    const rawList = slides.length > 0 ? slides : movie ? [movie] : [];
    const baseList = rawList.map((m) => {
      const fallback = DEFAULT_MOVIE_LOOKUP.get((m.title || "").toLowerCase());
      return fallback
        ? {
            ...fallback,
            ...m,
            youtube_video_id: m.youtube_video_id || fallback.youtube_video_id,
            poster_url: m.poster_url || fallback.poster_url,
          }
        : m;
    });
    const seen = new Set(baseList.map((m) => m.title.toLowerCase()));
    const extra = DEFAULT_FEATURED_MOVIES.filter(
      (m) => !seen.has(m.title.toLowerCase()),
    );
    return [...baseList, ...extra].slice(0, TOTAL_CAROUSEL_MOVIES);
  }, [slides, movie]);

  const slideKey = `${movie?.title || ""}-${slideList[0]?.title || ""}`;
  const [slideState, setSlideState] = useState({ key: slideKey, index: 0 });
  const [paused, setPaused] = useState(false);
  const [mediaMap, setMediaMap] = useState({});
  const [previewState, setPreviewState] = useState({
    title: null,
    active: false,
    ended: false,
  });

  const requestedMediaRef = useRef(new Set());
  const previewTimerRef = useRef(null);
  const sectionRef = useRef(null);
  const lastNotifiedTitleRef = useRef(null);

  const activeIndex = slideState.key === slideKey ? slideState.index : 0;
  const safeIndex =
    slideList.length > 0 ? Math.min(activeIndex, slideList.length - 1) : 0;
  const baseSlide = slideList[safeIndex] || null;
  const apiDetails = baseSlide ? mediaMap[baseSlide.title] || {} : {};
  const fallbackMatch = baseSlide
    ? DEFAULT_MOVIE_LOOKUP.get(baseSlide.title.toLowerCase()) || {}
    : {};

  const mergedSlide = baseSlide
    ? {
        ...fallbackMatch,
        ...baseSlide,
        ...apiDetails,
        youtube_video_id:
          apiDetails.youtube_video_id ||
          baseSlide.youtube_video_id ||
          fallbackMatch.youtube_video_id ||
          null,
        trailer_url:
          apiDetails.trailer_url ||
          baseSlide.trailer_url ||
          fallbackMatch.trailer_url ||
          null,
        poster_url:
          apiDetails.poster_url ||
          baseSlide.poster_url ||
          fallbackMatch.poster_url ||
          null,
      }
    : null;

  const current = mergedSlide
    ? {
        ...mergedSlide,
        poster_url: upgradePosterResolution(mergedSlide.poster_url),
      }
    : null;

  const setActiveIndex = useCallback(
    (updater) => {
      setSlideState((prev) => {
        const currentIdx = prev.key === slideKey ? prev.index : 0;
        const nextIdx =
          typeof updater === "function" ? updater(currentIdx) : updater;
        return { key: slideKey, index: nextIdx };
      });
    },
    [slideKey],
  );

  // Sync banner slide if parent explicitly selects a title (e.g., from quick seed pill)
  useEffect(() => {
    if (!selectedTitle || slideList.length === 0) return;
    const matchIdx = slideList.findIndex(
      (s) => s.title.toLowerCase() === selectedTitle.toLowerCase(),
    );
    if (matchIdx !== -1 && matchIdx !== safeIndex) {
      setActiveIndex(matchIdx);
    }
  }, [selectedTitle, slideList, safeIndex, setActiveIndex]);

  // Notify parent (DiscoverPage) whenever active hero movie changes
  useEffect(() => {
    if (!current?.title || !onSlideChange) return;
    if (lastNotifiedTitleRef.current === current.title) return;
    lastNotifiedTitleRef.current = current.title;
    onSlideChange(current);
  }, [current, onSlideChange]);

  const goNext = useCallback(() => {
    if (slideList.length <= 1) return;
    setActiveIndex((i) => (i + 1) % slideList.length);
  }, [slideList.length, setActiveIndex]);

  const handleManualSelect = (idx) => {
    setActiveIndex(idx);
    onUserInteract?.();
  };

  // Fetch API media for active slide + next 4 slides
  useEffect(() => {
    if (slideList.length === 0) return;

    let cancelled = false;
    const lookaheadCount = Math.min(5, slideList.length);

    for (let offset = 0; offset < lookaheadCount; offset++) {
      const targetSlide = slideList[(safeIndex + offset) % slideList.length];
      if (!targetSlide?.title) continue;

      const title = targetSlide.title;
      const hasApiDetails = Boolean(mediaMap[title]);
      const hasOwnTrailer =
        Boolean(targetSlide.trailer_url) ||
        Boolean(targetSlide.youtube_video_id);
      const hasOwnPoster = Boolean(targetSlide.poster_url);

      if (
        hasApiDetails ||
        (hasOwnPoster && hasOwnTrailer) ||
        requestedMediaRef.current.has(title)
      ) {
        continue;
      }
      requestedMediaRef.current.add(title);

      fetchMovieDetails(title)
        .then((details) => {
          if (!cancelled && details) {
            setMediaMap((prev) => ({ ...prev, [title]: details }));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [slideList, safeIndex, mediaMap]);

  const currentTitle = current?.title || null;
  const hasMp4Preview = Boolean(current?.trailer_url);
  const hasYtPreview = Boolean(current?.youtube_video_id);
  const hasValidPreview = hasMp4Preview || hasYtPreview;
  const isSlideAdvancePaused = paused || !autoAdvance;

  // MANDATORY: Play muted trailer for EVERY slide (independent of carousel pause)
  useEffect(() => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }

    if (!enablePreview || !currentTitle || !hasValidPreview) {
      return;
    }

    const startTimer = setTimeout(() => {
      setPreviewState({ title: currentTitle, active: true, ended: false });
      previewTimerRef.current = setTimeout(() => {
        setPreviewState({ title: currentTitle, active: false, ended: true });
        if (slideList.length > 1 && !isSlideAdvancePaused) {
          goNext();
        }
      }, PREVIEW_DURATION_MS);
    }, 900);

    return () => {
      clearTimeout(startTimer);
      if (previewTimerRef.current) {
        clearTimeout(previewTimerRef.current);
        previewTimerRef.current = null;
      }
    };
  }, [
    enablePreview,
    currentTitle,
    hasValidPreview,
    isSlideAdvancePaused,
    slideList.length,
    goNext,
  ]);

  const isPreviewPlaying =
    enablePreview &&
    Boolean(currentTitle) &&
    hasValidPreview &&
    previewState.title === currentTitle &&
    previewState.active;

  // Fallback auto-advance if a slide has no trailer or preview is disabled
  useEffect(() => {
    if (slideList.length <= 1 || isSlideAdvancePaused || isPreviewPlaying)
      return;
    if (enablePreview && hasValidPreview) return;

    const timer = setInterval(goNext, AUTO_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [
    slideList.length,
    isSlideAdvancePaused,
    isPreviewPlaying,
    enablePreview,
    hasValidPreview,
    goNext,
  ]);

  if (!current) return null;

  const accent = getMovieAccent(current);
  const saved =
    typeof isSaved === "function" ? isSaved(current.title) : Boolean(isSaved);
  const rating = current.imdb_rating || current.vote_average;
  const metaItems = [
    current.genres?.slice(0, 3).join(", "),
    current.release_year,
    current.runtime,
  ].filter(Boolean);

  // Request highest available quality (8K hd4320 / 4K hd2160 / 2K hd1440) from YouTube embed
  const ytPreviewUrl = current.youtube_video_id
    ? `https://www.youtube-nocookie.com/embed/${current.youtube_video_id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&vq=hd4320&hd=1&loop=1&playlist=${current.youtube_video_id}`
    : null;

  const upNext =
    slideList.length > 1
      ? Array.from({ length: Math.min(4, slideList.length - 1) }, (_, k) => {
          const idx = (safeIndex + k + 1) % slideList.length;
          const s = slideList[idx];
          return {
            idx,
            title: s.title,
            poster: mediaMap[s.title]?.poster_url || s.poster_url || null,
          };
        })
      : [];

  const handleMouseMove = (e) => {
    const el = sectionRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty(
      "--hx",
      ((e.clientX - r.left) / r.width - 0.5).toFixed(3),
    );
    el.style.setProperty(
      "--hy",
      ((e.clientY - r.top) / r.height - 0.5).toFixed(3),
    );
  };

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        sectionRef.current?.style.setProperty("--hx", "0");
        sectionRef.current?.style.setProperty("--hy", "0");
      }}
      onMouseMove={handleMouseMove}
      aria-label={sectionLabel}
      className="group/hero relative isolate flex min-h-[82vh] w-full items-end overflow-hidden bg-[#08090c] pt-24 pb-20 sm:min-h-[88vh] sm:pb-24 lg:min-h-[84vh] lg:pb-24"
    >
      <style>{HERO_FX_CSS}</style>

      {/* Full-Screen 8K/4K/2K Video/Artwork Stage */}
      <div
        key={`bg-${current.title}`}
        className="hero-stage-reveal pointer-events-none fixed inset-y-0 left-0 right-0 -z-20 h-full w-screen overflow-hidden"
        style={{
          position: "absolute",
          left: "calc(50% - 50vw)",
          width: "100vw",
        }}
      >
        <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#12141c] via-[#0a0b10] to-[#06070a]">
          <div
            aria-hidden="true"
            className="hero-aurora absolute -top-24 right-[8%] h-[520px] w-[620px] rounded-full blur-[140px]"
            style={{ background: accent.glow }}
          />
          <div
            aria-hidden="true"
            className="hero-aurora absolute bottom-0 left-[18%] h-[420px] w-[540px] rounded-full opacity-70 blur-[150px]"
            style={{ background: accent.glow, animationDelay: "-3.5s" }}
          />
          {!current.poster_url && !isPreviewPlaying && (
            <div
              aria-hidden="true"
              className="hero-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.045] to-transparent"
            />
          )}
        </div>

        {(current.poster_url || isPreviewPlaying) && (
          <div className="relative h-full w-full overflow-hidden">
            <div className="hero-parallax absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)]">
              {isPreviewPlaying && hasMp4Preview ? (
                <video
                  key={current.trailer_url}
                  src={current.trailer_url}
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  onEnded={() => {
                    if (previewTimerRef.current) {
                      clearTimeout(previewTimerRef.current);
                      previewTimerRef.current = null;
                    }
                    setPreviewState({
                      title: currentTitle,
                      active: false,
                      ended: true,
                    });
                    if (slideList.length > 1 && !isSlideAdvancePaused) {
                      goNext();
                    }
                  }}
                  className="hero-stage-reveal h-full w-full transform-gpu object-cover contrast-[1.08] saturate-[1.14] opacity-100"
                />
              ) : isPreviewPlaying && ytPreviewUrl ? (
                <div className="hero-stage-reveal relative h-full w-full overflow-hidden">
                  <iframe
                    key={ytPreviewUrl}
                    src={ytPreviewUrl}
                    title={`${current.title} highest quality muted preview`}
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 scale-[1.12] border-0 contrast-[1.08] saturate-[1.14] opacity-100"
                  />
                </div>
              ) : current.poster_url ? (
                <img
                  src={current.poster_url}
                  alt={current.title}
                  className="hero-kenburns hero-stage-reveal h-full w-full object-cover object-top contrast-[1.08] saturate-[1.14] opacity-100 transition-opacity duration-700"
                />
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Left Frosted Glass Transparent Overlay — hidden on mobile, kept on sm+ (laptop/desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -z-10 hidden w-screen bg-white/[0.03] backdrop-blur-2xl sm:block sm:w-[74vw] lg:w-[58vw]"
        style={{
          left: "calc(50% - 50vw)",
          WebkitMaskImage:
            "linear-gradient(to right, black 0%, black 52%, rgba(0,0,0,0.42) 78%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, black 0%, black 52%, rgba(0,0,0,0.42) 78%, transparent 100%)",
        }}
      />

      {/* Cinematic readability scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -z-10 w-screen"
        style={{
          left: "calc(50% - 50vw)",
          background:
            "linear-gradient(90deg, rgba(8,9,12,0.78) 0%, rgba(8,9,12,0.38) 42%, rgba(8,9,12,0) 70%), linear-gradient(180deg, rgba(8,9,12,0.52) 0%, rgba(8,9,12,0) 24%)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-1/4 -z-10 h-[420px] w-[520px] rounded-full blur-[130px] transition-all duration-1000"
        style={{ background: accent.glow }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-0 -z-10 h-[360px] w-[520px] rounded-full opacity-65 blur-[140px] transition-all duration-1000"
        style={{ background: accent.glow }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -z-10 w-screen"
        style={{
          left: "calc(50% - 50vw)",
          background:
            "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,0.52) 100%)",
        }}
      />

      <div
        aria-hidden="true"
        className="hero-grain pointer-events-none absolute inset-y-0 -z-10 w-screen"
        style={{ left: "calc(50% - 50vw)" }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -z-10 w-screen bg-gradient-to-t from-[#08090c] via-[#08090c]/35 via-25% to-transparent"
        style={{ left: "calc(50% - 50vw)" }}
      />

      {/* Left-Aligned Hero Editorial Information */}
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-22">
        <div
          key={`content-${current.title}`}
          className="max-w-xl space-y-4 sm:space-y-5"
        >
          <div
            style={{ animationDelay: "40ms" }}
            className="hero-content-glide flex flex-wrap items-center gap-2.5"
          >
            <span
              className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] drop-shadow transition-colors duration-700 ${accent.text}`}
            >
              <span
                aria-hidden="true"
                className={`hero-pulse-ring h-[3px] w-6 rounded-full ${accent.dot}`}
              />
              {sectionLabel}
            </span>
            {current.similarity_score > 0 && current.similarity_score < 100 && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md transition-colors duration-700 ${accent.badge}`}
              >
                {current.similarity_score}% Match
              </span>
            )}
          </div>

          <h1
            style={{ animationDelay: "110ms" }}
            className="hero-content-glide hero-title-grad font-display text-lg font-extrabold leading-[1.15] tracking-[-0.025em] drop-shadow-[0_6px_28px_rgba(0,0,0,0.7)] sm:text-xl lg:text-2xl"
          >
            {current.title}
          </h1>

          <div
            style={{ animationDelay: "180ms" }}
            className="hero-content-glide flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-white/85 drop-shadow-[0_1px_10px_rgba(0,0,0,0.65)]"
          >
            {rating && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-200 backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {rating}
              </span>
            )}
            {metaItems.length > 0 && (
              <span className="tracking-wide">{metaItems.join(" · ")}</span>
            )}
          </div>

          <p
            style={{ animationDelay: "240ms" }}
            className="hero-content-glide max-w-md text-sm leading-relaxed text-white/90 drop-shadow-[0_1px_12px_rgba(0,0,0,0.7)] line-clamp-3 sm:text-base"
          >
            {current.overview ||
              current.tagline ||
              "Explore cast, official trailer theater, and semantic matches."}
          </p>

          <div
            style={{ animationDelay: "310ms" }}
            className="hero-content-glide flex flex-wrap items-center gap-3 pt-2"
          >
            <button
              type="button"
              onClick={() => {
                onUserInteract?.();
                onOpenModal?.(current);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3.5 text-[13px] font-semibold text-white backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 active:scale-95 sm:text-sm"
            >
              <Info className="h-4 w-4" />
              More Info
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist?.(current)}
              aria-label={saved ? "Remove from Watchlist" : "Add to Watchlist"}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-3.5 text-[13px] font-semibold text-white backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 active:scale-95 sm:text-sm ${
                saved
                  ? "border-emerald-400/45 bg-emerald-500/20 text-emerald-100"
                  : "border-white/20 bg-white/10 hover:border-white/35"
              }`}
            >
              {saved ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-emerald-400" />
                  <span>In Watchlist</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  <span>Add to Watchlist</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Up Next rail (desktop) */}
      {upNext.length > 0 && (
        <div className="absolute bottom-20 right-10 z-20 hidden flex-col items-end gap-3 lg:flex xl:right-14">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60 drop-shadow">
            Up next
          </span>
          <div className="flex items-end gap-3">
            {upNext.map((item, i) => (
              <button
                key={`${item.title}-${item.idx}`}
                type="button"
                onClick={() => handleManualSelect(item.idx)}
                aria-label={`Show ${item.title}`}
                style={{ animationDelay: `${i * 90}ms` }}
                className={`hero-thumb hero-rise group/thumb relative overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-xl backdrop-blur-md focus-visible:ring-2 focus-visible:ring-white/75 ${
                  i === 0
                    ? "h-36 w-24 ring-1 ring-white/25"
                    : "h-32 w-[88px] opacity-85 hover:opacity-100"
                }`}
              >
                {item.poster ? (
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover/thumb:scale-105"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-end overflow-hidden bg-gradient-to-br from-[#1b1d26] to-[#0c0d12] p-2">
                    <div
                      aria-hidden="true"
                      className="hero-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
                    />
                    <span className="line-clamp-3 text-left text-[10px] font-semibold leading-tight text-white/80">
                      {item.title}
                    </span>
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover/thumb:opacity-100"
                />
                <span className="pointer-events-none absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-left text-[10px] font-semibold leading-tight text-white opacity-0 drop-shadow transition-opacity duration-300 group-hover/thumb:opacity-100">
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Carousel Indicators */}
      {slideList.length > 1 && (
        <div
          role="tablist"
          aria-label="Featured slides"
          className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-3 py-2 backdrop-blur-xl"
        >
          {slideList.map((slide, idx) => (
            <button
              key={`${slide.title}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`Show ${slide.title}`}
              onClick={() => handleManualSelect(idx)}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === safeIndex
                  ? `w-8 ${accent.dot} shadow-[0_0_8px_1px_currentColor]`
                  : "w-1.5 bg-white/35 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
