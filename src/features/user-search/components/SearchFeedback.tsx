import type { SearchState } from "../model/types";

type SearchFeedbackProps = {
  searchState: SearchState;
  hasCards: boolean;
};

export function SearchFeedback({ searchState, hasCards }: SearchFeedbackProps) {
  switch (searchState.status) {
    case "idle":
    case "debouncing":
      return null;
    case "success":
      return hasCards ? null : (
        <p className="search-feedback" role="status">
          All cards have been deleted.
        </p>
      );

    case "loading":
      return (
        <p className="search-feedback" role="status">
          Searching GitHub users...
        </p>
      );

    case "empty":
      return (
        <p className="search-feedback" role="status">
          No users found.
        </p>
      );

    case "error": {
      const { error } = searchState;

      if (error.kind === "rate-limit") {
        return (
          <p className="search-feedback search-feedback-error" role="alert">
            GitHub API rate limit reached. Please try again later.
            {error.retryAt !== undefined && (
              <>
                {" "}
                Try again after {new Date(error.retryAt).toLocaleTimeString()}.
              </>
            )}
          </p>
        );
      }

      return (
        <p className="search-feedback search-feedback-error" role="alert">
          {error.kind === "network"
            ? "Unable to connect. Please check your internet connection."
            : "Something went wrong. Please try again."}
        </p>
      );
    }
  }
}
