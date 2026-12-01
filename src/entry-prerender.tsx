// Vite runs this file in Node: the build makes a Node build of it, and the dev server runs it for each page request.
// It makes every page's HTML. entry-browser.ts then adds behaviour in the browser.

import { renderToString } from "preact-render-to-string";
import type { JSX } from "preact";

import { SiteLayout } from "#components/site-layout/site-layout";
import { HomePage } from "#pages/home-page/home-page";
import { NotFoundPage } from "#pages/not-found-page/not-found-page";
import { PersonalPage } from "#pages/personal-page/personal-page";
import { WorkPage } from "#pages/work-page/work-page";
import {
  notFoundPage,
  pageMetadata,
  routeHref,
  type PageId,
  type PageMetadata,
  type RouteName,
} from "#content/page-metadata";
import { HtmlDocument } from "./html-document";

/** Everything needed to write one HTML file, for a route or for the 404 page. */
interface PageFile {
  htmlPath: string;
  pageId: PageId;
  title: string;
  description: string;
  Content: () => JSX.Element;
}

/**
 * Renders every page to a complete HTML file, keyed by the path of that file.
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
    Content: pageComponents[page.id],
  };
}

const notFoundFile: PageFile = {
  // GitHub Pages serves this file for any path that it cannot find.
  htmlPath: "404.html",
  pageId: notFoundPage.id,
  title: notFoundPage.title,
  description: notFoundPage.description,
  Content: NotFoundPage,
};

/** The HTML file for a URL path: "/work/" -> "work/index.html". */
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
    <HtmlDocument pageId={file.pageId} title={file.title} description={file.description}>
      <SiteLayout currentPageId={file.pageId}>
        <file.Content />
      </SiteLayout>
    </HtmlDocument>
  );
  return `<!doctype html>\n${renderToString(page)}\n`;
}
