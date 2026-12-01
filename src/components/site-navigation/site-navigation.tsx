import { siteIdentity } from "#content/site-identity";
import { defaultRouteName, routeHref, pageMetadata, type PageId } from "#content/page-metadata";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./site-navigation.module.css";

const styles = strictClassNames(classNames);

export const SITE_NAVIGATION_SELECTOR = "[data-site-navigation]";

/** Marks the link to the current page. Home's only link is the logo, which is never marked. The 404 page has no link. */
export function SiteNavigation({ currentPageId }: { currentPageId: PageId }) {
  return (
    <header class={styles.root} data-site-navigation>
      <nav class={styles.frame} aria-label="Primary">
        <a class={styles.logo} href={routeHref(defaultRouteName)}>
          <span class={styles.statusDot} aria-hidden="true"></span>
          {siteIdentity.handle}
        </a>
        <div class={styles.links}>
          {pageMetadata
            .filter((page) => page.id !== defaultRouteName)
            .map((page) => (
              <a
                class={styles.link}
                href={routeHref(page.id)}
                aria-current={page.id === currentPageId ? "page" : "false"}
              >
                {page.label}
              </a>
            ))}
          <a
            class={`${styles.link} ${styles.linkMono}`}
            href={siteIdentity.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub ↗
          </a>
          <button
            class={styles.consoleButton}
            type="button"
            data-console-trigger
            title="Console — press `"
            aria-label="Open console"
          >
            ❯
          </button>
        </div>
      </nav>
    </header>
  );
}
