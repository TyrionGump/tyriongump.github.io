import {
  homeIntroCommand,
  homeIntroOutput,
  homeMenuCommand,
  homeMenuDescriptions,
  homeMenuPrompt,
  type TerminalOutputLine,
} from "../../content/home-page-content";
import { routeHref, routeNames } from "../../content/page-metadata";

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
      {homeIntroOutput.map((line) => (
        <OutputLine line={line} />
      ))}
    </div>
  );
}

function OutputLine({ line }: { line: TerminalOutputLine }) {
  if (line.kind === "blank-line") {
    return <div class="home-terminal-blank-line" aria-hidden="true"></div>;
  }
  // The greeting is Home's only h1, so assistive tech gets a page title.
  if (line.role === "greeting") {
    return <h1 class="home-terminal-line home-terminal-line-greeting">{line.text}</h1>;
  }
  return <div class={`home-terminal-line home-terminal-line-${line.role}`}>{line.text}</div>;
}

type MenuRoute = keyof typeof homeMenuDescriptions;

const menuRoutes = routeNames.filter((route): route is MenuRoute => route in homeMenuDescriptions);

export function HomeNavigationMenu() {
  return (
    <div class="home-terminal-menu" data-home-terminal-menu>
      <div class="home-terminal-menu-question">
        <span>
          <span class="home-terminal-menu-connector" aria-hidden="true">
            └
          </span>{" "}
          <span class="terminal-prompt-glyph">?</span>{" "}
          <span class="home-terminal-menu-question-text">{homeMenuPrompt}</span>
        </span>
        <span class="home-terminal-menu-hint">↑↓ · enter</span>
      </div>
      <ul class="home-terminal-menu-options">
        {menuRoutes.map((route) => (
          <li>
            <a class="home-terminal-menu-option" href={routeHref(route)} data-home-menu-option={route}>
              <span class="home-terminal-menu-marker" aria-hidden="true"></span>
              <span class="home-terminal-menu-label">{route}</span>
              <span class="home-terminal-menu-description">{homeMenuDescriptions[route]}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
