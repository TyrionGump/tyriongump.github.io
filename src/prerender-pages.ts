import { renderConsoleOverlay } from "./components/console/render-console-overlay";
import { renderSiteNavigation } from "./components/navigation/render-site-navigation";
import { renderScrollProgressRing } from "./components/scroll-ring/render-scroll-progress-ring";
import { html, renderFragmentToMarkup, unsafeTrustedHtml, type HtmlFragment } from "./lib/html-template";
import { renderHomePage } from "./pages/home/render-home-page";
import { renderNotFoundPage } from "./pages/not-found/render-not-found-page";
import { renderPersonalPage } from "./pages/personal/render-personal-page";
import { renderWorkPage } from "./pages/work/render-work-page";
import { defaultRouteName, findPageMetadata, pageMetadata, SITE_URL, type RouteName } from "./content/page-metadata";

export const NOT_FOUND_PAGE_ID = "not-found" as const;

/** The script that every page loads, relative to the project root. */
export const BROWSER_ENTRY = "src/main.ts";

export type PageId = RouteName | typeof NOT_FOUND_PAGE_ID;

const pageRenderers: Readonly<Record<RouteName, () => HtmlFragment>> = {
  home: renderHomePage,
  work: renderWorkPage,
  personal: renderPersonalPage,
};

function routeOf(pageId: PageId): RouteName | null {
  return pageId === NOT_FOUND_PAGE_ID ? null : pageId;
}

/** Old links used `/#work`. The server sends them to Home, so Home sends them on. */
function renderHashLinkRedirect(): HtmlFragment {
  const pathByHash = Object.fromEntries(pageMetadata.map((page) => [`#${page.route}`, page.path]));
  return html`<script>
    const path = ${unsafeTrustedHtml(JSON.stringify(pathByHash))}[location.hash];
    if (path) location.replace(path);
  </script>`;
}

function renderSharingTags(title: string, description: string, url: string): HtmlFragment {
  return html`
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:card" content="summary" />
  `;
}

export function renderPageHead(pageId: PageId): HtmlFragment {
  const route = routeOf(pageId);
  const page = route ? findPageMetadata(route) : null;

  return html`
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${page?.title ?? "Not found — Andrew"}</title>
    ${
      page
        ? html`
            <meta name="description" content="${page.description}" />
            ${renderSharingTags(page.title, page.description, SITE_URL + page.path)}
          `
        : html`<meta name="robots" content="noindex" />`
    }
    ${route === defaultRouteName ? renderHashLinkRedirect() : null}
    <!-- Lets CSS hide what script animates in, so nothing shows and then hides. -->
    <script>
      document.documentElement.classList.add("js-enabled");
    </script>
    <link rel="stylesheet" href="/src/styles/index.css" />
    <!-- crossorigin is required: fonts always load in CORS mode, and a mismatched preload is fetched twice. -->
    <link rel="preload" as="font" type="font/woff2" href="/fonts/manrope-variable-latin.woff2" crossorigin />
    <link rel="preload" as="font" type="font/woff2" href="/fonts/jetbrains-mono-variable-latin.woff2" crossorigin />
  `;
}

function renderPageBody(pageId: PageId): HtmlFragment {
  const route = routeOf(pageId);
  const page = route ? pageRenderers[route]() : renderNotFoundPage();

  return html`
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="site-shell">
      ${renderSiteNavigation(route)}
      <main class="site-page" id="main" tabindex="-1">${page}</main>
    </div>
    <!-- Outside .site-shell: its overflow clip can also clip fixed descendants. -->
    ${renderConsoleOverlay()} ${renderScrollProgressRing()}
  `;
}

function renderPageDocument(pageId: PageId): string {
  const markup = html`<html lang="en" data-page="${pageId}">
    <head>
      ${renderPageHead(pageId)}
    </head>
    <body>
      ${renderPageBody(pageId)}
      <script type="module" src="/${BROWSER_ENTRY}"></script>
    </body>
  </html>`;
  return `<!doctype html>\n${renderFragmentToMarkup(markup)}\n`;
}

// "/work/" -> "work/index.html"
const htmlPathOf = (urlPath: string): string => `${urlPath.slice(1)}index.html`;

/**
 * Every page's whole HTML, by its file path in dist/.
 *
 * @example
 * { "work/index.html": "<!doctype html>…</html>", "404.html": "<!doctype html>…</html>" }
 */
export function prerenderPages(): Record<string, string> {
  const markupByHtmlPath: Record<string, string> = {
    "404.html": renderPageDocument(NOT_FOUND_PAGE_ID),
  };
  for (const page of pageMetadata) {
    markupByHtmlPath[htmlPathOf(page.path)] = renderPageDocument(page.route);
  }
  return markupByHtmlPath;
}
