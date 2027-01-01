import { createStandardPlan, type Plan } from "../domain/plan/standard-plan";

export type SaasEnvironment = {
  SAAS_ENABLED?: string;
  PLAN_PRICE_TAX_INCLUDED_YEN?: string;
  PLAN_FACILITY_LIMIT?: string;
  PLAN_USER_LIMIT?: string;
  PLAN_MONTHLY_AI_QUESTION_LIMIT?: string;
  MAIL_FROM?: string;
  SES_REGION?: string;
  SES_ACCESS_KEY_ID?: string;
  SES_SECRET_ACCESS_KEY?: string;
  OPERATOR_NOTICE_MAIL_TO?: string;
};

export type SaasConfig = {
  plan: Plan;
  mail: { from: string; sesRegion: string; sesAccessKeyId: string; sesSecretAccessKey: string; operatorNoticeTo: string };
};

export const SAAS_CONFIG_VARIABLES = [
  "PLAN_PRICE_TAX_INCLUDED_YEN",
  "PLAN_FACILITY_LIMIT",
  "PLAN_USER_LIMIT",
  "PLAN_MONTHLY_AI_QUESTION_LIMIT",
  "MAIL_FROM",
  "SES_REGION",
  "SES_ACCESS_KEY_ID",
  "SES_SECRET_ACCESS_KEY",
  "OPERATOR_NOTICE_MAIL_TO",
] as const satisfies readonly (keyof SaasEnvironment)[];

const positiveIntegerPattern = /^[1-9][0-9]*$/;

function collectSaasConfig(env: SaasEnvironment): { config: SaasConfig; problems: string[] } {
  const problems: string[] = [];
  const text = (name: (typeof SAAS_CONFIG_VARIABLES)[number]): string => {
    const value = env[name];
    if (value === undefined || value.trim() === "") {
      problems.push(`missing ${name}`);
      return "";
    }
    return value;
  };
  const positiveInteger = (name: (typeof SAAS_CONFIG_VARIABLES)[number]): number => {
    const value = text(name);
    if (value === "") return 0;
    if (!positiveIntegerPattern.test(value)) {
      problems.push(`${name} is not a positive integer`);
      return 0;
    }
    return Number(value);
  };
  const config: SaasConfig = {
    plan: createStandardPlan({
      priceYenTaxIncluded: positiveInteger("PLAN_PRICE_TAX_INCLUDED_YEN"),
      limits: {
        facilities: positiveInteger("PLAN_FACILITY_LIMIT"),
        users: positiveInteger("PLAN_USER_LIMIT"),
        aiQuestionsPerUtcMonth: positiveInteger("PLAN_MONTHLY_AI_QUESTION_LIMIT"),
      },
    }),
    mail: {
      from: text("MAIL_FROM"),
      sesRegion: text("SES_REGION"),
      sesAccessKeyId: text("SES_ACCESS_KEY_ID"),
      sesSecretAccessKey: text("SES_SECRET_ACCESS_KEY"),
      operatorNoticeTo: text("OPERATOR_NOTICE_MAIL_TO"),
    },
  };
  return { config, problems };
}

export function findSaasConfigProblems(env: SaasEnvironment): string[] {
  return collectSaasConfig(env).problems;
}

export function readSaasConfig(env: SaasEnvironment): SaasConfig {
  const { config, problems } = collectSaasConfig(env);
  if (problems.length > 0) throw new Error(`SAAS_ENABLED is "true" but the configuration is invalid: ${problems.join("; ")}`);
  return config;
}
