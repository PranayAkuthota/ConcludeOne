/**
 * Resolve the JWT signing secret from environment variables.
 * Requires JWT_SECRET outside test environments.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim() !== "") {
    return secret;
  }

  if (process.env.NODE_ENV === "test") {
    return "conclude-one-test-jwt-secret";
  }

  throw new Error("JWT_SECRET environment variable is required");
}

module.exports = { getJwtSecret };

