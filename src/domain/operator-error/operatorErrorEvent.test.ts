import { describe, expect, it } from "vitest";
import { OPERATOR_ERROR_KINDS } from "./operatorErrorEvent";

describe("operator error kinds", () => it("exposes all persisted event kinds", () => expect(OPERATOR_ERROR_KINDS).toEqual(["uncaught_exception", "webhook_failed", "price_mismatch"])));
