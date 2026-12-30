/*
  Pictures share the connection with the data of the page being opened, so the
  ones still on their way are put on hold while a page loads.
*/
const background = new Set<HTMLImageElement>();

/** Loads a picture out of sight. Returns a function that gives up on it. */
export function loadImage(
  src: string,
  onLoad: () => void,
  onError: () => void
) {
  const image = new Image();
  const stop = () => {
    background.delete(image);
    image.onload = image.onerror = null;
  };
  image.onload = () => {
    stop();
    onLoad();
  };
  image.onerror = () => {
    stop();
    onError();
  };
  background.add(image);
  image.src = src;
  return () => {
    stop();
    image.removeAttribute('src');
  };
}

/** Stops unfinished pictures in `root`. Returns a function to resume them. */
export function holdImages(root: ParentNode | null) {
  const held = [...(root?.querySelectorAll('img') ?? []), ...background]
    .filter((image) => !image.complete)
    .map((image) => [image, image.src] as const);
  for (const [image] of held) image.removeAttribute('src');
  return () => {
    for (const [image, src] of held) {
      const wanted = image.isConnected || background.has(image);
      if (wanted && !image.hasAttribute('src')) image.src = src;
    }
  };
}
