import { describe, expect, it } from "vitest";

import { findPageMetadata } from "./page-metadata";

describe("findPageMetadata", () => {
  it("rejects a route that is not a page", () => {
    // @ts-expect-error -- "blog" is not a RouteName, so the compiler rejects it too.
    expect(() => findPageMetadata("blog")).toThrow(/not a page/);
  });
});
