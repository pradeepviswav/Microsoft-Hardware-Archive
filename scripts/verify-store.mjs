import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";

// This is a deliberate data refresh. Ordinary builds never advance checkedAt.
const run = promisify(execFile);
const records = JSON.parse(
  await readFile("data/catalogue-provenance.json", "utf8"),
);
const listings = {};
for (const p of records.filter((p) => p.storeListed)) {
  const source = p.sources.find((s) =>
    s.url.startsWith("https://www.microsoft.com/en-us/d/"),
  )?.url;
  if (!source) throw new Error(`Missing US Store link for ${p.name}`);
  const { stdout } = await run(
    "curl",
    [
      "--fail",
      "--silent",
      "--show-error",
      "--location",
      "--proto",
      "=https",
      "--max-time",
      "25",
      "--retry",
      "1",
      source,
    ],
    { maxBuffer: 4_000_000 },
  );
  const blocks = stdout.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  const product = Array.from(blocks, ([, json]) => JSON.parse(json)).find(
    (item) =>
      item["@type"] === "Product" &&
      item.url?.toLowerCase() === source.toLowerCase(),
  );
  const offers = product?.offers;
  const states = new Set(offers?.offers?.map((offer) => offer.availability));
  const yes = "https://schema.org/InStock";
  const no = "https://schema.org/OutOfStock";
  if (
    offers?.priceCurrency !== "USD" ||
    !states.size ||
    [...states].some((state) => state !== yes && state !== no)
  ) {
    throw new Error(
      `Cannot verify all US offers for ${p.name}. Snapshot unchanged.`,
    );
  }
  const availability =
    states.size > 1
      ? "Varied by configuration"
      : states.has(yes)
        ? "In stock"
        : "Out of stock";
  listings[p.id] = { source, availability };
  console.log(p.name, "·", availability);
}
if (!Object.keys(listings).length) throw new Error("No Store listings found.");
const checkedAt = new Date().toISOString().slice(0, 10);
await writeFile(
  "data/store-availability.json",
  JSON.stringify({ checkedAt, listings }, null, 2) + "\n",
);
