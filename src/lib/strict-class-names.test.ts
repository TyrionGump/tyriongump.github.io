import { describe, expect, it } from "vitest";

import { strictClassNames } from "./strict-class-names";

describe("strictClassNames", () => {
  const classNames = strictClassNames({ menu: "_menu_abc12_1", option: "_option_abc12_9" });

  it("gives the hashed name of a class that the stylesheet defines", () => {
    expect(classNames.menu).toBe("_menu_abc12_1");
  });

  it("throws, naming the classes that exist, for a class that the stylesheet does not define", () => {
    expect(() => classNames.optoin).toThrow('The CSS Module has no class "optoin". It has: menu, option.');
  });
});
