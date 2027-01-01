/** @vitest-environment jsdom */

import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readScreenContext } from "../../../ai-question/adapter/presentation/readScreenContext";
import { facilityComparisonAggregate } from "../repository/facility-comparison-aggregation";
import { FacilityComparisonView } from "./FacilityComparisonView";

const originalInnerText = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "innerText");

function visibleInnerText(element: Element): string {
  if (element instanceof HTMLElement || element instanceof SVGElement) {
    if (element.style.visibility === "hidden") return "";
    if (element instanceof HTMLElement && element.style.display === "none") return "";
  }

  return Array.from(element.childNodes)
    .map((node) => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
      if (node instanceof Element) return visibleInnerText(node);
      return node.textContent ?? "";
    })
    .join("");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (originalInnerText) {
    Object.defineProperty(HTMLElement.prototype, "innerText", originalInnerText);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "innerText");
  }
});

describe("FacilityComparisonView", () => {
  it("shows the selected-facility mark on screen but leaves it out of the screen context", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Object.defineProperty(HTMLElement.prototype, "innerText", {
      configurable: true,
      get() {
        return visibleInnerText(this);
      },
    });
    const comparison = facilityComparisonAggregate("facility-a", 30, [], [{ id: "facility-a", name: "北の森" }]);

    const { container } = render(<FacilityComparisonView comparison={comparison} />);
    const context = readScreenContext(container);

    expect(container.textContent).toContain("選択中");
    expect(context).toContain("北の森");
    expect(context).not.toContain("選択中");
  });

  it("renders the empty state without placeholder facilities or a unit without a value", () => {
    const html = renderToStaticMarkup(<FacilityComparisonView comparison={facilityComparisonAggregate("", 30, [])} />);

    expect(html).toContain("前売り比率 平均");
    expect(html).toContain("—");
    for (const placeholderFacilityId of ["facility-a", "facility-b", "facility-c", "facility-d"]) {
      expect(html).not.toContain(placeholderFacilityId);
    }
  });
});
