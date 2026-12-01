export function prerenderPages(): Record<string, string> {
  return { "/index.html": '<script type="module" src="/browser.ts"></script>' };
}
