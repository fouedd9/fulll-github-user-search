import { useEffect, useRef, useState, useCallback } from "react";
import { searchGitHubUsers } from "../api/githubApi";
import type {
  UserCardInstance,
  SearchState,
  SearchError,
} from "../model/types";
import {
  duplicateSelectedCards,
  deleteSelectedCards,
} from "../model/cardOperations";

const SEARCH_DEBOUNCE_MS = 300;

function isSearchError(error: unknown): error is SearchError {
  if (typeof error !== "object" || error === null || !("kind" in error)) {
    return false;
  }

  switch (error.kind) {
    case "network":
    case "invalid-response":
    case "unexpected":
      return true;

    case "http":
      return "status" in error && typeof error.status === "number";

    case "rate-limit":
      return (
        !("retryAt" in error) ||
        error.retryAt === undefined ||
        typeof error.retryAt === "number"
      );

    default:
      return false;
  }
}

export function useUserSearch() {
  const [query, setQuery] = useState("");
  const [cards, setCards] = useState<UserCardInstance[]>([]);
  const [searchState, setSearchState] = useState<SearchState>({
    status: "idle",
  });
  const [isEditMode, setIsEditMode] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const timeoutRef = useRef<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const selectedCount = selectedIds.size;

  const isAllSelected = cards.length > 0 && selectedCount === cards.length;

  const isPartiallySelected = selectedCount > 0 && selectedCount < cards.length;

  const cancelSearch = useCallback(() => {
    // Invalidate previous searches immediately.
    requestIdRef.current += 1;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  async function executeSearch(query: string, requestId: number) {
    const controller = new AbortController();
    controllerRef.current = controller;

    setSearchState({ status: "loading" });

    try {
      const results = await searchGitHubUsers(query, controller.signal);
      // Ignore stale or cancelled responses.
      if (controller.signal.aborted || requestId !== requestIdRef.current) {
        return;
      }

      const nextCards: UserCardInstance[] = results.map((user) => ({
        instanceId: crypto.randomUUID(),
        user,
      }));

      setCards(nextCards);
      setSearchState({
        status: results.length === 0 ? "empty" : "success",
      });
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) {
        return;
      }

      setSearchState({
        status: "error",
        error: isSearchError(error) ? error : { kind: "unexpected" },
      });
    } finally {
      // Only release the controller owned by this request.
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }

  function handleQueryChange(value: string) {
    cancelSearch();

    setQuery(value);
    setCards([]);
    setSelectedIds(new Set());

    const trimmedQuery = value.trim();

    if (trimmedQuery === "") {
      setSearchState({ status: "idle" });
      return;
    }

    setSearchState({ status: "debouncing" });
    // Capture the identity of this search.
    const requestId = requestIdRef.current;

    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;

      void executeSearch(trimmedQuery, requestId);
    }, SEARCH_DEBOUNCE_MS);
  }

  function toggleSelection(instanceId: string) {
    if (!isEditMode) {
      return;
    }
    setSelectedIds((previous) => {
      const next = new Set(previous);

      if (next.has(instanceId)) {
        next.delete(instanceId);
      } else {
        next.add(instanceId);
      }

      return next;
    });
  }

  function toggleSelectAll() {
    if (!isEditMode) {
      return;
    }
    if (isAllSelected) {
      setSelectedIds(new Set());
      return;
    }

    setSelectedIds(new Set(cards.map((card) => card.instanceId)));
  }

  function handleDuplicate() {
    if (!isEditMode || selectedIds.size === 0) {
      return;
    }

    setCards(duplicateSelectedCards(cards, selectedIds));
  }

  function handleDelete() {
    if (!isEditMode || selectedIds.size === 0) {
      return;
    }

    setCards(deleteSelectedCards(cards, selectedIds));
    setSelectedIds(new Set());
  }

  function toggleEditMode() {
    setIsEditMode(!isEditMode);

    if (isEditMode) {
      setSelectedIds(new Set());
    }
  }

  useEffect(() => {
    return cancelSearch;
  }, [cancelSearch]);

  return {
    query,
    cards,
    searchState,
    selectedIds,
    selectedCount,
    isAllSelected,
    isPartiallySelected,
    handleQueryChange,
    toggleSelection,
    toggleSelectAll,
    handleDuplicate,
    handleDelete,
    toggleEditMode,
    isEditMode,
  };
}
