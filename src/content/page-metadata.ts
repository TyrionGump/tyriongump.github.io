/** The site navigation, console route commands and Home terminal menu follow this page order. */
export const pageMetadata = [
  {
    id: "home",
    label: "Home",
    title: "Andrew — Software Engineer",
    description:
      "Andrew builds software end to end — the database underneath, the API in the middle, and the screen you actually use. Melbourne, AU.",
  },
  {
    id: "work",
    label: "Work",
    title: "Work — Andrew",
    description:
      "Payments infrastructure and fleet orchestration, told as a git log: the problem, what it took, and the code.",
  },
  {
    id: "personal",
    label: "Personal",
    title: "Personal — Andrew",
    description:
      "I started on backends and kept following problems until I’d touched every layer. Now, projects and contact.",
  },
] as const;

export type PageMetadata = (typeof pageMetadata)[number];
/** The id of a page that has a URL. */
export type RouteName = PageMetadata["id"];

/** The 404 page. It has no route, so the site navigation, console route commands and Home terminal menu never list it. */
export const notFoundPage = {
  id: "not-found",
  title: "Not found — Andrew",
  description: "This page does not exist.",
} as const;

/** Every page that the build writes: one for each route, plus the 404 page. */
export type PageId = RouteName | (typeof notFoundPage)["id"];

export const routeNames: readonly RouteName[] = pageMetadata.map((page) => page.id);

/** The page at the site root, "/". */
export const defaultRouteName: RouteName = "home";

export function isRouteName(value: string): value is RouteName {
  return (routeNames as readonly string[]).includes(value);
}

export function findPageMetadata(id: RouteName): PageMetadata {
  const page = pageMetadata.find((candidate) => candidate.id === id);
  if (!page) throw new Error(`"${id}" is not a page.`);
  return page;
}

/** The page's URL path, which follows from its id: "work" -> "/work/". Home is the site root. */
export function routeHref(id: RouteName): string {
  return id === defaultRouteName ? "/" : `/${id}/`;
}
