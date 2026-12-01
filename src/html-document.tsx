import type { ComponentChildren } from "preact";

import type { PageId } from "#content/page-metadata";

/** The path of the script that every page loads, from the project root and with no leading slash. */
export const BROWSER_ENTRY = "src/entry-browser.ts";

interface HtmlDocumentProps {
  /** Written to `<html data-page-id>`. entry-browser.ts reads it to start the page's behaviour. */
  pageId: PageId;
  /** The browser tab's text, and the title in search results and link previews. */
  title: string;
  /** One or two sentences for search results and link previews. */
  description: string;
  /** The visible page, usually a SiteLayout around the page's content. */
  children: ComponentChildren;
}

/**
 * The HTML document of every page: <html>, <head> and <body>.
 *
 * renderToString does not write a doctype, so put `<!doctype html>` in front of its output.
 *
 * @example
 * <HtmlDocument pageId="work" title="Work — Andrew" description="…">
 *   <SiteLayout currentPageId="work">
 *     <WorkPage />
 *   </SiteLayout>
 * </HtmlDocument>
 */
export function HtmlDocument({ pageId, title, description, children }: HtmlDocumentProps) {
  return (
    <html lang="en" data-page-id={pageId}>
      <PageHead title={title} description={description} />
      <body>
        {children}
        <script type="module" src={`/${BROWSER_ENTRY}`}></script>
      </body>
    </html>
  );
}

function PageHead({ title, description }: Pick<HtmlDocumentProps, "title" | "description">) {
  return (
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{title}</title>
      <meta name="description" content={description} />
      {/* Lets CSS hide what script animates in, so nothing shows and then hides. */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js-enabled");` }} />
      {/* The stylesheet is linked here, not imported in entry-browser.ts. With an import, the dev server shows
          the page before its styles arrive. */}
      <link rel="stylesheet" href="/src/styles/index.css" />
      {/* Every CSS Module, on every page. Its classes are hashed, so it styles only the component that imports it. */}
      {cssModuleUrls().map((href) => (
        <link rel="stylesheet" href={href} />
      ))}
      {/* Each preload's href must match its url() in fonts.css, and it needs crossorigin because fonts always load
          in CORS mode. Otherwise, the font downloads twice. */}
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/manrope-variable-latin.woff2"
        crossorigin="anonymous"
      />
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/jetbrains-mono-variable-latin.woff2"
        crossorigin="anonymous"
      />
    </head>
  );
}

// A function, not a constant, because vite.config.ts imports this file without Vite's transforms.
function cssModuleUrls(): string[] {
  return Object.keys(import.meta.glob("/src/**/*.module.css"));
}
