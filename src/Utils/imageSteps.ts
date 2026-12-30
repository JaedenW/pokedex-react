/**
 * Which picture to show now and which to fetch behind it. Lighter previews
 * stand in for a heavy picture, and when the picture changes the old one stays
 * until there is something to replace it.
 */
export function imagePlan({
  sources,
  previews,
  shown,
  failed,
}: {
  /** The picture wanted, then alternatives for when it doesn't exist */
  sources: (string | null | undefined)[];
  /** Stand-ins, lightest first */
  previews: string[];
  /** The last picture that finished loading */
  shown?: string;
  failed: string[];
}): { src?: string; next?: string; waiting: boolean } {
  const exists = (url: string | null | undefined): url is string =>
    Boolean(url) && !failed.includes(url!);
  const standIns = previews.filter(exists);
  const wanted = sources.find(exists);
  const steps = [...new Set(wanted ? [...standIns, wanted] : standIns)];
  // the wanted picture ends the list, even when it is a stand-in too
  if (wanted) steps.length = steps.indexOf(wanted) + 1;

  if (!shown) return { src: steps[0], next: undefined, waiting: false };
  const at = steps.indexOf(shown);
  if (at >= 0) return { src: shown, next: steps[at + 1], waiting: false };
  // the smallest stand-in would be a step down from what is already there
  const next = (steps[0] === previews[0] && steps[1]) || steps[0];
  return { src: next ? shown : undefined, next, waiting: Boolean(next) };
}
