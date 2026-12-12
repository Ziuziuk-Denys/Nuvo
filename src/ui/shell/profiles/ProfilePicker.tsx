import { useCallback, useEffect, useRef, useState, type JSX, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LAYER_ATTRIBUTE, trapTab, useLayer } from "../../components/layers";
import { Icon } from "../../icons/Icon";
import { DURATION_MS, EASE, entranceDelayMs, seconds } from "../../motion";
import { useTranslation } from "../../ports/i18n";
import { MAIN_PROFILE, MAX_PROFILES, MAX_PROFILE_NAME, useProfilesStore, type ProfileEntry } from "../../ports/profiles";
import { Mosaic } from "./Mosaic";
import { useActiveTiles } from "./useProfileTiles";
import styles from "./ProfilePicker.module.css";

const CHOSEN_HOLD_MS = 260;
const CONFIRM_MS = 3000;
const CARD = 192;

const fade = (index: number) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: seconds(DURATION_MS.entrance), ease: EASE.out, delay: seconds(120 + entranceDelayMs(index)) } },
});

interface CardProps {
  entry: ProfileEntry;
  index: number;
  active: boolean;
  dimmed: boolean;
  managing: boolean;
  tiles: string[];
  onChoose(): void;
}

function Card({ entry, index, active, dimmed, managing, tiles, onChoose }: CardProps): JSX.Element {
  const { t } = useTranslation();
  const rename = useProfilesStore((state) => state.rename);
  const remove = useProfilesStore((state) => state.remove);
  const [draft, setDraft] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const name = entry.name || t("ui.profiles.default_name");

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  const commit = () => {
    if (draft !== null) void rename(entry.id, draft);
    setDraft(null);
  };

  return (
    <motion.div layout="position" className={styles.card} {...fade(index)} exit={{ opacity: 0, transition: { duration: seconds(DURATION_MS.base) } }}>
      <motion.div animate={{ opacity: dimmed ? 0.35 : 1 }} transition={{ duration: seconds(CHOSEN_HOLD_MS), ease: EASE.out }} className={styles.cover}>
        <button
          type="button"
          className={styles.pick}
          data-profile-card=""
          data-active={active ? "" : undefined}
          aria-label={name}
          aria-current={active ? "true" : undefined}
          onClick={managing ? () => setDraft(entry.name) : onChoose}
        >
          <Mosaic tiles={tiles} size={CARD} radius={26} gap={3} />
          {managing ? (
            <span className={styles.badge} aria-hidden="true">
              <Icon name="edit" size={24} />
            </span>
          ) : null}
        </button>
        {managing && entry.id !== MAIN_PROFILE ? (
          <button
            type="button"
            className={styles.remove}
            data-confirming={confirming ? "" : undefined}
            aria-label={confirming ? t("ui.profiles.remove_confirm") : t("ui.profiles.remove")}
            onClick={() => (confirming ? void remove(entry.id) : setConfirming(true))}
          >
            <Icon name={confirming ? "check" : "trash"} size={16} />
          </button>
        ) : null}
      </motion.div>
      {draft !== null ? (
        <input
          autoFocus
          className={styles.nameField}
          aria-label={t("ui.profiles.name_label")}
          value={draft}
          maxLength={MAX_PROFILE_NAME}
          placeholder={t("ui.profiles.default_name")}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
            if (event.key === "Escape") {
              event.stopPropagation();
              setDraft(null);
            }
          }}
        />
      ) : (
        <span className={styles.name}>{name}</span>
      )}
      <span className={styles.note}>{active ? t("ui.profiles.now") : " "}</span>
    </motion.div>
  );
}

