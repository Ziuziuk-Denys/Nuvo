import { useEffect, useState, type JSX } from "react";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { useTranslation } from "../../ports/i18n";
import {
  connectListenBrainz,
  disconnectListenBrainz,
  listenBrainzErrorKey,
  readListenBrainz,
  setListenBrainzEnabled,
  type ListenBrainzStatus,
} from "../../ports/listenbrainz";
import { openExternal } from "../../ports/system";
import { SettingBlock, SettingGroup, SettingRow, Switch } from "./controls";
import styles from "./sections.module.css";

const TOKEN_PAGE = "https://listenbrainz.org/settings/";

export function ListenBrainzSection(): JSX.Element {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ListenBrainzStatus | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    readListenBrainz().then(
      (value) => live && setStatus(value),
      (failure: unknown) => live && setErrorKey(listenBrainzErrorKey(failure)),
    );
    return () => {
      live = false;
    };
  }, []);

  const run = async (action: () => Promise<ListenBrainzStatus>): Promise<boolean> => {
    setBusy(true);
    try {
      setStatus(await action());
      setErrorKey(null);
      return true;
    } catch (failure) {
      setErrorKey(listenBrainzErrorKey(failure));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const connect = async () => {
    if (await run(() => connectListenBrainz(token.trim()))) setToken("");
  };

  const connected = status?.connected === true;
  const state = status?.enabled ? t("settings.listenbrainz.scrobbling") : t("settings.listenbrainz.paused");
  const queue = status && status.queued > 0 ? ` · ${t("settings.listenbrainz.queued", { count: status.queued })}` : "";

  return (
    <>
      <SettingGroup label={t("settings.youtube.section_playback")}>
        <div className={styles.account}>
          <span className={styles.accountText}>
            {status ? (
              <>
                <span className={styles.accountName}>{connected ? (status.user ?? "") : t("settings.listenbrainz.signed_out_title")}</span>
                <span className={styles.accountSub}>{connected ? state + queue : t("settings.listenbrainz.signed_out_description")}</span>
              </>
            ) : (
              <>
                <span className={styles.skeleton} style={{ width: 110, height: 14 }} />
                <span className={styles.skeleton} style={{ width: 160, height: 11 }} />
              </>
            )}
          </span>
          {connected ? (
            <button type="button" className={styles.accountAction} data-quiet="" disabled={busy} onClick={() => void run(disconnectListenBrainz)}>
              {t("settings.listenbrainz.disconnect")}
            </button>
          ) : null}
        </div>
        {errorKey ? (
          <p className={styles.note} role="alert">
            {t(errorKey)}
          </p>
        ) : null}
        {status?.lastError ? (
          <p className={styles.note} role="status">
            {t("settings.listenbrainz.last_error", { message: status.lastError })}
          </p>
        ) : null}
      </SettingGroup>
      <SettingGroup label={t("settings.page.scrobbling")}>
        <SettingRow
          title={t("settings.listenbrainz.enabled.title")}
          description={t("settings.listenbrainz.enabled.description")}
          titleKey="settings.listenbrainz.enabled.title"
          descKey="settings.listenbrainz.enabled.description"
          explained
          control={
            <Switch
              label={t("settings.listenbrainz.enabled.title")}
              checked={status?.enabled === true}
              disabled={!connected || busy}
              onChange={(on) => void run(() => setListenBrainzEnabled(on))}
            />
          }
        />
        {connected ? null : (
          <SettingBlock
            title={t("settings.listenbrainz.token.title")}
            description={t("settings.listenbrainz.token.description")}
            titleKey="settings.listenbrainz.token.title"
            descKey="settings.listenbrainz.token.description"
          >
            <TextField
              value={token}
              onChange={setToken}
              label={t("settings.listenbrainz.token.label")}
              placeholder={t("settings.listenbrainz.token.label")}
              type="password"
              maxLength={128}
              onSubmit={() => void connect()}
            />
            <div className={styles.keyActions}>
              <Button size="s" variant="primary" disabled={busy || !token.trim()} onClick={() => void connect()}>
                {t("settings.listenbrainz.connect")}
              </Button>
              <Button size="s" onClick={() => openExternal(TOKEN_PAGE)}>
                {t("settings.listenbrainz.get_token")}
              </Button>
            </div>
          </SettingBlock>
        )}
      </SettingGroup>
    </>
  );
}
