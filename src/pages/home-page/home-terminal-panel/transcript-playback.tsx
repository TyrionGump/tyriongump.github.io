import { Caret } from "#components/terminal-parts/terminal-parts";
import { CleanupScope } from "#lib/cleanup-scope";
import { requireElement } from "#lib/dom-queries";
import { appendElement } from "#lib/dom-rendering";
import { prefersReducedMotion } from "#lib/motion/motion-preference";
import { typeTextIntoElement, type TypingSpeed } from "#lib/motion/type-into-element";
import { mountNavigationMenu } from "./navigation-menu/mount-navigation-menu";

const INTRO_COMMAND_SPEED: TypingSpeed = { minimumDelayMs: 36, maximumDelayMs: 70 };
const FOLLOW_UP_COMMAND_SPEED: TypingSpeed = { minimumDelayMs: 52, maximumDelayMs: 92 };

export function startTranscriptPlayback(terminalPanel: HTMLElement, pageScope: CleanupScope): void {
  const transcript = requireElement(terminalPanel, "[data-home-terminal-transcript]");
  const navigationMenu = requireElement(transcript, "[data-home-terminal-menu]");
  const remainingDelayBeforeTypingMs = takeRemainingDelayBeforeTyping(transcript);

  // If the pause has ended, leave the full transcript visible so the visitor can keep reading.
  if (remainingDelayBeforeTypingMs === 0 || prefersReducedMotion()) {
    mountNavigationMenu(navigationMenu, pageScope);
    return;
  }

  const introCommandLine = requireElement(transcript, '[data-home-terminal-command-line="intro"]');
  const introOutput = requireElement(transcript, "[data-home-terminal-intro-output]");
  const followUpCommandLine = requireElement(transcript, '[data-home-terminal-command-line="follow-up"]');
  const playback = new CleanupScope();
  pageScope.onDispose(() => playback.dispose());

  for (const row of [introOutput, followUpCommandLine, navigationMenu]) row.inert = true;

  void playTranscript();
  async function playTranscript(): Promise<void> {
    const introCaret = await typeCommand(introCommandLine, INTRO_COMMAND_SPEED, remainingDelayBeforeTypingMs, playback);
    introCaret.remove();
    await playback.delay(180);

    reveal(introOutput);
    await playback.delay(620);

    reveal(followUpCommandLine);
    const followUpCaret = await typeCommand(followUpCommandLine, FOLLOW_UP_COMMAND_SPEED, 220, playback);
    await playback.delay(260);
    followUpCaret.remove();

    reveal(navigationMenu);
    playback.dispose();
    mountNavigationMenu(navigationMenu, pageScope);
  }
}

function takeRemainingDelayBeforeTyping(transcript: HTMLElement): number {
  const pauseAnimation = transcript
    .getAnimations()
    .find(
      (animation) =>
        animation instanceof CSSAnimation && animation.animationName === transcript.dataset["pauseBeforeTyping"],
    );
  const timing = pauseAnimation?.effect?.getComputedTiming();
  const elapsedMs = timing?.localTime ?? 0;
  const endMs = timing?.endTime;
  transcript.removeAttribute("data-pause-before-typing");
  return typeof elapsedMs === "number" && typeof endMs === "number" ? Math.max(0, endMs - elapsedMs) : 0;
}

function reveal(row: HTMLElement): void {
  row.inert = false;
  row.setAttribute("data-revealed", "");
}

async function typeCommand(
  commandLine: HTMLElement,
  speed: TypingSpeed,
  startDelayMs: number,
  scope: CleanupScope,
): Promise<HTMLElement> {
  const commandTextElement = requireElement(commandLine, "[data-home-terminal-command-text]");
  const fullCommand = commandTextElement.textContent;
  const caret = appendElement(commandLine, <Caret />);
  scope.onDispose(() => {
    if (commandTextElement.textContent !== fullCommand) commandTextElement.textContent = fullCommand;
    caret.remove();
  });
  await typeTextIntoElement(commandTextElement, fullCommand, { scope, speed, startDelayMs });
  return caret;
}
