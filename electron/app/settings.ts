/** `main-settings.json`: what main needs before the library unlocks. */
import { default as fs } from "node:fs";
import { default as path } from "node:path";
import { DEFAULT_APPEARANCE, type AppearanceFlags } from "./appearanceSafeMode";
import { validPlace, type PocketPlace } from "../pocket/place";
import { validZoom } from "./zoom";

export interface ProxySettings {
  mode: "system" | "none" | "manual";
  url?: string;
  username?: string;
  passwordEnc?: string;
}

export interface ProfileEntry {
  id: string;
  name: string;
  tiles: string[];
}

export interface ProfilesSettings {
  active: string;
  askAtStart: boolean;
  list: ProfileEntry[];
}

export interface MainSettings {
  keepInTray: boolean;
  trayHintShown: boolean;
  proxy: ProxySettings;
  discord: { enabled: boolean; chosen?: true };
  trackChangeNotice: boolean;
  autoUpdate: boolean;
  updateCheck: boolean;
  menuEntry: boolean;
  appearance: AppearanceFlags;
  zoomLevel: number;
  pocketOnTop: boolean;
  pocketPlace: PocketPlace | null;
  profiles: ProfilesSettings;
}

export interface MainSettingsView extends Omit<MainSettings, "proxy"> {
  proxy: Omit<ProxySettings, "passwordEnc"> & { hasPassword: boolean; passwordStorable: boolean };
}

export interface SafeStorageLike {
  isAsyncEncryptionAvailable(): Promise<boolean>;
  encryptStringAsync(text: string): Promise<Buffer>;
  decryptStringAsync(data: Buffer): Promise<{ shouldReEncrypt: boolean; result: string }>;
}

export const MAIN_PROFILE = "main";
export const MAX_PROFILES = 8;
const MAX_PROFILE_NAME = 32;
const MAX_TILE_LENGTH = 2048;

export const DEFAULT_MAIN_SETTINGS: MainSettings = {
  keepInTray: false,
  trayHintShown: false,
  proxy: { mode: "system" },
  discord: { enabled: true },
  trackChangeNotice: false,
  autoUpdate: true,
  updateCheck: true,
  menuEntry: true,
  appearance: DEFAULT_APPEARANCE,
  zoomLevel: 0,
  pocketOnTop: true,
  pocketPlace: null,
  profiles: { active: MAIN_PROFILE, askAtStart: true, list: [{ id: MAIN_PROFILE, name: "", tiles: [] }] },
};

const MAX_USERNAME = 256;
const BOOLEAN_KEYS = ["keepInTray", "trayHintShown", "trackChangeNotice", "autoUpdate", "updateCheck", "menuEntry", "pocketOnTop"] as const;

export function validProxyUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // `URL` drops a port equal to the scheme's default, so it is read from the text.
    const port = Number(/:(\d+)\/?$/.exec(url)?.[1] ?? 0);
    // credentials never live in the URL; the password is stored encrypted on its own
    return (
      ["http:", "https:", "socks5:", "socks5h:"].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password &&
      parsed.hostname.length > 0 &&
      Number.isInteger(port) &&
      port >= 1 &&
      port <= 65535
    );
  } catch {
    return false;
  }
}

// Profile ids are folder names later on, so they stay plain; "main" is the library that existed before profiles.
export function validProfiles(raw: unknown): ProfilesSettings | null {
  const value = raw as { active?: unknown; askAtStart?: unknown; list?: unknown } | null;
  if (!value || typeof value.active !== "string" || typeof value.askAtStart !== "boolean" || !Array.isArray(value.list)) return null;
  if (value.list.length < 1 || value.list.length > MAX_PROFILES) return null;
  const seen = new Set<string>();
  const list: ProfileEntry[] = [];
  for (const entry of value.list as Partial<ProfileEntry>[]) {
    if (typeof entry?.id !== "string" || !/^[a-z0-9-]{1,24}$/.test(entry.id) || seen.has(entry.id)) return null;
    if (typeof entry.name !== "string" || entry.name.trim().length > MAX_PROFILE_NAME) return null;
    const tiles = entry.tiles;
    if (!Array.isArray(tiles) || tiles.length > 4) return null;
    if (tiles.some((tile) => typeof tile !== "string" || tile.length === 0 || tile.length > MAX_TILE_LENGTH)) return null;
    seen.add(entry.id);
    list.push({ id: entry.id, name: entry.name.trim(), tiles: [...(tiles as string[])] });
  }
  if (!seen.has(MAIN_PROFILE) || !seen.has(value.active)) return null;
  return { active: value.active, askAtStart: value.askAtStart, list };
}

