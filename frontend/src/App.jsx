import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { MovieProvider, useMovieContext } from "./context/MovieContext";
import Sidebar from "./components/Sidebar";
import SearchSpotlight from "./components/SearchSpotlight";
import TrailerTheater from "./components/TrailerTheater";
import GetStartedPage from "./pages/GetStartedPage";
import DiscoverPage from "./pages/DiscoverPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import BlendPage from "./pages/BlendPage";
import VibePage from "./pages/VibePage";
import MovieDetailPage from "./pages/MovieDetailPage";
import WatchlistPage from "./pages/WatchlistPage";
import InsightsPage from "./pages/InsightsPage";
import HistoryPage from "./pages/HistoryPage";
import HowItWorksPage from "./pages/HowItWorksPage";
import ProfilePage from "./pages/ProfilePage";

function AppShell() {
  const { ambientTheme } = useMovieContext();
  const { user, isGuest, authLoading } = useAuth();
  const location = useLocation();

  const [hasEnteredTab, setHasEnteredTab] = useState(() => {
    try {
      return sessionStorage.getItem("cinedna_entered") === "true";
    } catch {
      return false;
    }
  });

  // Reset entry flag when signed out or guest session ends
  useEffect(() => {
    if (!authLoading && !user && !isGuest) {
      setHasEnteredTab(false);
    }
  }, [authLoading, user, isGuest]);

  if (authLoading) {
    return <div className="min-h-screen bg-[#04060c]" />;
  }

  // Keep GetStartedPage mounted until BOTH auth succeeds AND the CineDNA C-break animation finishes
  if (
    (!user && !isGuest) ||
    !hasEnteredTab ||
    location.pathname === "/welcome"
  ) {
    return (
      <GetStartedPage
        targetPath={
          location.pathname === "/" || location.pathname === "/welcome"
            ? "/discover"
            : location.pathname
        }
        onAnimationComplete={() => setHasEnteredTab(true)}
      />
    );
  }

  const isDiscover =
    location.pathname === "/" || location.pathname === "/discover";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#08090c] text-[#b4b9c4] selection:bg-[#2563eb]/30 selection:text-white">
      {/* Subtle Dynamic Ambient Poster Theme Glow */}
      <div
        aria-hidden="true"
        className="animate-breathe pointer-events-none fixed inset-0 z-0 transition-all duration-1000 ease-out"
        style={{
          background: `
            radial-gradient(ellipse 80% 45% at 50% -5%, ${ambientTheme.primary}, transparent 72%),
            radial-gradient(ellipse 55% 40% at 85% 20%, ${ambientTheme.secondary}, transparent 68%)
          `,
        }}
      />

      {/* Cinema vignette */}
      <div
        aria-hidden="true"
        className="vignette pointer-events-none fixed inset-0 z-0"
      />

      <div className="relative z-10 flex min-h-screen">
        <Sidebar />
        {/* Full-bleed on Discover so HeroBanner runs behind floating sidebar; padded on inner pages */}
        <main className={`min-w-0 flex-1 ${isDiscover ? "" : "md:pl-[88px]"}`}>
          <div key={location.pathname} className="animate-page-in">
            <Routes>
              <Route path="/" element={<DiscoverPage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route
                path="/recommendations"
                element={<RecommendationsPage />}
              />
              <Route path="/blend" element={<BlendPage />} />
              <Route path="/vibe" element={<VibePage />} />
              <Route path="/movie/:title" element={<MovieDetailPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="*" element={<Navigate to="/discover" replace />} />
            </Routes>
          </div>
        </main>
      </div>

      <SearchSpotlight />
      <TrailerTheater />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MovieProvider>
          <AppShell />
        </MovieProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
