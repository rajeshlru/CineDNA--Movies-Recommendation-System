import os
import re
import sys
import types
import asyncio
import pickle
from contextlib import asynccontextmanager
from typing import List, Optional, Literal

import httpx
import numpy as np
import pandas as pd
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Compatibility shim for .pkl files saved with NumPy 2.x when running on NumPy 1.x
if "numpy._core" not in sys.modules:
    _core_pkg = types.ModuleType("numpy._core")
    _core_pkg.__path__ = []
    sys.modules["numpy._core"] = _core_pkg
    sys.modules["numpy._core.numeric"] = np.core.numeric
    sys.modules["numpy._core.multiarray"] = np.core.multiarray
    sys.modules["numpy._core.umath"] = np.core.umath


class NumpyCompatUnpickler(pickle.Unpickler):
    def find_class(self, module, name):
        if module.startswith("numpy._core"):
            module = module.replace("numpy._core", "numpy.core", 1)
        return super().find_class(module, name)


def load_pickle_compat(filepath: str):
    with open(filepath, "rb") as f:
        return NumpyCompatUnpickler(f).load()


load_dotenv()

# Multi-Key OMDb + iTunes Configuration
RAW_OMDB_KEYS = os.getenv("OMDB_API_KEYS") or os.getenv("OMDB_API_KEY", "")
OMDB_API_KEYS = [
    k.strip()
    for k in RAW_OMDB_KEYS.split(",")
    if k.strip() and not k.strip().startswith("your_")
]
OMDB_BASE_URL = os.getenv("OMDB_BASE_URL", "https://www.omdbapi.com").rstrip("/")
ITUNES_SEARCH_URL = os.getenv("ITUNES_SEARCH_URL", "https://itunes.apple.com/search").rstrip("/")
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

ml_store = {}
metadata_cache: dict = {}
exhausted_omdb_keys: set = set()


