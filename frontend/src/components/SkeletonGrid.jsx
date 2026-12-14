export default function SkeletonGrid({
  count = 10,
  className = "grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6",
}) {
  return (
    <div className={className}>
      {Array.from({ length: Number(count) || 10 }).map((_, i) => (
        <div
          key={i}
          style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}
          className="animate-card-in"
        >
          <div className="skeleton aspect-[2/3] rounded-xl" />
          <div className="skeleton mt-3 h-3.5 w-3/4 rounded-md" />
          <div className="skeleton mt-2 h-2.5 w-1/2 rounded-md" />
        </div>
      ))}
    </div>
  );
}
