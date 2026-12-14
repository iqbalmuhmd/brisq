const ALLOWED_NODE_ENVS = ["development", "production", "test"];

export function loadEnv(requiredVars: string[]): void {
  const nodeEnv = process.env.NODE_ENV;
  if (!nodeEnv || !ALLOWED_NODE_ENVS.includes(nodeEnv)) {
    throw new Error(
      `NODE_ENV must be one of: ${ALLOWED_NODE_ENVS.join(", ")} (got "${nodeEnv}")`,
    );
  }

  const missing = requiredVars.filter((varName) => !process.env[varName]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }
}
