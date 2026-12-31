import { useRef } from 'react';

const START = 10;   // finger movement before we decide: sideways or scrolling
const FAR = 50;     // sideways distance that counts as a swipe

/**
 * Changes a photo only on a clear sideways swipe. Scrolling, soft touches and two fingers do nothing.
 * onSwipe(1) = next photo (finger moves left), onSwipe(-1) = previous photo.
 * Spread the result on the photo box, which also needs the class "swipe-x".
 */
export function useSwipe(onSwipe) {
  const s = useRef(null);
  const stop = () => { s.current = null; };
  const look = t => {
    const g = s.current, dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.side && Math.hypot(dx, dy) > START) {
      if (Math.abs(dx) > Math.abs(dy) * 1.5) g.side = true; else stop();   // the first movement decides, so a drifting scroll never counts
    }
    return { dx, dy };
  };
  return {
    onTouchStart: e => { const t = e.touches[0]; s.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, side: false } : null; },
    onTouchMove: e => { if (s.current) { if (e.touches.length > 1) stop(); else look(e.touches[0]); } },
    onTouchEnd: e => {
      if (!s.current) return;
      const { dx, dy } = look(e.changedTouches[0]), side = s.current?.side;
      stop();
      if (!side) return;
      if (e.cancelable) e.preventDefault();   // a swipe, even a short one, must not open the home
      if (Math.abs(dx) >= FAR && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
    },
    onTouchCancel: stop,
  };
}
/** The next photo number for a swipe. It stops at the first and last photo instead of jumping around. */
export const step = (i, by, count) => Math.max(0, Math.min(count - 1, i + by));
