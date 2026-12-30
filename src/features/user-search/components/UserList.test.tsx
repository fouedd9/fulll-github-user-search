import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { GitHubUser } from "../model/types";
import { UserList } from "./UserList";

const users: GitHubUser[] = [
  {
    id: 1,
    login: "react-developer",
    avatar_url: "https://avatars.githubusercontent.com/u/1",
    html_url: "https://github.com/react-developer",
  },
  {
    id: 2,
    login: "typescript-developer",
    avatar_url: "https://avatars.githubusercontent.com/u/2",
    html_url: "https://github.com/typescript-developer",
  },
];

describe("UserList", () => {
  it("renders a card for each user in the correct order", () => {
    render(<UserList users={users} />);

    const list = screen.getByRole("list", {
      name: "GitHub search results",
    });

    const items = within(list).getAllByRole("listitem");

    expect(items).toHaveLength(users.length);

    users.forEach((user, index) => {
      expect(
        within(items[index]).getByRole("heading", {
          name: user.login,
          level: 2,
        }),
      ).toBeInTheDocument();
    });
  });

  it("renders no cards when the user list is empty", () => {
    render(<UserList users={[]} />);

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
