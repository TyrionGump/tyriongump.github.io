import { SiteFooter } from "#components/site-footer/site-footer";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./not-found-page.module.css";

const styles = strictClassNames(classNames);

export function NotFoundPage() {
  return (
    <div class={`${styles.root} site-column site-viewport-fill`}>
      <div class="terminal-gutter-row">
        <div class="terminal-prompt-glyph">❯</div>
        <h1 class={styles.message}>zsh: no such page</h1>
      </div>
      <div class={styles.footer}>
        <SiteFooter destination="home" />
      </div>
    </div>
  );
}
