import { pageMetadata } from "./content/page-metadata";
import { NOT_FOUND_PAGE_ID, renderPageDocument } from "./render-page-document";

// "/work/" -> "work/index.html"
const htmlPathOf = (urlPath: string): string => `${urlPath.slice(1)}index.html`;

/**
 * Every page's HTML file, by its path in dist/.
 *
 * @example
 * { "work/index.html": "<!doctype html>…</html>", "404.html": "<!doctype html>…</html>" }
 */
export function renderPageFiles(): Record<string, string> {
  const markupByHtmlPath: Record<string, string> = {
    "404.html": renderPageDocument(NOT_FOUND_PAGE_ID),
  };
  for (const page of pageMetadata) {
    markupByHtmlPath[htmlPathOf(page.path)] = renderPageDocument(page.route);
  }
  return markupByHtmlPath;
}
