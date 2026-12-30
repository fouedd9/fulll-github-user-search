import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchInput } from "./SearchInput";

describe("SearchInput", () => {
  it("renders an accessible search input", () => {
    render(<SearchInput value="" onChange={vi.fn()} />);

    expect(
      screen.getByRole("searchbox", {
        name: "Search GitHub users",
      }),
    ).toBeInTheDocument();
  });

  it("displays the provided value", () => {
    render(<SearchInput value="react" onChange={vi.fn()} />);

    expect(screen.getByRole("searchbox")).toHaveValue("react");
  });

  it("notifies the parent when the input changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SearchInput value="" onChange={onChange} />);

    await user.type(screen.getByRole("searchbox"), "r");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("r");
  });
});
