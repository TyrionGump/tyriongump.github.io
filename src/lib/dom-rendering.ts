import { render, type JSX } from "preact";

export function appendElement(parent: HTMLElement, element: JSX.Element): HTMLElement {
  const container = document.createElement("div");
  render(element, container);

  const [root, ...extras] = Array.from(container.children);
  if (!root || extras.length > 0) {
    throw new Error(`appendElement expects exactly one root element, got ${container.children.length}.`);
  }

  parent.appendChild(root);
  return root as HTMLElement;
}

/**
 * Flushes pending styles. Without it, a style set right after insertion is batched
 * with the initial one and the transition never runs.
 */
export function forceStyleReflow(element: HTMLElement): void {
  void element.offsetWidth;
}
