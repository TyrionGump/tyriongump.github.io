import { renderToString } from "preact-render-to-string";
import type { JSX } from "preact";

import { ConsoleOverlay } from "./components/console/console-overlay";
import { SiteNavigation } from "./components/navigation/site-navigation";
import { ScrollProgressRing } from "./components/scroll-ring/scroll-progress-ring";
import { HomePage } from "./pages/home/home-page";
import { NotFoundPage } from "./pages/not-found/not-found-page";
import { PersonalPage } from "./pages/personal/personal-page";
import { WorkPage } from "./pages/work/work-page";
import {
  notFoundPage,
  pageMetadata,
  routeHref,
  SITE_URL,
  type PageId,
  type PageMetadata,
  type RouteName,
} from "./content/page-metadata";

/** The script that every page loads, relative to the project root. */
export const BROWSER_ENTRY = "src/main.ts";

/** One HTML file that the build writes. `pageMetadata` lists the routes; this lists the files. */
interface PageFile {
  htmlPath: string;
  pageId: PageId;
  title: string;
  description: string;
  /** The page's one official address. null keeps the page out of search results and link previews. */
  canonicalUrl: string | null;
  Content: () => JSX.Element;
}

/**
 * Every page's whole HTML, by its file path in dist/.
 *
 * @example
 * { "work/index.html": "<!doctype html>…</html>", "404.html": "<!doctype html>…</html>" }
 */
export function prerenderPages(): Record<string, string> {
  const files = [...pageMetadata.map(fileFor), notFoundFile];
  return Object.fromEntries(files.map((file) => [file.htmlPath, renderPageFile(file)]));
}

function fileFor(page: PageMetadata): PageFile {
  return {
    htmlPath: htmlPathOf(routeHref(page.id)),
    pageId: page.id,
    title: page.title,
    description: page.description,
    canonicalUrl: SITE_URL + routeHref(page.id),
    Content: pageComponents[page.id],
  };
}

const notFoundFile: PageFile = {
  htmlPath: "404.html",
  pageId: notFoundPage.id,
  title: notFoundPage.title,
  description: notFoundPage.description,
  canonicalUrl: null,
  Content: NotFoundPage,
};

// "/work/" -> "work/index.html"
function htmlPathOf(urlPath: string): string {
  return `${urlPath.slice(1)}index.html`;
}

const pageComponents: Readonly<Record<RouteName, () => JSX.Element>> = {
  home: HomePage,
  work: WorkPage,
  personal: PersonalPage,
};

function renderPageFile(file: PageFile): string {
  const page = (
    <html lang="en" data-page={file.pageId}>
      <PageHead title={file.title} description={file.description} canonicalUrl={file.canonicalUrl} />
      <PageBody pageId={file.pageId} Content={file.Content} />
    </html>
  );
  return `<!doctype html>\n${renderToString(page)}\n`;
}

function PageHead({ title, description, canonicalUrl }: Pick<PageFile, "title" | "description" | "canonicalUrl">) {
  return (
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{title}</title>
      <meta name="description" content={description} />
      {canonicalUrl ? (
        <>
          <link rel="canonical" href={canonicalUrl} />
          <meta property="og:type" content="website" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta name="twitter:card" content="summary" />
        </>
      ) : (
        <meta name="robots" content="noindex" />
      )}
      {/* Lets CSS hide what script animates in, so nothing shows and then hides. */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js-enabled");` }} />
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

function PageBody({ pageId, Content }: Pick<PageFile, "pageId" | "Content">) {
  return (
    <body>
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <div class="site-shell">
        <SiteNavigation currentPageId={pageId} />
        <main class="site-page" id="main" tabindex={-1}>
          <Content />
        </main>
      </div>
      {/* Outside .site-shell: its overflow clip can also clip fixed descendants. */}
      <ConsoleOverlay />
      <ScrollProgressRing />
      <script type="module" src={`/${BROWSER_ENTRY}`}></script>
    </body>
  );
}
