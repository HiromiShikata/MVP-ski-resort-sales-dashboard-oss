import { describe, expect, it } from "vitest";
import { evaluateSaasDeployGate, SAAS_DEPLOY_TARGET, type SaasDeployGateInput } from "./saas-deploy-gate";

const validInput: SaasDeployGateInput = {
  deployRef: "refs/heads/main",
  deployTarget: SAAS_DEPLOY_TARGET,
  workerName: "example-saas-worker",
  databaseId: "11111111-2222-4333-8444-555555555555",
  legalDocuments: [{ id: "terms_of_service", version: "1" }],
  configProblems: [],
};

describe("evaluateSaasDeployGate", () => {
  it("accepts a typed target on main with valid names and approved legal documents", () => {
    expect(evaluateSaasDeployGate(validInput)).toEqual({ ok: true, failures: [] });
  });

  it.each([
    { name: "a branch other than main", input: { deployRef: "refs/heads/feature" }, failure: "DEPLOY_REF" },
    { name: "a target that was not typed exactly", input: { deployTarget: "production" }, failure: "DEPLOY_TARGET" },
    { name: "an empty worker name", input: { workerName: "" }, failure: "SAAS_WORKER_NAME" },
    { name: "an uppercase placeholder worker name", input: { workerName: "PLACEHOLDER_SAAS_WORKER_NAME" }, failure: "SAAS_WORKER_NAME" },
    { name: "a database id that is not a UUID", input: { databaseId: "PLACEHOLDER_SAAS_D1_ID" }, failure: "SAAS_D1_DATABASE_ID" },
    { name: "a draft legal document", input: { legalDocuments: [{ id: "privacy_policy", version: "draft" }] }, failure: "legal:privacy_policy" },
  ])("rejects $name", ({ input, failure }) => {
    const result = evaluateSaasDeployGate({ ...validInput, ...input });
    expect(result.ok).toBe(false);
    expect(result.failures).toContain(failure);
  });

  it("carries configuration problems into the failures", () => {
    const result = evaluateSaasDeployGate({ ...validInput, configProblems: ["missing MAIL_FROM"] });
    expect(result.failures).toEqual(["missing MAIL_FROM"]);
  });

  it("reports every failure together", () => {
    const result = evaluateSaasDeployGate({ ...validInput, deployRef: "refs/heads/feature", workerName: "", legalDocuments: [{ id: "terms_of_service", version: "draft" }] });
    expect(result.failures).toEqual(["DEPLOY_REF", "SAAS_WORKER_NAME", "legal:terms_of_service"]);
  });
});
