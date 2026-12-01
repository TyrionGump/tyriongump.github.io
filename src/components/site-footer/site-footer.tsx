import { findPageMetadata, routeHref, type RouteName } from "#content/page-metadata";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./site-footer.module.css";

const styles = strictClassNames(classNames);

export function SiteFooter({ destination }: { destination: RouteName }) {
  return (
    <footer class={styles.root}>
      <a class={styles.link} href={routeHref(destination)}>
        {findPageMetadata(destination).label} →
      </a>
    </footer>
  );
}
