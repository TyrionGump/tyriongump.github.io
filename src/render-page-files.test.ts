import { describe, expect, it } from "vitest";

import { pageMetadata } from "./content/page-metadata";
import { BROWSER_ENTRY, NOT_FOUND_PAGE_ID } from "./render-page-document";
import { renderPageFiles } from "./render-page-files";

const files = renderPageFiles();
const pageIdIn = (markup: string | undefined) => /<html\b[^>]*\bdata-page="([^"]+)"/.exec(markup ?? "")?.[1];

describe("the page files", () => {
  it.each([
    ["index.html", "home"],
    ["work/index.html", "work"],
    ["personal/index.html", "personal"],
    ["404.html", NOT_FOUND_PAGE_ID],
  ])("puts %s in the %s page's file", (htmlPath, pageId) => {
    expect(pageIdIn(files[htmlPath])).toBe(pageId);
  });

  it("has one file per page, plus the 404 page", () => {
    expect(Object.keys(files)).toHaveLength(pageMetadata.length + 1);
  });

  it("loads the browser entry from every page", () => {
    for (const markup of Object.values(files)) {
      expect(markup).toContain(`<script type="module" src="/${BROWSER_ENTRY}"></script>`);
    }
  });
});
