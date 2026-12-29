import type { SaasEnvironment } from "./saas-config";

export const validSaasEnvironment: SaasEnvironment = {
  SAAS_ENABLED: "true",
  PLAN_PRICE_TAX_INCLUDED_YEN: "1100",
  PLAN_FACILITY_LIMIT: "2",
  PLAN_USER_LIMIT: "3",
  PLAN_MONTHLY_AI_QUESTION_LIMIT: "4",
  MAIL_FROM: "from@example.test",
  SES_REGION: "ap-northeast-1",
  SES_ACCESS_KEY_ID: "test-access-key",
  SES_SECRET_ACCESS_KEY: "test-secret-key",
  OPERATOR_NOTICE_MAIL_TO: "operator@example.test",
};
