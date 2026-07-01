import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { SyntaxHighlightedJson } from "../SyntaxHighlightedJson";

/**
 * These tests lock down the visible output of SyntaxHighlightedJson so future
 * refactors can't silently regress the "empty object renders as {}" bug or
 * lose colour classes / structural characters.
 */
describe("SyntaxHighlightedJson", () => {
  it("renders primitives with the expected colour classes", () => {
    const { container: strC } = render(<SyntaxHighlightedJson data="hi" />);
    const strSpan = strC.querySelector("span.text-emerald-500");
    expect(strSpan).not.toBeNull();
    expect(strSpan?.textContent).toBe('"hi"');

    const { container: numC } = render(<SyntaxHighlightedJson data={42} />);
    expect(numC.querySelector("span.text-orange-500")?.textContent).toBe("42");

    const { container: boolC } = render(<SyntaxHighlightedJson data={true} />);
    expect(boolC.querySelector("span.text-purple-500")?.textContent).toBe(
      "true",
    );

    const { container: nullC } = render(<SyntaxHighlightedJson data={null} />);
    expect(nullC.querySelector("span.text-purple-500")?.textContent).toBe(
      "null",
    );
  });

  it("renders empty containers as literal [] and {} (regression)", () => {
    // Regression: previously `<span>{}</span>` was an empty JSX expression
    // and rendered nothing at all.
    const { container: arrC } = render(<SyntaxHighlightedJson data={[]} />);
    expect(arrC.textContent).toBe("[]");

    const { container: objC } = render(<SyntaxHighlightedJson data={{}} />);
    expect(objC.textContent).toBe("{}");
  });

  it("renders object keys in blue and preserves structural punctuation", () => {
    const { container } = render(
      <SyntaxHighlightedJson data={{ name: "H&O", count: 2 }} />,
    );

    const keyNodes: HTMLSpanElement[] = [];
    container
      .querySelectorAll<HTMLSpanElement>("span.text-blue-500")
      .forEach((n) => keyNodes.push(n));
    const keys = keyNodes.map((n) => n.textContent);
    expect(keys).toEqual(['"name"', '"count"']);

    // Structural characters must all be present.
    const text = container.textContent ?? "";
    expect(text).toContain("{");
    expect(text).toContain("}");
    expect(text).toContain('"name"');
    expect(text).toContain('"H&O"');
    expect(text).toContain("2");
    // Commas between entries.
    expect(text.match(/,/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  });

  it("recurses into nested arrays and objects", () => {
    const { container } = render(
      <SyntaxHighlightedJson data={{ items: [1, { ok: false }] }} />,
    );
    const text = container.textContent ?? "";
    expect(text).toContain('"items"');
    expect(text).toContain("[");
    expect(text).toContain("]");
    expect(text).toContain('"ok"');
    expect(text).toContain("false");
    // Nested object should still render its braces.
    expect(text.match(/\{/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});