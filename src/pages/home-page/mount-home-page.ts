import { CleanupScope, type CleanupFunction } from "#lib/cleanup-scope";
import { requireElement } from "#lib/dom-queries";
import { mountHomeTerminalPanel } from "./home-terminal-panel/mount-home-terminal-panel";

export function mountHomePage(main: HTMLElement): CleanupFunction {
  const scope = new CleanupScope();
  const terminalPanel = requireElement(main, "[data-home-terminal-panel]");
  mountHomeTerminalPanel(terminalPanel, scope);
  return () => scope.dispose();
}
