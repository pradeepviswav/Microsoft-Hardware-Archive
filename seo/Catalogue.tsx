import { Product } from "../types";
import { productPath } from "./urls";

// Input follows the same year and name order as the page's ItemList.
export default function Catalogue({ items }: { items: Product[] }) {
  const decades = new Map<string, Product[]>();
  for (const item of items) {
    const key =
      item.year === null ? "Undated" : `${Math.floor(item.year / 10) * 10}s`;
    if (!decades.has(key)) decades.set(key, []);
    decades.get(key)!.push(item);
  }
  const groups = Array.from(decades);
  return (
    <div className="catalogue">
      <nav id="periods" aria-label="Jump to a decade">
        {groups.map(([period, entries]) => (
          <a key={period} href={`#${period.toLowerCase()}`}>
            {period} <span>{entries.length}</span>
          </a>
        ))}
      </nav>
      {groups.map(([period, entries]) => (
        <section key={period} id={period.toLowerCase()} tabIndex={-1}>
          <div className="catalogue-heading">
            <h2>{period}</h2>
            <a href="#periods">Back to decades ↑</a>
          </div>
          <ul>
            {entries.map((p) => (
              <li key={p.id}>
                <a href={productPath(p)} aria-labelledby={`device-${p.id}`}>
                  <span className="catalogue-year">{p.year ?? "—"}</span>
                  <img
                    src={p.imageUrl}
                    alt=""
                    width="64"
                    height="52"
                    loading="lazy"
                  />
                  <strong id={`device-${p.id}`}>{p.name}</strong>
                  <span className="catalogue-category">{p.category}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
