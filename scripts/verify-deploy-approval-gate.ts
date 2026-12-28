type EnvironmentConfiguration = {
  protection_rules?: unknown;
  deployment_branch_policy?: unknown;
};

function readEnvironmentValue(variable: string): string {
  const value = process.env[variable];
  if (!value) {
    console.error(`Invalid ${variable}`);
    process.exit(1);
  }
  return value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasRequiredReviewers(
  configuration: EnvironmentConfiguration,
): boolean {
  return (
    Array.isArray(configuration.protection_rules) &&
    configuration.protection_rules.some(
      (rule) =>
        isObject(rule) &&
        rule.type === "required_reviewers" &&
        Array.isArray(rule.reviewers) &&
        rule.reviewers.length > 0,
    )
  );
}

async function verifyDeployApprovalGate(): Promise<void> {
  const apiUrl = readEnvironmentValue("GITHUB_API_URL");
  const repository = readEnvironmentValue("GITHUB_REPOSITORY");
  const token = readEnvironmentValue("GH_TOKEN");

  let response: Response;
  try {
    response = await fetch(
      `${apiUrl}/repos/${repository}/environments/production`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
  } catch {
    console.error("Failed to read the production environment: network error");
    process.exit(1);
  }

  if (response.status !== 200) {
    console.error(
      `Failed to read the production environment: ${response.status}`,
    );
    process.exit(1);
  }

  const configuration = (await response.json()) as EnvironmentConfiguration;
  if (!hasRequiredReviewers(configuration)) {
    console.error(
      "Missing approval gate: required reviewers on the production environment",
    );
    process.exit(1);
  }
  if (!isObject(configuration.deployment_branch_policy)) {
    console.error(
      "Missing approval gate: deployment branch restriction on the production environment",
    );
    process.exit(1);
  }
}

await verifyDeployApprovalGate();