function NewCard({ index }: { index: number }): JSX.Element {
  const { t } = useTranslation();
  const create = useProfilesStore((state) => state.create);
  const [draft, setDraft] = useState<string | null>(null);

  const commit = async () => {
    const name = draft ?? "";
    setDraft(null);
    if (name.trim()) await create(name);
  };

  return (
    <motion.div layout="position" className={styles.card} {...fade(index)}>
      <button type="button" className={styles.pick} data-profile-card="" aria-label={t("ui.profiles.new")} onClick={() => setDraft("")}>
        <span className={styles.blank}>
          {[0, 1, 2, 3].map((slot) => (
            <span key={slot} className={styles.blankTile} data-slot={slot}>
              {slot === 3 ? <Icon name="add" size={26} /> : null}
            </span>
          ))}
        </span>
      </button>
      {draft !== null ? (
        <input
          autoFocus
          className={styles.nameField}
          aria-label={t("ui.profiles.name_label")}
          value={draft}
          maxLength={MAX_PROFILE_NAME}
          placeholder={t("ui.profiles.name_placeholder")}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === "Enter") void commit();
            if (event.key === "Escape") {
              event.stopPropagation();
              setDraft(null);
            }
          }}
        />
      ) : (
        <span className={styles.name}>{t("ui.profiles.new")}</span>
      )}
      <span className={styles.note}>{t("ui.profiles.new_hint")}</span>
    </motion.div>
  );
}

export function ProfilePicker(): JSX.Element {
  const { t } = useTranslation();
  const open = useProfilesStore((state) => state.pickerOpen);
  const profiles = useProfilesStore((state) => state.profiles);
  const close = useProfilesStore((state) => state.closePicker);
  const select = useProfilesStore((state) => state.select);
  const setAskAtStart = useProfilesStore((state) => state.setAskAtStart);
  const live = useActiveTiles();
  const [managing, setManaging] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setManaging(false);
      setChosen(null);
    }
  }, [open]);

  useLayer(open, rootRef, { onEscape: close });

  const choose = useCallback(
    (id: string) => {
      setChosen(id);
      window.setTimeout(() => {
        void select(id, live);
        close();
      }, CHOSEN_HOLD_MS);
    },
    [select, live, close],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (rootRef.current) trapTab(event, rootRef.current);
    const target = event.target;
    if (target instanceof HTMLInputElement) return;
    const cards = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-profile-card]") ?? [])];
    const at = cards.findIndex((card) => card === document.activeElement);
    if (event.key === "ArrowRight") cards[Math.min(at + 1, cards.length - 1)]?.focus();
    else if (event.key === "ArrowLeft") cards[Math.max(at - 1, 0)]?.focus();
    else if (!managing && /^[1-8]$/.test(event.key)) {
      const entry = profiles.list[Number(event.key) - 1];
      if (entry) choose(entry.id);
    } else return;
    event.preventDefault();
  };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="picker"
          ref={rootRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-picker-title"
          className={styles.layer}
          {...{ [LAYER_ATTRIBUTE]: "" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: seconds(DURATION_MS.page), ease: EASE.out }}
          onKeyDown={onKeyDown}
        >
          <motion.header className={styles.head} {...fade(0)}>
            <h2 id="profile-picker-title" className={styles.title}>
              {t("ui.profiles.title")}
            </h2>
            <p className={styles.subtitle}>{t("ui.profiles.subtitle")}</p>
          </motion.header>
          <div className={styles.row}>
            {profiles.list.map((entry, index) => (
              <Card
                key={entry.id}
                entry={entry}
                index={index + 1}
                active={entry.id === profiles.active}
                dimmed={chosen !== null && chosen !== entry.id}
                managing={managing}
                tiles={entry.id === profiles.active && live.length > 0 ? live : entry.tiles}
                onChoose={() => choose(entry.id)}
              />
            ))}
            {profiles.list.length < MAX_PROFILES ? <NewCard index={profiles.list.length + 1} /> : null}
          </div>
          <motion.footer className={styles.foot} {...fade(profiles.list.length + 2)}>
            <button type="button" className={styles.manage} aria-pressed={managing} onClick={() => setManaging(!managing)}>
              {managing ? t("ui.profiles.done") : t("ui.profiles.manage")}
            </button>
            {managing ? (
              <button type="button" className={styles.manage} aria-pressed={profiles.askAtStart} onClick={() => void setAskAtStart(!profiles.askAtStart)}>
                {profiles.askAtStart ? <Icon name="check" size={16} /> : null}
                {t("ui.profiles.ask_at_start")}
              </button>
            ) : null}
          </motion.footer>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
