import { SiteFooter } from "#components/site-footer/site-footer";
import { GutterPromptLine } from "#components/terminal-parts/terminal-parts";
import styles from "./not-found-page.module.css";

export function NotFoundPage() {
  return (
    <div class={`${styles.root} site-column site-viewport-fill`}>
      <GutterPromptLine>
        <h1 class={styles.message}>zsh: no such page</h1>
      </GutterPromptLine>
      <div class={styles.footer}>
        <SiteFooter destination="home" />
      </div>
    </div>
  );
}
