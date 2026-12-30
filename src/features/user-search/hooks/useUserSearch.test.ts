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
    expect(result.current.cards).toEqual([]);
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
      expect(result.current.cards).toEqual([]);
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

    expect(result.current.cards.map((card) => card.user)).toEqual(mockUsers);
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

    expect(result.current.cards).toEqual([]);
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

    expect(result.current.cards).toEqual([]);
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

    expect(result.current.cards).toEqual([]);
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

    expect(result.current.cards.map((card) => card.user)).toEqual(mockUsers);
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

    expect(result.current.cards).toEqual([]);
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

    expect(result.current.cards.map((card) => card.user)).toEqual(angularUsers);

    await act(async () => {
      firstRequest.resolve(mockUsers);
    });

    expect(result.current.query).toBe("angular");
    expect(result.current.cards.map((card) => card.user)).toEqual(angularUsers);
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
    expect(result.current.cards).toEqual([]);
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
    expect(result.current.cards.map((card) => card.user)).toEqual(latestUsers);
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
    expect(result.current.cards).toEqual([]);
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
  it("assigns a unique instance ID to each card", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const instanceIds = result.current.cards.map((card) => card.instanceId);

    expect(instanceIds).toHaveLength(mockUsers.length);

    instanceIds.forEach((instanceId) => {
      expect(typeof instanceId).toBe("string");
      expect(instanceId).not.toBe("");
    });

    expect(new Set(instanceIds).size).toBe(instanceIds.length);
  });
  it("preserves card instance IDs across re-renders", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result, rerender } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const initialIds = result.current.cards.map((card) => card.instanceId);

    expect(initialIds).toHaveLength(mockUsers.length);

    rerender();

    expect(result.current.cards.map((card) => card.instanceId)).toEqual(
      initialIds,
    );
  });
  // Initial selection
  it("initializes with no selected cards", () => {
    const { result } = renderHook(() => useUserSearch());

    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Individual selection
  it("selects an individual card by its instance ID", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const instanceId = result.current.cards[0].instanceId;

    act(() => {
      result.current.toggleSelection(instanceId);
    });

    expect(result.current.selectedIds).toEqual(new Set([instanceId]));
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(true);
  });
  //   Individual deselection
  it("deselects an already selected card", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const instanceId = result.current.cards[0].instanceId;

    act(() => {
      result.current.toggleSelection(instanceId);
    });

    expect(result.current.selectedCount).toBe(1);

    act(() => {
      result.current.toggleSelection(instanceId);
    });

    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Select all
  it("selects all displayed cards", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    const expectedIds = new Set(
      result.current.cards.map((card) => card.instanceId),
    );

    expect(result.current.selectedIds).toEqual(expectedIds);
    expect(result.current.selectedCount).toBe(mockUsers.length);
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Partial to full selection
  it("selects all cards when the current selection is partial", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelection(result.current.cards[0].instanceId);
    });

    expect(result.current.isPartiallySelected).toBe(true);

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedIds).toEqual(
      new Set(result.current.cards.map((card) => card.instanceId)),
    );
    expect(result.current.selectedCount).toBe(mockUsers.length);
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Deselect all
  it("deselects all cards when all cards are selected", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.isAllSelected).toBe(true);

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Empty results
  it("keeps the selection empty when there are no cards", () => {
    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Reset selection on search change
  it("immediately resets the selection when the search changes", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedCount).toBe(mockUsers.length);

    act(() => {
      result.current.handleQueryChange("angular");
    });

    expect(result.current.cards).toEqual([]);
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
    expect(result.current.searchState.status).toBe("debouncing");
  });

  //   Duplication et conservation de la sélection
  it("duplicates selected cards while preserving the original selection", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const original = result.current.cards[0];

    act(() => {
      result.current.toggleSelection(original.instanceId);
    });

    act(() => {
      result.current.handleDuplicate();
    });

    expect(result.current.cards).toHaveLength(3);

    const duplicate = result.current.cards[1];

    expect(duplicate.user).toEqual(original.user);
    expect(duplicate.instanceId).not.toBe(original.instanceId);

    expect(result.current.selectedCount).toBe(1);
    expect(result.current.selectedIds.has(original.instanceId)).toBe(true);
    expect(result.current.selectedIds.has(duplicate.instanceId)).toBe(false);
  });
  // Suppression et réinitialisation de la sélection
  it("deletes selected cards and clears the selection", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const [firstCard, secondCard] = result.current.cards;

    act(() => {
      result.current.toggleSelection(firstCard.instanceId);
    });

    act(() => {
      result.current.handleDelete();
    });

    expect(result.current.cards).toEqual([secondCard]);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
  });
  //   Suppression de toutes les cartes
  it("preserves the successful search state when all cards are deleted", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    act(() => {
      result.current.handleDelete();
    });

    expect(result.current.cards).toEqual([]);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);
    expect(result.current.searchState).toEqual({
      status: "success",
    });
  });
  //   Aucune action sans sélection
  it("does not modify cards when actions are called without selection", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const originalCards = result.current.cards;

    act(() => {
      result.current.handleDuplicate();
      result.current.handleDelete();
    });

    expect(result.current.cards).toBe(originalCards);
    expect(result.current.selectedCount).toBe(0);
  });
  //   Réinitialisation des modifications lors d'une nouvelle recherche
  it("resets local card modifications when the search changes", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    act(() => {
      result.current.handleDuplicate();
    });

    expect(result.current.cards).toHaveLength(4);

    act(() => {
      result.current.handleDelete();
    });

    expect(result.current.cards).toHaveLength(2);

    const modifiedInstanceIds = result.current.cards.map(
      (card) => card.instanceId,
    );

    act(() => {
      result.current.handleQueryChange("typescript");
    });

    expect(result.current.cards).toEqual([]);
    expect(result.current.selectedCount).toBe(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.cards.map((card) => card.user)).toEqual(mockUsers);

    expect(
      result.current.cards.every(
        (card) => !modifiedInstanceIds.includes(card.instanceId),
      ),
    ).toBe(true);

    expect(result.current.selectedCount).toBe(0);
  });
  //   Recalcul du Select All après duplication
  it("updates the select-all state after duplicating all selected cards", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.isAllSelected).toBe(true);

    act(() => {
      result.current.handleDuplicate();
    });

    expect(result.current.cards).toHaveLength(4);
    expect(result.current.selectedCount).toBe(2);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(true);
  });
  it("enables edit mode by default", () => {
    const { result } = renderHook(() => useUserSearch());

    expect(result.current.isEditMode).toBe(true);
  });

  it("toggles edit mode on and off", () => {
    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.isEditMode).toBe(false);

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.isEditMode).toBe(true);
  });

  it("clears selection when leaving edit mode", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedCount).toBe(mockUsers.length);

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.isEditMode).toBe(false);
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isPartiallySelected).toBe(false);

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.selectedCount).toBe(0);
  });

  it("preserves modified cards when toggling edit mode", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.toggleSelection(result.current.cards[0].instanceId);
    });

    act(() => {
      result.current.handleDuplicate();
    });

    expect(result.current.cards).toHaveLength(mockUsers.length + 1);

    act(() => {
      result.current.handleDelete();
    });

    const modifiedCards = result.current.cards;

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.cards).toBe(modifiedCards);

    act(() => {
      result.current.toggleEditMode();
    });

    expect(result.current.cards).toBe(modifiedCards);
  });

  it("preserves edit mode preference when the search changes", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.toggleEditMode();
    });

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.isEditMode).toBe(false);
    expect(result.current.cards).toHaveLength(mockUsers.length);
    expect(result.current.selectedCount).toBe(0);

    act(() => {
      result.current.handleQueryChange("angular");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.isEditMode).toBe(false);
    expect(result.current.searchState.status).toBe("success");
    expect(result.current.cards).toHaveLength(mockUsers.length);
  });

  it("prevents editing actions when edit mode is disabled", async () => {
    mockSearchGitHubUsers.mockResolvedValue(mockUsers);

    const { result } = renderHook(() => useUserSearch());

    act(() => {
      result.current.handleQueryChange("react");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const initialCards = result.current.cards;

    act(() => {
      result.current.toggleEditMode();
    });

    act(() => {
      result.current.toggleSelection(initialCards[0].instanceId);
    });

    expect(result.current.selectedCount).toBe(0);

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedCount).toBe(0);

    act(() => {
      result.current.handleDuplicate();
      result.current.handleDelete();
    });

    expect(result.current.cards).toBe(initialCards);
    expect(result.current.selectedCount).toBe(0);
  });
});
