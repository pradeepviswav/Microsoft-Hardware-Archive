import { inventory } from "../data/inventory";
import { test, expect } from "@playwright/test";
import { products } from "../data/products";
import { productPath } from "../seo/urls";
import { readFile } from "node:fs/promises";

test("every sitemap URL is a built page with unique metadata and valid JSON-LD", async () => {
  const sitemap = await readFile("dist/sitemap.xml", "utf8");
  const paths = [
    ...sitemap.matchAll(/<loc>https:\/\/[^<]+?(\/[^<]*)<\/loc>/g),
  ].map((m) => m[1]);
  expect(paths.length).toBeGreaterThan(products.length);
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of paths) {
    const html = await readFile(`dist${path}index.html`, "utf8");
    const title = html.match(/<title>(.*?)<\/title>/)![1];
    expect(titles.has(title), path).toBe(false);
    titles.add(title);
    expect(html).toContain(
      `rel="canonical" href="https://microsoft-hardware-archive.space.fast${path}"`,
    );
    expect(html).toMatch(/<h1[ >]/);
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )![1];
    expect(descriptions.has(description), path).toBe(false);
    descriptions.add(description);
    const schemas = [
      ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g),
    ].flatMap((match) => JSON.parse(match[1])["@graph"]);
    expect(schemas.length).toBeGreaterThan(0);
    if (path !== "/") {
      const breadcrumbs = schemas.find(
        (schema) => schema["@type"] === "BreadcrumbList",
      );
      expect(breadcrumbs, path).toBeTruthy();
      expect(breadcrumbs.itemListElement.at(-1).item).toBe(
        `https://microsoft-hardware-archive.space.fast${path}`,
      );
    }
  }
  for (const product of inventory) {
    const path = productPath(product);
    expect(paths).toContain(path);
    const html = await readFile(`dist${path}index.html`, "utf8");
    expect(html).toContain('id="specifications"');
    expect(html).toContain('id="sources"');
    expect(html).toContain(`src="${product.imageUrl}"`);
    expect(html).toContain("Original image source");
    for (const image of product.gallery!) {
      expect(html).toContain(`href="${image.url}"`);
      if (image.thumbnail) expect(html).toContain(`src="${image.thumbnail}"`);
    }
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1],
    )["@graph"];
    const entity = graph.find(
      (node: any) => node["@type"] === "WebPage",
    ).mainEntity;
    expect(entity.additionalProperty.length, path).toBeGreaterThanOrEqual(
      Object.keys(product.specs!).length,
    );
    if (product.highlight) expect(html).toContain('id="highlights"');
    if (product.video) expect(html).toContain(`watch?v=${product.video.id}`);
  }
});

test("product discovery and source content work without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/catalogue/");
  const product = products.find((p) => p.source && p.specs)!;
  await page.getByRole("link", { name: product.name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `${product.name}${product.year === null ? "" : ` (${product.year})`}`,
  );
  await expect(page.getByRole("table")).toContainText(
    Object.values(product.specs!)[0],
  );
  await expect(
    page.getByRole("link", { name: product.source!.title, exact: true }),
  ).toHaveAttribute("href", product.source!.url);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});

test("device images load on demand and keep the right credit and source", async ({
  page,
}) => {
  const product = inventory.find((p) => p.id === 162)!;
  const images = product.gallery!;
  const requests = new Set<string>();
  page.on("request", (request) =>
    requests.add(new URL(request.url()).pathname),
  );
  await page.goto(productPath(product));
  const thumbs = page.locator(".record-thumbs a");
  const large = page.locator(".record-enlarge");
  const credit = page.locator("[data-gallery-credit]:visible");
  await expect(thumbs).toHaveCount(images.length);
  expect(requests.has(images[1].url)).toBe(false);
  await thumbs.nth(1).click();
  await expect(large).toHaveAttribute("href", images[1].url);
  await expect(large.locator("img")).toHaveAttribute("src", images[1].url);
  await expect(credit).toHaveCount(1);
  await expect(credit).toContainText(images[1].credit);
  await expect(credit.getByText("Original image source")).toHaveAttribute(
    "href",
    images[1].source,
  );
  await expect(credit.getByText("Image license")).toHaveAttribute(
    "href",
    images[1].license!,
  );
  await thumbs.nth(1).press("ArrowRight");
  await expect(thumbs.nth(2)).toBeFocused();
  await expect(thumbs.nth(2)).toHaveAttribute("aria-current", "true");
  await expect(credit).toContainText(images[2].credit);
  await thumbs.first().press("ArrowLeft");
  await expect(large).toHaveAttribute("href", images.at(-1)!.url);
  await page.setViewportSize({ width: 320, height: 680 });
  await large.dispatchEvent("pointerdown", {
    pointerType: "touch",
    isPrimary: true,
    clientX: 210,
  });
  await large.dispatchEvent("pointerup", {
    pointerType: "touch",
    isPrimary: true,
    clientX: 55,
  });
  await expect(large).toHaveAttribute("href", images[0].url);
  await expect(credit).toContainText(images[0].credit);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("every view and credit stays accessible without scripts", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  const product = inventory.find((p) => p.id === 162)!;
  await page.goto(productPath(product));
  for (const [index, item] of product.gallery!.entries()) {
    await expect(page.locator(".record-thumbs a").nth(index)).toHaveAttribute(
      "href",
      item.url,
    );
    const credit = page.locator("[data-gallery-credit]").nth(index);
    await expect(credit).toBeVisible();
    await expect(credit).toContainText(item.credit);
  }
  await page.close();
});

test("homepage contains HTML before rendering and remains interactive", async ({
  page,
  request,
}) => {
  const response = await request.get("/");
  expect(await response.text()).toContain('class="card-title" href="/devices/');
  await page.goto("/");
  await expect(page.locator(".record-link").first()).toBeVisible();
  await page.locator(".record-link").first().click();
  await expect(page.locator("#specifications")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await request.get("/missing-product/")).status()).toBe(404);
  expect(await (await request.get("/404.html")).text()).toContain(
    "noindex,follow",
  );
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "/sitemap.xml",
  );
});

