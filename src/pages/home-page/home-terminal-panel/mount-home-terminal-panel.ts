import type { CleanupScope } from "#lib/cleanup-scope";
import { siteIdentity } from "#content/site-identity";
import { findElement } from "#lib/dom-queries";
import { startTranscriptPlayback } from "./transcript-playback";

const CLOCK_TICK_INTERVAL_MS = 15_000;

export function mountHomeTerminalPanel(terminalPanel: HTMLElement, scope: CleanupScope): void {
  startPanelClock(terminalPanel, scope);
  mountPanelDimming(terminalPanel, scope);
  startTranscriptPlayback(terminalPanel, scope);
}

function startPanelClock(panel: HTMLElement, scope: CleanupScope): void {
  const clock = findElement(panel, "[data-home-terminal-clock]");
  if (!clock) return;

  const formatter = new Intl.DateTimeFormat("en-AU", {
    timeZone: siteIdentity.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const showCurrentTime = (): void => {
    clock.textContent = formatter.format(new Date());
  };

  showCurrentTime();
  scope.setInterval(showCurrentTime, CLOCK_TICK_INTERVAL_MS);
}

function mountPanelDimming(panel: HTMLElement, scope: CleanupScope): void {
  const setPanelDimmed = (dimmed: boolean): void => {
    panel.toggleAttribute("data-dimmed", dimmed);
  };

  scope.addEventListener(window, "focus", () => setPanelDimmed(false));
  scope.addEventListener(window, "blur", () => setPanelDimmed(true));
  scope.addEventListener(document, "visibilitychange", () => setPanelDimmed(document.visibilityState === "hidden"));

  // Start undimmed because `document.hasFocus()` can report false while the visitor is looking at the page.
  setPanelDimmed(false);
}
