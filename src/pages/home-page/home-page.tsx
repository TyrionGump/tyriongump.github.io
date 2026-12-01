import { siteIdentity } from "#content/site-identity";
import { HomeNavigationMenu } from "./home-navigation-menu/home-navigation-menu";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./home-page.module.css";

const styles = strictClassNames(classNames);

// The intro animation types these commands out letter by letter.
export const homeIntroCommand = "whoami";
export const homeMenuCommand = "open";

export function HomePage() {
  return (
    <div class={`${styles.root} site-column-wide site-viewport-fill`}>
      <section class={styles.panel} data-home-terminal-panel aria-label="Introduction">
        <header class={styles.titleBar}>
          <div>
            ~
            <span class={styles.titleSeparator} aria-hidden="true">
              —
            </span>
            <span>zsh</span>
          </div>
          <span class={styles.clock} data-home-terminal-clock>
            --:--
          </span>
        </header>
        <div class={`${styles.panelBody} terminal-selection`} data-home-terminal-body>
          <HomeTranscript />
        </div>
      </section>
    </div>
  );
}

function HomeTranscript() {
  return (
    <div class={styles.transcript} data-home-terminal-transcript>
      <HomeCommandLine command={homeIntroCommand} />
      <HomeIntroOutput />
      <HomeCommandLine command={homeMenuCommand} isFollowUp />
      <HomeNavigationMenu />
    </div>
  );
}

/** The animated copy of the transcript. The intro sequence adds it to the panel body and types into it. */
export function HomeTranscriptStage() {
  return <div class={`${styles.transcript} ${styles.stage}`}></div>;
}

export function HomeCommandLine({ command, isFollowUp = false }: { command: string; isFollowUp?: boolean }) {
  return (
    <div class={isFollowUp ? `${styles.commandLine} ${styles.commandLineFollowUp}` : styles.commandLine}>
      <span class="terminal-prompt-glyph">❯</span>
      <span class={styles.command} data-home-terminal-command>
        {command}
      </span>
    </div>
  );
}

export function HomeIntroOutput() {
  return (
    <div class={styles.output}>
      <div class={styles.blankLine} aria-hidden="true"></div>
      {/* The greeting is Home's only h1, so screen readers get a main heading. */}
      <h1 class={styles.lineGreeting}>Hi, I'm {siteIdentity.displayName}.</h1>
      <div class={styles.lineBody}>I build software end to end — the database underneath,</div>
      <div class={styles.lineBody}>the API in the middle, and the screen you actually use.</div>
      <div class={styles.blankLine} aria-hidden="true"></div>
      <div class={styles.lineStatus}>
        {siteIdentity.location} · {siteIdentity.availability}
      </div>
    </div>
  );
}
