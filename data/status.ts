import type { Product } from "../types";

export const statusLabels = {
  all: "All statuses",
  released: "Released",
  unreleased: "Unreleased",
  prototype: "Prototype",
  partner: "Partner-made",
  program: "Military program",
};
export type StatusFilter = keyof typeof statusLabels;

export function releaseStatus(p: Product) {
  if (p.id === 209) return "program"; // IVAS is a US Army program.
  if (p.category === "Research Prototypes" || p.id === 253) return "prototype";
  if (p.lifecycle?.status === "unreleased") return "unreleased";
  return "released";
}

// Origin and release are independent. A Samsung SUR40 belongs in both filters.
export const partnerMade = (p: Product) =>
  Boolean(p.manufacturer && p.manufacturer !== "Microsoft");

export function statusText(p: Product) {
  const release = releaseStatus(p);
  return [
    release === "released" ? "" : statusLabels[release],
    partnerMade(p) ? statusLabels.partner : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
