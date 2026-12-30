import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserCard } from "./UserCard";
import type { GitHubUser } from "../model/types";

const mockUser: GitHubUser = {
  id: 123456,
  login: "react-developer",
  avatar_url: "https://avatars.githubusercontent.com/u/123456",
  html_url: "https://github.com/react-developer",
};

describe("UserCard", () => {
  it("displays the user ID and login", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(screen.getByText("123456")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "react-developer",
        level: 2,
      }),
    ).toBeInTheDocument();
  });

  it("renders the user avatar with accessible text", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    const avatar = screen.getByRole("img", {
      name: "react-developer's avatar",
    });

    expect(avatar).toHaveAttribute("src", mockUser.avatar_url);
    expect(avatar).toHaveAttribute("loading", "lazy");
  });

  it("renders a secure link to the GitHub profile", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    const link = screen.getByRole("link", {
      name: /view react-developer's github profile/i,
    });

    expect(link).toHaveAttribute("href", mockUser.html_url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders an unchecked checkbox when the card is not selected", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeChecked();
  });

  it("renders a checked checkbox when the card is selected", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={true}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).toBeChecked();
  });

  it("notifies the parent when the checkbox is clicked", () => {
    const onToggleSelection = vi.fn();

    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={onToggleSelection}
        isEditMode={true}
      />,
    );

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    expect(onToggleSelection).toHaveBeenCalledTimes(1);
  });
  it("hides the selection checkbox when edit mode is disabled", () => {
    render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={vi.fn()}
        isEditMode={false}
      />,
    );

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: mockUser.login }),
    ).toBeInTheDocument();

    expect(screen.getByText(String(mockUser.id))).toBeInTheDocument();

    expect(
      screen.getByRole("img", {
        name: `${mockUser.login}'s avatar`,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: `View ${mockUser.login}'s GitHub profile (opens in a new tab)`,
      }),
    ).toHaveAttribute("href", mockUser.html_url);
  });

  it("restores the selection checkbox when edit mode is enabled again", () => {
    const onToggleSelection = vi.fn();

    const { rerender } = render(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={onToggleSelection}
        isEditMode={false}
      />,
    );

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    rerender(
      <UserCard
        user={mockUser}
        isSelected={false}
        onToggleSelection={onToggleSelection}
        isEditMode={true}
      />,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: `Select ${mockUser.login}`,
    });

    expect(checkbox).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);

    expect(onToggleSelection).toHaveBeenCalledTimes(1);
  });
});
