import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import UserSearch from "./UserSearch";

describe("UserSearch", () => {
  it("renders the application heading", () => {
    render(<UserSearch />);

    expect(
      screen.getByRole("heading", {
        name: "GitHub User Search",
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});
