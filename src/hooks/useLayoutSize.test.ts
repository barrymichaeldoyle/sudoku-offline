import { bookLayoutFor, layoutSizeFor } from "./useLayoutSize";

// Window sizes in points. iPhone Duo figures are its displays at 3x:
// outer 1398x2034 px, inner 1878x2670 px.
const SIZES = {
  iPhone17Pro: [402, 874],
  iPhone17ProMax: [440, 956],
  iPhoneSE: [375, 667],
  duoFolded: [466, 678],
  duoUnfolded: [626, 890],
  duoUnfoldedSideways: [890, 626],
  iPad13: [1032, 1376],
  iPad13Landscape: [1376, 1032],
} as const;

const size = (name: keyof typeof SIZES) => {
  const [width, height] = SIZES[name];
  return layoutSizeFor(width, height);
};

describe("layoutSizeFor", () => {
  it("leaves today's iPhones on the standard layout", () => {
    for (const name of ["iPhone17Pro", "iPhone17ProMax"] as const) {
      expect(size(name)).toEqual({
        large: false,
        sideBySide: false,
        compactHeight: false,
        compactChrome: false,
      });
    }
  });

  it("tightens the layout on short upright screens, folded iPhone Duo included", () => {
    expect(size("duoFolded")).toEqual({
      large: false,
      sideBySide: false,
      compactHeight: true,
      compactChrome: true,
    });
    expect(size("iPhoneSE")).toEqual({
      large: false,
      sideBySide: false,
      compactHeight: true,
      compactChrome: true,
    });
  });

  it("keeps an upright unfolded iPhone Duo on the standard layout", () => {
    // 626 points wide is not iPad-wide, and 890 tall leaves the board ample room.
    expect(size("duoUnfolded")).toEqual({
      large: false,
      sideBySide: false,
      compactHeight: false,
      compactChrome: false,
    });
  });

  it("puts the board beside the controls when an unfolded iPhone Duo is sideways", () => {
    // The bug this replaces: width alone made this "large", so iPad-sized
    // controls left the board about 170 points.
    expect(size("duoUnfoldedSideways")).toEqual({
      large: false,
      sideBySide: true,
      compactHeight: false,
      compactChrome: true,
    });
  });

  it("gives iPad large type in either orientation, side by side in landscape", () => {
    expect(size("iPad13")).toEqual({
      large: true,
      sideBySide: false,
      compactHeight: false,
      compactChrome: false,
    });
    expect(size("iPad13Landscape")).toEqual({
      large: true,
      sideBySide: true,
      compactHeight: false,
      compactChrome: true,
    });
  });

  it("never calls a window both side by side and compact", () => {
    for (let width = 300; width <= 1400; width += 20) {
      for (let height = 300; height <= 1400; height += 20) {
        const result = layoutSizeFor(width, height);
        expect(result.sideBySide && result.compactHeight).toBe(false);
      }
    }
  });
});

describe("book layout", () => {
  it("changes with usable window space, not the device", () => {
    expect(bookLayoutFor(466, 678, 1)).toBe("single");
    expect(bookLayoutFor(626, 890, 1)).toBe("single");
    expect(bookLayoutFor(890, 626, 1)).toBe("spread");
    expect(bookLayoutFor(1032, 1376, 1)).toBe("portrait");
    expect(bookLayoutFor(1376, 1032, 1)).toBe("spread");
    expect(bookLayoutFor(1376, 1032, 1.6)).toBe("single");
  });
});
