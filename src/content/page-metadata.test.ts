import { describe, expect, it } from "vitest";

import { findPageMetadata, routeHref } from "./page-metadata";

describe("findPageMetadata", () => {
  it("rejects an id that is not a page", () => {
    // @ts-expect-error -- "blog" is not a RouteName, so the compiler rejects it too.
    expect(() => findPageMetadata("blog")).toThrow(/not a page/);
  });
});

describe("routeHref", () => {
  it.each([
    ["home", "/"],
    ["work", "/work/"],
    ["personal", "/personal/"],
  ] as const)("puts %s at %s", (id, urlPath) => {
    expect(routeHref(id)).toBe(urlPath);
  });
});
