import { test, expect } from "@playwright/test";

test("displays the GitHub User Search page", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("GitHub User Search");

  await expect(
    page.getByRole("heading", {
      name: "GitHub User Search",
      level: 1,
    }),
  ).toBeVisible();
});
