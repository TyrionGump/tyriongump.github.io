import { describe, expect, it, vi } from "vitest";

import { projectIds } from "#content/projects";
import { renderToString } from "preact-render-to-string";
import { routeNames } from "#content/page-metadata";
import { runConsoleCommand, type ConsoleCommandContext } from "./console-commands";

function run(input: string) {
  const context: ConsoleCommandContext = {
    clearOutput: vi.fn(),
    closeConsole: vi.fn(),
    navigateTo: vi.fn(),
    openExternalUrl: vi.fn(),
  };
  const lines = runConsoleCommand(input, context);
  return { context, output: lines.map((line) => renderToString(line)).join("\n") };
}

describe("runConsoleCommand", () => {
  it("has a command for every page", () => {
    for (const route of routeNames) {
      const { context } = run(route);
      expect(context.navigateTo).toHaveBeenCalledWith(route);
    }
  });

  it("lists every page in help", () => {
    const { output } = run("help");
    for (const route of routeNames) expect(output).toContain(route);
  });

  it("lists every project with ls", () => {
    const { output } = run("ls");
    for (const id of projectIds) expect(output).toContain(id);
  });

  it("describes a project with open", () => {
    expect(run("open sift").output).toContain("forty terabytes");
  });

  it("says so when open gets an unknown project or none", () => {
    expect(run("open nothing").output).toContain("no such project: nothing");
    expect(run("open").output).toContain("(none given)");
  });

  it("closes the console for exit and each of its aliases", () => {
    for (const name of ["exit", "close", "q"]) {
      expect(run(name).context.closeConsole).toHaveBeenCalledOnce();
    }
  });

  it("ignores case and surrounding space", () => {
    expect(run("  WORK  ").context.navigateTo).toHaveBeenCalledWith("work");
    expect(run("Open LEDGER").output).toBe(run("open ledger").output);
  });

  it("prints nothing for empty input", () => {
    expect(run("   ").output).toBe("");
  });

  it("prints an unknown command as text, not as markup", () => {
    const { output } = run("<b>");
    // The "<" must be escaped. Whether ">" is escaped does not matter.
    expect(output).toContain("command not found: &lt;b");
    expect(output).not.toContain("<b>");
  });
});
