import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LegacySparklesIcon } from "./legacy-sparkles-icon";

const expectedPathData = [
  "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
  "M20 3v4",
  "M22 5h-4",
  "M4 17v2",
  "M5 18H3",
];

describe("LegacySparklesIcon", () => {
  it("renders the Sparkles geometry of lucide-react 0.468.0", () => {
    const { container } = render(<LegacySparklesIcon aria-hidden="true" className="h-4 w-4" />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toContain("lucide-sparkles");
    expect(svg?.getAttribute("class")).toContain("h-4 w-4");
    const pathData = Array.from(container.querySelectorAll("path")).map((path) => path.getAttribute("d"));
    expect(pathData).toEqual(expectedPathData);
  });
});
