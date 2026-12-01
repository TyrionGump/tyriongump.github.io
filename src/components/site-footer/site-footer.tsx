import { findPageMetadata, routeHref, type RouteName } from "#content/page-metadata";
import styles from "./site-footer.module.css";

export function SiteFooter({ destination }: { destination: RouteName }) {
  return (
    <footer class={styles.root}>
      <a class={styles.link} href={routeHref(destination)}>
        {findPageMetadata(destination).label} →
      </a>
    </footer>
  );
}
