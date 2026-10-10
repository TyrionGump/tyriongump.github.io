import { renderToString } from "preact-render-to-string";
import type { JSX } from "preact";

import { ConsoleOverlay } from "./components/console/console-overlay";
import { SiteNavigation } from "./components/navigation/site-navigation";
import { ScrollProgressRing } from "./components/scroll-ring/scroll-progress-ring";
import { HomePage } from "./pages/home/home-page";
import { NotFoundPage } from "./pages/not-found/not-found-page";
import { PersonalPage } from "./pages/personal/personal-page";
import { WorkPage } from "./pages/work/work-page";
import { defaultRouteName, findPageMetadata, pageMetadata, SITE_URL, type RouteName } from "./content/page-metadata";

const NOT_FOUND_PAGE_ID = "not-found" as const;

/** The script that every page loads, relative to the project root. */
export const BROWSER_ENTRY = "src/main.ts";

type PageId = RouteName | typeof NOT_FOUND_PAGE_ID;

function routeOf(pageId: PageId): RouteName | null {
  return pageId === NOT_FOUND_PAGE_ID ? null : pageId;
}

/** A script that runs before the page paints. Its code is not text, so it must not be escaped. */
function InlineScript({ code }: { code: string }) {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

/** Old links used `/#work`. The server sends them to Home, so Home sends them on. */
function HashLinkRedirect() {
  const pathByHash = Object.fromEntries(pageMetadata.map((page) => [`#${page.route}`, page.path]));
  return (
    <InlineScript
      code={`const path = ${JSON.stringify(pathByHash)}[location.hash]; if (path) location.replace(path);`}
    />
  );
}

function SharingTags({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <>
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta name="twitter:card" content="summary" />
    </>
  );
}

function PageHead({ pageId }: { pageId: PageId }) {
  const route = routeOf(pageId);
  const page = route ? findPageMetadata(route) : null;

  return (
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{page?.title ?? "Not found — Andrew"}</title>
      {page ? (
        <>
          <meta name="description" content={page.description} />
          <SharingTags title={page.title} description={page.description} url={SITE_URL + page.path} />
        </>
      ) : (
        <meta name="robots" content="noindex" />
      )}
      {route === defaultRouteName && <HashLinkRedirect />}
      {/* Lets CSS hide what script animates in, so nothing shows and then hides. */}
      <InlineScript code={`document.documentElement.classList.add("js-enabled");`} />
      <link rel="stylesheet" href="/src/styles/index.css" />
      {/* crossorigin is required: fonts always load in CORS mode, and a mismatched preload is fetched twice. */}
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/manrope-variable-latin.woff2"
        crossorigin="anonymous"
      />
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/jetbrains-mono-variable-latin.woff2"
        crossorigin="anonymous"
      />
    </head>
  );
}

const pageComponents: Readonly<Record<RouteName, () => JSX.Element>> = {
  home: HomePage,
  work: WorkPage,
  personal: PersonalPage,
};

function PageBody({ pageId }: { pageId: PageId }) {
  const route = routeOf(pageId);
  const Page = route ? pageComponents[route] : NotFoundPage;

  return (
    <body>
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <div class="site-shell">
        <SiteNavigation currentRoute={route} />
        <main class="site-page" id="main" tabindex={-1}>
          <Page />
        </main>
      </div>
      {/* Outside .site-shell: its overflow clip can also clip fixed descendants. */}
      <ConsoleOverlay />
      <ScrollProgressRing />
      <script type="module" src={`/${BROWSER_ENTRY}`}></script>
    </body>
  );
}

function renderPageDocument(pageId: PageId): string {
  const page = (
    <html lang="en" data-page={pageId}>
      <PageHead pageId={pageId} />
      <PageBody pageId={pageId} />
    </html>
  );
  return `<!doctype html>\n${renderToString(page)}\n`;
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
