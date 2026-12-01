import { describe, expect, it } from "vitest";

// The module rules, in short. docs/architecture.md explains them.
// - Every folder is a module. It shows outside code only what that code needs.
// - A module under components/ or pages/ shows its main file, which has the same name as the folder,
// and its mount-* files.
// - lib/ and content/ show every file, including their subfolders.
// - A top-level module is lib/, content/, styles/, or one folder in components/ or pages/.
// The files directly in src/ form one more, and vite-plugins/ is one outside src/.
// - Code reaches another top-level module only through a # name. package.json lists only the files
// that each module shows, and tsc rejects any other # name.
// This test checks the rules that tsc cannot see:
// - A relative import stays inside its own top-level module.
// - Some folders must not use some # names. FORBIDDEN_HASH_NAMES lists them.
// - A # name has no "." or ".." parts. Without this rule, the #lib/* and #content/* wildcards could reach any file.
// The test finds imports by pattern, so a code sample in a string must not hold an import of a "./", "../" or "#" path.

const FORBIDDEN_HASH_NAMES = [
  {
    importers: /^src\/lib\//,
    names: /^#(content|components|pages)\//,
    reason: "lib/ uses no # names from the site. Pass the value in as an argument",
  },
  {
    importers: /^src\/content\//,
    names: /^#/,
    reason:
      "content/ uses no # names. Use ./ for other content/ files, and do other work in the page that uses the data",
  },
  {
    importers: /^src\/(components|pages)\//,
    names: /^#pages\//,
    reason: "a page or component never imports a page. Move the part that both need into components/",
  },
  {
    importers: /^src\/(components|pages)\//,
    names: /\/mount-/,
    reason: "only the files directly in src/ import a mount-* file. Call its mount function from entry-browser.ts",
  },
  {
    importers: /^vite-plugins\//,
    names: /^#/,
    reason: "vite-plugins/ uses no # names. Let vite.config.ts pass in what the plugin needs",
  },
];

const IMPORT_PATTERN = /(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g;
// `(?<!:)` keeps the `//` in a URL such as "https://…".
const COMMENT_PATTERN = /\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm;

describe("module boundaries", () => {
  const sources = {
    ...import.meta.glob("./**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }),
    ...import.meta.glob("../vite-plugins/**/*.ts", { query: "?raw", import: "default", eager: true }),
  } as Record<string, string>;
  const imports = Object.entries(sources).flatMap(([key, source]) => importsIn(fromGlobKey(key), source));

  // Without this check, a glob that matches no files would let every other test pass.
  it("finds the imports to check", () => {
    expect(imports.length).toBeGreaterThan(100);
  });

  it("every import follows the module rules", () => {
    const problems = imports.flatMap(({ importer, specifier }) => {
      const problem = problemWith(importer, specifier);
      return problem ? [`${importer} imports "${specifier}": ${problem}`] : [];
    });
    expect(problems).toEqual([]);
  });

  // Sharing inside a top-level module, and # names that the folder may use.
  // The graph/ and commit/ folders do not exist. They show smaller modules
  // that share their parent's file.
  it.each([
    ["src/pages/work-page/graph/graph-row.tsx", "../graph-geometry"],
    ["src/pages/work-page/commit/source-viewer/source-viewer.tsx", "../../graph-geometry"],
    ["src/entry-browser.ts", "#pages/work-page/mount-work-page"],
    ["src/pages/home-page/home-page.tsx", "#components/site-footer/site-footer"],
    ["src/lib/motion/count-up-number.ts", "#lib/cleanup-scope"],
  ])("allows %s to import %s", (importer, specifier) => {
    expect(problemWith(importer, specifier)).toBeUndefined();
  });

  // One row for each way to break a rule.
  it.each([
    ["src/pages/home-page/home-page.tsx", "../work-page/graph-geometry"],
    ["src/entry-browser.ts", "./pages/work-page/graph-geometry"],
    ["src/lib/dom-queries.ts", "../content/page-metadata"],
    ["src/lib/dom-queries.ts", "#content/page-metadata"],
    ["src/content/projects.ts", "#lib/cleanup-scope"],
    ["src/components/site-footer/site-footer.tsx", "#pages/home-page/home-page"],
    ["src/pages/home-page/home-page.tsx", "#pages/work-page/work-page"],
    ["src/pages/home-page/home-page.tsx", "#components/console-overlay/mount-console-overlay"],
    ["src/pages/home-page/home-page.tsx", "#lib/../pages/work-page/work-page"],
    ["vite-plugins/generated-html-plugin.ts", "#lib/cleanup-scope"],
  ])("rejects %s importing %s", (importer, specifier) => {
    expect(problemWith(importer, specifier)).toBeDefined();
  });
});

function importsIn(importer: string, source: string): { importer: string; specifier: string }[] {
  const code = source.replace(COMMENT_PATTERN, "");
  return [...code.matchAll(IMPORT_PATTERN)].map(([, specifier = ""]) => ({ importer, specifier }));
}

/**
 * Turns a key from this folder's globs into a path from the repository root:
 * "./lib/x.ts" into "src/lib/x.ts", and "../vite-plugins/x.ts" into "vite-plugins/x.ts".
 */
function fromGlobKey(key: string): string {
  return key.startsWith("../") ? key.slice(3) : `src/${key.slice(2)}`;
}

/** Says what is wrong with one import, or returns nothing when the import is allowed. */
function problemWith(importer: string, specifier: string): string | undefined {
  // Drop a Vite suffix such as "?raw".
  const path = specifier.split("?")[0] ?? "";
  if (path.startsWith(".")) {
    const target = topLevelModuleOf(normalise(`${folderOf(importer)}/${path}`));
    return target === topLevelModuleOf(importer)
      ? undefined
      : `it reaches into ${target}/ from outside. Use the file's # name if it has one, or move the shared code`;
  }
  if (!path.startsWith("#")) return undefined;
  if (/(^|\/)\.\.?(\/|$)/.test(path)) return 'a # name has no "." or ".." parts. Use the file\'s own # name';
  return FORBIDDEN_HASH_NAMES.find(({ importers, names }) => importers.test(importer) && names.test(path))?.reason;
}

/**
 * The top-level module that holds `path`, such as "src/pages/home-page" or "src/lib".
 * The files directly in src/ get "src".
 */
function topLevelModuleOf(path: string): string {
  const parts = path.split("/");
  if (parts[0] !== "src") return parts[0] ?? "";
  if (parts[1] === "components" || parts[1] === "pages") return parts.slice(0, 3).join("/");
  return parts.length > 2 ? parts.slice(0, 2).join("/") : "src";
}

function normalise(path: string): string {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "." && part !== "") parts.push(part);
  }
  return parts.join("/");
}

function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/"));
}
