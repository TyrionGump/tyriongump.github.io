# Browser behaviour and site design

## Page transitions

Moving from Home to Work should feel like one terminal session. Swup follows the site's
[page URLs](rendering.md#page-urls) and replaces the page content in place, so the console keeps its transcript.

Visitors download extra JavaScript for in-place navigation. In return, swup's plugins handle scroll restoration,
keyboard focus and screen-reader announcements that a custom router would have to implement. The
[architecture walkthrough](../architecture.md#what-survives-a-page-change) shows what persists across a page change.

## Sequenced animations

The Work graph draws one stroke after another. A CSS transition only fires `transitionend` when a value changes, so the
sequence could stall. With the Web Animations API, each stroke's `finished` promise resolves even when its start and end
values match. The [animation helper](../../src/lib/motion/animate-style.ts) also cancels the current stroke when the
visitor leaves Work. A simple effect such as a hover colour change needs only a CSS transition.

## Fonts

Serving Manrope and JetBrains Mono from the site lets the browser reuse its existing connection and keeps visitors’ IP
addresses out of third-party font requests. Each family has one variable font file for all the weights the site uses,
including bold text in the console. See the [font declarations](../../src/styles/fonts.css).

## The Personal page

Personal gives visitors a chance to hear from the author directly, so the
[bio](../../src/content/personal-page-content.ts) uses first-person paragraphs that visitors can read at their own pace.