test("homepage cards have descriptive heading links and images without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Hardware Archive home" }),
  ).toHaveAttribute("href", "/");
  await expect(page.locator(".archive-strip")).toContainText(
    "product categories",
  );
  const cards = page.locator("article.product-card");
  await expect(cards).toHaveCount(24);
  for (const card of await cards.all()) {
    const link = card.locator("h3 a");
    const name = await link.innerText();
    const product = products.find((product) => product.name === name.trim())!;
    expect(product).toBeTruthy();
    await expect(link).toHaveAttribute("href", productPath(product));
    if (product.imageUrl) {
      const image = card.getByRole("img", { name: product.name, exact: true });
      await expect(image).toHaveAttribute("src", product.imageUrl);
      await expect(image).toHaveAttribute("width", "800");
      await expect(image).toHaveAttribute("height", "650");
    }
  }
  const firstLink = cards.first().locator("h3 a");
  const name = await firstLink.innerText();
  await firstLink.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    name.trim(),
  );
  await context.close();
});

test("static pagination exposes every device without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const found = new Set<string>();
  for (let number = 1; number <= Math.ceil(products.length / 24); number++) {
    await page.goto(number === 1 ? "/" : `/browse/page/${number}/`);
    for (const href of await page
      .locator("article.product-card h3 a")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!)))
      found.add(href);
    await expect(
      page.getByRole("link", { name: `Page ${number}`, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  }
  expect([...found].sort()).toEqual(products.map(productPath).sort());
  await context.close();
});

test("Markdown exports preserve every record and expose provenance without fabricated dates", async ({
  request,
}) => {
  const guide = await request.get("/llms.txt");
  expect(guide.status()).toBe(200);
  expect(await guide.text()).toContain("/llms-full.txt");
  const full = await (await request.get("/llms-full.txt")).text();
  for (const product of products) {
    const path = productPath(product).replace(/\/$/, ".md");
    const record = await request.get(path);
    expect(record.status(), path).toBe(200);
    const text = await record.text();
    expect(full).toContain(text);
    expect(text).toContain(productPath(product));
    if (product.source) expect(text).toContain(product.source.url);
    const entry = inventory.find((p) => p.id === product.id)!;
    for (const image of entry.gallery!) {
      expect(text).toContain(image.url);
      expect(text).toContain(image.source);
    }
    expect(text).toContain(
      "Research date: " + (entry.researchedAt ?? "Not recorded"),
    );
    expect(text).toContain("## Technical specifications");
  }
  const home = await (await request.get("/")).text();
  expect(home).toContain('rel="llms-txt"');
  const graph = JSON.parse(
    home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1],
  )["@graph"];
  expect(
    graph.find((node: any) => node["@type"] === "Dataset").distribution[0]
      .contentUrl,
  ).toContain("/llms-full.txt");
});

test("entry citations copy exact text and family arrow navigation respects controls", async ({
  page,
  context,
}) => {
  const product = products.find((p) => p.id === 162) || products[0];
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(productPath(product));
  for (const anchor of [
    "overview",
    "specifications",
    "diagrams",
    "sources",
    "citation",
  ])
    await expect(page.locator(`#${anchor}`)).toHaveCount(1);
  await page.getByRole("button", { name: "Copy Markdown citation" }).click();
  await expect(page.getByRole("status")).toContainText("Citation copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await page.locator("#citation-markdown").innerText(),
  );
  await page.getByText("BibTeX citation", { exact: true }).click();
  await page.getByRole("button", { name: "Copy BibTeX citation" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await page.locator("#citation-bibtex").innerText(),
  );
  const before = page.url();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(before);
  const next = page.locator('.family-navigation a[rel="next"]');
  const href = await next.getAttribute("href");
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(
    new RegExp(href!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"),
  );
});

test("complete JSON export is public and release schema uses only verified exact dates", async ({
  request,
}) => {
  const response = await request.get("/catalogue.json");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/json");
  const data = await response.json();
  expect(data.recordCount).toBe(products.length);
  expect(data.records.map((p: { id: number }) => p.id)).toEqual(
    products.map((p) => p.id),
  );
  for (const product of inventory) {
    const record = data.records.find(
      (p: { id: number }) => p.id === product.id,
    );
    expect(record.url).toBe(
      `https://microsoft-hardware-archive.space.fast${productPath(product)}`,
    );
    expect(record.gallery).toEqual(product.gallery);
    const html = await readFile(
      `dist${productPath(product)}index.html`,
      "utf8",
    );
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1],
    )["@graph"];
    const schema = graph.find((p: any) => p["@type"] === "WebPage").mainEntity;
    expect(schema["@type"]).toBe("Product");
    expect(schema.image).toEqual(
      product.gallery!.map((image) => new URL(image.url, record.url).href),
    );
    if (product.launchDate) expect(schema.releaseDate).toBe(product.launchDate);
    else expect(schema).not.toHaveProperty("releaseDate");
  }
});

