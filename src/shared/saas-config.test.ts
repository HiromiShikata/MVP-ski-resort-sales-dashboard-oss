import { describe, expect, it } from "vitest";
import { findSaasConfigProblems, readSaasConfig, SAAS_CONFIG_VARIABLES } from "./saas-config";
import { validSaasEnvironment } from "./saas-environment-double";

describe("readSaasConfig", () => {
  it("reads the plan values and mail settings from the environment", () => {
    expect(readSaasConfig(validSaasEnvironment)).toEqual({
      plan: {
        code: "standard",
        name: "スタンダード",
        priceYenTaxIncluded: 1100,
        priceYenTaxExcluded: 1000,
        limits: { facilities: 2, users: 3, aiQuestionsPerUtcMonth: 4 },
      },
      mail: {
        from: "from@example.test",
        sesRegion: "ap-northeast-1",
        sesAccessKeyId: "test-access-key",
        sesSecretAccessKey: "test-secret-key",
        operatorNoticeTo: "operator@example.test",
      },
    });
  });

  it.each(SAAS_CONFIG_VARIABLES.map((name) => ({ name })))("fails clearly when $name is missing", ({ name }) => {
    const env = { ...validSaasEnvironment, [name]: undefined };
    expect(() => readSaasConfig(env)).toThrow(new RegExp(`missing ${name}`));
  });

  it.each(SAAS_CONFIG_VARIABLES.map((name) => ({ name })))("fails clearly when $name is blank", ({ name }) => {
    expect(findSaasConfigProblems({ ...validSaasEnvironment, [name]: "   " })).toEqual([`missing ${name}`]);
  });

  it.each([
    { name: "PLAN_PRICE_TAX_INCLUDED_YEN", value: "0" },
    { name: "PLAN_PRICE_TAX_INCLUDED_YEN", value: "-5" },
    { name: "PLAN_PRICE_TAX_INCLUDED_YEN", value: "12.5" },
    { name: "PLAN_FACILITY_LIMIT", value: "abc" },
    { name: "PLAN_USER_LIMIT", value: "01" },
    { name: "PLAN_MONTHLY_AI_QUESTION_LIMIT", value: " 4" },
  ])("rejects $name when it is $value", ({ name, value }) => {
    expect(findSaasConfigProblems({ ...validSaasEnvironment, [name]: value })).toEqual([`${name} is not a positive integer`]);
  });

  it("reports every problem in one message without echoing secret values", () => {
    const env = { ...validSaasEnvironment, PLAN_USER_LIMIT: "0", SES_SECRET_ACCESS_KEY: undefined };
    expect(() => readSaasConfig(env)).toThrow(
      'SAAS_ENABLED is "true" but the configuration is invalid: PLAN_USER_LIMIT is not a positive integer; missing SES_SECRET_ACCESS_KEY',
    );
  });

  it("reports nothing for a complete environment", () => {
    expect(findSaasConfigProblems(validSaasEnvironment)).toEqual([]);
  });
});
