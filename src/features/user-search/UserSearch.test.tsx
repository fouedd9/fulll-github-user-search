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
});
