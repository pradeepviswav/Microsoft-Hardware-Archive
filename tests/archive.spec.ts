import { test, expect } from "@playwright/test";
import { products } from "../data/products";

test("search, family, era and empty-state reset work together", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(24);
  await page
    .getByRole("button", {
      name: `Xbox ${products.filter((p) => p.category === "Xbox").length}`,
      exact: true,
    })
    .click();
  await expect(page.locator(".product-card")).toHaveCount(
    products.filter((p) => p.category === "Xbox").length,
  );
  await page
    .getByRole("combobox", { name: "Filter by era" })
    .selectOption("2000–2009");
  await expect(page.locator(".product-card")).toHaveCount(2);
  await page
    .getByRole("textbox", { name: "Search devices" })
    .fill("no such device");
  await expect(page.getByText("No devices found.")).toBeVisible();
  await page.getByRole("button", { name: "Explore all devices" }).click();
  await expect(page.locator(".product-card")).toHaveCount(24);
  await page
    .getByRole("combobox", { name: "Sort devices" })
    .selectOption("year-asc");
  await expect(page.locator(".product-card").first()).toContainText(
    "Microsoft Z-80 SoftCard",
  );
});

test("saved collection and theme survive reload", async ({ page }) => {
  await page.goto("/");
  const first = page.locator(".product-card").first();
  const name = await first.locator("h3").innerText();
  await first.getByRole("button", { name: /^Save / }).click();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Saved 1", exact: true }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.locator(".product-card")).toContainText(name);
  await page
    .locator(".product-card")
    .getByRole("button", { name: /^Unsave / })
    .click();
  await expect(page.getByText("No devices found.")).toBeVisible();
});

test("comparison requires two, limits to three, and closes by keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const compare = page.locator(".product-card .compare-button");
  await compare.nth(0).click();
  await expect(
    page.getByRole("button", { name: "Select one more" }),
  ).toBeDisabled();
  for (let i = 1; i < 4; i++) await compare.nth(i).click();
  await expect(page.getByText("3 / 3 selected")).toBeVisible();
  await expect(
    page.getByText("Your comparison is full.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Compare devices", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("columnheader")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Compare devices", exact: true }),
  ).toBeFocused();
});

test("full device pages preserve filters, saved items and comparisons", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search devices" });
  await search.fill("Surface Pro 12-inch (2nd Edition)");
  const card = page.locator(".product-card");
  const path = await card.locator(".card-title").getAttribute("href");
  await expect(card.locator(".record-link")).toHaveAttribute("href", path!);
  await expect(card.locator(".image-open")).toHaveAttribute("href", path!);
  await card.locator(".image-open").click();
  await expect(page).toHaveURL(path!);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page
      .locator("#sources")
      .getByRole("link", { name: /Microsoft Devices Blog/ }),
  ).toHaveAttribute("href", /2026\/09\/23/);
  await expect(page.getByRole("table")).toContainText("80 TOPS");
  await page.locator("[data-selection=archive-saved]").click();
  await page.locator("[data-selection=archive-comparison]").click();
  await page.goBack();
  await expect(search).toHaveValue("Surface Pro 12-inch (2nd Edition)");
  await expect(card.locator(".save-button")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(card.locator(".compare-button")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("all local product images load, and failed images have a usable fallback", async ({
  page,
}) => {
  await page.goto("/");
  test.setTimeout(60000);
  let visited = 0;
  for (let number = 1; number <= Math.ceil(products.length / 24); number++) {
    if (number > 1)
      await page
        .getByRole("link", { name: `Page ${number}`, exact: true })
        .click();
    visited += await page.locator(".product-card").count();
    for (const img of await page.locator(".product-card img").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0);
    }
  }
  expect(visited).toBe(products.length);
  await page.route("**/images/legacy-1.webp", (route) => route.abort());
  await page.reload();
  await page.getByRole("textbox", { name: "Search devices" }).fill("1983");
  await expect(page.getByText("Image unavailable")).toBeVisible();
  await page
    .getByRole("link", { name: "View Microsoft Mouse", exact: true })
    .click();
  await expect(page.locator("#diagrams")).toContainText("Image unavailable");
  await page.locator(".record-thumbs a").nth(1).click();
  await expect(page.locator(".record-enlarge img")).toBeVisible();
  await expect(page.locator(".record-enlarge")).toHaveAttribute(
    "href", "/images/gallery/1-2.webp",
  );
  await expect(page.locator("#diagrams").getByText("Image unavailable")).toBeHidden();
});

test("mobile grid, list, dark mode and comparison have no page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const fits = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  await fits();
  await page.getByRole("button", { name: "List view" }).click();
  await fits();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page.locator(".compare-button").nth(0).click();
  await page.locator(".compare-button").nth(1).click();
  await page
    .getByRole("button", { name: "Compare devices", exact: true })
    .click();
  await fits();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Grid view" }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/mobile-dark.png",
    fullPage: false,
  });
});

test("corrupt saved data and unavailable storage do not break the app", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("archive-saved", "{bad json");
    localStorage.setItem("archive-theme", '"invalid"');
  });
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(24);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw Error("Storage blocked");
    };
    Storage.prototype.setItem = () => {
      throw Error("Storage blocked");
    };
  });
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(24);
});