function repair(raw: Record<string, unknown>, log: (message: string) => void): MainSettings {
  const out: MainSettings = structuredClone(DEFAULT_MAIN_SETTINGS);
  for (const key of BOOLEAN_KEYS) if (typeof raw[key] === "boolean") out[key] = raw[key] as boolean;
  out.zoomLevel = validZoom(raw.zoomLevel);
  out.pocketPlace = validPlace(raw.pocketPlace);
  // only a switch the user flipped (chosen) outranks the default; older files stored the old default as a plain false
  const discord = raw.discord as { enabled?: unknown; chosen?: unknown } | undefined;
  if (discord?.chosen === true && typeof discord.enabled === "boolean") out.discord = { enabled: discord.enabled, chosen: true };
  const proxy = raw.proxy as ProxySettings | undefined;
  if (proxy && ["system", "none", "manual"].includes(proxy.mode)) {
    out.proxy = { mode: proxy.mode };
    if (proxy.mode === "manual" && typeof proxy.url === "string" && validProxyUrl(proxy.url)) {
      out.proxy.url = proxy.url;
      if (typeof proxy.username === "string") out.proxy.username = proxy.username;
      if (typeof proxy.passwordEnc === "string") out.proxy.passwordEnc = proxy.passwordEnc;
    }
  }
  const appearance = raw.appearance as Partial<AppearanceFlags> | undefined;
  if (typeof appearance?.safe === "boolean" && Number.isInteger(appearance.failedStarts) && appearance.failedStarts! >= 0) {
    out.appearance = { safe: appearance.safe, failedStarts: Math.min(appearance.failedStarts!, 10) };
  }
  out.profiles = validProfiles(raw.profiles) ?? out.profiles;
  const unknown = Object.keys(raw).filter((key) => !(key in DEFAULT_MAIN_SETTINGS));
  if (unknown.length > 0) log(`[settings] dropping unknown keys: ${unknown.join(", ")}`);
  return out;
}

export class MainSettingsStore {
  private settings: MainSettings;

  constructor(
    private readonly file: string,
    private readonly safeStorage: SafeStorageLike,
    private readonly log: (message: string) => void,
  ) {
    this.settings = this.read();
  }

  private read(): MainSettings {
    let text: string;
    try {
      text = fs.readFileSync(this.file, "utf8");
    } catch {
      return structuredClone(DEFAULT_MAIN_SETTINGS);
    }
    try {
      return repair(JSON.parse(text) as Record<string, unknown>, this.log);
    } catch {
      // keep the unreadable file for the bug report
      fs.copyFileSync(this.file, `${this.file}.bad`);
      return structuredClone(DEFAULT_MAIN_SETTINGS);
    }
  }

  get value(): MainSettings {
    return this.settings;
  }

  async view(): Promise<MainSettingsView> {
    const passwordStorable = await this.safeStorage.isAsyncEncryptionAvailable();
    const { passwordEnc, ...proxy } = this.settings.proxy;
    return { ...this.settings, proxy: { ...proxy, hasPassword: Boolean(passwordEnc), passwordStorable } };
  }

  async proxyPassword(): Promise<string | undefined> {
    const stored = this.settings.proxy.passwordEnc;
    if (!stored) return undefined;
    let decrypted: { shouldReEncrypt: boolean; result: string };
    try {
      decrypted = await this.safeStorage.decryptStringAsync(Buffer.from(stored, "base64"));
    } catch {
      return undefined;
    }
    // a rotated key: store the password under the new one, unless the setting changed meanwhile
    if (decrypted.shouldReEncrypt) {
      const renewed = (await this.safeStorage.encryptStringAsync(decrypted.result)).toString("base64");
      if (this.settings.proxy.passwordEnc === stored) {
        const next = structuredClone(this.settings);
        next.proxy.passwordEnc = renewed;
        this.write(next);
        this.settings = next;
      }
    }
    return decrypted.result;
  }

