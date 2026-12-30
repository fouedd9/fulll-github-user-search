import { useEffect, useRef, useState, useCallback } from "react";
import { searchGitHubUsers } from "../api/githubApi";
import type { GitHubUser, SearchState, SearchError } from "../model/types";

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
  const [users, setUsers] = useState<GitHubUser[]>([]);
  const [searchState, setSearchState] = useState<SearchState>({
    status: "idle",
  });

  const timeoutRef = useRef<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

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

      setUsers(results);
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
    setUsers([]);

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

  useEffect(() => {
    return cancelSearch;
  }, [cancelSearch]);

  return {
    query,
    users,
    searchState,
    handleQueryChange,
  };
}
