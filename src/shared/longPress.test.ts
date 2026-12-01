import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installLongPress } from "./longPress";

const touch = (type: string, target: Element, x = 10, y = 20) => {
  const touches = type === "touchend" ? [] : [{ clientX: x, clientY: y }];
  const event = new Event(type, { bubbles: true }) as TouchEvent;
  Object.defineProperty(event, "touches", { value: touches });
  target.dispatchEvent(event);
};

describe("installLongPress", () => {
  let uninstall: () => void;
  let element: HTMLElement;
  const menus = vi.fn<(e: MouseEvent) => void>();
  const clicks = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    uninstall = installLongPress();
    element = document.body.appendChild(document.createElement("div"));
    element.addEventListener("contextmenu", menus);
    element.addEventListener("click", clicks);
  });

  afterEach(() => {
    uninstall();
    element.remove();
    menus.mockClear();
    clicks.mockClear();
    vi.useRealTimers();
  });

  it("opens a context menu where a finger is held", () => {
    touch("touchstart", element);
    vi.advanceTimersByTime(500);
    expect(menus).toHaveBeenCalledOnce();
    expect(menus.mock.calls[0]![0]).toMatchObject({ clientX: 10, clientY: 20 });
  });

  it("drops the click that ends the press", () => {
    touch("touchstart", element);
    vi.advanceTimersByTime(500);
    touch("touchend", element);
    element.click();
    expect(clicks).not.toHaveBeenCalled();
    element.click();
    expect(clicks).toHaveBeenCalledOnce();
  });

  it("leaves taps, drags and pinches alone", () => {
    touch("touchstart", element);
    vi.advanceTimersByTime(200);
    touch("touchend", element);
    element.click();

    touch("touchstart", element);
    touch("touchmove", element, 40, 20);
    vi.advanceTimersByTime(500);

    expect(menus).not.toHaveBeenCalled();
    expect(clicks).toHaveBeenCalledOnce();
  });
});
