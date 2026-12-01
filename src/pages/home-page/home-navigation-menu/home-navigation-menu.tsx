import { routeHref, routeNames, type RouteName } from "#content/page-metadata";
import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./home-navigation-menu.module.css";

const styles = strictClassNames(classNames);

// Every page except Home needs a description, so `pnpm check` fails if a new page has none.
const menuDescriptions: Readonly<Record<Exclude<RouteName, "home">, string>> = {
  work: "two systems, both still running",
  personal: "notes, experiments, a live shell",
};

type MenuRoute = keyof typeof menuDescriptions;

const menuRoutes = routeNames.filter((route): route is MenuRoute => route in menuDescriptions);

/** `startsHidden` keeps the menu transparent until script sets `data-revealed` on it. */
export function HomeNavigationMenu({ startsHidden = false }: { startsHidden?: boolean }) {
  return (
    <div class={startsHidden ? styles.startsHidden : undefined} data-home-terminal-menu>
      <div class={styles.question}>
        <span>
          <span class={styles.connector} aria-hidden="true">
            └
          </span>{" "}
          <span class="terminal-prompt-glyph">?</span> <span class={styles.questionText}>where to next</span>
        </span>
        <span class={styles.hint}>↑↓ · enter</span>
      </div>
      <ul class={styles.options}>
        {menuRoutes.map((route) => (
          <li>
            <a class={styles.option} href={routeHref(route)} data-home-menu-option={route}>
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
