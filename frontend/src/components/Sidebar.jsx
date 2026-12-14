import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Compass,
  SlidersHorizontal,
  Layers,
  Wand2,
  Bookmark,
  BarChart3,
  History,
  BookOpen,
  Search,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useMovieContext } from "../context/MovieContext";
import { useAuth } from "../context/AuthContext";

const PIN_KEY = "cinematch_sidebar_pinned";

function CineMark({ className = "h-9 w-9" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id="cineMarkGrad"
          x1="4"
          y1="4"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
        <linearGradient
          id="cinePlayGrad"
          x1="15"
          y1="13"
          x2="28"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <radialGradient id="cineMarkGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0f1218" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill="url(#cineMarkGlow)" />
      <circle
        cx="20"
        cy="20"
        r="15.5"
        stroke="url(#cineMarkGrad)"
        strokeWidth="1.9"
        strokeOpacity="0.95"
      />
      <circle
        cx="20"
        cy="20"
        r="11.2"
        stroke="#ffffff"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="2.5 3"
      />
      <circle cx="20" cy="7.2" r="1.45" fill="#f8fafc" />
      <circle cx="20" cy="32.8" r="1.45" fill="#f8fafc" />
      <circle cx="7.2" cy="20" r="1.45" fill="#f8fafc" />
      <circle cx="32.8" cy="20" r="1.45" fill="#f8fafc" />
      <path d="M16 13.2L27.4 20L16 26.8V13.2Z" fill="url(#cinePlayGrad)" />
    </svg>
  );
}

