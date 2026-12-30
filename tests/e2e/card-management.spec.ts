import { test, expect } from "@playwright/test";
import { angularUsers, reactUsers } from "./fixtures.js";
test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        items: reactUsers,
      },
    });
  });

  await page.goto("/");

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("react");

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);
});
test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    const url = new URL(route.request().url());
    const query = url.searchParams.get("q");

    const users = query === "angular" ? angularUsers : reactUsers;

    await route.fulfill({
      status: 200,
      json: {
        items: users,
      },
    });
  });

  await page.goto("/");

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("react");

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);
});

test("supports individual and bulk card selection", async ({ page }) => {
  const selectAll = page.getByRole("checkbox", {
    name: "Select all cards",
  });

  const firstCardCheckbox = page.getByRole("checkbox", {
    name: "Select react-developer",
  });

  const duplicateButton = page.getByRole("button", {
    name: "Duplicate selected cards",
  });

  const deleteButton = page.getByRole("button", {
    name: "Delete selected cards",
  });

  const cardCheckboxes = page
    .getByRole("list", {
      name: "GitHub search results",
    })
    .getByRole("checkbox");

  // Initial state.
  await expect(selectAll).not.toBeChecked();
  await expect(duplicateButton).toBeDisabled();
  await expect(deleteButton).toBeDisabled();

  // Individual selection.
  await firstCardCheckbox.check();

  await expect(firstCardCheckbox).toBeChecked();
  await expect(page.getByText("1 element selected")).toBeVisible();

  await expect(selectAll).toHaveJSProperty("indeterminate", true);

  await expect(duplicateButton).toBeEnabled();
  await expect(deleteButton).toBeEnabled();

  // Select all cards.
  await selectAll.click();

  await expect(selectAll).toBeChecked();

  await expect(selectAll).toHaveJSProperty("indeterminate", false);

  await expect(page.getByText("3 elements selected")).toBeVisible();

  for (const checkbox of await cardCheckboxes.all()) {
    await expect(checkbox).toBeChecked();
  }

  // Deselect all cards.
  await selectAll.uncheck();

  await expect(selectAll).not.toBeChecked();
  await expect(page.getByText("0 elements selected")).toBeVisible();

  for (const checkbox of await cardCheckboxes.all()) {
    await expect(checkbox).not.toBeChecked();
  }

  await expect(duplicateButton).toBeDisabled();
  await expect(deleteButton).toBeDisabled();
});

