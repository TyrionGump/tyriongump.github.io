import { describe, expect, it } from "vitest";

const sources = import.meta.glob(["./**/*.{ts,tsx}", "!./**/*.test.{ts,tsx}"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// An element lookup whose quoted selector has a class anywhere in it, such as querySelector("main .menu").
const CLASS_LOOKUP_PATTERN =
  /(?:requireElement|findElement|findAllElements|querySelector(?:All)?|closest|matches)(?:<[^>]*>)?\([^)]*["'`][^"'`)]*\.[a-z]/i;
const CLASS_CHECK_PATTERN = /classList\.contains\(/;

// Classes are for CSS and `data-*` is for script, so restyling cannot break behaviour.
describe("script hooks", () => {
  it("never finds or tests an element by class", () => {
    const offenders = Object.entries(sources).flatMap(([path, source]) =>
      source
        .split("\n")
        .map((line, index) => ({ line, at: `${path}:${index + 1}` }))
        .filter(({ line }) => CLASS_LOOKUP_PATTERN.test(line) || CLASS_CHECK_PATTERN.test(line))
        .map(({ at, line }) => `${at}  ${line.trim()}`),
    );
    expect(offenders).toEqual([]);
  });
});