def init_nltk():
    for pkg in ("stopwords", "wordnet", "omw-1.4"):
        try:
            nltk.data.find(f"corpora/{pkg}")
        except LookupError:
            nltk.download(pkg, quiet=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_nltk()
    base_dir = os.path.dirname(os.path.abspath(__file__))

    df: pd.DataFrame = load_pickle_compat(os.path.join(base_dir, "df.pkl"))
    indices = load_pickle_compat(os.path.join(base_dir, "indices.pkl"))
    tfidf_matrix = load_pickle_compat(os.path.join(base_dir, "tfidf_matrix.pkl"))
    tfidf = load_pickle_compat(os.path.join(base_dir, "tfidf.pkl"))

    df["vote_average"] = pd.to_numeric(df["vote_average"], errors="coerce").fillna(0.0)
    df["popularity"] = pd.to_numeric(df["popularity"], errors="coerce").fillna(0.0)
    df["overview"] = df["overview"].fillna("")
    df["genres"] = df["genres"].fillna("")
    df["tagline"] = df["tagline"].fillna("")
    df["title_lower"] = df["title"].astype(str).str.lower()

    max_pop = max(float(df["popularity"].quantile(0.99)), 1.0)
    df["norm_rating"] = (df["vote_average"] / 10.0).clip(0.0, 1.0)
    df["norm_popularity"] = (df["popularity"] / max_pop).clip(0.0, 1.0)

    all_genres = (
        df["genres"]
        .str.split()
        .explode()
        .value_counts()
        .head(12)
        .to_dict()
    )

    ml_store["df"] = df
    ml_store["indices"] = indices
    ml_store["tfidf_matrix"] = tfidf_matrix
    ml_store["tfidf"] = tfidf
    ml_store["feature_names"] = tfidf.get_feature_names_out()
    ml_store["stop_words"] = set(stopwords.words("english"))
    ml_store["lemmatizer"] = WordNetLemmatizer()
    ml_store["genre_counts"] = all_genres
    ml_store["http_client"] = httpx.AsyncClient(timeout=8.0)

    yield

    await ml_store["http_client"].aclose()
    ml_store.clear()


app = FastAPI(
    title="CineMatch ML Recommendation API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if ALLOWED_ORIGINS != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------- Pydantic Schemas -------------------- #
class RecommendRequest(BaseModel):
    title: str = Field(..., min_length=1)
    top_n: int = Field(default=12, ge=1, le=30)
    ranking_mode: Literal["pure_similarity", "weighted_rating", "popularity_boost"] = "pure_similarity"
    min_rating: float = Field(default=0.0, ge=0.0, le=10.0)
    genre_filter: Optional[str] = None


class BlendRequest(BaseModel):
    titles: List[str] = Field(..., min_length=2, max_length=4)
    top_n: int = Field(default=12, ge=1, le=30)
    ranking_mode: Literal["pure_similarity", "weighted_rating", "popularity_boost"] = "pure_similarity"
    min_rating: float = Field(default=0.0, ge=0.0, le=10.0)


class VibeRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=500)
    top_n: int = Field(default=12, ge=1, le=30)
    min_rating: float = Field(default=0.0, ge=0.0, le=10.0)
    genre_filter: Optional[str] = None


# -------------------- Helper Functions -------------------- #
def preprocess_text(text: str) -> str:
    text = re.sub(r"[^a-zA-Z\s]", "", str(text).lower())
    stop_words = ml_store["stop_words"]
    lemmatizer = ml_store["lemmatizer"]
    words = [lemmatizer.lemmatize(w) for w in text.split() if w not in stop_words]
    return " ".join(words)


def resolve_index(title: str) -> int:
    indices = ml_store["indices"]
    df = ml_store["df"]
    if title in indices:
        idx = indices[title]
        return int(idx.iloc[0]) if isinstance(idx, pd.Series) else int(idx)

    matches = df.index[df["title_lower"] == title.strip().lower()].tolist()
    if matches:
        return int(matches[0])
    raise HTTPException(status_code=404, detail=f"Movie '{title}' not found in dataset.")


def extract_shared_keywords(query_vec, candidate_idx: int, top_k: int = 5) -> List[str]:
    tfidf_matrix = ml_store["tfidf_matrix"]
    feature_names = ml_store["feature_names"]
    cand_vec = tfidf_matrix[candidate_idx]

    overlap = query_vec.multiply(cand_vec)
    if overlap.nnz == 0:
        return []

    coo = overlap.tocoo()
    top_order = np.argsort(coo.data)[::-1][:top_k]
    return [str(feature_names[coo.col[i]]) for i in top_order]

async def fetch_omdb_with_fallback(title: str) -> dict:
    if not OMDB_API_KEYS:
        return {}

    client: httpx.AsyncClient = ml_store["http_client"]
    active_keys = [k for k in OMDB_API_KEYS if k not in exhausted_omdb_keys]
    if not active_keys:
        exhausted_omdb_keys.clear()
        active_keys = list(OMDB_API_KEYS)

    for key in active_keys:
        try:
            # 1. Try exact title match (without restricting type="movie" so TV films/docs match too)
            res = await client.get(OMDB_BASE_URL, params={"apikey": key, "t": title})
            data = res.json()
            error_msg = str(data.get("Error", "")).lower()

            if res.status_code in (401, 429) or "limit" in error_msg:
                exhausted_omdb_keys.add(key)
                continue

            if data.get("Response") == "True" and data.get("Poster") not in (None, "", "N/A"):
                return data

            # 2. Fallback to OMDb search endpoint (`s=`) if exact match missed or had no poster
            search_res = await client.get(OMDB_BASE_URL, params={"apikey": key, "s": title})
            search_data = search_res.json()
            if search_data.get("Response") == "True":
                candidates = search_data.get("Search", [])
                with_poster = [c for c in candidates if c.get("Poster") and c.get("Poster") != "N/A"]
                if with_poster:
                    best = with_poster[0]
                    return {
                        **data,
                        "imdbID": data.get("imdbID") or best.get("imdbID"),
                        "Poster": best.get("Poster"),
                        "Year": data.get("Year") or best.get("Year"),
                    }
            return data if data.get("Response") == "True" else {}
        except Exception:
            continue

    return {}


async def fetch_itunes_media(title: str, year: Optional[str] = None) -> dict:
    client: httpx.AsyncClient = ml_store["http_client"]
    search_term = f"{title} {year}" if year else title
    try:
        res = await client.get(
            ITUNES_SEARCH_URL,
            params={"term": search_term, "media": "movie", "entity": "movie", "limit": 5},
        )
        results = res.json().get("results", [])
        if not results and year:
            # Retry without year if year narrowed too much
            res = await client.get(
                ITUNES_SEARCH_URL,
                params={"term": title, "media": "movie", "entity": "movie", "limit": 5},
            )
            results = res.json().get("results", [])

        if not results:
            return {}

        title_lower = title.strip().lower()
        # Prefer exact title match that actually has a playable previewUrl trailer
        for item in results:
            track_name = str(item.get("trackName", "")).strip().lower()
            if track_name == title_lower and item.get("previewUrl"):
                return item

        # Next prefer any candidate with a playable previewUrl
        for item in results:
            if item.get("previewUrl"):
                return item

        return results[0]
    except Exception:
        return {}

async def fetch_youtube_trailer_id(title: str, year: Optional[str] = None) -> Optional[str]:
    client: httpx.AsyncClient = ml_store["http_client"]
    query = f"{title} {year or ''} official trailer".strip()
    try:
        res = await client.get(
            "https://www.youtube.com/results",
            params={"search_query": query},
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                "Accept-Language": "en-US,en;q=0.9",
            },
        )
        # Extract first valid 11-char YouTube videoId from initial search payload
        matches = re.findall(r'"videoId":"([a-zA-Z0-9_-]{11})"', res.text)
        for vid in matches:
            if vid:
                return vid
        return None
    except Exception:
        return None


