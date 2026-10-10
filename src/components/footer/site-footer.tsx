import { routeHref, pageMetadata, type RouteName } from "../../content/page-metadata";

export function SiteFooter({ destination }: { destination: RouteName }) {
  const page = pageMetadata.find((candidate) => candidate.route === destination);
  if (!page) throw new Error(`SiteFooter: "${destination}" is not a route.`);
  return (
    <footer class="site-footer">
      <a class="site-footer-link" href={routeHref(page.route)}>
        {page.label} →
      </a>
    </footer>
  );
}
