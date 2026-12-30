import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchToolbar } from "./SearchToolbar";

describe("SearchToolbar", () => {
  it("displays the number of selected cards", () => {
    render(
      <SearchToolbar
        selectedCount={3}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(screen.getByText("3 elements selected")).toBeInTheDocument();
  });

  it("disables the select-all checkbox when there are no cards", () => {
    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={false}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select all cards",
      }),
    ).toBeDisabled();
  });

  it("renders an unchecked checkbox when no cards are selected", () => {
    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "Select all cards",
    });

    expect(checkbox).not.toBeChecked();
    expect(checkbox).not.toBePartiallyChecked();
    expect(checkbox).toBeEnabled();
  });

  it("renders a checked checkbox when all cards are selected", () => {
    render(
      <SearchToolbar
        selectedCount={5}
        isAllSelected={true}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "Select all cards",
    });

    expect(checkbox).toBeChecked();
    expect(checkbox).not.toBePartiallyChecked();
  });

  it("renders an indeterminate checkbox when some cards are selected", () => {
    render(
      <SearchToolbar
        selectedCount={2}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("checkbox", {
        name: "Select all cards",
      }),
    ).toBePartiallyChecked();
  });

  it("notifies the parent when the select-all checkbox is clicked", () => {
    const onToggleSelectAll = vi.fn();

    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={onToggleSelectAll}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select all cards",
      }),
    );

    expect(onToggleSelectAll).toHaveBeenCalledTimes(1);
  });

  it("updates the checkbox and counter when selection changes", () => {
    const onToggleSelectAll = vi.fn();

    const { rerender } = render(
      <SearchToolbar
        selectedCount={2}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={onToggleSelectAll}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "Select all cards",
    });

    expect(checkbox).toBePartiallyChecked();

    rerender(
      <SearchToolbar
        selectedCount={5}
        isAllSelected={true}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={onToggleSelectAll}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(checkbox).toBeChecked();
    expect(checkbox).not.toBePartiallyChecked();

    expect(screen.getByText("5 elements selected")).toBeInTheDocument();
  });
  it("disables both actions when no cards are selected", () => {
    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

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
  });

  it("enables both actions when cards are selected", () => {
    render(
      <SearchToolbar
        selectedCount={1}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    ).toBeEnabled();

    expect(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    ).toBeEnabled();
  });

  it("calls onDuplicate when the duplicate button is clicked", () => {
    const onDuplicate = vi.fn();

    render(
      <SearchToolbar
        selectedCount={1}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={onDuplicate}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Duplicate selected cards",
      }),
    );

    expect(onDuplicate).toHaveBeenCalledTimes(1);
  });

  it("calls onDelete when the delete button is clicked", () => {
    const onDelete = vi.fn();

    render(
      <SearchToolbar
        selectedCount={1}
        isAllSelected={false}
        isPartiallySelected={true}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={onDelete}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete selected cards",
      }),
    );

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
  it("displays the edit mode checkbox as checked", () => {
    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(screen.getByRole("checkbox", { name: "Edit mode" })).toBeChecked();
  });

  it("calls onToggleEditMode when the edit mode checkbox is clicked", () => {
    const onToggleEditMode = vi.fn();

    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={true}
        onToggleEditMode={onToggleEditMode}
      />,
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Edit mode" }));

    expect(onToggleEditMode).toHaveBeenCalledTimes(1);
  });

  it("hides editing controls when edit mode is disabled", () => {
    render(
      <SearchToolbar
        selectedCount={0}
        isAllSelected={false}
        isPartiallySelected={false}
        hasCards={true}
        onToggleSelectAll={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        isEditMode={false}
        onToggleEditMode={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("checkbox", { name: "Edit mode" }),
    ).not.toBeChecked();

    expect(
      screen.queryByRole("checkbox", { name: "Select all cards" }),
    ).not.toBeInTheDocument();

    expect(screen.queryByText("0 elements selected")).not.toBeInTheDocument();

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
  });

  it("restores editing controls when edit mode is enabled again", () => {
    const props = {
      selectedCount: 0,
      isAllSelected: false,
      isPartiallySelected: false,
      hasCards: true,
      onToggleSelectAll: vi.fn(),
      onDuplicate: vi.fn(),
      onDelete: vi.fn(),
      onToggleEditMode: vi.fn(),
    };

    const { rerender } = render(
      <SearchToolbar {...props} isEditMode={false} />,
    );

    expect(
      screen.queryByRole("checkbox", { name: "Select all cards" }),
    ).not.toBeInTheDocument();

    rerender(<SearchToolbar {...props} isEditMode={true} />);

    expect(screen.getByRole("checkbox", { name: "Edit mode" })).toBeChecked();

    expect(
      screen.getByRole("checkbox", { name: "Select all cards" }),
    ).toBeEnabled();

    expect(screen.getByText("0 elements selected")).toBeInTheDocument();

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
  });
});
