import { afterEach, describe, expect, it, vi } from "vitest";
import { searchGitHubUsers } from "./githubApi";
import type { GitHubUser } from "../model/types";

const mockUser: GitHubUser = {
  id: 123456,
  login: "react-developer",
  avatar_url: "https://avatars.githubusercontent.com/u/123456",
  html_url: "https://github.com/react-developer",
};

describe("searchGitHubUsers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns GitHub users from a valid response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [mockUser],
        }),
        { status: 200 },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const users = await searchGitHubUsers("react");

    expect(users).toEqual([mockUser]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  //  UT-002 — Vérifier l'encodage de la recherche : l'encodage de la recherche, la transmission du signal d'annulation et la configuration de la requête HTTP.
  it("encodes the search query correctly", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), {
        status: 200,
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const query = "react developer & typescript";
    const controller = new AbortController();

    await searchGitHubUsers(query, controller.signal);

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://api.github.com/search/users?q=react+developer+%26+typescript",
      {
        method: "GET",
        signal: controller.signal,
        headers: {
          Accept: "application/vnd.github+json",
        },
      },
    );
  });
  // UT-003 — Vérifier les résultats vides
  it("returns an empty array when no users are found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
        }),
      ),
    );

    const users = await searchGitHubUsers("unknown-user");

    expect(users).toEqual([]);
  });
  // UT-004 — Primary Rate Limit (403)
  it("handles a primary rate limit error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: "API rate limit exceeded.",
          }),
          {
            status: 403,
            headers: {
              "x-ratelimit-limit": "10",
              "x-ratelimit-remaining": "0",
              "x-ratelimit-reset": "1798624382",
              "x-ratelimit-resource": "search",
            },
          },
        ),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: 1798624382000,
    });
  });

  //   UT-005 — Secondary Rate Limit (403)
  it("handles a secondary rate limit error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: "You have exceeded a secondary rate limit.",
          }),
          {
            status: 403,
            headers: {
              "x-ratelimit-remaining": "5",
            },
          },
        ),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toMatchObject({
      kind: "rate-limit",
    });
  });
  // UT-006 — Too Many Requests (429) : rate limit même lorsque la réponse ne contient aucun JSON.
  it("handles a 429 rate limit error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toMatchObject({
      kind: "rate-limit",
    });
  });
  // UT-007 — HTTP Errors
  it.each([403, 422, 500])("handles HTTP error %i", async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "Request failed" }), {
          status,
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "http",
      status,
    });
  });
  //   UT-008 — Network Failure
  it("handles a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "network",
    });
  });

  // UT-009 — Invalid Response Structure :vérification de l'efficacité de nos Type Guards

  it.each([
    { message: "Unexpected response" },
    { items: null },
    { items: {} },
    { items: [{ ...mockUser, id: "123" }] },
    { items: [null] },
    null,
  ])("rejects an invalid response: %j", async (data) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(data), {
          status: 200,
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "invalid-response",
    });
  });
  // UT-010 — Invalid JSON
  it("rejects an invalid JSON response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("Invalid JSON", {
          status: 200,
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "invalid-response",
    });
  });
  // UT-011 — Unsafe Profile URLs
  it.each([
    "javascript:alert(1)",
    "http://github.com/react-developer",
    "https://fake-github.com/react-developer",
    "invalid-url",
  ])("rejects an unsafe profile URL: %s", async (html_url) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [{ ...mockUser, html_url }],
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "invalid-response",
    });
  });
  // UT-012 — Request Cancellation
  it("propagates request cancellation", async () => {
    const controller = new AbortController();

    const fetchMock = vi.fn(
      (_url: string, options: RequestInit) =>
        new Promise<Response>((_, reject) => {
          options.signal?.addEventListener(
            "abort",
            () => reject(options.signal?.reason),
            { once: true },
          );
        }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const request = searchGitHubUsers("react", controller.signal);

    const assertion = expect(request).rejects.toMatchObject({
      name: "AbortError",
    });

    controller.abort();

    await assertion;
  });

  it("handles retry-after expressed in seconds", async () => {
    const now = 1798624382000;

    vi.spyOn(Date, "now").mockReturnValue(now);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "retry-after": "60",
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: now + 60_000,
    });
  });
  // Tester Retry-After au format date HTTP
  it("handles retry-after expressed as an HTTP date", async () => {
    const retryAfter = "Thu, 31 Dec 2026 10:30:00 GMT";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "retry-after": retryAfter,
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: Date.parse(retryAfter),
    });
  });
  // Tester un header Retry-After invalide
  it("handles an invalid retry-after header", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "retry-after": "invalid",
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: undefined,
    });
  });
  //   Retry-After hors limites
  it("rejects a retry-after value outside the valid date range", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "retry-after": "10000000000000",
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: undefined,
    });
  });
  //   X-RateLimit-Reset hors limites
  it("rejects a rate limit reset outside the valid date range", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": "10000000000000",
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: undefined,
    });
  });
  //   Fallback vers X-RateLimit-Reset
  it("falls back to a valid rate limit reset when retry-after is out of range", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 429,
          headers: {
            "retry-after": "10000000000000",
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": "1798624382",
          },
        }),
      ),
    );

    await expect(searchGitHubUsers("react")).rejects.toEqual({
      kind: "rate-limit",
      retryAt: 1798624382000,
    });
  });
  // verifier que l'url github est valide
  it.each(["http://avatars.githubusercontent.com/u/123456", "invalid-url"])(
    "rejects an unsafe avatar URL: %s",
    async (avatar_url) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              items: [{ ...mockUser, avatar_url }],
            }),
            { status: 200 },
          ),
        ),
      );

      await expect(searchGitHubUsers("react")).rejects.toEqual({
        kind: "invalid-response",
      });
    },
  );
});
