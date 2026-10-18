import { describe, expect, it } from "vitest";

import { pageMetadata, routeHref, SITE_URL } from "./content/page-metadata";
import { BROWSER_ENTRY, prerenderPages } from "./prerender-pages";

const files = prerenderPages();
const pageIdIn = (markup: string | undefined) => /<html\b[^>]*\bdata-page="([^"]+)"/.exec(markup ?? "")?.[1];

function headOf(pageId: string): string {
  const markup = Object.values(files).find((file) => pageIdIn(file) === pageId);
  const head = markup && /<head>([\s\S]*)<\/head>/.exec(markup)?.[1];
  if (!head) throw new Error(`No page file has a <head> for "${pageId}".`);
  return head;
}

describe("the page files", () => {
  it.each([
    ["index.html", "home"],
    ["work/index.html", "work"],
    ["personal/index.html", "personal"],
    ["404.html", "not-found"],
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

describe("each page's head", () => {
  it("gives every page its own title, description and canonical URL", () => {
    for (const page of pageMetadata) {
      const head = headOf(page.id);
      expect(head).toContain(`<title>${page.title}</title>`);
      expect(head).toContain(`<link rel="canonical" href="${SITE_URL}${routeHref(page.id)}"/>`);
      expect(head).toContain(`<meta property="og:url" content="${SITE_URL}${routeHref(page.id)}"/>`);
    }
    expect(new Set(pageMetadata.map((page) => page.title)).size).toBe(pageMetadata.length);
  });

  // Imported from script instead, the dev server paints the page before its styles arrive.
  it("links the stylesheet from every page's head", () => {
    for (const pageId of [...pageMetadata.map((page) => page.id), "not-found"]) {
      expect(headOf(pageId)).toContain('<link rel="stylesheet" href="/src/styles/index.css"/>');
    }
  });

  // Escaped as text, the quotes become &quot; and the script fails, so no page gets the class.
  it("adds the js-enabled class with a script that is not escaped", () => {
    for (const pageId of [...pageMetadata.map((page) => page.id), "not-found"]) {
      expect(headOf(pageId)).toContain('<script>document.documentElement.classList.add("js-enabled");</script>');
    }
  });

  it("either lists each page in search results or keeps it out, never both or neither", () => {
    for (const markup of Object.values(files)) {
      const isListed = markup.includes('<link rel="canonical"');
      const isHidden = markup.includes('<meta name="robots" content="noindex"/>');
      expect(isListed).not.toBe(isHidden);
    }
  });

  it("keeps the 404 page out of search results", () => {
    expect(headOf("not-found")).toContain('<meta name="robots" content="noindex"/>');
    expect(headOf("not-found")).not.toContain("canonical");
  });
});
