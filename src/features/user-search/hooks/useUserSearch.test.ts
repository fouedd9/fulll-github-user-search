import { act, renderHook, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GitHubUser } from "../model/types";
import { searchGitHubUsers } from "../api/githubApi";
import { useUserSearch } from "./useUserSearch";

const mockUsers: GitHubUser[] = [
  {
    id: 1,
    login: "react-developer",
    avatar_url: "https://avatars.githubusercontent.com/u/1",
    html_url: "https://github.com/react-developer",
  },
  {
    id: 2,
    login: "react-expert",
    avatar_url: "https://avatars.githubusercontent.com/u/2",
    html_url: "https://github.com/react-expert",
  },
];
vi.mock("../api/githubApi", () => ({
  searchGitHubUsers: vi.fn(),
}));

const mockSearchGitHubUsers = vi.mocked(searchGitHubUsers);

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

const request = createDeferred<GitHubUser[]>();

// Resolve the request whenever we want.
request.resolve(mockUsers);

describe("useUserSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockSearchGitHubUsers.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("initializes with an idle state and no results", () => {
    const { result } = renderHook(() => useUserSearch());

    expect(result.current.query).toBe("");
    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "idle",
    });

    expect(mockSearchGitHubUsers).not.toHaveBeenCalled();
  });

  it.each(["", "   "])(
    "does not search for an empty or whitespace query: %j",
    async (query) => {
      const { result } = renderHook(() => useUserSearch());

      act(() => {
        result.current.handleQueryChange(query);
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });

      expect(result.current.query).toBe(query);
      expect(result.current.users).toEqual([]);
      expect(result.current.searchState).toEqual({
        status: "idle",
      });

      expect(mockSearchGitHubUsers).not.toHaveBeenCalled();
    },
  );

  it("waits 300 ms before searching", async () => {
    mockSearchGitHubUsers.mockResolvedValue([]);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    expect(result.current.searchState).toEqual({
      status: "debouncing",
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(299);
    });

    expect(mockSearchGitHubUsers).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);

    expect(mockSearchGitHubUsers).toHaveBeenCalledWith(
      "react",
      expect.any(AbortSignal),
    );
  });

  it("only searches for the latest query when typing rapidly", async () => {
    mockSearchGitHubUsers.mockResolvedValue([]);

    const { result } = renderHook(() => useUserSearch());

    for (const query of ["r", "re", "rea", "reac", "react"]) {
      act(() => {
        result.current.handleQueryChange(query);
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
    }

    expect(mockSearchGitHubUsers).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);

    expect(mockSearchGitHubUsers).toHaveBeenCalledWith(
      "react",
      expect.any(AbortSignal),
    );
  });
  it("stores users after a successful search", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.users).toEqual(mockUsers);
    expect(result.current.searchState).toEqual({
      status: "success",
    });
  });
  it("sets an empty state when no users are found", async () => {
    mockSearchGitHubUsers.mockResolvedValue([]);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("unknown-user");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "empty",
    });
  });
  it.each([
    { kind: "network" },
    { kind: "rate-limit", retryAt: 1800000000000 },
    { kind: "http", status: 500 },
    { kind: "invalid-response" },
  ])("handles a $kind error", async (error) => {
    mockSearchGitHubUsers.mockRejectedValue(error);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "error",
      error,
    });
  });
  it("handles an unexpected error safely", async () => {
    mockSearchGitHubUsers.mockRejectedValue(new Error("Unexpected error"));

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "error",
      error: { kind: "unexpected" },
    });
  });

  it("sets a loading state while the request is pending", async () => {
    const request = createDeferred<GitHubUser[]>();

    mockSearchGitHubUsers.mockReturnValue(request.promise);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.searchState).toEqual({
      status: "loading",
    });

    await act(async () => {
      request.resolve(mockUsers);
    });

    expect(result.current.searchState).toEqual({
      status: "success",
    });

    expect(result.current.users).toEqual(mockUsers);
  });
  it("aborts the previous request immediately when the query changes", async () => {
    const request = createDeferred<GitHubUser[]>();

    mockSearchGitHubUsers.mockReturnValueOnce(request.promise);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const signal = mockSearchGitHubUsers.mock.calls[0][1];

    expect(signal?.aborted).toBe(false);

    act(() => {
      result.current.handleQueryChange("angular");
    });

    expect(signal?.aborted).toBe(true);

    expect(result.current.searchState).toEqual({
      status: "debouncing",
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);

    await act(async () => {
      request.resolve(mockUsers);
    });

    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "debouncing",
    });
  });
  it("ignores an older response that arrives after the latest response", async () => {
    const firstRequest = createDeferred<GitHubUser[]>();
    const secondRequest = createDeferred<GitHubUser[]>();

    const angularUsers: GitHubUser[] = [
      {
        id: 3,
        login: "angular-developer",
        avatar_url: "https://avatars.githubusercontent.com/u/3",
        html_url: "https://github.com/angular-developer",
      },
    ];

    mockSearchGitHubUsers
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(secondRequest.promise);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.handleQueryChange("angular");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    await act(async () => {
      secondRequest.resolve(angularUsers);
    });

    expect(result.current.users).toEqual(angularUsers);

    await act(async () => {
      firstRequest.resolve(mockUsers);
    });

    expect(result.current.query).toBe("angular");
    expect(result.current.users).toEqual(angularUsers);
    expect(result.current.searchState).toEqual({
      status: "success",
    });
  });
  it("ignores errors from an obsolete request", async () => {
    const request = createDeferred<GitHubUser[]>();

    mockSearchGitHubUsers.mockReturnValueOnce(request.promise);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.handleQueryChange("angular");
    });

    await act(async () => {
      request.reject({ kind: "network" });
    });

    expect(result.current.query).toBe("angular");
    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "debouncing",
    });
  });
  it("handles back-and-forth searches without restoring stale results", async () => {
    const firstRequest = createDeferred<GitHubUser[]>();
    const secondRequest = createDeferred<GitHubUser[]>();
    const thirdRequest = createDeferred<GitHubUser[]>();

    const latestUsers = [mockUsers[1]];

    mockSearchGitHubUsers
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(secondRequest.promise)
      .mockReturnValueOnce(thirdRequest.promise);

    const { result } = renderHook(() => useUserSearch());

    for (const query of ["react", "angular", "react"]) {
      act(() => {
        result.current.handleQueryChange(query);
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
    }

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(3);

    await act(async () => {
      thirdRequest.resolve(latestUsers);
    });

    await act(async () => {
      secondRequest.resolve([]);
      firstRequest.resolve(mockUsers);
    });

    expect(result.current.query).toBe("react");
    expect(result.current.users).toEqual(latestUsers);
    expect(result.current.searchState).toEqual({
      status: "success",
    });
  });
  it("resets the search when the input is cleared during a request", async () => {
    const request = createDeferred<GitHubUser[]>();

    mockSearchGitHubUsers.mockReturnValueOnce(request.promise);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const signal = mockSearchGitHubUsers.mock.calls[0][1];

    act(() => {
      result.current.handleQueryChange("");
    });

    expect(signal?.aborted).toBe(true);

    await act(async () => {
      request.resolve(mockUsers);
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.query).toBe("");
    expect(result.current.users).toEqual([]);
    expect(result.current.searchState).toEqual({
      status: "idle",
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);
  });
  it("clears the pending debounce timer on unmount", async () => {
    const { result, unmount } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(mockSearchGitHubUsers).not.toHaveBeenCalled();
  });
  it("aborts an active request on unmount", async () => {
    const request = createDeferred<GitHubUser[]>();

    mockSearchGitHubUsers.mockReturnValueOnce(request.promise);

    const { result, unmount } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const signal = mockSearchGitHubUsers.mock.calls[0][1];

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);

    await act(async () => {
      request.resolve(mockUsers);
    });
  });
});
