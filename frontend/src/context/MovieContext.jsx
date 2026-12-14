import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { fetchHealth } from "../api/movieApi";

const MovieContext = createContext(null);

const WATCHLIST_KEY = "cinematch_watchlist";
const RECENT_SEARCHES_KEY = "cinematch_recent";
const RECENTLY_VIEWED_KEY = "cinematch_recently_viewed";
const DEFAULT_RECENT_SEARCHES = ["Avatar", "Inception", "The Dark Knight"];

const AMBIENT_PALETTES = {
  scifi: {
    name: "Steel Blue",
    primary: "rgba(59, 130, 246, 0.08)",
    secondary: "rgba(30, 58, 138, 0.06)",
    accent: "#60a5fa",
  },
  crime: {
    name: "Slate Nocturne",
    primary: "rgba(71, 85, 105, 0.09)",
    secondary: "rgba(30, 41, 59, 0.07)",
    accent: "#94a3b8",
  },
  horror: {
    name: "Deep Crimson",
    primary: "rgba(127, 29, 29, 0.08)",
    secondary: "rgba(39, 39, 42, 0.07)",
    accent: "#cbd5e1",
  },
  fantasy: {
    name: "Cool Graphite",
    primary: "rgba(100, 116, 139, 0.08)",
    secondary: "rgba(51, 65, 85, 0.06)",
    accent: "#cbd5e1",
  },
  adventure: {
    name: "Obsidian Mist",
    primary: "rgba(59, 130, 246, 0.07)",
    secondary: "rgba(63, 63, 70, 0.06)",
    accent: "#93c5fd",
  },
  nature: {
    name: "Muted Pine",
    primary: "rgba(16, 185, 129, 0.07)",
    secondary: "rgba(30, 41, 59, 0.06)",
    accent: "#a7f3d0",
  },
};

function resolveAmbientPalette(movie) {
  if (!movie) return AMBIENT_PALETTES.adventure;
  const titleLower = (movie.title || "").toLowerCase();
  const genresLower = (movie.genres || []).join(" ").toLowerCase();

  if (titleLower.includes("avatar")) return AMBIENT_PALETTES.scifi;
  if (titleLower.includes("dark knight") || titleLower.includes("batman"))
    return AMBIENT_PALETTES.crime;
  if (titleLower.includes("interstellar") || titleLower.includes("dune"))
    return AMBIENT_PALETTES.adventure;

  if (genresLower.includes("science") || genresLower.includes("sci-fi"))
    return AMBIENT_PALETTES.scifi;
  if (genresLower.includes("horror") || genresLower.includes("thriller"))
    return AMBIENT_PALETTES.horror;
  if (genresLower.includes("crime") || genresLower.includes("mystery"))
    return AMBIENT_PALETTES.crime;
  if (genresLower.includes("fantasy") || genresLower.includes("animation"))
    return AMBIENT_PALETTES.fantasy;
  if (genresLower.includes("family") || genresLower.includes("documentary"))
    return AMBIENT_PALETTES.nature;

  return AMBIENT_PALETTES.adventure;
}

