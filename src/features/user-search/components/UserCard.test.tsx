import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserCard } from "./UserCard";
import type { GitHubUser } from "../model/types";

const user: GitHubUser = {
  id: 123456,
  login: "react-developer",
  avatar_url: "https://avatars.githubusercontent.com/u/123456",
  html_url: "https://github.com/react-developer",
};

describe("UserCard", () => {
  it("displays the user ID and login", () => {
    render(
      <UserCard user={user} isSelected={false} onToggleSelection={vi.fn()} />,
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
      <UserCard user={user} isSelected={false} onToggleSelection={vi.fn()} />,
    );

    const avatar = screen.getByRole("img", {
      name: "react-developer's avatar",
    });

    expect(avatar).toHaveAttribute("src", user.avatar_url);
    expect(avatar).toHaveAttribute("loading", "lazy");
  });

  it("renders a secure link to the GitHub profile", () => {
    render(
      <UserCard user={user} isSelected={false} onToggleSelection={vi.fn()} />,
    );

    const link = screen.getByRole("link", {
      name: /view react-developer's github profile/i,
    });

    expect(link).toHaveAttribute("href", user.html_url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders an unchecked checkbox when the card is not selected", () => {
    render(
      <UserCard user={user} isSelected={false} onToggleSelection={vi.fn()} />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeChecked();
  });

  it("renders a checked checkbox when the card is selected", () => {
    render(
      <UserCard user={user} isSelected={true} onToggleSelection={vi.fn()} />,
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
        user={user}
        isSelected={false}
        onToggleSelection={onToggleSelection}
      />,
    );

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    );

    expect(onToggleSelection).toHaveBeenCalledTimes(1);
  });
});
