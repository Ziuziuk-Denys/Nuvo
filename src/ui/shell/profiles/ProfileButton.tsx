import type { JSX } from "react";
import { Tooltip } from "../../components/Tooltip";
import { useTranslation } from "../../ports/i18n";
import { useProfilesStore } from "../../ports/profiles";
import { Mosaic } from "./Mosaic";
import { useActiveProfile } from "./useProfileTiles";

export function ProfileButton({ className }: { className: string }): JSX.Element {
  const { t } = useTranslation();
  const { tiles } = useActiveProfile();
  const open = useProfilesStore((state) => state.pickerOpen);
  const openPicker = useProfilesStore((state) => state.openPicker);
  const label = t("ui.profiles.switch");

  return (
    <Tooltip text={label}>
      <button type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} className={className} data-no-window-drag onClick={openPicker}>
        <Mosaic tiles={tiles} size={26} radius={8} gap={1} />
      </button>
    </Tooltip>
  );
}
