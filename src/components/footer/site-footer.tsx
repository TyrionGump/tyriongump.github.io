import { findPageMetadata, routeHref, type RouteName } from "../../content/page-metadata";

export function SiteFooter({ destination }: { destination: RouteName }) {
  return (
    <footer class="site-footer">
      <a class="site-footer-link" href={routeHref(destination)}>
        {findPageMetadata(destination).label} →
      </a>
    </footer>
  );
}
