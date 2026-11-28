import { describe, expect, it } from "vitest";

import { renderToString } from "preact-render-to-string";

import { HomePage } from "#pages/home/home-page";
import { PersonalPage } from "#pages/personal/personal-page";
import { ScrollProgressRing } from "#components/scroll-ring/scroll-progress-ring";
import { SiteNavigation } from "#components/navigation/site-navigation";
import { WorkPage } from "#pages/work/work-page";
import { homeMenuDescriptions } from "#content/home-page-content";
import { projectIds, projects, workGraphProjectIds } from "#content/projects";
import { workHeadlineLines } from "#content/work-page-content";

const home = renderToString(<HomePage />);
const work = renderToString(<WorkPage />);
const personal = renderToString(<PersonalPage />);
const navigation = renderToString(<SiteNavigation currentPageId="work" />);
const everything = [home, work, personal, navigation].join("\n");
const codeLines = [...work.matchAll(/data-source-line="true">([\s\S]*?)<\/div>/g)].map((match) => match[1]);

describe("Home", () => {
  it("ships the finished session, not an empty panel", () => {
    expect(home).toContain("whoami");
    expect(home).toContain("Hi, I'm Andrew.");
    expect(home).toContain("the API in the middle, and the screen you actually use.");
  });
});

describe("Work", () => {
  it("ships every graph commit's prose", () => {
    for (const id of workGraphProjectIds) {
      const project = projects[id];
      expect(work).toContain(project.name);
      expect(work).toContain(project.oneLiner);
      expect(work).toContain(project.category);
      for (const section of project.story) expect(work).toContain(section.body);
      for (const metric of project.metrics) expect(work).toContain(metric.label);
    }
  });

  it("ships each source file highlighted rather than as a blank viewer", () => {
    expect(work).toContain("code-token-keyword");
    const sourceLines = workGraphProjectIds.reduce((sum, id) => sum + projects[id].sourceCode.split("\n").length, 0);
    expect(codeLines).toHaveLength(sourceLines);
  });

  // Code lines keep whitespace, and a line of code never holds a line break. So a
  // line break inside one is template formatting that would show on screen.
  it("puts nothing but the code inside each code line", () => {
    expect(codeLines.length).toBeGreaterThan(0);
    for (const line of codeLines) expect(line).not.toContain("\n");
  });

  it("shows exactly the commits in workGraphProjectIds, in order", () => {
    const shown = [...work.matchAll(/data-commit="([^"]+)"/g)].map((match) => match[1]);
    expect(shown).toEqual(workGraphProjectIds);
  });

  it("gives every commit toggle a target that exists", () => {
    const controlled = [...work.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    expect(controlled.length).toBe(workGraphProjectIds.length);
    for (const id of controlled) expect(work).toContain(`id="${id}"`);
  });
});

describe("Personal", () => {
  it("ships the bio and the contact details", () => {
    expect(personal).toContain("I started on backends");
    expect(personal).toContain("github.com/TyrionGump");
    expect(personal).toContain("Distributed clocks");
  });

  it("ships every project, including the ones the Work graph leaves out", () => {
    for (const id of projectIds) {
      expect(personal).toContain(projects[id].shortDescription);
    }
  });

  it("renders the console trigger as a real button inside the sentence", () => {
    expect(personal).toContain("data-console-trigger");
    expect(personal).toMatch(/I keep a\s*<button[^>]*>\s*terminal\s*<\/button>\s*open on a second/);
  });
});

describe("page text", () => {
  it("counts the systems that the Work graph actually shows", () => {
    const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    const count = words[workGraphProjectIds.length];
    expect(homeMenuDescriptions.work.toLowerCase()).toContain(`${count} systems`);
    expect(workHeadlineLines.join(" ").toLowerCase()).toContain(`${count} systems`);
  });
});

describe("every prerendered fragment", () => {
  it("never prints undefined, NaN or [object Object]", () => {
    expect(everything).not.toContain("[object Object]");
    expect(everything).not.toContain("undefined");
    expect(everything).not.toContain("NaN");
  });

  it('gives every new-tab link rel="noreferrer noopener"', () => {
    const externalLinks = [...everything.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];
    expect(externalLinks.length).toBeGreaterThan(0);
    for (const [tag] of externalLinks) expect(tag).toContain('rel="noreferrer noopener"');
  });
});

describe("the scroll ring", () => {
  // Its mount code skips a missing arc without an error, so no other test would notice one.
  it("has the arc that shows the progress", () => {
    expect(renderToString(<ScrollProgressRing />)).toContain("data-scroll-ring-arc");
  });
});

describe("the navigation", () => {
  it("marks only the current page", () => {
    expect(navigation.match(/aria-current="page"/g)).toHaveLength(1);
    expect(navigation).toMatch(/href="\/work\/"\s+aria-current="page"/);
  });
});
