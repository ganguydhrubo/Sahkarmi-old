import { createSignal } from "solid-js";

export type UsageCountChoice = "ask" | "on" | "off";

/** The anonymous daily user number choice, shared by the sidebar question and Settings > About. */
const [choice, setChoice] = createSignal<UsageCountChoice | null>(null);
let requested = false;

export function usageCountChoice(): UsageCountChoice | null {
  if (!requested) {
    requested = true;
    void (window.sahkarmi.usageCount?.get() ?? Promise.resolve(null))
      .then((value) => setChoice(value))
      .catch(() => undefined);
  }
  return choice();
}

export async function chooseUsageCount(enabled: boolean): Promise<void> {
  setChoice(await window.sahkarmi.usageCount.set(enabled));
}

/** App health sharing: a second, separate yes. It only ever goes out with the daily count. */
const [signals, setSignals] = createSignal<UsageCountChoice | null>(null);
let signalsRequested = false;

export function usageSignalsChoice(): UsageCountChoice | null {
  if (!signalsRequested) {
    signalsRequested = true;
    void (window.sahkarmi.usageSignals?.get() ?? Promise.resolve(null))
      .then((value) => setSignals(value))
      .catch(() => undefined);
  }
  return signals();
}

export async function chooseUsageSignals(enabled: boolean): Promise<void> {
  const api = window.sahkarmi.usageSignals;
  if (!api) throw new Error("Not available in this copy.");
  setSignals(await api.set(enabled));
}

/** Tells the main process a screen was opened or which language is in use; never anything else. */
export function noteSignal(kind: "screen" | "language", value: string): void {
  if (signals() !== "on") return;
  void window.sahkarmi.usageSignals?.note(kind, value)?.catch(() => undefined);
}
