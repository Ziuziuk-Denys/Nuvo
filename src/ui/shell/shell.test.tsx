// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { type Root, createRoot } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { deliverShareLink } from "@/links/inbox";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { pushLayer } from "../components/layers";
import { useCustomizationStore } from "../ports/settings";
import { Shell } from "./Shell";
import styles from "./Shell.module.css";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const modal = vi.hoisted(() => ({
  searchOpen: false,
  openSearch: vi.fn(),
  closeSearch: vi.fn(),
  openSettings: vi.fn(),
}));
const player = vi.hoisted(() => ({ fullscreen: false, setFullscreen: vi.fn(), playbackContext: null as string | null, status: "paused" }));
const shortcuts = vi.hoisted(() => ({ onEscapeFallback: (() => false) as (() => boolean) | undefined }));
const mocks = vi.hoisted(() => ({
  railPins: [] as { kind: string; id: string; title: string; href: string; imageUrl?: string }[],
  homePins: [] as { kind: string; id: string; title: string; href: string; imageUrl?: string }[],
  imports: [] as { status: string; label?: string; done: number; total: number }[],
  toggleWindowFullscreen: vi.fn(),
}));

const frame = vi.hoisted(() => ({ mac: false }));

import { useToastStore } from "../feedback/toastStore";
vi.mock("../ports/navigation", () => ({
  get nativeFrame() {
    return frame.mac;
  },
  useWindowState: () => ({ isMaximized: false, isFullScreen: false, isEdgeToEdge: frame.mac }),
  useWindowFocused: () => true,
  useDisableButtonFocus: () => undefined,
  useModalStore: (select: (state: typeof modal) => unknown) => select(modal),
  minimizeWindow: vi.fn(),
  toggleMaximizeWindow: vi.fn(),
  toggleWindowFullscreen: mocks.toggleWindowFullscreen,
  closeWindow: vi.fn(),
  canMinimizeWindow: () => true,
}));
vi.mock("../ports/shortcuts", () => ({
  useAppShortcuts: (options: { onEscapeFallback?: () => boolean }) => {
    shortcuts.onEscapeFallback = options.onEscapeFallback;
  },
}));
vi.mock("../ports/karaoke", () => ({
  Karaoke: () => <div data-testid="karaoke" />,
  KaraokeOverlay: ({ open }: { open: boolean }) => <div data-testid="karaoke-overlay" data-open={open ? "" : undefined} />,
}));
vi.mock("../ports/player", () => ({
  usePlayerStore: (select: (state: typeof player) => unknown) => select(player),
  playerEngine: {
    subscribe: () => () => undefined,
    getSnapshot: () => ({ currentTrack: { id: "t1" } }),
  },
}));
vi.mock("../ports/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../field/Field", () => ({ Field: () => <div data-testid="field" /> }));
vi.mock("./island/Island", () => ({ Island: () => null }));
vi.mock("../ports/importsRuntime", () => ({ bootImports: () => undefined, useImportSummaries: () => mocks.imports }));
vi.mock("../ports/library", () => ({
  useLikedTracks: () => ({ data: { tracks: [] }, isLoading: false }),
  livePins: (pins: unknown[]) => pins,
  usePlaylistsList: () => ({ data: { playlists: [] }, isFetched: false, isLoading: true, error: undefined }),
  useRailPinsStore: (select: (state: { pins: unknown[] }) => unknown) => select({ pins: mocks.railPins }),
  useHomePinsStore: (select: (state: { pins: unknown[] }) => unknown) => select({ pins: mocks.homePins }),
}));
vi.mock("../screens/entity/entityActions", () => ({ unpinEverywhere: vi.fn() }));
vi.mock("../screens/imports/ImportsHost", () => ({ ImportsHost: () => null }));
vi.mock("../screens/palette/Palette", () => ({ PaletteField: () => <input data-testid="palette-field" /> }));

let root: Root;
let host: HTMLDivElement;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  modal.openSearch.mockClear();
  modal.openSettings.mockClear();
  modal.searchOpen = false;
  player.fullscreen = false;
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function mount(path: string, children: ReactNode = <p>page</p>) {
  act(() =>
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Shell>{children}</Shell>
      </MemoryRouter>,
    ),
  );
}

