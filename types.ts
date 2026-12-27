export interface ProductLink {
  store: string;
  url: string;
}

export interface ProductSource {
  title: string;
  url: string;
  kind?: "Microsoft" | "Microsoft archive" | "Wikipedia" | "Product manual";
  publishedAt?: string;
}

export interface ProductLifecycle {
  status:
    "active-microsoft" | "discontinued" | "licensed-incase" | "unreleased";
  source: string;
  checkedAt: string;
  note: string;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  year: number | null;
  description: string;
  imageUrl?: string;
  highlight?: { text: string; source: string };
  video?: { id: string; source: string };
  links: ProductLink[];
  addedAt?: string;
  source?: ProductSource;
  additionalSources?: ProductSource[];
  researchedAt?: string;
  storeListed?: boolean;
  storeReview?: {
    checkedAt: string;
    market: string;
    availability: string;
    source: string;
  };
  imageKind?: "photo" | "diagram";
  imageNote?: string;
  specs?: Record<string, string>;
  imageCredit?: string;
  imageSource?: string;
  imageLicense?: string;
  dateLabel?: string;
  subcategory?: string | null;
  launchDate?: string | null;
  msrp?: {
    amount: number;
    currency: string;
    region: string;
    date: string;
    source: string;
  } | null;
  partNumber?: string | null;
  connectionType?: string | null;
  operatingSystem?: string | null;
  predecessor?: number | null;
  successor?: number | null;
  manufacturer?: string | null;
  aliases?: string[];
  lifecycle?: ProductLifecycle | null;
  softwareSupport?: string | null;
  usbIds?: { id: string; label?: string }[];
  gallery?: {
    url: string;
    thumbnail?: string;
    width?: number;
    height?: number;
    source: string;
    credit: string;
    license: string | null;
    kind: "photo" | "diagram";
    note: string | null;
  }[];
}

export interface Review {
  id: number;
  productId: number;
  author: string;
  rating: number; // 1-5
  text: string;
  date: string;
}

export type SortOption = "name-asc" | "name-desc" | "year-desc" | "year-asc";

export type Theme = "light" | "dark";
