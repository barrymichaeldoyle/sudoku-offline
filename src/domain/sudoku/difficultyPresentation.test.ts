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
