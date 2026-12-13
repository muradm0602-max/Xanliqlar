// Pure 2D camera maths. screen = world * scale + (x, y).

export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const MIN_SCALE = 0.5;
export const MAX_SCALE = 8;

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function screenToWorld(cam: Camera, sx: number, sy: number): Point {
  return { x: (sx - cam.x) / cam.scale, y: (sy - cam.y) / cam.scale };
}

export function worldToScreen(cam: Camera, wx: number, wy: number): Point {
  return { x: wx * cam.scale + cam.x, y: wy * cam.scale + cam.y };
}

/** Zoom by `factor`, keeping the world point under the cursor fixed. */
export function zoomAt(cam: Camera, sx: number, sy: number, factor: number): Camera {
  const scale = clampScale(cam.scale * factor);
  const w = screenToWorld(cam, sx, sy);
  return { scale, x: sx - w.x * scale, y: sy - w.y * scale };
}

export function pan(cam: Camera, dx: number, dy: number): Camera {
  return { ...cam, x: cam.x + dx, y: cam.y + dy };
}

/** Largest scale that shows the whole world with a margin, centred. */
export function fitCamera(worldW: number, worldH: number, screenW: number, screenH: number, margin = 24): Camera {
  const scale = clampScale(Math.min((screenW - 2 * margin) / worldW, (screenH - 2 * margin) / worldH));
  return { scale, x: (screenW - worldW * scale) / 2, y: (screenH - worldH * scale) / 2 };
}

/** Keeps at least `keep` screen pixels of the world visible so it cannot be lost off-screen. */
export function constrain(cam: Camera, worldW: number, worldH: number, screenW: number, screenH: number, keep = 80): Camera {
  const w = worldW * cam.scale;
  const h = worldH * cam.scale;
  const x = Math.min(screenW - keep, Math.max(keep - w, cam.x));
  const y = Math.min(screenH - keep, Math.max(keep - h, cam.y));
  return x === cam.x && y === cam.y ? cam : { ...cam, x, y };
}