test("Time Corridor gives visitors direct archive links without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(24);
  await page.getByRole("link", { name: "Time Corridor", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Time Corridor", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Collection", exact: true }),
  ).toHaveAttribute("href", "/#collection");
  await expect(
    page.getByRole("link", { name: /1980s · \d+ devices/ }),
  ).toHaveAttribute("href", "/eras/1980s/");
  await page
    .getByRole("link", { name: "Specs and history", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Surface Book (2015)", exact: true }),
  ).toBeVisible();
  await context.close();
});

test("intro video waits for a click and keeps a direct link", async ({
  page,
}) => {
  const device = inventory.find((p) => p.video)!;
  const requests: string[] = [];
  await page.route(/youtube(-nocookie)?\.com/, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "" });
  });
  await page.goto(productPath(device));
  const video = page.locator("#video");
  await expect(video.locator("iframe")).toHaveCount(0);
  expect(requests).toEqual([]);
  await video.getByRole("button").click();
  await expect(video.locator("iframe")).toHaveAttribute(
    "src",
    `https://www.youtube-nocookie.com/embed/${device.video!.id}?autoplay=1`,
  );
  await expect(
    video.getByRole("link", { name: /Watch on YouTube/ }),
  ).toHaveAttribute(
    "href",
    `https://www.youtube.com/watch?v=${device.video!.id}`,
  );
});

test("catalogue orders every entry by year and provides accessible decade jumps without scripts", async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 750 },
  });
  await page.goto("/catalogue/");
  const links = page.locator(".catalogue li a");
  await expect(links).toHaveCount(products.length);
  const order = await links.evaluateAll((nodes) =>
    nodes.map((a) => a.getAttribute("href")),
  );
  const byYear = [...products].sort(
    (a, b) => (b.year ?? 0) - (a.year ?? 0) || a.name.localeCompare(b.name),
  );
  expect(order).toEqual(byYear.map(productPath));
  await expect(page.locator('.catalogue img:not([alt=""])')).toHaveCount(0);
  await expect(links.first()).toHaveAccessibleName(byYear[0].name);
  const jumps = page.getByRole("navigation", { name: "Jump to a decade" });
  for (const jump of await jumps.getByRole("link").all()) {
    const target = (await jump.getAttribute("href"))!.slice(1);
    await expect(page.locator(`section[id="${target}"]`)).toHaveCount(1);
  }
  await jumps.getByRole("link", { name: /Undated/ }).click();
  await expect(page).toHaveURL(/#undated$/);
  await expect(page.locator("#undated li")).toHaveCount(
    products.filter((p) => p.year === null).length,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.close();
});

test("shared header, stories and image previews work across generated routes", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const labels = () => nav.locator(":scope > *").allTextContents();
  const home = await labels();
  expect(home).toContain("All devices");
  const stories = page.locator("#start-here a");
  await expect(stories).toHaveCount(2);
  const paths = await stories.evaluateAll((links) =>
    links.map((a) => a.getAttribute("href")!),
  );
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator(".story section").first()).toBeVisible();
    expect(await labels()).toEqual(home);
    const years = (await page.locator(".story .eyebrow").allTextContents()).map(
      Number,
    );
    expect(years.length).toBeGreaterThanOrEqual(5);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    await page.locator(".story section div a").first().click();
    await expect(page.locator("#specifications")).toBeVisible();
    expect(await labels()).toEqual(home);
  }
  await nav.getByRole("link", { name: "All devices" }).click();
  expect(await labels()).toEqual(home);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page.goto("/families/mice/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("h1")).toHaveText("Other mice");
  await expect(page.locator('.static-grid img:not([alt=""])')).toHaveCount(0);
  for (const path of ["/", ...products.map(productPath)]) {
    const html = await readFile(`dist${path}index.html`, "utf8");
    expect(html, path).toContain(
      'name="twitter:card" content="summary_large_image"',
    );
    const alt = html.match(/property="og:image:alt" content="([^"]+)"/)?.[1];
    expect(alt, path).toBeTruthy();
    expect(alt).not.toContain("Specs &amp; History");
    expect(html).toContain(`name="twitter:image:alt" content="${alt}"`);
  }
});
