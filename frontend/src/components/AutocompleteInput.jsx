import { useState, useEffect, useRef } from "react";
import { Search, X, Star } from "lucide-react";
import { searchMovies } from "../api/movieApi";

export default function AutocompleteInput({
  onSelect,
  placeholder = "Search movies...",
  autoFocus = false,
  className = "",
  inputRef: externalRef = null,
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searching, setSearching] = useState(false);
  const internalRef = useRef(null);
  const inputRef = externalRef || internalRef;
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (autoFocus) {
      const id = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(id);
    }
  }, [autoFocus, inputRef]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inputRef]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchMovies(trimmed, 8);
        if (!cancelled) {
          setSuggestions(res || []);
          setActiveIndex(-1);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (val.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      setSearching(false);
    }
  };

  const handlePick = (title) => {
    setQuery("");
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
    onSelect(title);
  };

  const handleKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handlePick(suggestions[activeIndex].title);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        strokeWidth={2}
      />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-expanded={open && suggestions.length > 0}
        role="combobox"
        aria-autocomplete="list"
        className="w-full rounded-2xl border border-white/12 bg-[#141417]/95 py-3.5 pl-11 pr-11 text-sm text-white placeholder-zinc-500 shadow-lg outline-none transition focus:border-white/35 focus:bg-[#18181c]"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setSuggestions([]);
            setOpen(false);
            inputRef.current?.focus();
          }}
          aria-label="Clear search query"
          className="absolute right-3.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (suggestions.length > 0 || searching) && (
        <div className="animate-dropdown-in absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-white/14 bg-[#16161a]/98 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
          {searching && suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-zinc-400">
              Searching catalog...
            </div>
          ) : (
            suggestions.map((item, idx) => (
              <button
                key={`${item.index}-${item.title}`}
                type="button"
                onClick={() => handlePick(item.title)}
                className={`flex w-full items-center justify-between border-b border-white/[0.06] px-4 py-3 text-left transition last:border-none ${
                  idx === activeIndex ? "bg-white/12" : "hover:bg-white/[0.07]"
                }`}
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-medium text-white">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {item.genres?.join(" · ") || "Feature Film"}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-zinc-200">
                  <Star className="h-3 w-3 fill-zinc-200 text-zinc-200" />
                  {item.vote_average}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
