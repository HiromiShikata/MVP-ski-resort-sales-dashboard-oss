export const SAAS_DEPLOY_TARGET = "saas-production";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const workerNamePattern = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export type LegalDocumentForDeploy = { id: string; version: string };
export type SaasDeployGateInput = {
  deployRef: string;
  deployTarget: string;
  workerName: string;
  databaseId: string;
  legalDocuments: LegalDocumentForDeploy[];
  configProblems: string[];
};

export function evaluateSaasDeployGate(input: SaasDeployGateInput): { ok: boolean; failures: string[] } {
  const failures: string[] = [];
  if (input.deployRef !== "refs/heads/main") failures.push("DEPLOY_REF");
  if (input.deployTarget !== SAAS_DEPLOY_TARGET) failures.push("DEPLOY_TARGET");
  if (!workerNamePattern.test(input.workerName)) failures.push("SAAS_WORKER_NAME");
  if (!uuidPattern.test(input.databaseId)) failures.push("SAAS_D1_DATABASE_ID");
  for (const document of input.legalDocuments) if (document.version === "draft") failures.push(`legal:${document.id}`);
  failures.push(...input.configProblems);
  return { ok: failures.length === 0, failures };
}