function readStoredList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredList(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function MovieProvider({ children }) {
  const [apiStatus, setApiStatus] = useState(null);
  const [compareList, setCompareList] = useState([]);
  const [activeSeedMovie, setActiveSeedMovie] = useState(null);
  const [activeTrailer, setActiveTrailer] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [watchlist, setWatchlist] = useState(() =>
    readStoredList(WATCHLIST_KEY, []),
  );

  const [recentSearches, setRecentSearches] = useState(() =>
    readStoredList(RECENT_SEARCHES_KEY, DEFAULT_RECENT_SEARCHES),
  );

  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readStoredList(RECENTLY_VIEWED_KEY, []),
  );

  useEffect(() => {
    writeStoredList(WATCHLIST_KEY, watchlist);
  }, [watchlist]);

  useEffect(() => {
    writeStoredList(RECENT_SEARCHES_KEY, recentSearches);
  }, [recentSearches]);

  useEffect(() => {
    writeStoredList(RECENTLY_VIEWED_KEY, recentlyViewed);
  }, [recentlyViewed]);

  useEffect(() => {
    fetchHealth()
      .then(setApiStatus)
      .catch(() => setApiStatus({ status: "offline" }));
  }, []);

  const ambientTheme = useMemo(
    () => resolveAmbientPalette(activeSeedMovie),
    [activeSeedMovie],
  );

  const pushToast = useCallback((message, tone = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addRecentSearch = useCallback((title) => {
    const clean = String(title || "").trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const updated = [
        clean,
        ...prev.filter((t) => String(t).toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 8);
      writeStoredList(RECENT_SEARCHES_KEY, updated);
      return updated;
    });
  }, []);

  const removeRecentSearch = useCallback((title) => {
    const target = String(title || "").trim().toLowerCase();
    setRecentSearches((prev) => {
      const updated = prev.filter(
        (t) => String(t).trim().toLowerCase() !== target,
      );
      writeStoredList(RECENT_SEARCHES_KEY, updated);
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    writeStoredList(RECENT_SEARCHES_KEY, []);
    setRecentSearches([]);
  }, []);

  const addRecentlyViewed = useCallback((movie) => {
    if (!movie?.title) return;
    const normalized = {
      index: movie.index ?? null,
      title: movie.title,
      poster_url: movie.poster_url || null,
      genres: Array.isArray(movie.genres) ? movie.genres : [],
      release_year: movie.release_year || null,
      vote_average: movie.vote_average ?? null,
      imdb_rating: movie.imdb_rating ?? null,
      runtime: movie.runtime || null,
      overview: movie.overview || "",
      similarity_score: movie.similarity_score ?? null,
      viewedAt: new Date().toISOString(),
    };
    const key = normalized.title.toLowerCase();
    setRecentlyViewed((prev) => {
      const updated = [
        normalized,
        ...prev.filter((m) => String(m?.title || "").toLowerCase() !== key),
      ].slice(0, 20);
      writeStoredList(RECENTLY_VIEWED_KEY, updated);
      return updated;
    });
  }, []);

  const removeRecentlyViewed = useCallback(
    (title) => {
      const target = String(title || "").trim().toLowerCase();
      setRecentlyViewed((prev) => {
        const updated = prev.filter(
          (m) => String(m?.title || "").trim().toLowerCase() !== target,
        );
        writeStoredList(RECENTLY_VIEWED_KEY, updated);
        return updated;
      });
      pushToast(`Removed "${title}" from history`);
    },
    [pushToast],
  );

  const clearRecentlyViewed = useCallback(() => {
    writeStoredList(RECENTLY_VIEWED_KEY, []);
    setRecentlyViewed([]);
    pushToast("Viewing history cleared");
  }, [pushToast]);

  const toggleWatchlist = useCallback(
    (movie) => {
      if (!movie?.title) return;
      setWatchlist((prev) => {
        const exists = prev.some((m) => m.title === movie.title);
        const updated = exists
          ? prev.filter((m) => m.title !== movie.title)
          : [movie, ...prev];
        writeStoredList(WATCHLIST_KEY, updated);
        pushToast(
          exists
            ? `Removed "${movie.title}" from Watchlist`
            : `Saved "${movie.title}" to Watchlist`,
        );
        return updated;
      });
    },
    [pushToast],
  );

  const isSaved = useCallback(
    (title) => watchlist.some((m) => m.title === title),
    [watchlist],
  );

  const toggleCompare = useCallback(
    (movie) => {
      if (!movie?.title) return;
      setCompareList((prev) => {
        if (prev.some((m) => m.title === movie.title)) {
          pushToast(`Removed "${movie.title}" from Compare`);
          return prev.filter((m) => m.title !== movie.title);
        }
        pushToast(`Added "${movie.title}" to Compare`);
        if (prev.length >= 2) return [prev[1], movie];
        return [...prev, movie];
      });
    },
    [pushToast],
  );

  const isCompared = useCallback(
    (title) => compareList.some((m) => m.title === title),
    [compareList],
  );

  const openTrailer = useCallback((movie) => {
    if (!movie?.title) return;
    setActiveTrailer(movie);
  }, []);

  const closeTrailer = useCallback(() => {
    setActiveTrailer(null);
  }, []);

  return (
    <MovieContext.Provider
      value={{
        apiStatus,
        watchlist,
        toggleWatchlist,
        isSaved,
        recentSearches,
        addRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        recentlyViewed,
        addRecentlyViewed,
        removeRecentlyViewed,
        clearRecentlyViewed,
        compareList,
        setCompareList,
        toggleCompare,
        isCompared,
        activeSeedMovie,
        setActiveSeedMovie,
        ambientTheme,
        activeTrailer,
        openTrailer,
        closeTrailer,
        searchOpen,
        setSearchOpen,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </MovieContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useMovieContext = () => useContext(MovieContext);
