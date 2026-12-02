// The path ends with the browserEntry, "browser.ts", but names another file.
export function prerenderPages(): Record<string, string> {
  return { "index.html": '<script type="module" src="/lib/browser.ts"></script>' };
}
