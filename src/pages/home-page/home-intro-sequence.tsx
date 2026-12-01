import type { CleanupScope } from "#lib/cleanup-scope";
import { typeTextIntoElement, type TypingSpeed } from "#lib/motion/type-into-element";
import { requireElement } from "#lib/dom-queries";
import { appendElement, forceStyleReflow } from "#lib/dom-rendering";
import { HomeCommandLine, HomeIntroOutput, HomeTranscriptStage, homeIntroCommand, homeMenuCommand } from "./home-page";
import { HomeNavigationMenu } from "./home-navigation-menu/home-navigation-menu";

const INTRO_COMMAND_TYPING_SPEED: TypingSpeed = { minimumDelayMs: 36, maximumDelayMs: 70 };
const MENU_COMMAND_TYPING_SPEED: TypingSpeed = { minimumDelayMs: 52, maximumDelayMs: 92 };

const DELAY_BEFORE_FIRST_CHARACTER_MS = 420;
const DELAY_BEFORE_OUTPUT_RETURNS_MS = 180;
const DELAY_BEFORE_FOLLOW_UP_PROMPT_MS = 620;
const DELAY_BEFORE_FOLLOW_UP_COMMAND_MS = 220;
const DELAY_BEFORE_MENU_APPEARS_MS = 260;

/**
 * Adds the animated copy of the transcript to `panelBody` and types the Home intro into it. Resolves with the menu
 * that the visitor can use. If `scope` is disposed first, the promise never resolves and the sequence stops.
 */
export async function playHomeIntroSequence(panelBody: HTMLElement, scope: CleanupScope): Promise<HTMLElement> {
  const stage = appendElement(panelBody, <HomeTranscriptStage />);
  const introCommandLine = appendElement(stage, <HomeCommandLine command={homeIntroCommand} />);
  const introCaret = appendCaret(introCommandLine);

  await typeTextIntoElement(requireElement(introCommandLine, "[data-home-terminal-command]"), homeIntroCommand, {
    scope,
    speed: INTRO_COMMAND_TYPING_SPEED,
    startDelayMs: DELAY_BEFORE_FIRST_CHARACTER_MS,
  });

  introCaret.remove();
  await scope.delay(DELAY_BEFORE_OUTPUT_RETURNS_MS);

  appendElement(stage, <HomeIntroOutput />);
  await scope.delay(DELAY_BEFORE_FOLLOW_UP_PROMPT_MS);

  const menuCommandLine = appendElement(stage, <HomeCommandLine command={homeMenuCommand} isFollowUp />);
  const menuCaret = appendCaret(menuCommandLine);

  // Append the menu now, while transparent, so revealing it later shifts nothing.
  const menu = appendElement(stage, <HomeNavigationMenu startsHidden />);

  await typeTextIntoElement(requireElement(menuCommandLine, "[data-home-terminal-command]"), homeMenuCommand, {
    scope,
    speed: MENU_COMMAND_TYPING_SPEED,
    startDelayMs: DELAY_BEFORE_FOLLOW_UP_COMMAND_MS,
  });

  await scope.delay(DELAY_BEFORE_MENU_APPEARS_MS);

  menuCaret.remove();
  forceStyleReflow(menu);
  menu.toggleAttribute("data-revealed", true);

  return menu;
}

function appendCaret(commandLine: HTMLElement): HTMLElement {
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  commandLine.appendChild(caret);
  return caret;
}
