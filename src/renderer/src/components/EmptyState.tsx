import { type JSX, Show } from "solid-js";

/**
 * An empty page that says what the page is for: a quiet first line, the promise in bold, one
 * sentence of how, and (when there is one) the single thing to press. Faint sample rows sit
 * behind it so the page does not look broken or unfinished. The sample is decoration only.
 */
export function EmptyState(props: {
  lead: string;
  promise: string;
  body: string;
  action?: JSX.Element;
}) {
  return (
    <div class="empty-state">
      <div class="empty-state-sample" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p class="empty-state-title">
        <span class="empty-state-lead">{props.lead}</span>
        <strong>{props.promise}</strong>
      </p>
      <p class="center-view-empty">{props.body}</p>
      <Show when={props.action}>
        <div class="empty-state-action">{props.action}</div>
      </Show>
    </div>
  );
}
