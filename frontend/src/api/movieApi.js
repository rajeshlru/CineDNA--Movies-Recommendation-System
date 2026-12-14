import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

export const fetchHealth = () => api.get("/").then((res) => res.data);
export const searchMovies = (q, limit = 8) =>
  api
    .get("/movies/search", { params: { q, limit } })
    .then((res) => res.data.results);
export const fetchFeatured = (limit = 10) =>
  api
    .get("/movies/featured", { params: { limit } })
    .then((res) => res.data.movies);
export const fetchMovieDetails = (title) =>
  api
    .get(`/movies/details/${encodeURIComponent(title)}`)
    .then((res) => res.data);
export const getRecommendations = (payload) =>
  api.post("/recommend", payload).then((res) => res.data);
export const getBlendRecommendations = (payload) =>
  api.post("/recommend/blend", payload).then((res) => res.data);
export const getVibeRecommendations = (payload) =>
  api.post("/recommend/vibe", payload).then((res) => res.data);
export const fetchInsights = () => api.get("/insights").then((res) => res.data);
