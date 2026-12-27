import { recordedSpecifications } from "./data/metadata";
import { archiveDate, recentlyAdded } from "./data/dates";
import { statusLabels, statusText, StatusFilter } from "./data/status";
import { storeVerifiedAt } from "./data/store";
import { stories } from "./data/stories";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { products, categories } from "./data/products";
import { Product } from "./types";
import ArchiveHeader, { ArchiveAbout } from "./components/ArchiveHeader";
import "./styles.css";
import { productFamily } from "./data/families";
import { Arrow, Picture, Modal } from "./components/ArchiveUI";

import Directory from "./seo/Directory";
import { productPath } from "./seo/urls";
import {
  BrowseState,
  defaults,
  PAGE_SIZE,
  eras,
  filterProducts,
  browseHref,
} from "./data/browse";
import { useBrowseState } from "./hooks/useBrowseState";

const years = products
  .map((p) => p.year)
  .filter((year): year is number => year !== null);
const firstYear = Math.min(...years);
const lastYear = Math.max(...years);
const formatYear = (product: Product) => product.year ?? "Year unconfirmed";
function readSelection(key: string) {
  try {
    const storage =
      key === "archive-comparison" ? sessionStorage : localStorage;
    const values = JSON.parse(storage.getItem(key) || "[]");
    if (Array.isArray(values))
      return [
        ...new Set<number>(
          values.filter((id) => products.some((p) => p.id === id)),
        ),
      ];
  } catch {}
  return [];
}
const readComparison = () => readSelection("archive-comparison").slice(0, 3);
export default function App({
  initialBrowse = defaults,
}: { initialBrowse?: BrowseState } = {}) {
  const [browse, updateBrowse] = useBrowseState(initialBrowse);
  const {
    query,
    category,
    era,
    status,
    sort,
    view,
    savedOnly,
    storeOnly,
    family,
    diagramOnly,
  } = browse;
  const setQuery = (query: string) => updateBrowse({ query });
  const setCategory = (category: string) =>
    updateBrowse({ category, family: defaults.family });
  const setEra = (era: string) => updateBrowse({ era });
  const setSort = (sort: string) =>
    updateBrowse({ sort: sort as BrowseState["sort"] });
  const setView = (view: BrowseState["view"]) =>
    updateBrowse({ view, page: browse.page });
  const setSavedOnly = (savedOnly: boolean) => updateBrowse({ savedOnly });
  const setStoreOnly = (storeOnly: boolean) => updateBrowse({ storeOnly });
  const setFamily = (family: string) => updateBrowse({ family });
  const families = [
    ...new Set(
      products
        .filter((p) => category === "All" || p.category === category)
        .map(productFamily),
    ),
  ].sort();
  const [saved, setSaved] = useState<number[]>(() =>
    readSelection("archive-saved"),
  );
  const [compare, setCompare] = useState<number[]>(readComparison);
  useEffect(() => {
    try {
      sessionStorage.setItem("archive-comparison", JSON.stringify(compare));
    } catch {}
  }, [compare]);
  useEffect(() => {
    // Back/forward cache may restore a snapshot from before the device page changed.
    const refresh = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setCompare(readComparison());
      setSaved(readSelection("archive-saved"));
    };
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, []);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [comparisonRecords, setComparisonRecords] = useState<Product[]>();
  useEffect(() => {
    if (!comparisonOpen || comparisonRecords) return;
    import("./data/inventory")
      .then(({ inventory }) => setComparisonRecords(inventory))
      .catch(() =>
        setMessage(
          "Extended specifications could not load. Showing the collection summaries.",
        ),
      );
  }, [comparisonOpen, comparisonRecords]);
  const [about, setAbout] = useState(false);
  const [message, setMessage] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem("archive-saved", JSON.stringify(saved));
    } catch {}
  }, [saved]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        ) &&
        !(e.target as HTMLElement).isContentEditable &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const filtered = useMemo(
    () => filterProducts(browse, saved),
    [browse, saved],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(browse.page, pageCount);
  useEffect(() => {
    if (browse.page !== currentPage) updateBrowse({ page: currentPage });
  }, [browse.page, currentPage]);
  const visibleProducts = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const toggleSaved = (id: number) =>
    setSaved((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const toggleCompare = (id: number) =>
    setCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length === 3) {
        setMessage("Your comparison is full. Remove a device to add another.");
        return prev;
      }
      return [...prev, id];
    });
  const reset = () => updateBrowse({ ...defaults, view: browse.view });
  useEffect(() => {
    const clear = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !document.querySelector("dialog[open]") &&
        !(event.target as HTMLElement).isContentEditable
      )
        reset();
    };
    window.addEventListener("keydown", clear);
    return () => window.removeEventListener("keydown", clear);
  }, [browse.view]);
  const hero = products.find((p) => p.id === 24)!;
  const selected = compare.map(
    (id) => (comparisonRecords ?? products).find((p) => p.id === id)!,
  );
  return (
    <>
      <a href="#collection" className="skip-link">
        Skip to collection
      </a>
      <ArchiveHeader
        active="collection"
        savedCount={saved.length}
        onCollection={reset}
        onAbout={() => setAbout(true)}
        onSaved={() => {
          setSavedOnly(true);
          document.getElementById("collection")?.scrollIntoView();
        }}
      />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" /> AN INDEPENDENT DIGITAL COLLECTION
            </div>
            <h1>
              Big ideas.
              <br />
              Real hardware.
            </h1>
            <p>
              From early expansion cards to a new generation of Surface. Explore
              the devices that shaped how we work, play, and create.
            </p>
            <a className="primary" href="#collection">
              Explore the collection{" "}
              <span>
                <Arrow />
              </span>
            </a>
            <div className="hero-meta">
              <span>
                {firstYear} — {lastYear}
              </span>
              <span>{products.length} devices. Countless possibilities.</span>
            </div>
          </div>
          <a
            className="hero-feature"
            href={productPath(hero)}
            aria-label={`Explore ${hero.name}`}
          >
            <img src={hero.imageUrl} alt="Surface Laptop 13-inch" />
            <span className="feature-label">
              <span>
                <small>THE NEXT CHAPTER / 2026</small>
                <strong>Small footprint. Fresh perspective.</strong>
              </span>
              <span className="round-arrow">
                <Arrow />
              </span>
            </span>
          </a>
        </section>
        <section className="archive-strip" aria-label="Archive highlights">
          <div>
            <strong>{lastYear - firstYear}</strong>
            <span>years of hardware</span>
          </div>
          <div>
            <strong>{categories.length - 1}</strong>
            <span>product categories</span>
          </div>
          <div>
            <span className="live-dot" />
            <span>
              Catalogue reviewed
              <br />
              <b>13 December 2026</b>
            </span>
          </div>
          <a
            href="#collection"
            onClick={() => {
              updateBrowse({ ...defaults, era: "2020–2029" });
            }}
          >
            Explore the modern era <Arrow />
          </a>
        </section>
        <section
          className="start-here"
          id="start-here"
          aria-labelledby="stories-title"
        >
          <h2 id="stories-title">Start here</h2>
          {stories.map((story) => (
            <a key={story.path} href={story.path}>
              <img
                src={story.cover.imageUrl}
                width="80"
                height="60"
                alt=""
                loading="lazy"
              />
              <span>
                <small>
                  {story.chapters[0].product.year}–
                  {story.chapters.at(-1)!.product.year}
                </small>
                <strong>{story.title}</strong>
              </span>
              <Arrow />
            </a>
          ))}
        </section>
        <section id="collection" className="collection">
          <div className="section-heading">
            <div>
              <div className="eyebrow">EXPLORE THE ARCHIVE</div>
              <h2>
                {savedOnly
                  ? "Your saved collection"
                  : "A legacy you can explore."}
              </h2>
            </div>
            <p>
              Iconic beginnings. Unexpected experiments.
              <br />
              Find your next rabbit hole.
            </p>
          </div>
          <div className="collection-layout">
            <aside aria-label="Filter collection">
              <div className="filter-heading">
                PRODUCT CATEGORY <span>{products.length}</span>
              </div>
              <div className="category-list">
                {categories.map((c) => (
                  <button
                    key={c}
                    aria-pressed={category === c}
                    className={category === c ? "selected" : ""}
                    onClick={() => {
                      setCategory(c);
                    }}
                  >
                    <span>{c === "All" ? "All devices" : c}</span>
                    <small>
                      {c === "All"
                        ? products.length
                        : products.filter((p) => p.category === c).length}
                    </small>
                  </button>
                ))}
              </div>
              <div className="sidebar-note">
                <span>✳</span>
                <h3>
                  A little nostalgia.
                  <br />A lot of innovation.
                </h3>
                <p>
                  A curated collection of Microsoft devices and the ideas behind
                  them.
                </p>
                <button onClick={() => setAbout(true)}>
                  About this project <Arrow />
                </button>
              </div>
            </aside>
            <div className="collection-main">
              <div className="toolbar">
                <div className="search-box">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <circle cx="10.5" cy="10.5" r="6.5" />
                    <path d="m16 16 5 5" />
                  </svg>
                  <input
                    ref={searchRef}
                    aria-label="Search devices"
                    maxLength={300}
                    placeholder="Search devices, years, or ideas…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query ? (
                    <button
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                    >
                      ×
                    </button>
                  ) : (
                    <kbd>/</kbd>
                  )}
                </div>
                <label className="select-wrap">
                  <span className="sr-only">Filter by era</span>
                  <select value={era} onChange={(e) => setEra(e.target.value)}>
                    {eras.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="collection-facets">
                <label className="family-filter">
                  Product line{" "}
                  <select
                    aria-label="Filter by product line"
                    value={family}
                    onChange={(e) => setFamily(e.target.value)}
                  >
                    <option>All product lines</option>
                    {families.map((line) => (
                      <option key={line}>{line}</option>
                    ))}
                  </select>
                </label>
                <label className="family-filter">
                  Product status
                  <select
                    aria-label="Filter by product status"
                    value={status}
                    onChange={(e) =>
                      updateBrowse({ status: e.target.value as StatusFilter })
                    }
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="collection-options">
                <label className="diagram-filter">
                  <input
                    type="checkbox"
                    checked={diagramOnly}
                    onChange={(e) =>
                      updateBrowse({ diagramOnly: e.target.checked })
                    }
                  />
                  Has support diagram
                </label>
                <label className="store-filter">
                  <input
                    type="checkbox"
                    checked={storeOnly}
                    onChange={(e) => setStoreOnly(e.target.checked)}
                  />
                  Microsoft Store selection
                </label>
                <small className="store-date">
                  US stock last verified{" "}
                  <time dateTime={storeVerifiedAt}>
                    {archiveDate(storeVerifiedAt)}
                  </time>
                </small>
              </div>
              <div className="results-bar">
                <p role="status">
                  <b>{filtered.length}</b>{" "}
                  {filtered.length === 1 ? "device" : "devices"}
                  {category !== "All"
                    ? ` in ${category}`
                    : " in the collection"}
                </p>
                <div>
                  <label>
                    <span className="sr-only">Sort devices</span>
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="year-desc">Newest first</option>
                      <option value="year-asc">Oldest first</option>
                      <option value="name-asc">Name: A–Z</option>
                    </select>
                  </label>
                  <div className="view-toggle" aria-label="View style">
                    <button
                      aria-label="Spec table view"
                      aria-pressed={view === "table"}
                      onClick={() => setView("table")}
                    >
                      Table
                    </button>
                    <button
                      aria-label="Grid view"
                      aria-pressed={view === "grid"}
                      onClick={() => setView("grid")}
                    >
                      ▦
                    </button>
                    <button
                      aria-label="List view"
                      aria-pressed={view === "list"}
                      onClick={() => setView("list")}
                    >
                      ☰
                    </button>
                  </div>
                </div>
              </div>
              {(savedOnly ||
                status !== "all" ||
                storeOnly ||
                diagramOnly ||
                family !== "All product lines" ||
                query ||
                category !== "All" ||
                era !== "All years") && (
                <div className="active-filters">
                  <span>
                    {savedOnly ? "Saved devices · " : ""}
                    {storeOnly ? "Microsoft Store · " : ""}
                    {category === "All" ? "All categories" : category} /{" "}
                    {family} / {era}
                    {status !== "all" ? " / " + statusLabels[status] : ""}
                    {diagramOnly ? " / Support diagrams" : ""}
                  </span>
                  <button onClick={reset}>Reset filters ×</button>
                </div>
              )}
              {view === "table" ? (
                <div className="table-scroll">
                  <table className="browse-table">
                    <caption>
                      Hardware specifications — page {currentPage} of{" "}
                      {pageCount}
                    </caption>
                    <thead>
                      <tr>
                        {[
                          "Device",
                          "Year",
                          "Family",
                          "Interface / CPU",
                          "Diagram",
                          "Compare",
                        ].map((label) => (
                          <th scope="col" key={label}>
                            {label === "Device" ? (
                              <button onClick={() => setSort("name-asc")}>
                                Device: sort A–Z
                              </button>
                            ) : label === "Year" ? (
                              <button
                                onClick={() =>
                                  setSort(
                                    sort === "year-asc"
                                      ? "year-desc"
                                      : "year-asc",
                                  )
                                }
                              >
                                Year:{" "}
                                {sort === "year-asc" ? "oldest" : "newest"}{" "}
                                first
                              </button>
                            ) : (
                              label
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleProducts.map((p) => (
                        <tr key={p.id}>
                          <th scope="row">
                            <a href={productPath(p)}>{p.name}</a>
                          </th>
                          <td>{formatYear(p)}</td>
                          <td>{productFamily(p)}</td>
                          <td>
                            {Object.entries(p.specs || {})
                              .filter(([key]) =>
                                /processor|cpu|interface|connectivity|connection|sensor/i.test(
                                  key,
                                ),
                              )
                              .map(([key, value]) => `${key}: ${value}`)
                              .join("; ") || "Not recorded"}
                          </td>
                          <td>
                            {p.imageKind === "diagram"
                              ? "Support diagram"
                              : "—"}
                          </td>
                          <td>
                            <button
                              aria-label={`${compare.includes(p.id) ? "Remove" : "Compare"} ${p.name}`}
                              aria-pressed={compare.includes(p.id)}
                              onClick={() => toggleCompare(p.id)}
                            >
                              {compare.includes(p.id) ? "Remove" : "＋ Compare"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div
                  className={`product-grid ${view === "list" ? "list-view" : ""}`}
                >
                  {visibleProducts.map((p) => (
                    <article
                      key={p.id}
                      className={`product-card ${compare.includes(p.id) ? "in-comparison" : ""}`}
                    >
                      <div
                        className={`product-image family-${p.category.toLowerCase().replaceAll(" ", "-")}`}
                      >
                        <a
                          className="image-open"
                          href={productPath(p)}
                          aria-label={`View ${p.name}`}
                        >
                          <Picture product={p} />
                        </a>
                        <span className="year-tag">{formatYear(p)}</span>
                        {p.imageKind === "diagram" && (
                          <span className="image-kind">Support diagram</span>
                        )}
                        <button
                          className="save-button"
                          aria-label={`${saved.includes(p.id) ? "Unsave" : "Save"} ${p.name}`}
                          aria-pressed={saved.includes(p.id)}
                          onClick={() => toggleSaved(p.id)}
                        >
                          {saved.includes(p.id) ? "♥" : "♡"}
                        </button>
                      </div>
                      <div className="card-body">
                        <div className="card-kicker">
                          {p.category}
                          {statusText(p) && <span>{statusText(p)}</span>}
                          {p.addedAt && recentlyAdded(p.addedAt) && (
                            <time dateTime={p.addedAt}>
                              Added {archiveDate(p.addedAt)}
                            </time>
                          )}
                        </div>
                        <h3>
                          <a className="card-title" href={productPath(p)}>
                            {p.name}
                            <span aria-hidden="true">
                              <Arrow />
                            </span>
                          </a>
                        </h3>
                        <p>{p.description}</p>
                        {storeOnly && p.storeReview && (
                          <div className="store-note">
                            {p.storeReview.availability} ·{" "}
                            {archiveDate(p.storeReview.checkedAt)}
                          </div>
                        )}
                        <div className="card-bottom">
                          <a
                            className="record-link"
                            href={productPath(p)}
                            aria-label={`Full specifications for ${p.name}`}
                          >
                            Full specifications
                          </a>
                          <button
                            className="compare-button"
                            aria-pressed={compare.includes(p.id)}
                            onClick={() => toggleCompare(p.id)}
                            aria-label={`${compare.includes(p.id) ? "Remove" : "Compare"} ${p.name}`}
                          >
                            {compare.includes(p.id) ? "✓ Added" : "＋ Compare"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {filtered.length > 0 && (
                <div className="load-more">
                  <p role="status">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                    {filtered.length} devices
                  </p>
                  <nav className="pagination" aria-label="Collection pages">
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map(
                      (page) => (
                        <a
                          key={page}
                          href={browseHref({ ...browse, page })}
                          aria-label={`Page ${page}`}
                          aria-current={
                            currentPage === page ? "page" : undefined
                          }
                          onClick={(event) => {
                            if (
                              event.button !== 0 ||
                              event.metaKey ||
                              event.ctrlKey ||
                              event.shiftKey ||
                              event.altKey
                            )
                              return;
                            event.preventDefault();
                            updateBrowse({ page });
                            document
                              .getElementById("collection")
                              ?.scrollIntoView();
                          }}
                        >
                          {page}
                        </a>
                      ),
                    )}
                  </nav>
                  <a href="/catalogue/">View the complete static catalogue</a>
                </div>
              )}
              {!filtered.length && (
                <div className="empty-state">
                  <span>⌕</span>
                  <h3>No devices found.</h3>
                  <p>
                    {savedOnly
                      ? "Save a device with the heart button, or try a different filter."
                      : "Try a broader search or explore another era."}
                  </p>
                  <button className="primary" onClick={reset}>
                    Explore all devices <Arrow />
                  </button>
                </div>
              )}
              <div className="collection-end">
                <span>
                  {currentPage < pageCount
                    ? "MORE DEVICES TO DISCOVER"
                    : "YOU’VE REACHED THE END OF THIS COLLECTION"}
                </span>
                <a href="#collection">Back to top ↑</a>
              </div>
            </div>
          </div>
        </section>
        <section className="closing-note">
          <span className="eyebrow">BUILT TO REMEMBER</span>
          <h2>
            Some devices changed the world.
            <br />
            Others just made it more interesting.
          </h2>
          <button onClick={() => setAbout(true)}>
            A note on the archive <Arrow />
          </button>
        </section>
        <Directory />
      </main>
      <footer>
        <span>
          Microsoft Hardware Archive{" "}
          <small>Independent project · Not affiliated with Microsoft</small>
        </span>
        <a
          href="https://github.com/pradeepviswav/Microsoft-Hardware-Archive"
          target="_blank"
          rel="noreferrer"
        >
          Explore on GitHub <Arrow />
        </a>
      </footer>
      {compare.length > 0 && (
        <div className="comparison-tray">
          <div>
            <strong>{compare.length} / 3 selected</strong>
            <span className="tray-names">
              {selected.map((p) => p.name).join(" · ")}
            </span>
          </div>
          <button className="text-button" onClick={() => setCompare([])}>
            Clear
          </button>
          <button
            className="primary"
            disabled={compare.length < 2}
            onClick={() => setComparisonOpen(true)}
          >
            {compare.length < 2 ? "Select one more" : "Compare devices"}
          </button>
        </div>
      )}
      <div className="toast" role="status">
        {message}
      </div>
      {comparisonOpen && (
        <Modal
          title="Compare devices"
          onClose={() => setComparisonOpen(false)}
          wide
        >
          <h2 className="compare-heading">Side by side.</h2>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">
                Comparison of selected devices
              </caption>
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  {selected.map((p) => (
                    <th scope="col" key={p.id}>
                      <div className="table-image">
                        <Picture product={p} />
                      </div>
                      <a href={productPath(p)}>{p.name}</a>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  "Year",
                  "Category",
                  "Family",
                  "Overview",
                  ...Array.from(
                    new Set<string>(
                      selected.flatMap((p) =>
                        Object.keys(recordedSpecifications(p)),
                      ),
                    ),
                  ),
                ].map((row) => (
                  <tr key={row}>
                    <th scope="row">{row}</th>
                    {selected.map((p) => (
                      <td key={p.id}>
                        {row === "Year"
                          ? formatYear(p)
                          : row === "Category"
                            ? p.category
                            : row === "Family"
                              ? productFamily(p)
                              : row === "Overview"
                                ? p.description
                                : recordedSpecifications(p)[row] ||
                                  "Not recorded"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
      {about && <ArchiveAbout onClose={() => setAbout(false)} />}
    </>
  );
}