async def fetch_movie_media(title: str, include_trailer: bool = False) -> dict:
    cache_key = f"{title.lower()}::{include_trailer}"
    if cache_key in metadata_cache:
        return metadata_cache[cache_key]

    omdb_data = await fetch_omdb_with_fallback(title)
    release_year = omdb_data.get("Year")
    clean_year = release_year[:4] if release_year and len(str(release_year)) >= 4 else None

    need_itunes = include_trailer or not omdb_data.get("Poster") or omdb_data.get("Poster") == "N/A"
    itunes_data = await fetch_itunes_media(title, clean_year) if need_itunes else {}

    poster = omdb_data.get("Poster")
    if not poster or poster == "N/A":
        art = itunes_data.get("artworkUrl100")
        poster = art.replace("100x100bb", "600x600bb") if art else None

    if not clean_year and itunes_data.get("releaseDate"):
        clean_year = str(itunes_data["releaseDate"])[:4]

    itunes_trailer = itunes_data.get("previewUrl") if include_trailer else None
    youtube_video_id = None
    if include_trailer and not itunes_trailer:
        youtube_video_id = await fetch_youtube_trailer_id(title, clean_year)

    yt_query = f"{title} {clean_year or ''} official trailer".strip().replace(" ", "+")
    youtube_search_url = f"https://www.youtube.com/results?search_query={yt_query}"

    result_data = {
        "imdb_id": omdb_data.get("imdbID"),
        "poster_url": poster,
        "release_year": clean_year,
        "runtime": omdb_data.get("Runtime") if omdb_data.get("Runtime") != "N/A" else None,
        "director": omdb_data.get("Director") if omdb_data.get("Director") != "N/A" else None,
        "actors": omdb_data.get("Actors") if omdb_data.get("Actors") != "N/A" else None,
        "imdb_rating": omdb_data.get("imdbRating") if omdb_data.get("imdbRating") != "N/A" else None,
        "trailer_url": itunes_trailer,
        "youtube_video_id": youtube_video_id,
        "youtube_embed_url": (
            f"https://www.youtube.com/embed/{youtube_video_id}?autoplay=1&rel=0"
            if youtube_video_id
            else None
        ),
        "youtube_trailer_search": youtube_search_url,
    }

    metadata_cache[cache_key] = result_data
    return result_data