  async set(key: string, value: unknown): Promise<{ ok: boolean; error?: string }> {
    const password = key === "proxy" ? (value as { password?: unknown } | null)?.password : undefined;
    let passwordEnc: string | undefined;
    if (typeof password === "string" && password.length > 0) {
      if (!(await this.safeStorage.isAsyncEncryptionAvailable())) return { ok: false, error: "passwordStorable: false" };
      passwordEnc = (await this.safeStorage.encryptStringAsync(password)).toString("base64");
    }
    // from here on nothing waits, so two calls cannot interleave their edits
    const next = structuredClone(this.settings);
    if ((BOOLEAN_KEYS as readonly string[]).includes(key)) {
      if (typeof value !== "boolean") return { ok: false, error: `${key} must be a boolean` };
      next[key as (typeof BOOLEAN_KEYS)[number]] = value;
    } else if (key === "discord") {
      const enabled = (value as { enabled?: unknown } | null)?.enabled;
      if (typeof enabled !== "boolean") return { ok: false, error: "discord.enabled must be a boolean" };
      next.discord = { enabled, chosen: true };
    } else if (key === "proxy") {
      const proxy = value as { mode?: unknown; url?: unknown; username?: unknown; password?: unknown } | null;
      if (!proxy || !["system", "none", "manual"].includes(proxy.mode as string)) return { ok: false, error: "proxy.mode is invalid" };
      next.proxy = { mode: proxy.mode as ProxySettings["mode"] };
      if (proxy.mode === "manual") {
        if (typeof proxy.url !== "string" || !validProxyUrl(proxy.url)) return { ok: false, error: "proxy.url is invalid" };
        next.proxy.url = proxy.url;
        if (proxy.username !== undefined && (typeof proxy.username !== "string" || proxy.username.length > MAX_USERNAME))
          return { ok: false, error: "proxy.username is invalid" };
        if (typeof proxy.username === "string" && proxy.username) next.proxy.username = proxy.username;
        if (passwordEnc) {
          next.proxy.passwordEnc = passwordEnc;
        } else if (next.proxy.username && next.proxy.username === this.settings.proxy.username && this.settings.proxy.passwordEnc) {
          // The form never gets the password back: saving it unchanged keeps the stored one.
          next.proxy.passwordEnc = this.settings.proxy.passwordEnc;
        }
      }
    } else if (key === "profiles") {
      const profiles = validProfiles(value);
      if (!profiles) return { ok: false, error: "profiles is invalid" };
      next.profiles = profiles;
    } else if (key === "appearance") {
      // the renderer only switches safe mode; the crash count is main's (setAppearance)
      const safe = (value as { safe?: unknown } | null)?.safe;
      if (typeof safe !== "boolean") return { ok: false, error: "appearance.safe must be a boolean" };
      next.appearance = { safe, failedStarts: safe ? next.appearance.failedStarts : 0 };
    } else {
      return { ok: false, error: `unknown key ${key}` };
    }
    this.write(next);
    this.settings = next;
    return { ok: true };
  }

  setZoom(level: number): void {
    const next = { ...structuredClone(this.settings), zoomLevel: validZoom(level) };
    this.write(next);
    this.settings = next;
  }

  setPocketPlace(place: PocketPlace): void {
    const next = { ...structuredClone(this.settings), pocketPlace: place };
    this.write(next);
    this.settings = next;
  }

  setAppearance(flags: AppearanceFlags): void {
    const next = { ...structuredClone(this.settings), appearance: { ...flags } };
    this.write(next);
    this.settings = next;
  }

  private write(settings: MainSettings): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const temporary = `${this.file}.${process.pid}.tmp`;
    try {
      const fd = fs.openSync(temporary, "w", 0o600);
      try {
        fs.writeFileSync(fd, JSON.stringify(settings, null, 2));
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(temporary, this.file);
    } catch (error) {
      fs.rmSync(temporary, { force: true });
      throw error;
    }
  }
}
