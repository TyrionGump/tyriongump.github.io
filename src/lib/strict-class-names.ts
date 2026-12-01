/**
 * Wraps a CSS Module's class names, so that a name that the stylesheet does not define throws instead of giving
 * `undefined` and an unstyled element. Every page renders at build time and in the unit tests, so a typo fails both.
 */
export function strictClassNames(classNames: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
  return new Proxy(classNames, {
    get(target, name, receiver) {
      if (typeof name === "string" && !Object.hasOwn(target, name)) {
        throw new Error(`The CSS Module has no class "${name}". It has: ${Object.keys(target).join(", ")}.`);
      }
      return Reflect.get(target, name, receiver);
    },
  });
}
