import { useLayoutEffect, useRef } from 'react';
import { biomeOf, paint, pixelate, type Scene } from '../Utils/scenery';
import { cn } from '../Utils/cn';

/**
 * The place a battle is in, which is the kind the opponent comes from. It is
 * painted once, at the size given, and stretched from there.
 */
export function Backdrop({
  type,
  w,
  h,
  horizon,
  stands = [],
  shades,
  c,
}: {
  /** The opponent's first type */
  type: string;
  w: number;
  h: number;
  /** All in the same pixels as the size */
  horizon: number;
  stands?: { x: number; y: number; r: number }[];
  /** For a handheld with pixels to see: how many shades of each colour it had */
  shades?: number;
  c?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const biome = biomeOf(type);
  const scale = shades ? 1 : 1200 / w;
  const places = JSON.stringify(stands);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const [W, H] = [ctx.canvas.width, ctx.canvas.height];
    const scene: Scene = {
      biome,
      horizon: horizon / h,
      stands: (JSON.parse(places) as typeof stands).map(({ x, y, r }) => ({
        x: x / w,
        y: y / h,
        r: r / w,
      })),
      grain: shades ? 1 : W / 500,
    };
    paint(ctx, W, H, scene);
    if (shades) {
      const picture = ctx.getImageData(0, 0, W, H);
      pixelate(picture, shades);
      ctx.putImageData(picture, 0, 0);
    }
  }, [biome, horizon, h, w, places, shades]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
      className={cn('ab backdrop', shades ? 'px' : null, c)}
      style={{ '--tall': h } as React.CSSProperties}
    />
  );
}