export default function Sidebar() {
  const { watchlist, recentlyViewed, setSearchOpen } = useMovieContext();
  const { user, isGuest, displayName, profilePhoto, logout } = useAuth();
  const navigate = useNavigate();

  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinned] = useState(() => {
    try {
      return localStorage.getItem(PIN_KEY) === "true";
    } catch {
      return false;
    }
  });
  const mobileCloseTimer = useRef(null);

  const expanded = pinned || hovered;

  const handleSignOut = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setMobileOpen(false);
    await logout();
    navigate("/welcome", { replace: true });
  };

  const openMobileMenu = () => {
    if (mobileCloseTimer.current) clearTimeout(mobileCloseTimer.current);
    setMobileOpen(true);
  };

  const scheduleMobileClose = () => {
    if (mobileCloseTimer.current) clearTimeout(mobileCloseTimer.current);
    mobileCloseTimer.current = setTimeout(() => {
      setMobileOpen(false);
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (mobileCloseTimer.current) clearTimeout(mobileCloseTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navItems = [
    { to: "/", label: "Discover", icon: Compass, end: true },
    {
      to: "/recommendations",
      label: "Recommendations",
      icon: SlidersHorizontal,
    },
    { to: "/blend", label: "Blend", icon: Layers },
    { to: "/vibe", label: "Vibe AI", icon: Wand2 },
    {
      to: "/watchlist",
      label: "Watchlist",
      icon: Bookmark,
      badge: watchlist.length,
    },
    { to: "/insights", label: "Insights", icon: BarChart3 },
    {
      to: "/history",
      label: "History",
      icon: History,
      badge: recentlyViewed.length,
    },
    { to: "/how-it-works", label: "How It Works", icon: BookOpen },
  ];

  const userInitial = (displayName || "G").charAt(0).toUpperCase();

  return (
    <>
      <aside
        aria-label="Primary sidebar navigation"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col justify-between py-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex ${
          expanded ? "w-[216px]" : "w-[66px]"
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-y-0 left-0 -z-10 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            expanded ? "w-[270px] opacity-100" : "w-[86px] opacity-90"
          }`}
          style={{
            background: expanded
              ? "linear-gradient(90deg, rgba(10,11,14,0.92) 0%, rgba(10,11,14,0.72) 55%, rgba(10,11,14,0) 100%)"
              : "linear-gradient(90deg, rgba(10,11,14,0.78) 0%, rgba(10,11,14,0.28) 65%, rgba(10,11,14,0) 100%)",
          }}
        />

        {/* Top Cinema Brand Logo */}
        <div className="flex items-center justify-between px-3.5 pt-1">
          <NavLink
            to="/"
            className="group flex items-center gap-3 overflow-hidden"
            title="CineDNA Home"
          >
            <CineMark className="h-9 w-9 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105" />
            <div
              className={`flex items-center gap-2 whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                expanded
                  ? "translate-x-0 opacity-100"
                  : "pointer-events-none -translate-x-3 opacity-0"
              }`}
            >
              <span className="font-display text-base font-extrabold tracking-tight text-white">
                CineDNA
              </span>
            </div>
          </NavLink>
        </div>

        {/* Compact Borderless Navigation Stack */}
        <nav className="no-scrollbar my-auto flex flex-col gap-3.5 overflow-y-auto px-3.5 py-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            title={!expanded ? "Search" : undefined}
            aria-label="Quick search movies"
            className="group flex items-center gap-3.5 py-1 text-left text-white/50 transition-colors duration-300 hover:text-white"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center">
              <Search
                className="h-[22px] w-[22px] transition-transform duration-300 group-hover:scale-110"
                strokeWidth={1.85}
              />
            </span>
            <span
              className={`whitespace-nowrap text-[14.5px] font-medium tracking-wide transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                expanded
                  ? "translate-x-0 opacity-100"
                  : "pointer-events-none -translate-x-3 opacity-0"
              }`}
            >
              Search
            </span>
          </button>

          {navItems.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={!expanded ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center gap-3.5 py-1 transition-all duration-300 ${
                  isActive ? "text-white" : "text-white/45 hover:text-white/90"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                    <Icon
                      className={`transition-all duration-300 ${
                        isActive
                          ? "h-[23px] w-[23px] scale-110 text-white brightness-125 drop-shadow-[0_0_14px_rgba(255,255,255,1)]"
                          : "h-[22px] w-[22px] text-white/45 group-hover:scale-110 group-hover:text-white"
                      }`}
                      strokeWidth={isActive ? 2.5 : 1.8}
                    />
                    {!expanded && badge > 0 && (
                      <span className="absolute -right-1.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-sky-400 px-1 text-[9px] font-extrabold text-slate-950 shadow-[0_0_8px_rgba(56,189,248,0.85)]">
                        {badge}
                      </span>
                    )}
                  </span>

                  <span
                    className={`flex flex-1 items-center justify-between whitespace-nowrap text-[14.5px] tracking-wide transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? "font-extrabold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                        : "font-medium"
                    } ${
                      expanded
                        ? "translate-x-0 opacity-100"
                        : "pointer-events-none -translate-x-3 opacity-0"
                    }`}
                  >
                    <span>{label}</span>
                    {badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? "bg-sky-400 text-slate-950"
                            : "bg-white/15 text-white"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom My Profile Avatar + Sign Out */}
        {(user || isGuest) && (
          <div className="px-3.5 pt-2">
            <div className="flex items-center gap-2">
              <NavLink
                to="/profile"
                title={!expanded ? `${displayName} · My Profile` : undefined}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5 text-left text-white/75 transition hover:text-white"
              >
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={displayName || "Profile"}
                    className="h-10 w-10 shrink-0 rounded-full border border-sky-400/60 object-cover shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sky-300/60 bg-gradient-to-br from-[#e11d48] via-[#7c3aed] to-[#0284c7] font-display text-base font-black tracking-normal text-white shadow-[0_0_16px_rgba(56,189,248,0.45)]">
                    {userInitial}
                  </span>
                )}

                <div
                  className={`min-w-0 flex-1 whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    expanded
                      ? "translate-x-0 opacity-100"
                      : "pointer-events-none -translate-x-3 opacity-0"
                  }`}
                >
                  <p className="truncate text-xs font-extrabold text-white">
                    {displayName}
                  </p>
                  <p className="text-[10px] font-medium text-sky-300/80">
                    My Profile
                  </p>
                </div>
              </NavLink>

              {expanded && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title={isGuest ? "Sign In" : "Sign Out"}
                  aria-label="Sign Out"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/60 transition hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Top Hamburger Trigger Only */}
      <div
        onMouseEnter={openMobileMenu}
        className="pointer-events-none fixed top-3 left-3 z-40 md:hidden"
      >
        <button
          type="button"
          onMouseEnter={openMobileMenu}
          onClick={openMobileMenu}
          aria-label="Open navigation menu"
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] text-white/90 shadow-lg backdrop-blur-2xl transition duration-300 hover:bg-white/[0.14] active:scale-95"
        >
          <Menu className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </button>
      </div>

      {/* Mobile Frosted Glass Sidebar Overlay */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] transition-opacity duration-300 md:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={openMobileMenu}
            onMouseLeave={scheduleMobileClose}
            className="fixed inset-y-0 left-0 flex w-[238px] max-w-[78vw] flex-col justify-between py-5 shadow-[12px_0_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(120% 42% at 22% 18%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 68%), radial-gradient(110% 45% at 18% 82%, rgba(96,165,250,0.07) 0%, rgba(15,18,24,0) 70%), linear-gradient(180deg, rgba(16,19,25,0.86) 0%, rgba(12,14,19,0.82) 50%, rgba(15,18,24,0.88) 100%)",
            }}
          >
            {/* Top Logo + Close */}
            <div className="flex items-center justify-between px-4 pt-1">
              <NavLink
                to="/"
                onClick={() => setMobileOpen(false)}
                className="group flex items-center gap-3 overflow-hidden"
                title="CineDNA Home"
              >
                <CineMark className="h-9 w-9 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105" />
                <span className="font-display text-base font-extrabold tracking-tight text-white">
                  CineDNA
                </span>
              </NavLink>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-white/75 backdrop-blur-md transition hover:bg-white/[0.15] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Borderless Navigation Stack */}
            <nav className="no-scrollbar my-auto flex flex-col gap-3.5 overflow-y-auto px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                aria-label="Quick search movies"
                className="group flex items-center gap-3.5 py-1 text-left text-white/60 transition-colors duration-300 hover:text-white"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                  <Search
                    className="h-[22px] w-[22px] transition-transform duration-300 group-hover:scale-110"
                    strokeWidth={1.85}
                  />
                </span>
                <span className="whitespace-nowrap text-[14.5px] font-medium tracking-wide">
                  Search
                </span>
              </button>

              {navItems.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3.5 py-1 transition-all duration-300 ${
                      isActive
                        ? "text-white"
                        : "text-white/55 hover:text-white/95"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                        <Icon
                          className={`transition-all duration-300 ${
                            isActive
                              ? "h-[23px] w-[23px] scale-110 text-white brightness-125 drop-shadow-[0_0_16px_rgba(255,255,255,1)]"
                              : "h-[22px] w-[22px] text-white/55 group-hover:scale-110 group-hover:text-white"
                          }`}
                          strokeWidth={isActive ? 2.5 : 1.8}
                        />
                      </span>

                      <span
                        className={`flex flex-1 items-center justify-between whitespace-nowrap text-[14.5px] tracking-wide transition-all duration-300 ${
                          isActive
                            ? "font-extrabold text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.55)]"
                            : "font-medium"
                        }`}
                      >
                        <span>{label}</span>
                        {badge > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-white/12 text-white/80"
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Mobile My Profile + Sign Out */}
            {(user || isGuest) && (
              <div className="border-t border-white/10 px-4 pt-3">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2">
                  <NavLink
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-white/90 hover:text-white"
                  >
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt={displayName}
                        className="h-8 w-8 shrink-0 rounded-full border border-sky-400/60 object-cover"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-400/50 bg-gradient-to-br from-rose-500/25 via-violet-500/20 to-sky-500/25 font-display text-xs font-black text-white">
                        {userInitial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {displayName}
                      </p>
                      <p className="text-[10px] text-sky-300">My Profile</p>
                    </div>
                  </NavLink>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Sign Out"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300 transition hover:bg-rose-500 hover:text-white"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
