import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { GitHubUser } from "../model/types";
import { UserCard } from "./UserCard";

const user: GitHubUser = {
  id: 123456,
  login: "react-developer",
  avatar_url: "https://avatars.githubusercontent.com/u/123456",
  html_url: "https://github.com/react-developer",
};

describe("UserCard", () => {
  it("displays the user's ID and login", () => {
    render(<UserCard user={user} />);

    expect(screen.getByText("123456")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: user.login,
        level: 2,
      }),
    ).toBeInTheDocument();
  });

  it("renders an accessible user avatar", () => {
    render(<UserCard user={user} />);

    const avatar = screen.getByRole("img", {
      name: `${user.login}'s avatar`,
    });

    expect(avatar).toHaveAttribute("src", user.avatar_url);
    expect(avatar).toHaveAttribute("loading", "lazy");
  });

  it("provides a secure link to the GitHub profile", () => {
    render(<UserCard user={user} />);

    const link = screen.getByRole("link", {
      name: /view react-developer's github profile/i,
    });

    expect(link).toHaveAttribute("href", user.html_url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
