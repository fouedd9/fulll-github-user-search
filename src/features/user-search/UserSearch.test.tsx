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
  //   Duplication depuis l'interface
  it("duplicates a selected card and keeps the copy unselected", async () => {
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

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search GitHub users" }),
      { target: { value: "react" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    );

    const checkboxes = screen.getAllByRole("checkbox", {
      name: "Select react-developer",
    });

    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();

    expect(screen.getByText("1 element selected")).toBeInTheDocument();

    expect(
      screen.getByRole("checkbox", { name: "Select all cards" }),
    ).toBePartiallyChecked();

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);
  });
  //   Suppression indépendante d'une copie
  it("deletes a duplicated card independently of its original", async () => {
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

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search GitHub users" }),
      { target: { value: "react" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    );

    const [original, duplicate] = screen.getAllByRole("checkbox", {
      name: "Select react-developer",
    });

    fireEvent.click(original);
    fireEvent.click(duplicate);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    );

    const remainingCard = screen.getByRole("checkbox", {
      name: "Select react-developer",
    });

    expect(remainingCard).toBe(original);
    expect(remainingCard).not.toBeChecked();

    expect(screen.getByText("0 elements selected")).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    ).toBeDisabled();

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);
  });
  //   Suppression totale et nouvelle recherche
  it("displays deletion feedback and resets it on a new search", async () => {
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
          login: "typescript-developer",
          avatar_url: "https://avatars.githubusercontent.com/u/2",
          html_url: "https://github.com/typescript-developer",
        },
      ]);

    render(<UserSearch />);

    const searchInput = screen.getByRole("searchbox", {
      name: "Search GitHub users",
    });

    fireEvent.change(searchInput, {
      target: { value: "react" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select all cards",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "All cards have been deleted.",
    );

    expect(
      screen.queryByRole("list", {
        name: "GitHub search results",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("checkbox", { name: "Select all cards" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    ).toBeDisabled();

    fireEvent.change(searchInput, {
      target: { value: "typescript" },
    });

    expect(
      screen.queryByText("All cards have been deleted."),
    ).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(
      screen.getByRole("checkbox", {
        name: "Select typescript-developer",
      }),
    ).not.toBeChecked();

    expect(screen.getByText("0 elements selected")).toBeInTheDocument();

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(2);
  });
  //   Toggle edit mode and reset selection
  it("hides editing controls and clears selection when leaving edit mode", async () => {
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

    const editMode = screen.getByRole("checkbox", {
      name: "Edit mode",
    });

    expect(editMode).toBeChecked();

    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Search GitHub users",
      }),
      { target: { value: "react" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    expect(screen.getByText("1 element selected")).toBeInTheDocument();

    fireEvent.click(editMode);

    expect(editMode).not.toBeChecked();

    expect(
      screen.queryByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("checkbox", {
        name: "Select all cards",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText(/\d+ elements? selected/),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: "Duplicate selected cards",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: "Delete selected cards",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "react-developer",
      }),
    ).toBeInTheDocument();

    fireEvent.click(editMode);

    expect(editMode).toBeChecked();

    expect(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeChecked();

    expect(screen.getByText("0 elements selected")).toBeInTheDocument();
  });
  //   Preserve local card modifications
  it("preserves duplicated cards when toggling edit mode", async () => {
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

    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Search GitHub users",
      }),
      { target: { value: "react" } },
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    );

    expect(screen.getAllByRole("article")).toHaveLength(2);

    const editMode = screen.getByRole("checkbox", {
      name: "Edit mode",
    });

    fireEvent.click(editMode);

    expect(screen.getAllByRole("article")).toHaveLength(2);

    expect(
      screen.queryAllByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).toHaveLength(0);

    fireEvent.click(editMode);

    expect(screen.getAllByRole("article")).toHaveLength(2);

    const checkboxes = screen.getAllByRole("checkbox", {
      name: "Select react-developer",
    });

    expect(checkboxes).toHaveLength(2);

    checkboxes.forEach((checkbox) => {
      expect(checkbox).not.toBeChecked();
    });

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(1);
  });
  //   Preserve edit mode across searches
  it("preserves disabled edit mode when performing a new search", async () => {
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

    const searchInput = screen.getByRole("searchbox", {
      name: "Search GitHub users",
    });

    fireEvent.change(searchInput, {
      target: { value: "react" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(
      screen.getByRole("heading", {
        name: "react-developer",
      }),
    ).toBeInTheDocument();

    const editMode = screen.getByRole("checkbox", {
      name: "Edit mode",
    });

    fireEvent.click(editMode);

    fireEvent.change(searchInput, {
      target: { value: "angular" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(editMode).not.toBeChecked();

    expect(
      screen.queryByRole("heading", {
        name: "react-developer",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "angular-developer",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("checkbox", {
        name: "Select angular-developer",
      }),
    ).not.toBeInTheDocument();

    expect(screen.getAllByRole("checkbox")).toHaveLength(1);

    expect(mockSearchGitHubUsers).toHaveBeenCalledTimes(2);
  });
});
