/*
  The games' pictures sit anywhere in their frames: a Bulbasaur icon has all
  its empty space above it. These find the drawing itself, so that it can be
  put in the middle of its box.
*/

/** How far the drawing's middle is from the picture's, in its own pixels. */
export function drift(
  pixels: ArrayLike<number>,
  width: number,
  height: number
): [x: number, y: number] {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  // the oldest pictures come on paper, which is no part of the drawing
  const isPaper = (at: number) =>
    [0, 1, 2].every((k) => pixels[at + k] === pixels[k]);
  const onPaper = pixels[3] > 20;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (pixels[at + 3] <= 20 || (onPaper && isPaper(at))) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  if (right < 0) return [0, 0];
  return [(left + right + 1 - width) / 2, (top + bottom + 1 - height) / 2];
}

const found = new Map<string, string>();
let canvas: HTMLCanvasElement | undefined;

function measure(image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  // the large artwork is already in the middle of its frame
  if (!width || Math.max(width, height) > 200) return '';
  canvas ??= document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return '';
  context.drawImage(image, 0, 0);
  const [x, y] = drift(
    context.getImageData(0, 0, width, height).data,
    width,
    height
  );
  const share = (by: number) =>
    `${((-100 * by) / Math.max(width, height)).toFixed(2)}%`;
  return x || y ? `${share(x)} ${share(y)}` : '';
}

/** Puts a loaded picture's drawing in the middle of its square box. */
export function centre(image: HTMLImageElement) {
  const src = image.currentSrc;
  let by = found.get(src);
  if (by === undefined) {
    try {
      by = measure(image);
    } catch {
      by = ''; // the picture may not be read
    }
    found.set(src, by);
  }
  image.style.translate = by;
}
