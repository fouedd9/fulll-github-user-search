import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserList } from "./UserList";
import type { UserCardInstance } from "../model/types";

const cards: UserCardInstance[] = [
  {
    instanceId: "card-1",
    user: {
      id: 1,
      login: "react-developer",
      avatar_url: "https://avatars.githubusercontent.com/u/1",
      html_url: "https://github.com/react-developer",
    },
  },
  {
    instanceId: "card-2",
    user: {
      id: 2,
      login: "typescript-developer",
      avatar_url: "https://avatars.githubusercontent.com/u/2",
      html_url: "https://github.com/typescript-developer",
    },
  },
];

describe("UserList", () => {
  it("renders a card for each user in the correct order", () => {
    render(
      <UserList
        cards={cards}
        selectedIds={new Set()}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    const items = screen.getAllByRole("listitem");

    expect(items).toHaveLength(2);

    expect(
      within(items[0]).getByRole("heading", {
        name: "react-developer",
      }),
    ).toBeInTheDocument();

    expect(
      within(items[1]).getByRole("heading", {
        name: "typescript-developer",
      }),
    ).toBeInTheDocument();
  });

  it("renders no cards when the list is empty", () => {
    render(
      <UserList
        cards={[]}
        selectedIds={new Set()}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("only checks cards whose instance IDs are selected", () => {
    render(
      <UserList
        cards={cards}
        selectedIds={new Set(["card-2"])}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select react-developer",
      }),
    ).not.toBeChecked();

    expect(
      screen.getByRole("checkbox", {
        name: "Select typescript-developer",
      }),
    ).toBeChecked();
  });

  it("notifies the parent with the correct card instance ID", () => {
    const onToggleSelection = vi.fn();

    render(
      <UserList
        cards={cards}
        selectedIds={new Set()}
        onToggleSelection={onToggleSelection}
        isEditMode={true}
      />,
    );

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select typescript-developer",
      }),
    );

    expect(onToggleSelection).toHaveBeenCalledTimes(1);

    expect(onToggleSelection).toHaveBeenCalledWith("card-2");
  });
  it("hides all card checkboxes when edit mode is disabled", () => {
    const { rerender } = render(
      <UserList
        cards={cards}
        selectedIds={new Set<string>()}
        onToggleSelection={vi.fn()}
        isEditMode={false}
      />,
    );

    expect(screen.getAllByRole("article")).toHaveLength(cards.length);

    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);

    rerender(
      <UserList
        cards={cards}
        selectedIds={new Set<string>()}
        onToggleSelection={vi.fn()}
        isEditMode={true}
      />,
    );

    expect(screen.getAllByRole("checkbox")).toHaveLength(cards.length);
  });
});
