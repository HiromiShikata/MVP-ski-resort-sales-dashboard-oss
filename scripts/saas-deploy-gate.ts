import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { evaluateSaasDeployGate } from "../src/shared/saas-deploy-gate";
import { findSaasConfigProblems } from "../src/shared/saas-config";
import { legalDocuments } from "../src/shared/legal";

const mode = process.argv[2];
if (mode !== "check" && mode !== "apply") {
  console.error("Usage: saas-deploy-gate.ts check|apply");
  process.exit(1);
}

const wranglerPath = "wrangler.saas.toml";
const workerNamePlaceholder = "PLACEHOLDER_SAAS_WORKER_NAME";
const databaseIdPlaceholder = "PLACEHOLDER_SAAS_D1_ID";
const legalSourceFiles = readdirSync("src/shared/legal").filter((file) => file.endsWith(".ts") && file !== "index.ts" && file !== "types.ts");

const env = process.env;
const result = evaluateSaasDeployGate({
  deployRef: env.DEPLOY_REF ?? "",
  deployTarget: env.DEPLOY_TARGET ?? "",
  workerName: env.SAAS_WORKER_NAME ?? "",
  databaseId: env.SAAS_D1_DATABASE_ID ?? "",
  legalDocuments: legalDocuments.map(({ id, version }) => ({ id, version })),
  configProblems: findSaasConfigProblems(env),
});
const failures = legalSourceFiles.length === legalDocuments.length ? result.failures : [...result.failures, "legal index"];
if (failures.length > 0) {
  console.error(`SaaS deploy gate failed, nothing was changed: ${failures.join(", ")}`);
  process.exit(1);
}

if (mode === "apply") {
  const wrangler = readFileSync(wranglerPath, "utf8");
  writeFileSync(wranglerPath, wrangler.replaceAll(workerNamePlaceholder, env.SAAS_WORKER_NAME ?? "").replaceAll(databaseIdPlaceholder, env.SAAS_D1_DATABASE_ID ?? ""));
}
console.log(`SaaS deploy gate passed (${mode})`);
