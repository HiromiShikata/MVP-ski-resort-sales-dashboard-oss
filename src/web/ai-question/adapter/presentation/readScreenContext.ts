export function readScreenContext(element: HTMLElement): string {
  const axisElements = Array.from(element.querySelectorAll<HTMLElement>(".recharts-cartesian-axis"));
  const previousStyles = axisElements.map((axisElement) => axisElement.getAttribute("style"));

  try {
    axisElements.forEach((axisElement) => {
      axisElement.style.visibility = "hidden";
    });
    return element.innerText;
  } finally {
    axisElements.forEach((axisElement, index) => {
      const previousStyle = previousStyles[index];
      if (previousStyle === null) {
        axisElement.removeAttribute("style");
      } else {
        axisElement.setAttribute("style", previousStyle);
      }
    });
  }
}
