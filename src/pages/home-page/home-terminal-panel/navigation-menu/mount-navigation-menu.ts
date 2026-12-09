import type { CleanupScope } from "#lib/cleanup-scope";
import { findAllElements } from "#lib/dom-queries";
import { navigateTo } from "#lib/navigate-to";

const INTERACTIVE_ELEMENTS =
  'a[href], button, input, select, textarea, [contenteditable]:not([contenteditable="false"])';

export function mountNavigationMenu(menu: HTMLElement, scope: CleanupScope): void {
  const options = findAllElements<HTMLAnchorElement>(menu, "[data-home-terminal-menu-option]");
  if (options.length === 0) return;

  let selectedIndex = 0;
  const selectOption = (index: number): void => {
    selectedIndex = index;
    options.forEach((option, optionIndex) => {
      option.toggleAttribute("data-selected", optionIndex === selectedIndex);
    });
  };

  const initialOption =
    options.find((option) => option === document.activeElement) ?? options.find((option) => option.matches(":hover"));
  selectOption(initialOption ? options.indexOf(initialOption) : 0);

  options.forEach((option, index) => {
    scope.addEventListener(option, "mouseenter", () => {
      if (!menu.contains(document.activeElement)) selectOption(index);
    });
    scope.addEventListener(option, "focus", () => selectOption(index));
  });

  const isKeyForAnotherControl = (event: KeyboardEvent): boolean => {
    if (!(event.target instanceof Element)) return false;
    const control = event.target.closest(INTERACTIVE_ELEMENTS);
    return control !== null && !menu.contains(control);
  };

  // On window, so the keys work without a click into the page first.
  scope.addEventListener<KeyboardEvent>(window, "keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isKeyForAnotherControl(event)) return;

    const focusInMenu = menu.contains(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : options.length - 1;
      const nextIndex = (selectedIndex + step) % options.length;
      if (focusInMenu) options[nextIndex]?.focus();
      else selectOption(nextIndex);
      return;
    }

    if (event.key === "Enter" && !focusInMenu) {
      const selected = options[selectedIndex];
      if (!selected) return;
      event.preventDefault();
      navigateTo(selected.href);
    }
  });
  menu.setAttribute("data-shortcuts-enabled", "");
  scope.onDispose(() => {
    menu.removeAttribute("data-shortcuts-enabled");
    for (const option of options) option.removeAttribute("data-selected");
  });
}
