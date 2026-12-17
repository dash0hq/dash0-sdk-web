import { Endpoint } from "../vars";

const AUTH_TOKEN_SETTINGS_URL = "https://app.dash0.com/settings/auth-tokens";

const PUBLIC_TOKEN_PATTERN = /^dash0_pk_[A-Za-z0-9]+$/;
const SECRET_TOKEN_PREFIX = "dash0_sk_";

export type AuthTokenProblem = { refuseToStart: boolean; message: string };

export function withTrimmedAuthToken(endpoint: Endpoint): Endpoint {
  const authToken: unknown = endpoint?.authToken;
  return typeof authToken === "string" ? { ...endpoint, authToken: authToken.trim() } : endpoint;
}

/**
 * Returns what is wrong with the endpoint's auth token, or undefined when it is a public token.
 * Secret tokens refuse the start; any other non-public token only warns until the 1.0 release refuses it too.
 * The message names the endpoint by position, never by URL or token, so it cannot leak the token.
 */
export function findAuthTokenProblem(endpoint: Endpoint, index: number): AuthTokenProblem | undefined {
  const authToken: unknown = endpoint?.authToken;
  if (typeof authToken === "string" && PUBLIC_TOKEN_PATTERN.test(authToken)) {
    return undefined;
  }

  const endpointName = `telemetry endpoint #${index + 1}`;
  if (typeof authToken === "string" && authToken.startsWith(SECRET_TOKEN_PREFIX)) {
    return {
      refuseToStart: true,
      message:
        `The auth token of ${endpointName} is a secret token. ` +
        "Anyone who opens your website can read the token, so the Dash0 Web SDK never sends a secret token. " +
        "Use a public token, which starts with 'dash0_pk_' and can only send website telemetry. " +
        `Create one in Dash0: ${AUTH_TOKEN_SETTINGS_URL}. ` +
        "Aborting Dash0 Web SDK initialization.",
    };
  }

  return {
    refuseToStart: false,
    message:
      `The auth token of ${endpointName} is not a Dash0 public token. ` +
      "Version 1.0 of the Dash0 Web SDK will only accept public tokens, which start with 'dash0_pk_' and can only " +
      "send website telemetry. Anyone who opens your website can read the token. " +
      `Create a public token in Dash0 and use it instead: ${AUTH_TOKEN_SETTINGS_URL}.`,
  };
}
