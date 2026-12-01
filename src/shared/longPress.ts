// The tools put their menus on right-click. Touch screens have no right
// button, and iOS never fires contextmenu, so a long press dispatches one
// where the finger is: maplibre turns it into its map and layer events, and
// markers get it as a DOM event, just like a right-click.

const HOLD_MS = 500;
const SLOP_PX = 10;

export function installLongPress(target: Window = window) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { x: number; y: number } | null = null;
  // the press already opened a menu: the browser's own contextmenu and the click that ends it are dropped
  let fired = false;

  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    start = null;
  };

  const onTouchStart = (e: TouchEvent) => {
    cancel();
    fired = false;
    if (e.touches.length !== 1) return;
    const touch = e.touches[0]!;
    start = { x: touch.clientX, y: touch.clientY };
    const element = e.target;
    timer = setTimeout(() => {
      timer = undefined;
      if (!start || !(element instanceof Element) || !element.isConnected)
        return;
      fired = true;
      element.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          button: 2,
          buttons: 0,
          clientX: start.x,
          clientY: start.y,
          screenX: touch.screenX,
          screenY: touch.screenY,
        }),
      );
    }, HOLD_MS);
  };

  const onTouchMove = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (
      !start ||
      !touch ||
      e.touches.length !== 1 ||
      Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > SLOP_PX
    )
      cancel();
  };

  const onContextMenu = (e: MouseEvent) => {
    if (!e.isTrusted) return;
    // Android fires its own on a long press: whichever comes first wins
    if (fired) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (timer !== undefined) {
      cancel();
      fired = true;
    }
  };

  const onTouchEnd = () => {
    cancel();
    // not every browser follows a long press with a click
    if (fired) setTimeout(() => (fired = false), 600);
  };

  const onClick = (e: MouseEvent) => {
    if (!fired) return;
    fired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const options = { capture: true, passive: true };
  target.addEventListener("touchstart", onTouchStart, options);
  target.addEventListener("touchmove", onTouchMove, options);
  target.addEventListener("touchend", onTouchEnd, options);
  target.addEventListener("touchcancel", cancel, options);
  target.addEventListener("contextmenu", onContextMenu, true);
  target.addEventListener("click", onClick, true);
  return () => {
    cancel();
    target.removeEventListener("touchstart", onTouchStart, options);
    target.removeEventListener("touchmove", onTouchMove, options);
    target.removeEventListener("touchend", onTouchEnd, options);
    target.removeEventListener("touchcancel", cancel, options);
    target.removeEventListener("contextmenu", onContextMenu, true);
    target.removeEventListener("click", onClick, true);
  };
}
