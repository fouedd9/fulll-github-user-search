import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SearchState } from "../model/types";
import { SearchFeedback } from "./SearchFeedback";

describe("SearchFeedback", () => {
  it.each(["idle", "debouncing", "success"] as const)(
    "renders no feedback when the status is %s",
    (status) => {
      const { container } = render(
        <SearchFeedback
          searchState={{ status }}
          hasCards={status === "success"}
        />,
      );

      expect(container).toBeEmptyDOMElement();
    },
  );

  it("displays a loading message", () => {
    render(
      <SearchFeedback searchState={{ status: "loading" }} hasCards={false} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Searching GitHub users...",
    );
  });

  it("displays a message when no users are found", () => {
    render(
      <SearchFeedback searchState={{ status: "empty" }} hasCards={false} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No users found.");
  });

  it("displays a rate-limit error", () => {
    render(
      <SearchFeedback
        searchState={{
          status: "error",
          error: { kind: "rate-limit" },
        }}
        hasCards={false}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "GitHub API rate limit reached.",
    );
  });

  it("displays the retry time when available", () => {
    const retryAt = new Date(2026, 11, 30, 16, 0).getTime();

    render(
      <SearchFeedback
        searchState={{
          status: "error",
          error: { kind: "rate-limit", retryAt },
        }}
        hasCards={false}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      `Try again after ${new Date(retryAt).toLocaleTimeString()}.`,
    );
  });

  it("displays a network error", () => {
    render(
      <SearchFeedback
        searchState={{
          status: "error",
          error: { kind: "network" },
        }}
        hasCards={false}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to connect. Please check your internet connection.",
    );
  });

  const otherErrors: SearchState[] = [
    { status: "error", error: { kind: "http", status: 500 } },
    { status: "error", error: { kind: "invalid-response" } },
    { status: "error", error: { kind: "unexpected" } },
  ];

  it.each(otherErrors)(
    "displays a generic error for $error.kind",
    (searchState) => {
      render(<SearchFeedback searchState={searchState} hasCards={false} />);

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Something went wrong. Please try again.",
      );
    },
  );
  it("displays feedback when all cards have been deleted", () => {
    render(
      <SearchFeedback searchState={{ status: "success" }} hasCards={false} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "All cards have been deleted.",
    );
  });

  it("clears deletion feedback when a new search starts", () => {
    const { rerender } = render(
      <SearchFeedback searchState={{ status: "success" }} hasCards={false} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "All cards have been deleted.",
    );

    rerender(
      <SearchFeedback
        searchState={{ status: "debouncing" }}
        hasCards={false}
      />,
    );

    expect(
      screen.queryByText("All cards have been deleted."),
    ).not.toBeInTheDocument();
  });
});
