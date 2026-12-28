import { describe, expect, it } from "vitest";
import { screenEntries } from "../../home/domain/screens";
import { sendsScreenContext } from "./ai-question-screen-context";

describe("sendsScreenContext", () => {
  it.each(screenEntries.map(({ key }) => ({ key, expected: !key.startsWith("settings") }))) (
    "returns $expected for $key",
    ({ key, expected }) => {
      expect(sendsScreenContext(key)).toBe(expected);
    },
  );
});
