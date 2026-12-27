import { Product, ProductSource } from "../types";
import { products } from "./products";
import details from "./device-details.json" with { type: "json" };
import additionalImages from "./gallery.json" with { type: "json" };

const galleries = additionalImages as Record<string, Product["gallery"]>;

type Supplement = Pick<Product, "specs" | "highlight" | "video"> & {
  references?: ProductSource[];
};

// Static pages and exports get the same full record. The interactive grid
// only loads this module when a visitor opens a comparison.
function deviceRecord(product: Product) {
  const extra: Supplement = details[product.id] ?? {};
  const specs = { ...product.specs, ...extra.specs };
  const sources = [
    product.source,
    ...(product.additionalSources ?? []),
    ...(extra.references ?? []),
  ].filter((source): source is ProductSource => Boolean(source));
  const record: Product = {
    ...product,
    gallery: [...(product.gallery ?? []), ...(galleries[product.id] ?? [])],
    specs,
    manufacturer: specs.Manufacturer ?? product.manufacturer,
    operatingSystem: specs["Operating system"] ?? product.operatingSystem,
    connectionType:
      specs.Connection ?? specs.Interface ?? product.connectionType,
    source: sources[0],
    additionalSources: sources.slice(1),
    researchedAt: details[product.id] ? "2026-12-13" : product.researchedAt,
    highlight: extra.highlight,
    video: extra.video,
  };
  return {
    ...record,
    sources,
    researchStatus: record.researchedAt
      ? "reviewed"
      : record.source
        ? "source-linked"
        : "unverified-legacy",
  };
}

export const inventory = products.map(deviceRecord);
