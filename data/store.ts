import type { Product } from "../types";
import snapshot from "./store-availability.json" with { type: "json" };

// A verification run checks every listing together. Ordinary builds never
// advance the date or turn a historical product link into a live stock claim.
export const storeVerifiedAt = snapshot.checkedAt;

export function storeReview(p: Product): Product["storeReview"] {
  const listing = snapshot.listings[p.id];
  if (
    !listing ||
    ![p.source, ...(p.additionalSources ?? [])].some(
      (source) => source?.url === listing.source,
    )
  )
    return;

  return {
    ...listing,
    market: "US",
    checkedAt: storeVerifiedAt,
  };
}
