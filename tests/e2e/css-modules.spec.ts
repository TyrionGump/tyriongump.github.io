import { expect, test, type Page } from "@playwright/test";

// Vite's default name for a CSS Module class: "_", the class name, "_", a hash of the file, "_", the line number.
const CSS_MODULE_CLASS = /^_[\w-]+_[0-9a-z]+_\d+$/;

// A CSS Module that a page renders but does not link ships its hashed classes with no rules. Nothing else fails.
for (const path of ["/", "/work/", "/personal/"]) {
  test(`every CSS Module class on ${path} has a rule in the page's CSS`, async ({ page }) => {
    await page.goto(path);
    const { moduleClasses, classesWithNoRule } = await cssModuleClassesOn(page);
    // Home has the menu's module. Without this check, a change to Vite's names would leave nothing to test.
    if (path === "/") expect(moduleClasses).not.toEqual([]);
    expect(classesWithNoRule).toEqual([]);
  });
}

function cssModuleClassesOn(page: Page): Promise<{ moduleClasses: string[]; classesWithNoRule: string[] }> {
  return page.evaluate((pattern) => {
    const isModuleClass = new RegExp(pattern);
    const css = Array.from(document.styleSheets, (sheet) =>
      Array.from(sheet.cssRules, (rule) => rule.cssText).join("\n"),
    ).join("\n");
    const moduleClasses = new Set<string>();
    for (const element of document.querySelectorAll("[class]")) {
      for (const name of element.classList) if (isModuleClass.test(name)) moduleClasses.add(name);
    }
    return {
      moduleClasses: [...moduleClasses],
      classesWithNoRule: [...moduleClasses].filter((name) => !css.includes(`.${name}`)),
    };
  }, CSS_MODULE_CLASS.source);
}
