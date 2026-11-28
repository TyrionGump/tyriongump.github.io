import { describe, expect, it } from "vitest";

import { notFoundPage, pageMetadata } from "#content/page-metadata";
import { BROWSER_ENTRY } from "./html-document";
import { prerenderPages } from "./entry-prerender";

const files = prerenderPages();
const allPages = [...pageMetadata, notFoundPage];

function pageIdOf(markup: string | undefined): string | undefined {
  return /<html\b[^>]*\bdata-page-id="([^"]+)"/.exec(markup ?? "")?.[1];
}

function headOf(pageId: string): string {
  const markup = Object.values(files).find((file) => pageIdOf(file) === pageId);
  const head = markup && /<head>([\s\S]*)<\/head>/.exec(markup)?.[1];
  if (!head) throw new Error(`No page file has a <head> for "${pageId}".`);
  return head;
}

describe("the page files", () => {
  it.each([
    ["home", "index.html"],
    ["work", "work/index.html"],
    ["personal", "personal/index.html"],
    ["not-found", "404.html"],
  ])("writes the %s page to %s", (pageId, htmlPath) => {
    expect(pageIdOf(files[htmlPath])).toBe(pageId);
  });

  it("writes one file per page", () => {
    expect(Object.keys(files)).toHaveLength(allPages.length);
  });

  it("loads the browser entry from every page", () => {
    for (const markup of Object.values(files)) {
      expect(markup).toContain(`<script type="module" src="/${BROWSER_ENTRY}"></script>`);
    }
  });
});

describe("each page's head", () => {
  it("gives every page its own title and description", () => {
    for (const page of allPages) {
      const head = headOf(page.id);
      expect(head).toContain(`<title>${page.title}</title>`);
      expect(head).toContain(`<meta name="description" content="${page.description}"/>`);
    }
    expect(new Set(allPages.map((page) => page.title)).size).toBe(allPages.length);
  });

  // If entry-browser.ts imported the stylesheet instead, the dev server would paint the page before its styles arrived.
  it("links the stylesheet from every page's head", () => {
    for (const { id } of allPages) {
      expect(headOf(id)).toContain('<link rel="stylesheet" href="/src/styles/index.css"/>');
    }
  });

  // If the script were escaped as text, its quotes would become &quot; and it would fail,
  // so no page would get the class.
  it("adds the js-enabled class with a script that is not escaped", () => {
    for (const { id } of allPages) {
      expect(headOf(id)).toContain('<script>document.documentElement.classList.add("js-enabled");</script>');
    }
  });
});
