import { createSignal, Show } from "solid-js";
import { t } from "../i18n";
import {
  chooseUsageCount,
  chooseUsageSignals,
  usageCountChoice,
  usageSignalsChoice,
} from "../usage-count";

/** Asked once, in the sidebar footer: may this PC count in the anonymous daily user number? */
export function UsageCountAsk() {
  const [failed, setFailed] = createSignal(false);
  const answer = (enabled: boolean) => {
    setFailed(false);
    chooseUsageCount(enabled).catch(() => setFailed(true));
  };
  const answerHealth = (enabled: boolean) => {
    setFailed(false);
    chooseUsageSignals(enabled).catch(() => setFailed(true));
  };
  return (
    <Show
      when={usageCountChoice() === "ask"}
      fallback={
        // Asked only after a yes to the daily count: app health never goes out on its own.
        <Show when={usageCountChoice() === "on" && usageSignalsChoice() === "ask"}>
          <section class="usage-ask" aria-labelledby="signals-ask-title">
            <strong id="signals-ask-title">{t("signalsAskTitle")}</strong>
            <p>{t("signalsHelp")}</p>
            <Show when={failed()}>
              <p role="alert">{t("usageCountSaveFailed")}</p>
            </Show>
            <div class="usage-ask-actions">
              <button type="button" class="button-primary" onClick={() => answerHealth(true)}>
                {t("usageAskYes")}
              </button>
              <button type="button" onClick={() => answerHealth(false)}>
                {t("usageAskNo")}
              </button>
            </div>
          </section>
        </Show>
      }
    >
      <section class="usage-ask" aria-labelledby="usage-ask-title">
        <strong id="usage-ask-title">{t("usageAskTitle")}</strong>
        <p>{t("usageCountHelp")}</p>
        <Show when={failed()}>
          <p role="alert">{t("usageCountSaveFailed")}</p>
        </Show>
        <div class="usage-ask-actions">
          <button type="button" class="button-primary" onClick={() => answer(true)}>
            {t("usageAskYes")}
          </button>
          <button type="button" onClick={() => answer(false)}>
            {t("usageAskNo")}
          </button>
        </div>
      </section>
    </Show>
  );
}
