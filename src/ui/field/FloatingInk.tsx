import { useEffect } from "react";
import { inkOver } from "../karaoke/sceneInk";
import { useCustomizationStore } from "../ports/settings";
import { useLook } from "../ports/theme";
import { dimFloor, useWallpaperCells, washedCells } from "./wallpaperTone";

const SETTLE_MS = 150;

export function FloatingInk(): null {
  const cells = useWallpaperCells();
  const dark = useLook().mode === "dark";
  const set = useCustomizationStore((state) => state.backgroundDim);
  const dim = Math.max(set, dimFloor(cells, dark));

  useEffect(() => {
    if (!cells) return;
    const seen = washedCells(cells, dim, dark);
    const ink = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      for (const element of document.querySelectorAll<HTMLElement>("[data-float]")) {
        const rect = element.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > height || rect.width === 0) continue;
        const area = { x: rect.left / width, y: rect.top / height, width: rect.width / width, height: rect.height / height };
        const current = element.dataset.ink as "light" | "dark" | undefined;
        const next = inkOver(seen, area, current);
        if (next !== current) element.dataset.ink = next;
      }
    };
    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(ink, SETTLE_MS);
    };
    ink();
    const watcher = new MutationObserver(later);
    watcher.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", later, { capture: true, passive: true });
    window.addEventListener("resize", later);
    return () => {
      window.clearTimeout(timer);
      watcher.disconnect();
      window.removeEventListener("scroll", later, { capture: true });
      window.removeEventListener("resize", later);
      for (const element of document.querySelectorAll<HTMLElement>("[data-float][data-ink]")) element.removeAttribute("data-ink");
    };
  }, [cells, dim, dark]);

  return null;
}
