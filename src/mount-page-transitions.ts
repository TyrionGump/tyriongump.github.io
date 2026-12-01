// The only module that knows about swup, a library for page changes. On a link click, it downloads the next
// page's HTML and swaps in the parts named in `containers`, instead of a normal page load. Delete this file and
// its call in entry-browser.ts, and every page change becomes a normal page load again.

import SwupA11yPlugin from "@swup/a11y-plugin";
import SwupHeadPlugin from "@swup/head-plugin";
import SwupPreloadPlugin from "@swup/preload-plugin";
import SwupScrollPlugin from "@swup/scroll-plugin";
import Swup from "swup";

import { SITE_NAVIGATION_SELECTOR } from "#components/site-navigation/site-navigation";
import { setNavigator } from "#lib/navigate-to";

export interface PageTransitionHooks {
  /** Runs before the old page's markup is replaced. */
  readonly beforeLeave: () => void;
  /** Runs once the new page's markup is in place. */
  readonly afterEnter: () => void;
}

export function mountPageTransitions(hooks: PageTransitionHooks): void {
  const swup = new Swup({
    // Only these parts are replaced. Everything outside them, such as the console, stays on the page.
    containers: [SITE_NAVIGATION_SELECTOR, "main"],
    // Links to a spot on the same page, such as the skip link, keep their native focus behaviour.
    linkSelector: 'a[href]:not([href^="#"])',
    // Pages bring their own entrance animations.
    animationSelector: false,
    plugins: [
      // swup swaps only the containers, so this plugin copies the new <head> and these <html> attributes.
      // entry-browser.ts reads data-page-id to start the new page's behaviour.
      new SwupHeadPlugin({ persistAssets: true, attributes: ["lang", "data-page-id"] }),
      // Announces the new page to screen readers and resets the focus, as a page load would.
      // When Home plays its intro, its prerendered h1 is in a hidden copy that only sizes the panel. This selector
      // skips that h1, and the animated copy has none yet, so the plugin falls back to the page title.
      new SwupA11yPlugin({ headingSelector: "main h1:not([inert] *)" }),
      // Smooth scrolling would fight Work's scroll anchoring.
      new SwupScrollPlugin({
        animateScroll: { betweenPages: false, samePageWithHash: false, samePage: false },
      }),
      // Downloads a page when its link is hovered, focused or touched, so the change is often instant.
      new SwupPreloadPlugin(),
    ],
  });

  swup.hooks.on("content:replace", hooks.beforeLeave, { before: true });
  // If the focused element was replaced, the a11y plugin moves focus to the new page.
  // If the focus is on something that stays, such as the console input, it stays there.
  swup.hooks.before("content:focus", (visit) => {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) visit.a11y.focus = false;
  });
  // page:view, not content:replace: by page:view, the <head>, data-page-id and scroll position are updated.
  // The a11y plugin moves focus and announces the page after this hook.
  swup.hooks.on("page:view", hooks.afterEnter);
  // The console's page commands and the Home menu change the page from script, with no link click.
  // This makes them use swup too.
  setNavigator((url) => void swup.navigate(url));
}
