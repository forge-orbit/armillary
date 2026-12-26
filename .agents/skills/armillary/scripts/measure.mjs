// Pass directly to page.evaluate. Keep this function independent of module scope.
export default async function measure({ selector, expectedRem, tolerance = 0.5 }) {
  await document.fonts.ready;
  const root = document.documentElement;
  const rem = parseFloat(getComputedStyle(root).fontSize);
  const expected = expectedRem == null ? null : rem * expectedRem;
  const samples = [];
  for (const element of document.querySelectorAll(selector)) {
    const { width, height, left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (!width || !height || style.visibility !== "visible") continue;
    samples.push({
      index: samples.length,
      tag: element.localName,
      width,
      height,
      fontSize: style.fontSize,
      paddingInline: style.paddingInline,
      outsideViewport: left < -tolerance || right > root.clientWidth + tolerance,
      heightMismatch: expected === null ? null : Math.abs(height - expected) > tolerance,
    });
  }
  return {
    viewport: root.clientWidth,
    coarse: matchMedia("(pointer: coarse)").matches,
    documentOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
    expected,
    samples,
  };
}
