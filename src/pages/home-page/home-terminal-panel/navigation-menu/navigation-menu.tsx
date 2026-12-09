import { routeHref, routeNames, type RouteName } from "#content/page-metadata";
import { PromptSymbol } from "#components/terminal-parts/terminal-parts";
import styles from "./navigation-menu.module.css";

// Every page except Home needs a description, so `pnpm check` fails if a new page has none.
const menuDescriptions: Readonly<Record<Exclude<RouteName, "home">, string>> = {
  work: "two systems, both still running",
  personal: "notes, experiments, a live shell",
};

const menuRoutes = routeNames.filter((route) => route !== "home");

export function NavigationMenu() {
  return (
    <div class={styles.root} data-home-terminal-menu>
      <div class={styles.questionRow}>
        <span>
          <span class={styles.connector} aria-hidden="true">
            └
          </span>{" "}
          <PromptSymbol symbol="?" /> where to next
        </span>
        <span class={styles.keyboardHint}>↑↓ · enter</span>
      </div>
      <ul class={styles.options}>
        {menuRoutes.map((route) => (
          <li>
            <a class={styles.option} href={routeHref(route)} data-home-terminal-menu-option={route}>
              <span class={styles.marker} aria-hidden="true"></span>
              <span class={styles.label}>{route}</span>
              <span class={styles.description}>{menuDescriptions[route]}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
