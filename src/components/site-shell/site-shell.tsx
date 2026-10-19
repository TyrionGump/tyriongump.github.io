import type { ComponentChildren } from "preact";

import { ConsoleOverlay } from "../console/console-overlay";
import { SiteNavigation } from "../navigation/site-navigation";
import { ScrollProgressRing } from "../scroll-ring/scroll-progress-ring";
import type { PageId } from "../../content/page-metadata";

/** The frame around every page: the skip link, the navigation, the page in <main>, and the overlays. */
export function SiteShell({ currentPageId, children }: { currentPageId: PageId; children: ComponentChildren }) {
  return (
    <>
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <div class="site-shell">
        <SiteNavigation currentPageId={currentPageId} />
        <main class="site-page" id="main" tabindex={-1}>
          {children}
        </main>
      </div>
      {/* Outside .site-shell: its overflow clip can also clip fixed descendants. */}
      <ConsoleOverlay />
      <ScrollProgressRing />
    </>
  );
}