async def build_movie_cards(
    candidate_indices: List[int],
    sim_scores: np.ndarray,
    final_scores: np.ndarray,
    query_vec,
    include_trailers: bool = False,
) -> List[dict]:
    df: pd.DataFrame = ml_store["df"]
    rows = [df.iloc[idx] for idx in candidate_indices]

    media_tasks = [
        fetch_movie_media(str(row["title"]), include_trailer=include_trailers)
        for row in rows
    ]
    media_results = await asyncio.gather(*media_tasks)

    cards = []
    for idx, row, media in zip(candidate_indices, rows, media_results):
        shared_terms = extract_shared_keywords(query_vec, idx, top_k=5)
        cards.append(
            {
                "index": int(idx),
                "title": str(row["title"]),
                "overview": str(row["overview"]),
                "genres": str(row["genres"]).split() if row["genres"] else [],
                "tagline": str(row["tagline"]),
                "vote_average": round(float(row["vote_average"]), 1),
                "popularity": round(float(row["popularity"]), 1),
                "similarity_score": round(float(sim_scores[idx]) * 100, 1),
                "hybrid_score": round(float(final_scores[idx]) * 100, 1),
                "matched_keywords": shared_terms,
                **media,
            }
        )
    return cards


def rank_and_filter(
    sim_scores: np.ndarray,
    exclude_indices: set,
    top_n: int,
    ranking_mode: str = "pure_similarity",
    min_rating: float = 0.0,
    genre_filter: Optional[str] = None,
) -> tuple[List[int], np.ndarray]:
    df: pd.DataFrame = ml_store["df"]

    if ranking_mode == "weighted_rating":
        final_scores = (0.75 * sim_scores) + (0.25 * df["norm_rating"].to_numpy())
    elif ranking_mode == "popularity_boost":
        final_scores = (0.80 * sim_scores) + (0.20 * df["norm_popularity"].to_numpy())
    else:
        final_scores = sim_scores.copy()

    sorted_indices = np.argsort(final_scores)[::-1]
    selected = []
    genre_lower = genre_filter.strip().lower() if genre_filter else None

    for idx in sorted_indices:
        idx_int = int(idx)
        if idx_int in exclude_indices:
            continue
        if float(df.at[idx_int, "vote_average"]) < min_rating:
            continue
        if genre_lower and genre_lower not in str(df.at[idx_int, "genres"]).lower():
            continue
        selected.append(idx_int)
        if len(selected) >= top_n:
            break

    return selected, final_scores


# -------------------- API Endpoints -------------------- #
@app.get("/")
def root():
    return {
        "status": "online",
        "service": "CineMatch ML Recommendation Engine",
        "omdb_keys_loaded": len(OMDB_API_KEYS),
        "omdb_keys_active": len([k for k in OMDB_API_KEYS if k not in exhausted_omdb_keys]),
    }


@app.get("/health")
def health():
    df = ml_store["df"]
    return {
        "status": "healthy",
        "indexed_movies": int(len(df)),
        "vocabulary_size": int(len(ml_store["feature_names"])),
    }


@app.get("/movies/search")
async def search_movies(q: str = Query(..., min_length=1), limit: int = Query(10, ge=1, le=25)):
    df: pd.DataFrame = ml_store["df"]
    query_lower = q.strip().lower()

    starts_with = df[df["title_lower"].str.startswith(query_lower, na=False)]
    contains = df[
        df["title_lower"].str.contains(re.escape(query_lower), na=False)
        & ~df.index.isin(starts_with.index)
    ]

    combined = pd.concat([starts_with, contains]).sort_values(by="popularity", ascending=False).head(limit)

    results = []
    for idx, row in combined.iterrows():
        results.append(
            {
                "index": int(idx),
                "title": str(row["title"]),
                "vote_average": round(float(row["vote_average"]), 1),
                "genres": str(row["genres"]).split()[:3],
            }
        )
    return {"results": results}


@app.get("/movies/featured")
async def get_featured_movies(limit: int = Query(10, ge=1, le=20)):
    df: pd.DataFrame = ml_store["df"]
    top_df = df[df["vote_average"] >= 7.0].sort_values(by="popularity", ascending=False).head(limit)
    indices_list = [int(i) for i in top_df.index]
    dummy_scores = np.ones(len(df))
    query_vec = ml_store["tfidf_matrix"][indices_list[0]]
    cards = await build_movie_cards(indices_list, dummy_scores, dummy_scores, query_vec, include_trailers=False)
    return {"movies": cards}


