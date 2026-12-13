// DOM input → camera intents. Mouse wheel zooms at the cursor, dragging pans,
// a press-release without movement is a click. Coordinates are element-relative.

export interface MapControlHandlers {
  onPan(dx: number, dy: number): void;
  onZoom(sx: number, sy: number, factor: number): void;
  onHover(sx: number, sy: number): void;
  onLeave(): void;
  onClick(sx: number, sy: number): void;
}

const DRAG_THRESHOLD_PX = 4;
const WHEEL_SENSITIVITY = 0.0015;

/** Returns a function that removes all listeners. */
export function attachControls(el: HTMLElement, h: MapControlHandlers): () => void {
  let down: { id: number; startX: number; startY: number; lastX: number; lastY: number } | null = null;
  let dragging = false;

  const local = (e: MouseEvent): { x: number; y: number } => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const p = local(e);
    const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
    h.onZoom(p.x, p.y, Math.exp(-delta * WHEEL_SENSITIVITY));
  };

  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0 || down) return;
    const p = local(e);
    down = { id: e.pointerId, startX: p.x, startY: p.y, lastX: p.x, lastY: p.y };
    dragging = false;
    el.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent): void => {
    const p = local(e);
    if (!down || down.id !== e.pointerId) {
      h.onHover(p.x, p.y);
      return;
    }
    if (!dragging && Math.hypot(p.x - down.startX, p.y - down.startY) > DRAG_THRESHOLD_PX) {
      dragging = true;
      el.style.cursor = 'grabbing';
    }
    if (dragging) h.onPan(p.x - down.lastX, p.y - down.lastY);
    down.lastX = p.x;
    down.lastY = p.y;
  };

  const onUp = (e: PointerEvent): void => {
    if (!down || down.id !== e.pointerId) return;
    const p = local(e);
    if (!dragging) h.onClick(p.x, p.y);
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    down = null;
    dragging = false;
    el.style.cursor = '';
    h.onHover(p.x, p.y);
  };

  const onCancel = (e: PointerEvent): void => {
    if (down?.id === e.pointerId) {
      down = null;
      dragging = false;
      el.style.cursor = '';
    }
  };

  const onLeave = (): void => {
    if (!down) h.onLeave();
  };

  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('pointerleave', onLeave);
  return () => {
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onCancel);
    el.removeEventListener('pointerleave', onLeave);
  };
}
