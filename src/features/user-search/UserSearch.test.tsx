import {
  act,
  cleanup,
  render,
  screen,
  fireEvent,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import UserSearch from "./UserSearch";
import { searchGitHubUsers } from "./api/githubApi";

vi.mock("./api/githubApi", () => ({
  searchGitHubUsers: vi.fn(),
}));

const mockSearchGitHubUsers = vi.mocked(searchGitHubUsers);

describe("UserSearch", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    mockSearchGitHubUsers.mockReset();
  });

  it("renders the application heading", () => {
    render(<UserSearch />);

    expect(
      screen.getByRole("heading", {
        name: "GitHub User Search",
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it("automatically searches when the user enters a query", async () => {
    vi.useFakeTimers();

    mockSearchGitHubUsers.mockResolvedValue([
      {
        id: 1,
        login: "react-developer",
        avatar_url: "https://avatars.githubusercontent.com/u/1",
        html_url: "https://github.com/react-developer",
      },
    ]);

    render(<UserSearch />);

    const input = screen.getByRole("searchbox", {
      name: "Search GitHub users",
    });

    fireEvent.change(input, {
      target: { value: "react" },
    });

    expect(input).toHaveValue("react");
    expect(mockSearchGitHubUsers).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);

    expect(mockSearchGitHubUsers).toHaveBeenCalledWith(
      "react",
      expect.any(AbortSignal),
    );

    expect(
      screen.getByRole("list", {
        name: "GitHub search results",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("listitem")).toHaveLength(1);

    expect(
      screen.getByRole("heading", {
        name: "react-developer",
        level: 2,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: /view react-developer's github profile/i,
      }),
    ).toHaveAttribute("href", "https://github.com/react-developer");
  });
  //   Complete selection workflow
  it("keeps card selection and the toolbar synchronized", async () => {
    vi.useFakeTimers();

    mockSearchGitHubUsers.mockResolvedValue([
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
    ]);

    render(<UserSearch />);

    const input = screen.getByRole("searchbox", {
      name: "Search GitHub users",
    });

    fireEvent.change(input, {
      target: { value: "react" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const firstCard = screen.getByRole("checkbox", {
      name: "Select react-developer",
    });

    const secondCard = screen.getByRole("checkbox", {
      name: "Select react-expert",
    });

    const selectAll = screen.getByRole("checkbox", {
      name: "Select all cards",
    });

    // Initial selection.
    expect(firstCard).not.toBeChecked();
    expect(secondCard).not.toBeChecked();
    expect(selectAll).not.toBeChecked();
    expect(selectAll).not.toBePartiallyChecked();
    expect(screen.getByText("0 elements selected")).toBeInTheDocument();

    // Individual selection.
    fireEvent.click(firstCard);

    expect(firstCard).toBeChecked();
    expect(secondCard).not.toBeChecked();
    expect(selectAll).toBePartiallyChecked();
    expect(screen.getByText("1 element selected")).toBeInTheDocument();

    // Select all.
    fireEvent.click(selectAll);

    expect(firstCard).toBeChecked();
    expect(secondCard).toBeChecked();
    expect(selectAll).toBeChecked();
    expect(selectAll).not.toBePartiallyChecked();
    expect(screen.getByText("2 elements selected")).toBeInTheDocument();

    // Deselect all.
    fireEvent.click(selectAll);

    expect(firstCard).not.toBeChecked();
    expect(secondCard).not.toBeChecked();
    expect(selectAll).not.toBeChecked();
    expect(selectAll).not.toBePartiallyChecked();
    expect(screen.getByText("0 elements selected")).toBeInTheDocument();
  });
  //   Reset selection on search change
  it("resets the selection and toolbar when the search changes", async () => {
    vi.useFakeTimers();

    mockSearchGitHubUsers
      .mockResolvedValueOnce([
        {
          id: 1,
          login: "react-developer",
          avatar_url: "https://avatars.githubusercontent.com/u/1",
          html_url: "https://github.com/react-developer",
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 2,
          login: "angular-developer",
          avatar_url: "https://avatars.githubusercontent.com/u/2",
          html_url: "https://github.com/angular-developer",
        },
      ]);

    render(<UserSearch />);

    const input = screen.getByRole("searchbox", {
      name: "Search GitHub users",
    });

    fireEvent.change(input, {
      target: { value: "react" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const selectAll = screen.getByRole("checkbox", {
      name: "Select all cards",
    });

    fireEvent.click(selectAll);

    expect(selectAll).toBeChecked();
    expect(screen.getByText("1 element selected")).toBeInTheDocument();

    // Change the search.
    fireEvent.change(input, {
      target: { value: "angular" },
    });

    expect(selectAll).not.toBeChecked();
    expect(selectAll).toBeDisabled();
    expect(screen.getByText("0 elements selected")).toBeInTheDocument();

    expect(
      screen.queryByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeInTheDocument();

    // Wait for the new search results.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(
      screen.getByRole("checkbox", {
        name: "Select angular-developer",
      }),
    ).not.toBeChecked();

    expect(selectAll).toBeEnabled();
    expect(selectAll).not.toBeChecked();
    expect(screen.getByText("0 elements selected")).toBeInTheDocument();
  });
});
