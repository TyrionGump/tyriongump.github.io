import { siteIdentity } from "../../content/site-identity";
import { defaultRouteName, routeHref, pageMetadata, type RouteName } from "../../content/page-metadata";

export const SITE_NAVIGATION_SELECTOR = "[data-site-navigation]";

/** `currentRoute` is null on pages outside the route list, such as the 404 page. */
export function SiteNavigation({ currentRoute }: { currentRoute: RouteName | null }) {
  return (
    <header class="site-navigation" data-site-navigation>
      <nav class="site-navigation-frame" aria-label="Primary">
        <a class="site-navigation-logo" href={routeHref(defaultRouteName)}>
          <span class="site-navigation-status-dot" aria-hidden="true"></span>
          {siteIdentity.handle}
        </a>
        <div class="site-navigation-links">
          {pageMetadata
            .filter((page) => page.route !== defaultRouteName)
            .map((page) => (
              <a
                class="site-navigation-link"
                href={routeHref(page.route)}
                aria-current={page.route === currentRoute ? "page" : "false"}
              >
                {page.label}
              </a>
            ))}
          <a
            class="site-navigation-link site-navigation-link-mono"
            href={siteIdentity.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub ↗
          </a>
          <button
            class="site-navigation-console-button"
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
