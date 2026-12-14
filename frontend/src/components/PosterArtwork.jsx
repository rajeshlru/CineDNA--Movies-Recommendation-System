import { useState } from "react";
import { Film, Star } from "lucide-react";

const GRADIENTS = [
  "from-zinc-800/80 via-[#121216] to-black",
  "from-slate-800/75 via-[#111318] to-black",
  "from-stone-800/75 via-[#141312] to-black",
  "from-neutral-800/80 via-[#121214] to-black",
];

export default function PosterArtwork({
  movie,
  className = "",
  variant = "portrait",
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const src = movie?.poster_url || null;
  const imgFailed = Boolean(src && failedSrc === src);

  const gradientIndex =
    (movie?.title?.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) ||
      0) % GRADIENTS.length;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={movie?.title || "Movie artwork"}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={className}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${GRADIENTS[gradientIndex]} ${
        variant === "landscape" ? "p-4" : "p-4"
      } text-left select-none`}
    >
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
        <span className="flex items-center gap-1.5">
          <Film className="h-3 w-3" />
          CineMatch
        </span>
        {movie?.release_year && <span>{movie.release_year}</span>}
      </div>

      <div className="my-auto space-y-1 py-2">
        <p
          className={`font-display font-bold leading-snug text-zinc-100 ${
            variant === "landscape"
              ? "line-clamp-2 text-base"
              : "line-clamp-3 text-base"
          }`}
        >
          {movie?.title}
        </p>
        {movie?.genres?.length > 0 && (
          <p className="line-clamp-1 text-[11px] font-medium text-zinc-400">
            {movie.genres.slice(0, 2).join(" · ")}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-zinc-400">
        <span>Catalog</span>
        <span className="flex items-center gap-1 font-semibold text-zinc-200">
          <Star className="h-3 w-3 fill-zinc-200 text-zinc-200" />
          {movie?.imdb_rating || movie?.vote_average || "—"}
        </span>
      </div>
    </div>
  );
}
