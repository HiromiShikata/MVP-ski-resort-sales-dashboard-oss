export function readScreenContext(element: HTMLElement): string {
  const hiddenElements = Array.from(element.querySelectorAll<HTMLElement>(".recharts-cartesian-axis, [data-screen-context-hidden]"));
  const previousStyles = hiddenElements.map((hiddenElement) => hiddenElement.getAttribute("style"));
  const spacers = Array.from(element.querySelectorAll<HTMLElement>("[data-screen-context-space-before]")).map((mark) => {
    const spacer = document.createTextNode(" ");
    mark.parentNode?.insertBefore(spacer, mark);
    return spacer;
  });

  try {
    hiddenElements.forEach((hiddenElement) => {
      hiddenElement.style.visibility = "hidden";
    });
    return element.innerText;
  } finally {
    spacers.forEach((spacer) => spacer.remove());
    hiddenElements.forEach((hiddenElement, index) => {
      const previousStyle = previousStyles[index];
      if (previousStyle === null) {
        hiddenElement.removeAttribute("style");
      } else {
        hiddenElement.setAttribute("style", previousStyle);
      }
    });
  }
}
