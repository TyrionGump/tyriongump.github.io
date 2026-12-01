// Runs in the browser. entry-prerender.tsx has already made the page's HTML, so this file only adds behaviour.

import { mountConsoleOverlay } from "#components/console-overlay/mount-console-overlay";
import { mountScrollProgressRing } from "#components/scroll-progress-ring/mount-scroll-progress-ring";
import type { CleanupFunction } from "#lib/cleanup-scope";
import { requireElement } from "#lib/dom-queries";
import { mountHomePage } from "#pages/home-page/mount-home-page";
import { mountWorkPage } from "#pages/work-page/mount-work-page";
import { isRouteName, type RouteName } from "#content/page-metadata";
import { mountPageTransitions } from "./mount-page-transitions";

/**
 * Each page's mount function, which starts that page's own behaviour.
 * A page that is not listed gets only the shared behaviour, such as the console.
 */
const pageMounters: Partial<Record<RouteName, (main: HTMLElement) => CleanupFunction>> = {
  home: mountHomePage,
  work: mountWorkPage,
};

const consoleOverlay = mountConsoleOverlay();
mountScrollProgressRing();

let unmountCurrentPage = mountCurrentPage();
mountPageTransitions({
  beforeLeave: () => unmountCurrentPage(),
  afterEnter: () => {
    unmountCurrentPage = mountCurrentPage();
    consoleOverlay.syncTriggers();
  },
});

function mountCurrentPage(): CleanupFunction {
  const pageId = document.documentElement.dataset["pageId"] ?? "";
  const mount = isRouteName(pageId) ? pageMounters[pageId] : undefined;
  return mount ? mount(requireElement(document, "main")) : () => {};
}
