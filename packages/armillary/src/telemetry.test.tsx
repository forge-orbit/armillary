import { MetadataList } from "@astryxdesign/core/MetadataList";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatUsdMicros, TelemetryFacts, TelemetryInline } from "./telemetry.tsx";

describe("telemetry formatting and components", () => {
  it("formats micro-dollars as USD currency", () => {
    expect(formatUsdMicros(42_500)).toContain("0.0425");
  });

  it("renders TelemetryFacts rows only for non-null values", () => {
    const html = renderToStaticMarkup(
      <MetadataList>
        <TelemetryFacts inputTokens={10_240} outputTokens={null} costUsdMicros={42_500} />
      </MetadataList>,
    );
    expect(html).toContain('data-telemetry-input-tokens=""');
    expect(html).not.toContain("data-telemetry-output-tokens");
    expect(html).toContain('data-telemetry-cost=""');
    expect(html).toContain("10,240");
  });

  it("returns null from TelemetryInline when all metrics are null and renders inline when set", () => {
    expect(
      renderToStaticMarkup(
        <TelemetryInline inputTokens={null} outputTokens={null} costUsdMicros={null} />,
      ),
    ).toBe("");

    const html = renderToStaticMarkup(
      <TelemetryInline inputTokens={1_000} outputTokens={250} costUsdMicros={12_000} />,
    );
    expect(html).toContain('data-telemetry-inline=""');
    expect(html).toContain('data-telemetry-input-tokens=""');
    expect(html).toContain('data-telemetry-output-tokens=""');
    expect(html).toContain('data-telemetry-cost=""');
  });
});
