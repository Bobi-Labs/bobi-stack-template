import { describe, it, expect } from "vitest";

import { breadcrumbFor, navItemFor } from "@/lib/nav";

describe("nav", () => {
  it("builds the breadcrumb from nav titles", () => {
    expect(breadcrumbFor("/states/forms").map((i) => i.title)).toEqual(["Data states", "Forms"]);
  });

  it("leaves out segments that are not in the nav", () => {
    expect(breadcrumbFor("/states/unknown").map((i) => i.title)).toEqual(["Data states"]);
  });

  it("marks the closest nav item active for a page below it", () => {
    expect(navItemFor("/states/forms")?.title).toBe("Forms");
    expect(navItemFor("/states/forms/123")?.title).toBe("Forms");
    expect(navItemFor("/states")?.title).toBe("Data states");
  });

  it("does not treat a shared prefix as a parent", () => {
    expect(navItemFor("/statesman")).toBeUndefined();
  });
});
