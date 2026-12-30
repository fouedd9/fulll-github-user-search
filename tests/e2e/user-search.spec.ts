import { test, expect } from "@playwright/test";
import { angularUsers, reactUsers } from "./fixtures.js";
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

test("automatically displays GitHub users without submitting the search", async ({
  page,
}) => {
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

  await searchInput.fill("react");

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);

  for (const user of reactUsers) {
    await expect(
      page.getByRole("heading", {
        name: user.login,
        exact: true,
      }),
    ).toBeVisible();
  }
});

test("displays feedback when no GitHub users are found", async ({ page }) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        items: [],
      },
    });
  });

  await page.goto("/");

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("unknown-user");

  await expect(page.getByRole("status")).toHaveText("No users found.");

  await expect(page.getByRole("article")).toHaveCount(0);

  await expect(
    page.getByRole("checkbox", {
      name: "Select all cards",
    }),
  ).toBeDisabled();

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

test("displays feedback when the GitHub API rate limit is reached", async ({
  page,
}) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    await route.fulfill({
      status: 403,
      headers: {
        "x-ratelimit-limit": "10",
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 60),
        "access-control-expose-headers":
          "x-ratelimit-limit, x-ratelimit-remaining, x-ratelimit-reset",
      },
      json: {
        message: "API rate limit exceeded",
      },
    });
  });

  await page.goto("/");

  await page
    .getByRole("searchbox", {
      name: "Search GitHub users",
    })
    .fill("react");

  const alert = page.getByRole("alert");

  await expect(alert).toContainText("GitHub API rate limit reached.");

  await expect(alert).toContainText("Try again after");

  await expect(page.getByRole("article")).toHaveCount(0);

  await expect(
    page.getByRole("checkbox", {
      name: "Select all cards",
    }),
  ).toBeDisabled();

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

test("recovers from a network failure when performing a new search", async ({
  page,
}) => {
  await page.route("https://api.github.com/search/users?*", async (route) => {
    const url = new URL(route.request().url());
    const query = url.searchParams.get("q");

    if (query === "react") {
      await route.abort("failed");
      return;
    }

    await route.fulfill({
      status: 200,
      json: {
        items: angularUsers,
      },
    });
  });

  await page.goto("/");

  const searchInput = page.getByRole("searchbox", {
    name: "Search GitHub users",
  });

  await searchInput.fill("react");

  await expect(page.getByRole("alert")).toHaveText(
    "Unable to connect. Please check your internet connection.",
  );

  await expect(page.getByRole("article")).toHaveCount(0);

  await searchInput.fill("angular");

  await expect(page.getByRole("article")).toHaveCount(angularUsers.length);

  await expect(
    page.getByRole("heading", {
      name: "angular-developer",
      exact: true,
    }),
  ).toBeVisible();

  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("only sends a request for the final query when typing quickly", async ({
  page,
}) => {
  const requestedQueries: string[] = [];

  await page.clock.install();

  await page.route("https://api.github.com/search/users?*", async (route) => {
    const url = new URL(route.request().url());
    const query = url.searchParams.get("q") ?? "";

    requestedQueries.push(query);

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

  await searchInput.fill("r");
  await page.clock.runFor(100);

  await searchInput.fill("re");
  await page.clock.runFor(100);

  await searchInput.fill("rea");
  await page.clock.runFor(100);

  await searchInput.fill("reac");
  await page.clock.runFor(100);

  await searchInput.fill("react");

  await page.clock.runFor(300);

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);

  expect(requestedQueries).toEqual(["react"]);
});

test("keeps the latest results when going back and forth between searches", async ({
  page,
}) => {
  const requestedQueries: string[] = [];
  const cancelledQueries: string[] = [];

  page.on("requestfailed", (request) => {
    const url = new URL(request.url());

    if (url.hostname === "api.github.com" && url.pathname === "/search/users") {
      cancelledQueries.push(url.searchParams.get("q") ?? "");
    }
  });

  await page.route("https://api.github.com/search/users?*", async (route) => {
    const url = new URL(route.request().url());
    const query = url.searchParams.get("q") ?? "";

    requestedQueries.push(query);

    if (requestedQueries.length < 3) {
      return;
    }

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

  await searchInput.fill("react");

  await expect.poll(() => requestedQueries).toEqual(["react"]);

  await searchInput.fill("angular");

  await expect.poll(() => requestedQueries).toEqual(["react", "angular"]);

  await searchInput.fill("react");

  await expect(page.getByRole("article")).toHaveCount(reactUsers.length);

  expect(requestedQueries).toEqual(["react", "angular", "react"]);

  await expect.poll(() => cancelledQueries).toEqual(["react", "angular"]);

  for (const user of reactUsers) {
    await expect(
      page.getByRole("heading", {
        name: user.login,
        exact: true,
      }),
    ).toBeVisible();
  }

  await expect(page.getByRole("alert")).toHaveCount(0);

  await expect(page.getByRole("status")).toHaveCount(0);
});
