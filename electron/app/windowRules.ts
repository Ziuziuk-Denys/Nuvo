export const DEFAULT_SIZE = { width: 1200, height: 780 };
export const LAYOUT_SIZE = { width: 1100, height: 705 };
export const MIN_SIZE = { width: 660, height: 423 };
const ZOOM_STEP = 1.2;

// below the size the layout is drawn for, the whole page scales down, so a narrow screen never clips it
export function fitZoomLevel(size: { width: number; height: number }): number {
  const factor = Math.min(1, size.width / LAYOUT_SIZE.width, size.height / LAYOUT_SIZE.height);
  return Math.log(Math.max(factor, MIN_SIZE.width / LAYOUT_SIZE.width)) / Math.log(ZOOM_STEP);
}

export type CloseDecision = "close" | "hide" | "quit";

const MIN_VISIBLE_PX = 80;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function onScreenBounds(bounds: Rect, workAreas: Rect[]): Rect {
  if (workAreas.length === 0) return bounds;
  const overlap = (area: Rect) => {
    const width = Math.min(bounds.x + bounds.width, area.x + area.width) - Math.max(bounds.x, area.x);
    const height = Math.min(bounds.y + bounds.height, area.y + area.height) - Math.max(bounds.y, area.y);
    return width > 0 && height > 0 ? width * height : 0;
  };
  // The title bar has to be reachable: a corner a few pixels on screen does not count.
  const reachable = workAreas.some(
    (area) =>
      overlap(area) >= Math.min(MIN_VISIBLE_PX * MIN_VISIBLE_PX, bounds.width * bounds.height) && bounds.y >= area.y - 1 && bounds.y < area.y + area.height,
  );
  if (reachable) return bounds;
  const distance = (area: Rect) =>
    Math.hypot(area.x + area.width / 2 - (bounds.x + bounds.width / 2), area.y + area.height / 2 - (bounds.y + bounds.height / 2));
  const area = workAreas.reduce((best, next) => (distance(next) < distance(best) ? next : best));
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  return { x: area.x + Math.round((area.width - width) / 2), y: area.y + Math.round((area.height - height) / 2), width, height };
}

export function closeDecision(input: { quitting: boolean; keepInTray: boolean; trayAvailable: boolean; pocketOpen: boolean }): CloseDecision {
  if (input.quitting) return "close";
  return input.pocketOpen || (input.keepInTray && input.trayAvailable) ? "hide" : "quit";
}

export function minimizeAllowed(input: { fullscreen: boolean; tiling: boolean }): boolean {
  return !input.fullscreen && !input.tiling;
}

export function toggleMaximizeAction(input: { fullscreen: boolean; maximized: boolean }): "leave-fullscreen" | "restore" | "maximize" {
  if (input.fullscreen) return "leave-fullscreen";
  return input.maximized ? "restore" : "maximize";
}

export interface WinState {
  maximized: boolean;
  fullscreen: boolean;
  visible: boolean;
}

export function activateWindow(win: { visible: boolean; focused: boolean; minimized: boolean }, canHide: boolean): "show" | "hide" | "focus" {
  if (!win.visible || win.minimized) return "show";
  if (win.focused) return canHide ? "hide" : "focus";
  return "focus";
}

const isWeb = (url: string) => /^https?:\/\//i.test(url);

export function windowOpenDecision(url: string): "browser" | "deny" {
  return isWeb(url) ? "browser" : "deny";
}

export function navigationDecision(url: string, devServerUrl: string | undefined, appFileUrl: string): "allow" | "browser" | "deny" {
  if (devServerUrl) {
    try {
      if (new URL(url).origin === new URL(devServerUrl).origin) return "allow";
    } catch {
      return "deny";
    }
  }
  if (url.startsWith("file://") && url.split("#")[0].split("?")[0] === appFileUrl.split("#")[0]) return "allow";
  return isWeb(url) ? "browser" : "deny";
}

export function chromiumSwitches(nativeWayland: boolean, linux: boolean): Array<[string, string?]> {
  return [
    ["enable-gpu-rasterization"],
    // VA-API video decode crashed the GPU process on an AMD Linux desktop
    ...(linux ? [["disable-accelerated-video-decode"] as [string]] : []),
    ["disable-http2"],
    ["enable-features", ["NetworkServiceInProcess2", ...(nativeWayland ? ["GlobalShortcutsPortal"] : [])].join(",")],
    // Chromium adopts the HDR description Hyprland offers a fullscreen window and the monitor flips to HDR
    ["disable-features", ["AudioServiceOutOfProcess", ...(nativeWayland ? ["WaylandWpColorManagerV1"] : [])].join(",")],
  ];
}

export function relaunchArgs(argv: readonly string[]): string[] {
  return argv.slice(1).filter((arg) => !arg.startsWith("--inspect"));
}

export function frameOptions(platform: NodeJS.Platform): Electron.BrowserWindowConstructorOptions {
  if (platform === "darwin") return { titleBarStyle: "hidden" };
  // a transparent window loses the thick frame, and with it the system maximize, restore and minimize animations
  if (platform === "win32") return { frame: false };
  return { frame: false, transparent: true, hasShadow: false };
}