@app.get("/movies/details/{title}")
async def get_movie_details(title: str):
    idx = resolve_index(title)
    df: pd.DataFrame = ml_store["df"]
    row = df.iloc[idx]
    media = await fetch_movie_media(str(row["title"]), include_trailer=True)
    return {
        "index": idx,
        "title": str(row["title"]),
        "overview": str(row["overview"]),
        "genres": str(row["genres"]).split() if row["genres"] else [],
        "tagline": str(row["tagline"]),
        "vote_average": round(float(row["vote_average"]), 1),
        "popularity": round(float(row["popularity"]), 1),
        **media,
    }


@app.post("/recommend")
async def recommend_movies(req: RecommendRequest):
    idx = resolve_index(req.title)
    tfidf_matrix = ml_store["tfidf_matrix"]
    query_vec = tfidf_matrix[idx]

    sim_scores = cosine_similarity(query_vec, tfidf_matrix).flatten()
    selected_indices, final_scores = rank_and_filter(
        sim_scores=sim_scores,
        exclude_indices={idx},
        top_n=req.top_n,
        ranking_mode=req.ranking_mode,
        min_rating=req.min_rating,
        genre_filter=req.genre_filter,
    )

    seed_task = get_movie_details(req.title)
    rec_task = build_movie_cards(selected_indices, sim_scores, final_scores, query_vec, include_trailers=False)
    seed_movie, recommendations = await asyncio.gather(seed_task, rec_task)

    return {
        "seed_movie": seed_movie,
        "ranking_mode": req.ranking_mode,
        "recommendations": recommendations,
    }


@app.post("/recommend/blend")
async def recommend_blend(req: BlendRequest):
    idx_list = [resolve_index(t) for t in req.titles]
    tfidf_matrix = ml_store["tfidf_matrix"]

    mean_vec = csr_matrix(tfidf_matrix[idx_list].mean(axis=0))

    sim_scores = cosine_similarity(mean_vec, tfidf_matrix).flatten()
    selected_indices, final_scores = rank_and_filter(
        sim_scores=sim_scores,
        exclude_indices=set(idx_list),
        top_n=req.top_n,
        ranking_mode=req.ranking_mode,
        min_rating=req.min_rating,
    )

    recommendations = await build_movie_cards(
        selected_indices, sim_scores, final_scores, mean_vec, include_trailers=False
    )
    return {
        "blend_titles": req.titles,
        "recommendations": recommendations,
    }


@app.post("/recommend/vibe")
async def recommend_by_vibe(req: VibeRequest):
    cleaned_prompt = preprocess_text(req.prompt)
    if not cleaned_prompt.strip():
        raise HTTPException(status_code=400, detail="Please enter more descriptive keywords.")

    tfidf = ml_store["tfidf"]
    tfidf_matrix = ml_store["tfidf_matrix"]
    query_vec = tfidf.transform([cleaned_prompt])

    if query_vec.nnz == 0:
        raise HTTPException(
            status_code=404,
            detail="No matching terms found in vocabulary. Try describing plot themes, genres, or settings.",
        )

    sim_scores = cosine_similarity(query_vec, tfidf_matrix).flatten()
    selected_indices, final_scores = rank_and_filter(
        sim_scores=sim_scores,
        exclude_indices=set(),
        top_n=req.top_n,
        ranking_mode="pure_similarity",
        min_rating=req.min_rating,
        genre_filter=req.genre_filter,
    )

    recommendations = await build_movie_cards(
        selected_indices, sim_scores, final_scores, query_vec, include_trailers=False
    )
    return {
        "prompt": req.prompt,
        "processed_tokens": cleaned_prompt.split(),
        "recommendations": recommendations,
    }


@app.get("/insights")
def get_model_insights():
    df: pd.DataFrame = ml_store["df"]
    return {
        "total_movies": int(len(df)),
        "tfidf_features": int(ml_store["tfidf_matrix"].shape[1]),
        "ngram_range": [1, 2],
        "avg_rating": round(float(df["vote_average"].mean()), 2),
        "top_genres": [
            {"genre": k, "count": int(v)} for k, v in ml_store["genre_counts"].items()
        ],
    }