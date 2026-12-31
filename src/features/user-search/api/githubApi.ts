import type {
  GitHubSearchResponse,
  GitHubUser,
  SearchError,
} from "../model/types";

const GITHUB_SEARCH_URL = "https://api.github.com/search/users";

// TYPE GUARD
function isGitHubUser(value: unknown): value is GitHubUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "login" in value &&
    typeof value.login === "string" &&
    "avatar_url" in value &&
    typeof value.avatar_url === "string" &&
    isHttpsUrl(value.avatar_url) &&
    "html_url" in value &&
    typeof value.html_url === "string" &&
    isHttpsUrl(value.html_url, "github.com")
  );
}

function isGitHubSearchResponse(value: unknown): value is GitHubSearchResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "items" in value &&
    Array.isArray(value.items) &&
    value.items.every(isGitHubUser)
  );
}

function isRateLimitError(response: Response, message: string): boolean {
  if (response.status === 429) {
    return true;
  }

  return (
    response.status === 403 &&
    (response.headers.get("x-ratelimit-remaining") === "0" ||
      response.headers.has("retry-after") ||
      message.toLowerCase().includes("rate limit"))
  );
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();

    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  } catch {
    // The error response may not contain valid JSON.
  }

  return "";
}

function getRetryAt(response: Response): number | undefined {
  const retryAfter = response.headers.get("retry-after");

  if (retryAfter !== null) {
    if (/^\d+$/.test(retryAfter)) {
      const retryAt = Date.now() + Number(retryAfter) * 1000;

      if (Number.isFinite(new Date(retryAt).getTime())) {
        return retryAt;
      }
    } else if (retryAfter.endsWith("GMT")) {
      const date = Date.parse(retryAfter);

      if (Number.isFinite(date)) {
        return date;
      }
    }
  }

  const reset = response.headers.get("x-ratelimit-reset");

  if (response.headers.get("x-ratelimit-remaining") === "0" && reset !== null) {
    const retryAt = Number(reset) * 1000;

    if (retryAt > 0 && Number.isFinite(new Date(retryAt).getTime())) {
      return retryAt;
    }
  }

  return undefined;
}

async function getHttpError(response: Response): Promise<SearchError> {
  const message =
    response.status === 403 ? await getErrorMessage(response) : "";

  if (isRateLimitError(response, message)) {
    return {
      kind: "rate-limit",
      retryAt: getRetryAt(response),
    };
  }

  return {
    kind: "http",
    status: response.status,
  };
}

function isHttpsUrl(value: string, hostname?: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      (hostname === undefined || url.hostname === hostname)
    );
  } catch {
    return false;
  }
}
export async function searchGitHubUsers(
  query: string,
  signal?: AbortSignal,
): Promise<GitHubUser[]> {
  const params = new URLSearchParams({
    q: query,
  });

  let response: Response;

  try {
    response = await fetch(`${GITHUB_SEARCH_URL}?${params}`, {
      method: "GET",
      signal,
      headers: {
        Accept: "application/vnd.github+json",
      },
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw { kind: "network" } satisfies SearchError;
  }

  if (!response.ok) {
    const error = await getHttpError(response);

    signal?.throwIfAborted();

    throw error;
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw { kind: "invalid-response" } satisfies SearchError;
  }

  if (!isGitHubSearchResponse(data)) {
    throw { kind: "invalid-response" } satisfies SearchError;
  }

  signal?.throwIfAborted();

  return data.items;
}
