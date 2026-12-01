import type { ComponentChildren } from "preact";

import { ConsoleOverlay } from "#components/console-overlay/console-overlay";
import { SiteNavigation } from "#components/site-navigation/site-navigation";
import { ScrollProgressRing } from "#components/scroll-progress-ring/scroll-progress-ring";
import type { PageId } from "#content/page-metadata";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./site-layout.module.css";

const styles = strictClassNames(classNames);

interface SiteLayoutProps {
  /** The id of the page inside this layout. The navigation marks that page's link, if it has one. */
  currentPageId: PageId;
  /** The page's own content, placed in <main>. */
  children: ComponentChildren;
}

/** What every page shows around its own content: the skip link, the navigation, <main> and the overlays. */
export function SiteLayout({ currentPageId, children }: SiteLayoutProps) {
  return (
    <>
      <a class={styles.skipLink} href="#main">
        Skip to content
      </a>
      <div class={styles.frame}>
        <SiteNavigation currentPageId={currentPageId} />
        {/* tabindex -1 lets the skip link put keyboard focus here, so the next Tab starts in the content. */}
        <main class={styles.page} id="main" tabindex={-1}>
          {children}
        </main>
      </div>
      {/* These overlays sit outside the frame. A transform or filter on the frame would make fixed elements
          inside it position and clip against the frame instead of the window. */}
      <ConsoleOverlay />
      <ScrollProgressRing />
    </>
  );
}