test("duplicates selected cards and keeps the copies unselected", async ({
  page,
}) => {
  const requestedQueries: string[] = [];

  page.on("request", (request) => {
    const url = new URL(request.url());

    if (url.hostname === "api.github.com" && url.pathname === "/search/users") {
      requestedQueries.push(url.searchParams.get("q") ?? "");
    }
  });

  const cards = page.getByRole("article");

  await page
    .getByRole("checkbox", {
      name: "Select react-developer",
    })
    .check();

  await page
    .getByRole("button", {
      name: "Duplicate selected cards",
    })
    .click();

  await expect(cards).toHaveCount(4);

  // The duplicate appears immediately after the original.
  await expect(cards.getByRole("heading")).toHaveText([
    "react-developer",
    "react-developer",
    "react-expert",
    "react-engineer",
  ]);

  const duplicatedCheckboxes = page.getByRole("checkbox", {
    name: "Select react-developer",
    exact: true,
  });

  await expect(duplicatedCheckboxes).toHaveCount(2);

  // The original remains selected.
  await expect(duplicatedCheckboxes.nth(0)).toBeChecked();

  // The copy is not selected.
  await expect(duplicatedCheckboxes.nth(1)).not.toBeChecked();

  await expect(page.getByText("1 element selected")).toBeVisible();

  await expect(
    page.getByRole("checkbox", {
      name: "Select all cards",
    }),
  ).toHaveJSProperty("indeterminate", true);

  expect(requestedQueries).toEqual([]);
});
test("deletes a duplicated card independently of its original", async ({
  page,
}) => {
  const cards = page.getByRole("article");

  // Select and duplicate the first card.
  await page
    .getByRole("checkbox", {
      name: "Select react-developer",
    })
    .check();

  await page
    .getByRole("button", {
      name: "Duplicate selected cards",
    })
    .click();

  await expect(cards).toHaveCount(4);

  const duplicatedCheckboxes = page.getByRole("checkbox", {
    name: "Select react-developer",
    exact: true,
  });

  // Deselect the original and select only the copy.
  await duplicatedCheckboxes.nth(0).uncheck();
  await duplicatedCheckboxes.nth(1).check();

  await expect(duplicatedCheckboxes.nth(0)).not.toBeChecked();
  await expect(duplicatedCheckboxes.nth(1)).toBeChecked();

  await expect(page.getByText("1 element selected")).toBeVisible();

  // Delete only the selected copy.
  await page
    .getByRole("button", {
      name: "Delete selected cards",
    })
    .click();

  await expect(cards).toHaveCount(3);

  await expect(cards.getByRole("heading")).toHaveText([
    "react-developer",
    "react-expert",
    "react-engineer",
  ]);

  await expect(duplicatedCheckboxes).toHaveCount(1);
  await expect(duplicatedCheckboxes).not.toBeChecked();

  await expect(page.getByText("0 elements selected")).toBeVisible();

  await expect(
    page.getByRole("checkbox", {
      name: "Select all cards",
    }),
  ).not.toBeChecked();

  await expect(
    page.getByRole("button", {
      name: "Duplicate selected cards",
    }),
  ).toBeDisabled();

  await expect(
    page.getByRole("button", {
      name: "Delete selected cards",
    }),
  ).toBeDisabled();
});
test("resets local card modifications when the search changes", async ({
  page,
}) => {
  const cards = page.getByRole("article");

  const searchInput = page.getByRole("searchbox", {
    name: "Search GitHub users",
  });

  // Duplicate the first user.
  await page
    .getByRole("checkbox", {
      name: "Select react-developer",
    })
    .check();

  await page
    .getByRole("button", {
      name: "Duplicate selected cards",
    })
    .click();

  await expect(cards).toHaveCount(4);

  // Delete the original selected card.
  await page
    .getByRole("button", {
      name: "Delete selected cards",
    })
    .click();

  await expect(cards).toHaveCount(3);

  // Delete another user.
  await page
    .getByRole("checkbox", {
      name: "Select react-expert",
    })
    .check();

  await page
    .getByRole("button", {
      name: "Delete selected cards",
    })
    .click();

  await expect(cards).toHaveCount(2);

  // Create a selection before changing the search.
  await page
    .getByRole("checkbox", {
      name: "Select react-engineer",
    })
    .check();

  await expect(page.getByText("1 element selected")).toBeVisible();

  // Search for another user.
  await searchInput.fill("angular");

  await expect(cards).toHaveCount(angularUsers.length);

  await expect(cards.getByRole("heading")).toHaveText(["angular-developer"]);

  await expect(page.getByText("0 elements selected")).toBeVisible();

  // Return to the original search.
  await searchInput.fill("react");

  await expect(cards).toHaveCount(reactUsers.length);

  await expect(cards.getByRole("heading")).toHaveText(
    reactUsers.map((user) => user.login),
  );

  await expect(page.getByText("0 elements selected")).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Duplicate selected cards",
    }),
  ).toBeDisabled();

  await expect(
    page.getByRole("button", {
      name: "Delete selected cards",
    }),
  ).toBeDisabled();
});

test("supports the complete edit mode lifecycle", async ({ page }) => {
  const editMode = page.getByRole("checkbox", {
    name: "Edit mode",
  });

  const cards = page.getByRole("article");

  const selectAll = page.getByRole("checkbox", {
    name: "Select all cards",
  });

  const duplicateButton = page.getByRole("button", {
    name: "Duplicate selected cards",
  });

  const deleteButton = page.getByRole("button", {
    name: "Delete selected cards",
  });

  // Edit mode is enabled by default.
  await expect(editMode).toBeChecked();

  await page
    .getByRole("checkbox", {
      name: "Select react-developer",
    })
    .check();

  await duplicateButton.click();

  await expect(cards).toHaveCount(4);

  await expect(page.getByText("1 element selected")).toBeVisible();

  // Disable edit mode.
  await editMode.uncheck();

  await expect(editMode).not.toBeChecked();

  await expect(cards.getByRole("checkbox")).toHaveCount(0);
  await expect(selectAll).toHaveCount(0);
  await expect(duplicateButton).toHaveCount(0);
  await expect(deleteButton).toHaveCount(0);

  await expect(page.getByText("1 element selected")).toHaveCount(0);

  // Local modifications are preserved.
  await expect(cards).toHaveCount(4);

  // Enable edit mode again.
  await editMode.check();

  await expect(cards.getByRole("checkbox")).toHaveCount(4);
  await expect(selectAll).toBeVisible();

  await expect(page.getByText("0 elements selected")).toBeVisible();

  await expect(duplicateButton).toBeDisabled();
  await expect(deleteButton).toBeDisabled();

  for (const checkbox of await cards.getByRole("checkbox").all()) {
    await expect(checkbox).not.toBeChecked();
  }

  // Edit mode preference is preserved across searches.
  await editMode.uncheck();

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("angular");

  await expect(cards).toHaveCount(angularUsers.length);

  await expect(cards.getByRole("heading")).toHaveText(["angular-developer"]);

  await expect(editMode).not.toBeChecked();
  await expect(cards.getByRole("checkbox")).toHaveCount(0);
  await expect(selectAll).toHaveCount(0);
  await expect(duplicateButton).toHaveCount(0);
  await expect(deleteButton).toHaveCount(0);
});
