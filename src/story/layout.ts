export type Rect = { x0: number; y0: number; x1: number; y1: number };

const hit = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

let cache: Rect[] = [];
let age = 99;

/** Screen areas covered by UI (top bar, panel, cards). Refreshed every few frames. */
export function blockers(): Rect[] {
  if (++age < 8) return cache;
  age = 0;
  cache = [];
  document.querySelectorAll<HTMLElement>('[data-blocker]').forEach((el) => {
    if (el.hidden || el.classList.contains('gone')) return;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    cache.push({ x0: r.left - 6, y0: r.top - 6, x1: r.right + 6, y1: r.bottom + 6 });
  });
  return cache;
}

/** Left edge of a right-hand side panel (so speech bubbles stay clear of it). */
export function safeRight(): number {
  let x = window.innerWidth;
  for (const r of blockers()) if (r.x0 > window.innerWidth * 0.45 && r.y1 - r.y0 > window.innerHeight * 0.4) x = Math.min(x, r.x0);
  return x;
}

/** Greedy label placement: the first labels placed win; later ones that would overlap are hidden. */
export class Placer {
  private placed: Rect[] = [];
  constructor(private fixed: Rect[] = blockers()) {}

  /** Reserve an area (e.g. a speech bubble) without testing it. */
  reserve(r: Rect) {
    this.placed.push(r);
  }

  /** `x,y` is the bottom-centre anchor of a label of size `w`×`h`. */
  place(x: number, y: number, w: number, h: number, margin = 5): boolean {
    const r = { x0: x - w / 2 - margin, y0: y - h - margin, x1: x + w / 2 + margin, y1: y + margin };
    for (const f of this.fixed) if (hit(r, f)) return false;
    for (const p of this.placed) if (hit(r, p)) return false;
    this.placed.push(r);
    return true;
  }
}
