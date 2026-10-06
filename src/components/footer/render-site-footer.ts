import { html, type HtmlFragment } from "../../lib/html-template";
import { routeHref, pageMetadata, type RouteName } from "../../content/page-metadata";

export function renderSiteFooter(destination: RouteName): HtmlFragment {
  const page = pageMetadata.find((candidate) => candidate.route === destination);
  if (!page) throw new Error(`renderSiteFooter: "${destination}" is not a route.`);
  return html`
    <footer class="site-footer">
      <a class="site-footer-link" href="${routeHref(page.route)}">${page.label} →</a>
    </footer>
  `;
}
