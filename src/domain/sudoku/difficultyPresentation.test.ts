import i18n from "@/i18n";

import {
  dailyTrackCompleteHeading,
  dailyTrackName,
  dailyTrackStatValue,
  difficultyLabel,
} from "./difficultyPresentation";

describe("difficulty and daily track labels", () => {
  it("names every difficulty", () => {
    expect(difficultyLabel("easy")).toBe("Easy");
    expect(difficultyLabel("extreme")).toBe("Extreme");
  });

  it("labels the daily puzzle track consistently", () => {
    expect(dailyTrackStatValue("daily")).toBe("Puzzle");
    expect(dailyTrackName("daily")).toBe("Daily Puzzle");
    expect(dailyTrackCompleteHeading("daily")).toBe("Daily Puzzle complete");
  });

  it("labels the daily challenge track consistently", () => {
    expect(dailyTrackStatValue("challenge")).toBe("Challenge");
    expect(dailyTrackName("challenge")).toBe("Daily Challenge");
    expect(dailyTrackCompleteHeading("challenge")).toBe("Daily Challenge complete");
  });
});

describe("labels follow the current language", () => {
  afterEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("reads each label at call time rather than freezing the launch language", async () => {
    await i18n.changeLanguage("de");
    expect(difficultyLabel("hard")).toBe("Schwer");
    expect(dailyTrackName("daily")).toBe("Tagesrätsel");

    await i18n.changeLanguage("ja");
    expect(difficultyLabel("hard")).toBe("上級");
    expect(dailyTrackName("challenge")).toBe("デイリーチャレンジ");
  });
});
