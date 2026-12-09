import { siteIdentity } from "#content/site-identity";
import styles from "./intro-output.module.css";

export function IntroOutput() {
  return (
    <div class={styles.root} data-home-terminal-intro-output>
      <div class={styles.blankLine} aria-hidden="true"></div>
      {/* The greeting is Home's only h1, so screen readers get a main heading. */}
      <h1 class={styles.greeting}>Hi, I'm {siteIdentity.displayName}.</h1>
      <div>I build software end to end — the database underneath,</div>
      <div>the API in the middle, and the screen you actually use.</div>
      <div class={styles.blankLine} aria-hidden="true"></div>
      <div style="font-size: 12px; color: var(--palette-status)">
        {siteIdentity.location} · {siteIdentity.availability}
      </div>
    </div>
  );
}
