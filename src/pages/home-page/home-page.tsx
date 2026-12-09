import { HomeTerminalPanel } from "./home-terminal-panel/home-terminal-panel";
import styles from "./home-page.module.css";

export function HomePage() {
  return (
    <div class={`${styles.root} site-column-wide site-viewport-fill`}>
      <HomeTerminalPanel />
    </div>
  );
}
