import type { Product } from "../types";
import descriptions from "./image-descriptions.json" with { type: "json" };

export function imageDescription(p: Product) {
  const subject =
    p.imageKind === "diagram" ? "Illustration of " + p.name : p.name;
  return descriptions[p.id] ? subject + " " + descriptions[p.id] : subject;
}

export const socialImage = (p: Product) => ({
  image: p.imageUrl,
  imageAlt: imageDescription(p),
});
