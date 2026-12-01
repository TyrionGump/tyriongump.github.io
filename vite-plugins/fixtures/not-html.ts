export function prerenderPages(): Record<string, string> {
  return { "index.htm": '<script type="module" src="/browser.ts"></script>' };
}
