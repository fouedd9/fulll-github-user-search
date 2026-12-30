import { test, expect } from "@playwright/test";
import { reactUsers, angularUsers } from "./fixtures.js";

test("displays a responsive card layout without horizontal overflow", async ({
  page,
}) => {
  const users = [...reactUsers, ...angularUsers];

  await page.route("https://api.github.com/search/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        items: users,
      },
    });
  });

  await page.setViewportSize({
    width: 1440,
    height: 900,
  });

  await page.goto("/");

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("react");

  const cards = page.getByRole("article");

  await expect(cards).toHaveCount(4);

  const viewports = [
    { width: 1440, height: 900, columns: 4 },
    { width: 768, height: 1024, columns: 2 },
    { width: 375, height: 812, columns: 1 },
  ];

  for (const { width, height, columns } of viewports) {
    await page.setViewportSize({ width, height });

    const cardPositions = await cards.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().top),
    );

    const firstRow = cardPositions.filter(
      (top) => Math.abs(top - cardPositions[0]) < 1,
    );

    expect(firstRow).toHaveLength(columns);

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );

    expect(hasHorizontalOverflow).toBe(false);

    await expect(
      page.getByRole("searchbox", {
        name: "Search GitHub users",
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "GitHub User Search",
        level: 1,
      }),
    ).toBeVisible();
  }
});

test("supports keyboard navigation and card selection", async ({ page }) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        items: reactUsers,
      },
    });
  });

  await page.goto("/");

  const searchInput = page.getByRole("searchbox", {
    name: "Search GitHub users",
  });

  const editMode = page.getByRole("checkbox", {
    name: "Edit mode",
  });

  const selectAll = page.getByRole("checkbox", {
    name: "Select all cards",
  });

  const duplicateButton = page.getByRole("button", {
    name: "Duplicate selected cards",
  });

  const deleteButton = page.getByRole("button", {
    name: "Delete selected cards",
  });

  const firstCardCheckbox = page.getByRole("checkbox", {
    name: "Select react-developer",
  });

  // Navigate to the search input.
  await page.keyboard.press("Tab");
  await expect(searchInput).toBeFocused();

  // Search using the keyboard.
  await page.keyboard.type("react");

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);

  // Navigate through the toolbar.
  await page.keyboard.press("Tab");
  await expect(editMode).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(selectAll).toBeFocused();

  // Select all cards using Space.
  await page.keyboard.press("Space");

  await expect(selectAll).toBeChecked();
  await expect(page.getByText("3 elements selected")).toBeVisible();

  // Action buttons are now keyboard accessible.
  await page.keyboard.press("Tab");
  await expect(duplicateButton).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(deleteButton).toBeFocused();

  // Navigate to the first card.
  await page.keyboard.press("Tab");
  await expect(firstCardCheckbox).toBeFocused();

  // Deselect the first card using Space.
  await page.keyboard.press("Space");

  await expect(firstCardCheckbox).not.toBeChecked();
  await expect(page.getByText("2 elements selected")).toBeVisible();

  await expect(selectAll).toHaveJSProperty("indeterminate", true);

  // Navigate to the GitHub profile link.
  await page.keyboard.press("Tab");

  await expect(
    page.getByRole("link", {
      name: "View react-developer's GitHub profile (opens in a new tab)",
    }),
  ).toBeFocused();
});
