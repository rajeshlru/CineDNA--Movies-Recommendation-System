import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useAuth } from "./AuthContext";
import { fetchHealth } from "../api/movieApi";

const MovieContext = createContext(null);

const GUEST_WATCHLIST_KEY = "cinematch_guest_watchlist";
const GUEST_RECENT_SEARCHES_KEY = "cinematch_guest_recent";
const GUEST_RECENTLY_VIEWED_KEY = "cinematch_guest_recently_viewed";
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
  const { user, isGuest } = useAuth();
  const uid = user?.uid || null;

  const [apiStatus, setApiStatus] = useState(null);
  const [compareList, setCompareList] = useState([]);
  const [activeSeedMovie, setActiveSeedMovie] = useState(null);
  const [activeTrailer, setActiveTrailer] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [watchlist, setWatchlist] = useState([]);
  const [recentSearches, setRecentSearches] = useState(DEFAULT_RECENT_SEARCHES);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  const hydratedUidRef = useRef(null);

  // Load user-specific data from Firestore (logged-in) or Guest localStorage
  useEffect(() => {
    let cancelled = false;

    if (uid) {
      hydratedUidRef.current = null;
      const userRef = doc(db, "users", uid);
      getDoc(userRef)
        .then((snap) => {
          if (cancelled) return;
          if (snap.exists()) {
            const data = snap.data();
            setWatchlist(Array.isArray(data.watchlist) ? data.watchlist : []);
            setRecentlyViewed(
              Array.isArray(data.recentlyViewed) ? data.recentlyViewed : [],
            );
            setRecentSearches(
              Array.isArray(data.recentSearches) &&
                data.recentSearches.length > 0
                ? data.recentSearches
                : DEFAULT_RECENT_SEARCHES,
            );
          } else {
            setWatchlist([]);
            setRecentlyViewed([]);
            setRecentSearches(DEFAULT_RECENT_SEARCHES);
          }
          hydratedUidRef.current = uid;
        })
        .catch(() => {
          if (!cancelled) {
            hydratedUidRef.current = uid;
          }
        });
    } else if (isGuest) {
      hydratedUidRef.current = "guest";
      setWatchlist(readStoredList(GUEST_WATCHLIST_KEY, []));
      setRecentlyViewed(readStoredList(GUEST_RECENTLY_VIEWED_KEY, []));
      setRecentSearches(
        readStoredList(GUEST_RECENT_SEARCHES_KEY, DEFAULT_RECENT_SEARCHES),
      );
    } else {
      hydratedUidRef.current = null;
      setWatchlist([]);
      setRecentlyViewed([]);
      setRecentSearches(DEFAULT_RECENT_SEARCHES);
    }

    return () => {
      cancelled = true;
    };
  }, [uid, isGuest]);

  // Persist helper (Firestore for authenticated user, localStorage for Guest)
  const syncUserLists = useCallback(
    (patch) => {
      if (uid) {
        if (hydratedUidRef.current !== uid) return;
        setDoc(doc(db, "users", uid), patch, { merge: true }).catch(() => {});
      } else if (isGuest) {
        if (patch.watchlist !== undefined) {
          writeStoredList(GUEST_WATCHLIST_KEY, patch.watchlist);
        }
        if (patch.recentlyViewed !== undefined) {
          writeStoredList(GUEST_RECENTLY_VIEWED_KEY, patch.recentlyViewed);
        }
        if (patch.recentSearches !== undefined) {
          writeStoredList(GUEST_RECENT_SEARCHES_KEY, patch.recentSearches);
        }
      }
    },
    [uid, isGuest],
  );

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

  const addRecentSearch = useCallback(
    (title) => {
      const clean = String(title || "").trim();
      if (!clean) return;
      setRecentSearches((prev) => {
        const updated = [
          clean,
          ...prev.filter(
            (t) => String(t).toLowerCase() !== clean.toLowerCase(),
          ),
        ].slice(0, 8);
        syncUserLists({ recentSearches: updated });
        return updated;
      });
    },
    [syncUserLists],
  );

  const removeRecentSearch = useCallback(
    (title) => {
      const target = String(title || "")
        .trim()
        .toLowerCase();
      setRecentSearches((prev) => {
        const updated = prev.filter(
          (t) => String(t).trim().toLowerCase() !== target,
        );
        syncUserLists({ recentSearches: updated });
        return updated;
      });
    },
    [syncUserLists],
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    syncUserLists({ recentSearches: [] });
  }, [syncUserLists]);

  const addRecentlyViewed = useCallback(
    (movie) => {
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
        syncUserLists({ recentlyViewed: updated });
        return updated;
      });
    },
    [syncUserLists],
  );

  const removeRecentlyViewed = useCallback(
    (title) => {
      const target = String(title || "")
        .trim()
        .toLowerCase();
      setRecentlyViewed((prev) => {
        const updated = prev.filter(
          (m) =>
            String(m?.title || "")
              .trim()
              .toLowerCase() !== target,
        );
        syncUserLists({ recentlyViewed: updated });
        return updated;
      });
      pushToast(`Removed "${title}" from history`);
    },
    [pushToast, syncUserLists],
  );

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewed([]);
    syncUserLists({ recentlyViewed: [] });
    pushToast("Viewing history cleared");
  }, [pushToast, syncUserLists]);

  const toggleWatchlist = useCallback(
    (movie) => {
      if (!movie?.title) return;
      setWatchlist((prev) => {
        const exists = prev.some((m) => m.title === movie.title);
        const updated = exists
          ? prev.filter((m) => m.title !== movie.title)
          : [movie, ...prev];
        syncUserLists({ watchlist: updated });
        pushToast(
          exists
            ? `Removed "${movie.title}" from Watchlist`
            : `Saved "${movie.title}" to Watchlist`,
        );
        return updated;
      });
    },
    [pushToast, syncUserLists],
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
