import { useEffect, useRef } from "react";
import { useToastStore } from "../../feedback/toastStore";
import type { ImportSummary } from "../../ports/imports";
import { useTranslation } from "../../ports/i18n";
import { useImportSummaries } from "../../ports/importsRuntime";
import { useImportsUi } from "./importsUi";

const TOAST_ID = "import-progress";

/** The first finished import that left songs unplaced, with how many songs need a look. */
export function leftOver(summaries: readonly ImportSummary[], finished: ReadonlySet<string>): { id: string; count: number } | null {
  let first: string | null = null;
  let count = 0;
  for (const summary of summaries) {
    const left = summary.status === "done" && finished.has(summary.id) ? summary.counts.missing + summary.needsReview : 0;
    if (left > 0) first ??= summary.id;
    count += left;
  }
  return first ? { id: first, count } : null;
}

export function useImportToast(): void {
  const { t } = useTranslation();
  const summaries = useImportSummaries();
  const running = summaries.filter((summary) => summary.status === "running");
  const runningIds = running.map((summary) => summary.id).join("\n");
  const lastRunning = useRef(new Set<string>());
  const done = running.reduce((sum, summary) => sum + summary.done, 0);
  const total = running.reduce((sum, summary) => sum + summary.total, 0);
  const message =
    running.length === 0
      ? ""
      : running.length === 1
        ? t("ui.imports.toast.one", { name: running[0].label })
        : t("ui.imports.toast.many", { count: running.length });
  const wasRunning = useRef(false);

  useEffect(() => {
    const toast = useToastStore.getState();
    if (message) {
      wasRunning.current = true;
      lastRunning.current = new Set(runningIds.split("\n"));
      toast.show({
        id: TOAST_ID,
        message,
        description: total > 0 ? t("ui.imports.toast.progress", { done, total }) : undefined,
        variant: "loading",
        progress: total > 0 ? done / total : undefined,
      });
    } else if (wasRunning.current) {
      wasRunning.current = false;
      const left = leftOver(summaries, lastRunning.current);
      toast.show({
        id: TOAST_ID,
        message: t("ui.imports.toast.done"),
        description: left ? t("ui.imports.toast.left", { count: left.count }) : undefined,
        variant: "success",
        action: left ? { label: t("ui.imports.toast.open"), onClick: () => useImportsUi.getState().openReport(left.id) } : undefined,
      });
    }
  }, [message, done, total, t, summaries, runningIds]);
}
