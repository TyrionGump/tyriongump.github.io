import { SiteFooter } from "../../components/footer/site-footer";

export function NotFoundPage() {
  return (
    <div class="not-found-page-frame site-column site-viewport-fill">
      <div class="not-found-line terminal-gutter-row">
        <div class="terminal-prompt-glyph">❯</div>
        <h1 class="not-found-message">zsh: no such page</h1>
      </div>
      <div class="not-found-footer">
        <SiteFooter destination="home" />
      </div>
    </div>
  );
}
