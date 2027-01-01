import { afterEach, describe, expect, it } from "vitest";
import { readScreenContext } from "./readScreenContext";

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
  if (originalInnerText) {
    Object.defineProperty(HTMLElement.prototype, "innerText", originalInnerText);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "innerText");
  }
});

describe("readScreenContext", () => {
  it("excludes Recharts axis labels, keeps other visible text, and restores axis styles", () => {
    Object.defineProperty(HTMLElement.prototype, "innerText", {
      configurable: true,
      get() {
        return visibleInnerText(this);
      },
    });

    const screen = document.createElement("section");
    screen.innerHTML = `
      <h1>広告・サイトアクセスと売上</h1>
      <p>サイト訪問数</p>
      <svg>
        <g class="recharts-cartesian-axis" style="visibility: visible; color: red">
          <text>12000</text>
        </g>
        <g class="recharts-cartesian-axis">
          <text>240</text>
        </g>
        <text>実績: 980</text>
      </svg>
      <p>前売り購入数: 180</p>
    `;
    document.body.append(screen);

    const axes = Array.from(screen.querySelectorAll<HTMLElement>(".recharts-cartesian-axis"));
    const previousStyles = axes.map((axis) => axis.getAttribute("style"));

    const context = readScreenContext(screen);

    expect(context).toContain("広告・サイトアクセスと売上");
    expect(context).toContain("サイト訪問数");
    expect(context).toContain("実績: 980");
    expect(context).toContain("前売り購入数: 180");
    expect(context).not.toContain("12000");
    expect(context).not.toContain("240");
    expect(axes.map((axis) => axis.getAttribute("style"))).toEqual(previousStyles);
  });

  it("leaves out the selected-facility mark and separates the lowest-cost mark, then restores both", () => {
    Object.defineProperty(HTMLElement.prototype, "innerText", {
      configurable: true,
      get() {
        return visibleInnerText(this);
      },
    });

    const screen = document.createElement("section");
    screen.innerHTML = `
      <table>
        <tr>
          <td>架空スキー場<span data-screen-context-hidden style="margin-left: 8px">選択中</span></td>
          <td>¥2,500<span data-screen-context-space-before class="ml-2">最も低い</span></td>
        </tr>
      </table>
    `;
    document.body.append(screen);
    const mark = screen.querySelector<HTMLElement>("[data-screen-context-hidden]");
    const lowest = screen.querySelector<HTMLElement>("[data-screen-context-space-before]");
    const previousMarkStyle = mark?.getAttribute("style") ?? null;
    const previousLowestHtml = lowest?.parentElement?.innerHTML ?? "";

    const context = readScreenContext(screen);

    expect(context).toContain("架空スキー場");
    expect(context).not.toContain("選択中");
    expect(context).toContain("¥2,500 最も低い");
    expect(mark?.getAttribute("style") ?? null).toBe(previousMarkStyle);
    expect(lowest?.parentElement?.innerHTML).toBe(previousLowestHtml);
    expect(lowest?.previousSibling?.nodeType).toBe(Node.TEXT_NODE);
    expect(lowest?.previousSibling?.textContent).toBe("¥2,500");
  });
});
