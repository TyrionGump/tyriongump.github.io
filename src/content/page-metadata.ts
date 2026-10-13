export const SITE_URL = "https://tyriongump.github.io";

export const pageMetadata = [
  {
    route: "home",
    path: "/",
    label: "Home",
    title: "Andrew — Software Engineer",
    description:
      "Andrew builds software end to end — the database underneath, the API in the middle, and the screen you actually use. Melbourne, AU.",
  },
  {
    route: "work",
    path: "/work/",
    label: "Work",
    title: "Work — Andrew",
    description:
      "Payments infrastructure and fleet orchestration, told as a git log: the problem, what it took, and the code.",
  },
  {
    route: "personal",
    path: "/personal/",
    label: "Personal",
    title: "Personal — Andrew",
    description:
      "I started on backends and kept following problems until I’d touched every layer. Now, projects and contact.",
  },
] as const;

export type PageMetadata = (typeof pageMetadata)[number];
export type RouteName = PageMetadata["route"];

/** The 404 page. It has no route, so the navigation, the console and the Home menu never list it. */
export const notFoundPage = { id: "not-found", title: "Not found — Andrew" } as const;

/** Every page that the build writes: one for each route, plus the 404 page. */
export type PageId = RouteName | (typeof notFoundPage)["id"];

export const routeNames: readonly RouteName[] = pageMetadata.map((page) => page.route);

export const defaultRouteName: RouteName = "home";

export function isRouteName(value: string): value is RouteName {
  return (routeNames as readonly string[]).includes(value);
}

export function findPageMetadata(route: RouteName): PageMetadata {
  const page = pageMetadata.find((candidate) => candidate.route === route);
  if (!page) throw new Error(`"${route}" is not a page.`);
  return page;
}

export function routeHref(route: RouteName): string {
  return findPageMetadata(route).path;
}
