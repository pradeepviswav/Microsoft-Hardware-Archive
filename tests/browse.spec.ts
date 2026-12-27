import { test, expect } from "@playwright/test";
import { products } from "../data/products";

test("filters and pages survive reload, URL sharing and browser history", async ({
  page,
}) => {
  await page.goto("/");
  const firstName = await page.locator(".product-card h3").first().innerText();
  await page.getByRole("link", { name: "Page 2", exact: true }).click();
  await expect(page).toHaveURL(/\/browse\/page\/2\/#collection$/);
  const secondName = await page.locator(".product-card h3").first().innerText();
  expect(secondName).not.toBe(firstName);
  await page.reload();
  await expect(page.locator(".product-card h3").first()).toHaveText(secondName);
  await page.goBack();
  await expect(page.locator(".product-card h3").first()).toHaveText(firstName);
  await page.goForward();
  await expect(page.locator(".product-card h3").first()).toHaveText(secondName);
  await page
    .getByRole("combobox", { name: "Filter by product line" })
    .selectOption("IntelliMouse");
  await expect(page).toHaveURL(/family=intellimouse/);
  await expect(
    page.getByRole("link", { name: "Page 1", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("combobox", { name: "Filter by era" })
    .selectOption("2000–2009");
  await expect(page).toHaveURL(/decade=2000s/);
  await page.getByRole("checkbox", { name: "Has support diagram" }).check();
  await expect(page).toHaveURL(/diagram=1/);
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Has support diagram" }),
  ).toBeChecked();
  await expect(
    page.getByRole("combobox", { name: "Filter by era" }),
  ).toHaveValue("2000–2009");
  await expect(
    page.getByRole("combobox", { name: "Filter by product line" }),
  ).toHaveValue("IntelliMouse");
  await page.goBack();
  await expect(
    page.getByRole("checkbox", { name: "Has support diagram" }),
  ).not.toBeChecked();
});

test("spec table supports sorting and comparison; Escape clears search and facets", async ({
  page,
}) => {
  await page.goto("/?category=surface&view=table&sort=year-asc");
  await expect(page.getByRole("table")).toContainText("Interface / CPU");
  await page.getByRole("button", { name: "Device: sort A–Z" }).click();
  await expect(page).toHaveURL(/sort=name-asc/);
  await page
    .getByRole("table")
    .getByRole("button", { name: /^Compare / })
    .first()
    .click();
  await expect(page.getByText("1 / 3 selected")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search devices" })
    .fill("does not exist");
  await expect(page.getByText("No devices found.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("textbox", { name: "Search devices" }),
  ).toHaveValue("");
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(25);
  await expect(page).not.toHaveURL(/category=|q=/);
});

test("invalid URL state is safe and out-of-range pages are clamped", async ({
  page,
}) => {
  await page.goto(
    "/?family=unknown&category=bad&decade=oops&view=wat&page=9999",
  );
  await expect(page.locator(".product-card")).toHaveCount(
    products.length % 24 || 24,
  );
  await expect(
    page.getByRole("link", {
      name: `Page ${Math.ceil(products.length / 24)}`,
      exact: true,
    }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(
    new RegExp(`/browse/page/${Math.ceil(products.length / 24)}/`),
  );
});

test("archive badges expire after 30 days and ignore research dates", async ({
  page,
}) => {
  const { recentlyAdded } = await import("../data/dates");
  const day = Date.parse("2026-12-23");
  expect(recentlyAdded("2026-12-24", day)).toBe(false);
  expect(recentlyAdded("2026-11-24", day)).toBe(true);
  expect(recentlyAdded("2026-11-23", day)).toBe(false);
  expect(recentlyAdded(undefined, day)).toBe(false);
  await page.clock.setFixedTime(new Date("2026-11-10T08:00:00Z"));
  await page.goto("/");
  await expect(page.locator(".card-kicker time").first()).toHaveText(
    "Added 9 Nov 2026",
  );
  await page.clock.setFixedTime(new Date("2026-12-27T08:00:00Z"));
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(24);
  await expect(page.locator(".card-kicker time")).toHaveCount(0);
  await expect(page.getByText("Photo credit on page")).toHaveCount(0);
});

test("undated and status filters combine, survive reload and reset", async ({
  page,
}) => {
  await page.goto("/browse/page/2/");
  const era = page.getByLabel("Filter by era");
  const status = page.getByLabel("Filter by product status");
  const names = page.locator(".product-card h3");
  await era.selectOption("Undated");
  await expect(page).toHaveURL(/\/?\?decade=undated#collection$/);
  await expect(names).toHaveCount(
    products.filter((p) => p.year === null).length,
  );
  await status.selectOption("partner");
  await expect(page).toHaveURL(/status=partner&decade=undated/);
  await page.reload();
  await expect(status).toHaveValue("partner");
  await expect(era).toHaveValue("Undated");
  await expect(names).toHaveCount(1);
  await expect(names).toContainText("Incase");
  await page.getByRole("button", { name: /Reset filters/ }).click();
  await expect(status).toHaveValue("all");
  await expect(era).toHaveValue("All years");
  await status.selectOption("prototype");
  await expect(names).toHaveText([/McLaren/, /TouchLight/]);
  await status.selectOption("unreleased");
  await expect(names.filter({ hasText: "Surface Neo" })).toHaveCount(1);
  await status.selectOption("partner");
  await expect(names.filter({ hasText: "Samsung SUR40" })).toHaveCount(1);
  await status.selectOption("released");
  await page.getByLabel("Search devices").fill("SUR40");
  await expect(names).toHaveCount(1);
  await page.getByLabel("Search devices").fill("McLaren");
  await expect(names).toHaveCount(0);
  await page.goto("/?family=mice&status=invalid");
  await expect(status).toHaveValue("all");
  await expect(page.getByLabel("Filter by product line")).toHaveValue(
    "Other mice",
  );
});
