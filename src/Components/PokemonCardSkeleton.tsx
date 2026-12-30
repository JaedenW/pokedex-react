// Placeholder with the same box as PokemonCard, so cards swap in without
// shifting the layout while their data loads
function PokemonCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-full min-h-44 animate-pulse rounded-frame bg-sunken p-4"
    >
      <div className="h-6 w-28 max-w-full rounded-badge bg-line" />
      <div className="mt-2 h-4 w-12 rounded-badge bg-line" />
      {/* as tall as the picture */}
      <div className="h-28 sm:h-32" />
    </div>
  );
}

export default PokemonCardSkeleton;