const navLinks = () => [...host.querySelectorAll<HTMLAnchorElement>('nav[aria-label="ui.nav.label"] a')];
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const settingsButton = () => host.querySelector<HTMLButtonElement>('header button[aria-label="ui.nav.settings"]')!;

function press(key: string) {
  act(() => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}

function Where(): ReactNode {
  const location = useLocation();
  return <output data-testid="where">{location.pathname + location.search}</output>;
}
const where = () => host.querySelector('[data-testid="where"]')?.textContent;

describe("Shell", () => {
  it("Escape on a playlist page closes an open sheet or menu instead of going back", () => {
    mount("/library/playlist?id=p1", <Where />);
    const pop = pushLayer(() => undefined);
    expect(shortcuts.onEscapeFallback?.()).toBe(false);
    expect(where()).toBe("/library/playlist?id=p1");
    pop();
    act(() => void shortcuts.onEscapeFallback?.());
    expect(where()).toBe("/library");
  });

  it("opens a shared link in search, whether it opened Nuvo or arrives while it runs", () => {
    deliverShareLink("EAABcold");
    mount("/", <Where />);
    expect(where()).toBe(`/search?link=1&q=${encodeURIComponent("nuvo://share?id=EAABcold")}`);
    act(() => deliverShareLink("EAABwarm"));
    expect(where()).toBe(`/search?link=1&q=${encodeURIComponent("nuvo://share?id=EAABwarm")}`);
  });

  it("renders the nav items as links and marks the active one", () => {
    mount("/library");
    const links = navLinks();
    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual(["ui.nav.home", "ui.nav.library", "ui.nav.stats", "ui.nav.recognize"]);
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([null, "page", null, null]);
  });

  it("lists the pinned lists after the sections, bar pins first, then Home pins not already there", () => {
    mocks.railPins = [
      { kind: "album", id: "a1", title: "Blue", href: "/collection?type=album&id=a1", imageUrl: "blue.jpg" },
      { kind: "artist", id: "r1", title: "Ann", href: "/artist?id=r1" },
    ];
    mocks.homePins = [
      { kind: "album", id: "a1", title: "Blue", href: "/collection?type=album&id=a1", imageUrl: "blue.jpg" },
      { kind: "playlist", id: "p9", title: "Road", href: "/collection?type=playlist&id=p9" },
    ];
    mount("/");
    const pinned = host.querySelector('nav[aria-label="ui.nav.pinned"]')!;
    const links = [...pinned.querySelectorAll("a")];
    expect(links.map((link) => [link.getAttribute("aria-label"), link.getAttribute("href")])).toEqual([
      ["Blue", "#/collection?type=album&id=a1"],
      ["Ann", "#/artist?id=r1"],
      ["Road", "#/collection?type=playlist&id=p9"],
    ]);
    expect(links[0].querySelector("img")).not.toBeNull();
    expect(navLinks()).toHaveLength(4);
    mocks.railPins = [];
    mocks.homePins = [];
  });

  it("tells a running import's progress in the shared toast, not under Library, and says when it is done", () => {
    const toast = () => useToastStore.getState().queue.find((item) => item.id === "import-progress");
    mocks.imports = [
      { status: "running", label: "Road trip", done: 30, total: 100 },
      { status: "done", label: "Old", done: 5, total: 5 },
    ];
    mount("/");
    expect(host.querySelector('[role="progressbar"]')).toBeNull();
    expect(toast()).toMatchObject({ message: "ui.imports.toast.one", description: "ui.imports.toast.progress", variant: "loading", progress: 0.3 });
    mocks.imports = [{ status: "done", label: "Road trip", done: 100, total: 100 }];
    mount("/");
    expect(toast()).toMatchObject({ message: "ui.imports.toast.done", variant: "success" });
    mocks.imports = [];
    act(() => useToastStore.setState({ queue: [] }));
  });

  it("shows the Back chip on entity routes only", () => {
    const back = () => [...host.querySelectorAll("header button")].find((element) => element.textContent === "ui.nav.back");
    mount("/");
    expect(back()).toBeUndefined();
    act(() => root.unmount());
    root = createRoot(host);
    mount("/library/playlist");
    expect(back()).toBeDefined();
  });

  it("has no Search section: the field in the bar is the way in", () => {
    mount("/");
    expect(host.querySelector('header nav a[data-nav="search"]')).toBeNull();
    expect(host.querySelector("header [data-testid=palette-field]")).not.toBeNull();
  });

  it("puts the search field, settings and the window buttons in the top bar", () => {
    mount("/");
    expect(host.querySelector("header [data-testid=palette-field]")).not.toBeNull();
    act(() => settingsButton().click());
    expect(modal.openSettings).toHaveBeenCalledTimes(1);
    for (const label of ["ui.window.minimize", "ui.window.maximize", "ui.window.close"]) {
      expect(button(label)?.closest("header[data-window-drag]")).not.toBeNull();
    }
  });

  it("on macOS draws close, minimize and full screen at the right in that order", () => {
    frame.mac = true;
    try {
      mount("/");
      const labels = [...host.querySelectorAll("header [data-window-controls] button")].map((b) => b.getAttribute("aria-label"));
      expect(labels).toEqual(["ui.window.close", "ui.window.minimize", "ui.window.enterFullscreen"]);
      act(() => button("ui.window.enterFullscreen")!.click());
      expect(mocks.toggleWindowFullscreen).toHaveBeenCalledTimes(1);
    } finally {
      frame.mac = false;
    }
  });

  it("keeps the current section lit while the search palette is open", () => {
    modal.searchOpen = true;
    mount("/library");
    expect(navLinks().map((link) => link.getAttribute("aria-current"))).toEqual([null, "page", null, null]);
  });

  it("moves the current mark with a click and keeps the sections to glyphs only", () => {
    mount("/");
    act(() => navLinks()[2].click());
    expect(navLinks().map((link) => link.getAttribute("aria-current"))).toEqual([null, null, "page", null]);
    expect(host.querySelector('nav[aria-label="ui.nav.label"]')!.textContent).toBe("");
  });

  it("drops focus from a section after a pointer click, so no focus fill stays behind", () => {
    mount("/");
    const library = navLinks()[1];
    act(() => library.focus());
    act(() => void library.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 })));
    expect(document.activeElement).not.toBe(library);
  });

  it("marks nothing on a route outside the sections", () => {
    mount("/specimen");
    expect(navLinks().every((link) => !link.hasAttribute("aria-current"))).toBe(true);
  });

  it("shows the Nuvo mark at the start of the top bar", () => {
    mount("/");
    const mark = host.querySelector("header[data-window-drag] a")!;
    expect(mark.getAttribute("aria-label")).toBe("Nuvo");
    expect(mark.querySelector("svg")).not.toBeNull();
  });

  it("walks the sections with the arrow keys, Home and End", () => {
    mount("/");
    const links = navLinks();
    act(() => links[0].focus());
    press("ArrowRight");
    expect(document.activeElement).toBe(links[1]);
    press("End");
    expect(document.activeElement).toBe(links[3]);
    press("ArrowRight");
    expect(document.activeElement).toBe(links[0]);
    press("ArrowLeft");
    expect(document.activeElement).toBe(links[3]);
    press("Home");
    expect(document.activeElement).toBe(links[0]);
  });

  it("moves the mark, sections, pins and settings into a rail on the left when navigation is on the side", () => {
    act(() => useCustomizationStore.getState().setNavigation("side"));
    mocks.homePins = [{ kind: "playlist", id: "p9", title: "Road", href: "/collection?type=playlist&id=p9" }];
    try {
      mount("/library");
      const rail = host.querySelector("aside[data-window-drag]")!;
      expect(rail.querySelector('a[aria-label="Nuvo"]')).not.toBeNull();
      expect(navLinks().every((link) => rail.contains(link))).toBe(true);
      expect(rail.querySelector('nav[aria-label="ui.nav.pinned"]')).not.toBeNull();
      expect(rail.querySelector('button[aria-label="ui.nav.settings"]')).not.toBeNull();
      expect(host.querySelector("header [data-testid=palette-field]")).not.toBeNull();
      expect(button("ui.window.close")?.closest("header")).not.toBeNull();
      expect(host.querySelector<HTMLElement>(`.${styles.shell}`)!.dataset.nav).toBe("side");
      const order = [...rail.querySelectorAll<HTMLElement>("[data-rail-item]")].map((item) => item.dataset.railItem);
      expect(order).toEqual([
        "ui.nav.home",
        "ui.nav.search",
        "ui.nav.library",
        "ui.nav.stats",
        "ui.nav.recognize",
        "Road",
        "ui.nav.show_names",
        "ui.nav.settings",
      ]);
      expect(rail.querySelector('[data-nav="search"]')!.getAttribute("aria-expanded")).toBe("false");
      act(() => rail.querySelector<HTMLElement>('[data-nav="search"]')!.click());
      expect(modal.openSearch).toHaveBeenCalledTimes(1);
      act(() => navLinks()[0].focus());
      press("ArrowUp");
      expect(document.activeElement).toBe(button("ui.nav.settings"));
      press("ArrowDown");
      expect(document.activeElement).toBe(navLinks()[0]);
      expect(button("ui.nav.forward")!.disabled).toBe(true);
      expect(host.querySelector<HTMLElement>(`.${styles.shell}`)!.style.getPropertyValue("--rail-space")).toBe("70px");
      const animate = vi.fn();
      HTMLElement.prototype.animate = animate;
      act(() => button("ui.nav.show_names")!.click());
      expect(host.querySelector<HTMLElement>(`.${styles.shell}`)!.style.getPropertyValue("--rail-space")).toBe("214px");
      expect(rail.textContent).toContain("Road");
      act(() => button("ui.nav.hide_names")!.click());
      animate.mockClear();
      act(() => useCustomizationStore.getState().setNavigation("top"));
      const moved = (element: Element | null) => animate.mock.contexts.indexOf(element);
      expect(animate.mock.calls[moved(host.querySelector(`.${styles.content}`))][0]).toEqual([{ transform: "translateX(70px)" }, { transform: "none" }]);
      expect(animate.mock.calls.filter((_, at) => animate.mock.contexts[at] === host.querySelector("header")).map(([frames]) => frames)).toContainEqual([
        { opacity: 0 },
        { opacity: 1 },
      ]);
      expect(host.querySelector("aside")).toBeNull();
      expect(navLinks().every((link) => link.closest("header"))).toBe(true);
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
      mocks.homePins = [];
      act(() => useCustomizationStore.getState().setNavigation("top"));
    }
  });

  it("marks the pin whose list is playing, moving only while it plays, and lights the pin of the open page", () => {
    act(() => useCustomizationStore.getState().setNavigation("side"));
    mocks.homePins = [
      { kind: "playlist", id: "p9", title: "Road", href: "/library/playlist?id=p9" },
      { kind: "album", id: "p9", title: "Blue", href: "/collection?type=album&id=p9" },
    ];
    player.playbackContext = "playlist:p9";
    HTMLElement.prototype.animate = vi.fn();
    try {
      mount("/library/playlist?id=p9");
      const [road, blue] = host.querySelectorAll<HTMLElement>("aside [data-pin]");
      expect([road.hasAttribute("data-playing"), blue.hasAttribute("data-playing")]).toEqual([true, false]);
      expect(road.getAttribute("aria-label")).toBe("ui.nav.playing");
      expect(road.querySelector("[data-moving]")).toBeNull();
      expect(road.getAttribute("aria-current")).toBe("page");
      expect(navLinks().every((link) => !link.hasAttribute("aria-current"))).toBe(true);
      player.status = "playing";
      mount("/library/playlist?id=p9", <p>again</p>);
      expect(host.querySelector("aside [data-pin] [data-moving]")).not.toBeNull();
    } finally {
      player.playbackContext = null;
      player.status = "paused";
      mocks.homePins = [];
      act(() => useCustomizationStore.getState().setNavigation("top"));
      delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
    }
  });

  it("scrolls the content in an n-scroll box with the island padding", () => {
    mount("/", <p data-testid="page">page</p>);
    const scroller = host.querySelector(".n-scroll");
    expect(scroller).not.toBeNull();
    const column = scroller!.firstElementChild!;
    expect(column.classList.contains(styles.column)).toBe(true);
    expect(column.querySelector("[data-testid=page]")).not.toBeNull();
  });

  it("opens the karaoke overlay when the player goes fullscreen; #/player draws the view in dark", () => {
    player.fullscreen = true;
    mount("/");
    expect(host.querySelector("[data-testid=karaoke-overlay]")?.hasAttribute("data-open")).toBe(true);
    expect(host.querySelector("[data-testid=karaoke]")).toBeNull();
  });

  it("draws the karaoke view in dark on #/player", () => {
    player.fullscreen = false;
    mount("/player");
    expect(host.querySelector("[data-testid=karaoke]")?.parentElement?.getAttribute("data-theme")).toBe("dark");
  });
});
