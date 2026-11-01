import { colorSchemeForPreference } from "./theme";

describe("colorSchemeForPreference", () => {
  it("maps system to 'auto' (follow the OS)", () => {
    expect(colorSchemeForPreference("system")).toBe("auto");
  });

  it("maps explicit preferences through unchanged", () => {
    expect(colorSchemeForPreference("light")).toBe("light");
    expect(colorSchemeForPreference("dark")).toBe("dark");
  });
});
