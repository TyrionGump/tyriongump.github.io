import { siteIdentity } from "#content/site-identity";
import { HomeNavigationMenu } from "./home-navigation-menu/home-navigation-menu";

// The intro animation types these commands out letter by letter.
export const homeIntroCommand = "whoami";
export const homeMenuCommand = "open";

export function HomePage() {
  return (
    <div class="home-page-frame site-column-wide site-viewport-fill">
      <section class="home-terminal-panel" data-home-terminal-panel aria-label="Introduction">
        <header class="home-terminal-title-bar">
          <div class="home-terminal-location">
            ~
            <span class="home-terminal-title-separator" aria-hidden="true">
              —
            </span>
            <span>zsh</span>
          </div>
          <span class="home-terminal-clock" data-home-terminal-clock>
            --:--
          </span>
        </header>
        <div class="home-terminal-body terminal-selection" data-home-terminal-body>
          <HomeTranscript />
        </div>
      </section>
    </div>
  );
}

function HomeTranscript() {
  return (
    <div class="home-terminal-transcript" data-home-terminal-transcript>
      <HomeCommandLine command={homeIntroCommand} />
      <HomeIntroOutput />
      <HomeCommandLine command={homeMenuCommand} isFollowUp />
      <HomeNavigationMenu />
    </div>
  );
}

export function HomeCommandLine({ command, isFollowUp = false }: { command: string; isFollowUp?: boolean }) {
  const followUpClass = isFollowUp ? " home-terminal-command-line-follow-up" : "";
  return (
    <div class={`home-terminal-command-line${followUpClass}`}>
      <span class="terminal-prompt-glyph">❯</span>
      <span class="home-terminal-command" data-home-terminal-command>
        {command}
      </span>
    </div>
  );
}

export function HomeIntroOutput() {
  return (
    <div class="home-terminal-output">
      <div class="home-terminal-blank-line" aria-hidden="true"></div>
      {/* The greeting is Home's only h1, so screen readers get a main heading. */}
      <h1 class="home-terminal-line home-terminal-line-greeting">Hi, I'm {siteIdentity.displayName}.</h1>
      <div class="home-terminal-line home-terminal-line-body">
        I build software end to end — the database underneath,
      </div>
      <div class="home-terminal-line home-terminal-line-body">
        the API in the middle, and the screen you actually use.
      </div>
      <div class="home-terminal-blank-line" aria-hidden="true"></div>
      <div class="home-terminal-line home-terminal-line-status">
        {siteIdentity.location} · {siteIdentity.availability}
      </div>
    </div>
  );
}
