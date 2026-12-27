import ArchiveHeader, { AboutContent } from "../components/ArchiveHeader";
import Specifications from "./Specifications";
import TimeCorridor from "../components/TimeCorridor";
import React from "react";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import App from "../App";
import { products, categories } from "../data/products";
import { productFamily } from "../data/families";
import { Product } from "../types";
import {
  siteName,
  productPath,
  categoryPath,
  familyPath,
  eraPath,
  corridorPath,
} from "./urls";
import Directory from "./Directory";
import { imageDescription, socialImage } from "./images";
import Catalogue from "./Catalogue";
import { stories } from "../data/stories";
import Story from "./Story";
import { inventory } from "../data/inventory";
import { archiveDate } from "../data/dates";
import { statusText, releaseStatus, partnerMade } from "../data/status";
import { recordedSpecifications } from "../data/metadata";
import {
  defaults,
  PAGE_SIZE,
  filterProducts,
  browsePagePath,
  allFamilies,
} from "../data/browse";
import {
  citations,
  productMarkdown,
  markdownPath,
  researchDate,
} from "./reference";

type Page = {
  path: string;
  title: string;
  description: string;
  body: string;
  schema: object[];
  image?: string;
  imageAlt?: string;
  modified?: string;
  interactive?: boolean;
  noindex?: boolean;
  record?: boolean;
};
const year = (p: Product) =>
  p.year === null ? "Introduction year unconfirmed" : String(p.year);
const sources = (p: Product) =>
  [p.source, ...(p.additionalSources || [])].filter(Boolean);
const image = (p: Product, eager = false, decorative = false) =>
  p.imageUrl ? (
    <img
      src={p.imageUrl}
      alt={decorative ? "" : imageDescription(p)}
      width="800"
      height="650"
      loading={eager ? "eager" : "lazy"}
    />
  ) : (
    <p className="photo-note">Photo not yet catalogued.</p>
  );
const shell = (children: React.ReactNode, catalogue = false) =>
  renderToStaticMarkup(
    <>
      <a className="skip-link" href="#record-content">
        Skip to content
      </a>
      <ArchiveHeader active={catalogue ? "catalogue" : "static"} />
      <script src="/archive-header.js" defer />
      <main id="record-content" className="static-content">
        {children}
      </main>
      <footer>
        <p>
          Independent hardware history project. Not affiliated with Microsoft.
        </p>
        <a href="/">Back to the archive</a>
      </footer>
    </>,
  );
const crumbs = (items: { name: string; path: string }[]) => (
  <nav className="breadcrumbs" aria-label="Breadcrumb">
    {items.map((c, i) => (
      <React.Fragment key={c.path}>
        {i > 0 && <span aria-hidden="true"> / </span>}
        <a href={c.path}>{c.name}</a>
      </React.Fragment>
    ))}
  </nav>
);
const breadcrumbSchema = (
  origin: string,
  items: { name: string; path: string }[],
) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: origin + c.path,
  })),
});
const listing = (items: Product[]) => (
  <ul className="static-grid">
    {items.map((p) => (
      <li key={p.id}>
        <a href={productPath(p)}>
          {image(p, false, true)}
          <h2>{p.name}</h2>
        </a>
        <p className="eyebrow">
          {year(p)} ·{" "}
          <a href={familyPath(productFamily(p))}>{productFamily(p)}</a>
        </p>
        <p>{p.description}</p>
      </li>
    ))}
  </ul>
);
export function renderPages(origin: string, includeDevices = true): Page[] {
  const pages: Page[] = [];
  const range = products.flatMap((p) => (p.year === null ? [] : [p.year]));
  const homeTitle = `${siteName} — Devices, Specs & History (${Math.min(...range)}–${Math.max(...range)})`;
  pages.push({
    path: "/",
    title: homeTitle,
    ...socialImage(products.find((p) => p.id === 24)!),
    description: `Explore ${products.length} Microsoft hardware records: Surface, Xbox, mice, keyboards, phones and more. Browse recorded specifications, history, photographs and original sources.`,
    body: renderToString(<App />),
    interactive: true,
    schema: [
      {
        "@type": "WebSite",
        "@id": origin + "/#website",
        name: siteName,
        url: origin + "/",
        description: "An independent archive of Microsoft hardware history.",
      },
    ],
  });
  pages[0].schema.push({
    "@type": "Dataset",
    "@id": origin + "/#dataset",
    name: siteName,
    description: `An independent catalogue of ${products.length} hardware records, with recorded specifications, source references and image attribution.`,
    url: origin + "/catalogue/",
    temporalCoverage: `${Math.min(...range)}/${Math.max(...range)}`,
    creator: {
      "@type": "Organization",
      name: "Microsoft Hardware Archive",
      url: "https://github.com/pradeepviswav/Microsoft-Hardware-Archive",
    },
    distribution: [
      {
        "@type": "DataDownload",
        contentUrl: origin + "/llms-full.txt",
        encodingFormat: "text/markdown",
      },
      {
        "@type": "DataDownload",
        contentUrl: origin + "/catalogue.json",
        encodingFormat: "application/json",
      },
    ],
    variableMeasured: [
      "Product name",
      "Introduction or release year",
      "Category",
      "Product family",
      "Recorded specifications",
    ],
  });
  const corridorTitle = `Time Corridor — Hardware across the decades | ${siteName}`;
  const corridorDescription =
    "Explore Microsoft hardware by year across Compute, Mobile, Play and Input, with archive photos and links to complete device records.";
  pages.push({
    path: corridorPath,
    title: corridorTitle,
    description: corridorDescription,
    body: renderToString(<TimeCorridor />),
    interactive: true,
    schema: [
      {
        "@type": "WebPage",
        name: corridorTitle,
        url: origin + corridorPath,
        description: corridorDescription,
      },
      breadcrumbSchema(origin, [
        { name: siteName, path: "/" },
        { name: "Time Corridor", path: corridorPath },
      ]),
    ],
  });
  for (const story of stories) {
    const trail = [
      { name: "Home", path: "/" },
      { name: "Start here", path: "/#start-here" },
      { name: story.title, path: story.path },
    ];
    pages.push({
      path: story.path,
      title: `${story.title} | ${siteName}`,
      description: story.intro,
      ...socialImage(story.cover),
      body: shell(
        <>
          {crumbs(trail)}
          <Story story={story} />
        </>,
      ),
      schema: [
        {
          "@type": "Article",
          headline: story.title,
          description: story.intro,
          url: origin + story.path,
          image: origin + story.cover.imageUrl,
          mentions: story.chapters.map(({ product }) => ({
            "@type": "Product",
            name: product.name,
            url: origin + productPath(product),
          })),
        },
        breadcrumbSchema(origin, trail),
      ],
    });
  }
  const aboutTrail = [
    { name: "Home", path: "/" },
    { name: "About the archive", path: "/about/" },
  ];
  pages.push({
    path: "/about/",
    title: `About the archive | ${siteName}`,
    description:
      "How this independent hardware archive records release dates, product status, sources and photographs.",
    body: shell(
      <>
        {crumbs(aboutTrail)}
        <h1>About the archive</h1>
        <AboutContent />
      </>,
    ),
    schema: [
      {
        "@type": "AboutPage",
        name: "About the archive",
        url: origin + "/about/",
      },
      breadcrumbSchema(origin, aboutTrail),
    ],
  });
  const count = Math.ceil(products.length / PAGE_SIZE);
  for (let page = 2; page <= count; page++)
    pages.push({
      path: browsePagePath(page),
      title: `Hardware Collection — Page ${page} | ${siteName}`,
      description: `Browse page ${page} of ${count} of the Microsoft hardware collection, with device photographs, introduction years and links to recorded specifications.`,
      body: renderToString(<App initialBrowse={{ ...defaults, page }} />),
      interactive: true,
      schema: [
        {
          "@type": "CollectionPage",
          name: `Hardware collection, page ${page}`,
          url: origin + browsePagePath(page),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: filterProducts(defaults)
              .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
              .map((p, i) => ({
                "@type": "ListItem",
                position: (page - 1) * PAGE_SIZE + i + 1,
                name: p.name,
                url: origin + productPath(p),
              })),
          },
        },
        breadcrumbSchema(origin, [
          { name: "Home", path: "/" },
          { name: `Page ${page}`, path: browsePagePath(page) },
        ]),
      ],
    });
  const collection = (
    path: string,
    title: string,
    description: string,
    items: Product[],
    parent?: { name: string; path: string },
  ) => {
    const trail = [
      { name: "Home", path: "/" },
      ...(parent ? [parent] : []),
      { name: title, path },
    ];
    pages.push({
      path,
      title: `${title}${path.startsWith("/families/") ? " Family" : path.startsWith("/categories/") ? " Category" : ""} — Specs & History | ${siteName}`,
      description,
      body: shell(
        <>
          {crumbs(trail)}
          <h1>{title}</h1>
          <p className="static-intro">{description}</p>
          <p>
            {items.length} recorded {items.length === 1 ? "device" : "devices"}.
          </p>
          {path === "/catalogue/" ? (
            <Catalogue items={items} />
          ) : (
            listing(items)
          )}
          <Directory />
        </>,
        path === "/catalogue/",
      ),
      schema: [
        {
          "@type": "CollectionPage",
          name: title,
          url: origin + path,
          description,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: p.name,
              url: origin + productPath(p),
            })),
          },
        },
        breadcrumbSchema(origin, trail),
      ],
    });
  };
  collection(
    "/catalogue/",
    "Complete Microsoft hardware catalogue",
    "Jump to a decade or browse from newest to oldest. Devices with no confirmed year appear under Undated.",
    filterProducts(defaults),
  );
  for (const category of categories.filter((c) => c !== "All"))
    collection(
      categoryPath(category),
      category,
      `Explore the ${category} collection: Microsoft hardware models, recorded specifications, release history and original documentation.`,
      products.filter((p) => p.category === category),
      { name: "All devices", path: "/catalogue/" },
    );
  for (const family of [...new Set(products.map(productFamily))].sort())
    collection(
      familyPath(family),
      family,
      `Explore ${family} models and generations. Compare recorded specifications, introduction years, historical notes and linked research sources.`,
      products.filter((p) => productFamily(p) === family),
      { name: "All devices", path: "/catalogue/" },
    );
  for (const decade of [
    ...new Set(range.map((y) => Math.floor(y / 10) * 10)),
  ].sort())
    collection(
      eraPath(decade),
      `${decade}s Microsoft hardware`,
      `Explore Microsoft hardware introduced or released during ${decade}–${decade + 9}, including recorded model details and historical sources.`,
      products.filter(
        (p) => p.year !== null && p.year >= decade && p.year < decade + 10,
      ),
    );
  const undated = products.filter((p) => p.year === null);
  if (undated.length)
    collection(
      "/eras/undated/",
      "Undated Microsoft hardware",
      "These devices have no confirmed introduction or release year. Each entry lists the evidence available so far.",
      undated.sort((a, b) => a.name.localeCompare(b.name)),
    );
  if (includeDevices)
    for (const p of inventory) pages.push(devicePage(p, origin));
  pages.push({
    path: "/404.html",
    title: `Page not found | ${siteName}`,
    description:
      "This archive page does not exist. Browse the catalogue to find a device.",
    body: shell(
      <>
        <h1>Page not found</h1>
        <p>The requested archive record could not be found.</p>
        <a href="/catalogue/">Browse all devices</a>
      </>,
    ),
    schema: [],
    noindex: true,
  });
  return pages;
}

function RecordGallery({ product }: { product: Product }) {
  const { gallery = [], name } = product;
  if (!gallery.length) {
    return (
      <div className="record-placeholder">
        <strong>{product.year ?? product.category}</strong>
        {image(product)}
      </div>
    );
  }
  return (
    <>
      <a
        className="record-enlarge"
        href={gallery[0].url}
        aria-label={`Open full image of ${name}`}
      >
        {image(product, true)}
        <span aria-hidden="true">↗</span>
      </a>
      {gallery.length > 1 && (
        <div className="record-thumbs" role="group" aria-label="Product images">
          {gallery.map((item, index) => {
            const view = index ? item.note : null;
            return (
              <a
                key={item.url}
                href={item.url}
                aria-label={`View image ${index + 1} of ${gallery.length} · ${view || name}`}
                aria-current={index === 0 ? "true" : undefined}
              >
                <img
                  src={item.thumbnail || item.url}
                  alt={view ? `${name} — ${view}` : imageDescription(product)}
                  width="80"
                  height="64"
                  loading="lazy"
                />
              </a>
            );
          })}
        </div>
      )}
      <figcaption aria-live="polite" aria-atomic="true">
        {gallery.map((item, index) => (
          <div key={item.url} data-gallery-credit>
            {gallery.length > 1 && (
              <strong>
                {index + 1} / {gallery.length}{" "}
              </strong>
            )}
            {item.note && <>{item.note} </>}
            Credit — {item.credit}.{" "}
            <a href={item.source}>Original image source</a>{" "}
            {item.license && <a href={item.license}>Image license</a>}
          </div>
        ))}
      </figcaption>
    </>
  );
}

function devicePage(p: Product, origin: string): Page {
  const path = productPath(p),
    family = productFamily(p),
    trail = [
      { name: "Home", path: "/" },
      { name: p.category, path: categoryPath(p.category) },
      { name: p.name, path },
    ];
  const lineage = products
    .filter((other) => productFamily(other) === family)
    .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.id - b.id);
  const position = lineage.findIndex((other) => other.id === p.id);
  const previous = lineage[position - 1],
    next = lineage[position + 1];
  const related = lineage.filter((other) => other.id !== p.id);
  const cite = citations(p, origin);
  const evidence = sources(p);
  const modified = [p.researchedAt, p.addedAt, p.storeReview?.checkedAt]
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);
  const brand =
    p.manufacturer ||
    (p.name.startsWith("Samsung")
      ? "Samsung"
      : p.name.startsWith("Nokia")
        ? "Nokia"
        : p.name.includes("HTC")
          ? "HTC"
          : "Microsoft");
  return {
    path,
    title: `${p.name}${p.year === null ? "" : ` (${p.year})`} — Specs & History | ${siteName}`,
    description: p.description,
    ...socialImage(p),
    modified,
    record: true,
    body: shell(
      <article className="record" data-device-id={p.id}>
        {crumbs(trail)}
        <section className="record-hero" id="overview">
          <div>
            <div className="eyebrow">
              <a href={familyPath(family)}>{family}</a>
              {statusText(p) && <> · {statusText(p)}</>}
            </div>
            <h1>
              {p.name}
              {p.year !== null && (
                <span className="record-year"> ({p.year})</span>
              )}
            </h1>
            <p className="static-intro">{p.description}</p>
            {p.storeReview && (
              <p className="record-note">
                {p.storeReview.availability} in the US when last verified on{" "}
                <time dateTime={p.storeReview.checkedAt}>
                  {archiveDate(p.storeReview.checkedAt)}
                </time>
                . <a href={p.storeReview.source}>Check current stock ↗</a>
              </p>
            )}
            <div className="record-actions">
              <a className="primary" href="#specifications">
                View specs ↓
              </a>
              <button type="button" hidden data-selection="archive-saved">
                Save
              </button>
              <button type="button" hidden data-selection="archive-comparison">
                Compare
              </button>
            </div>
            <p
              className="record-note"
              aria-live="polite"
              data-selection-message
            ></p>
          </div>
          <figure className="record-photo" id="diagrams">
            <RecordGallery product={p} />
          </figure>
        </section>
        <nav className="record-sections" aria-label="Entry sections">
          <a href="#overview">Overview</a>
          {p.highlight && <a href="#highlights">Highlights</a>}
          <a href="#specifications">Specifications</a>
          {p.video && <a href="#video">Video</a>}
          <a href="#sources">Sources</a>
          <a href="#citation">Cite this entry</a>
          <a href={markdownPath(p)}>Markdown ↗</a>
        </nav>
        {p.highlight && (
          <section id="highlights">
            <h2>Microsoft highlights</h2>
            <p>{p.highlight.text}</p>
            <a href={p.highlight.source}>Read the Microsoft source ↗</a>
          </section>
        )}
        {p.video && (
          <section id="video">
            <h2>Introducing {p.name}</h2>
            <div className="record-video">
              <button
                hidden
                data-video={p.video.id}
                type="button"
                aria-label={`Play introduction to ${p.name} on YouTube`}
              >
                ▶ Play video
              </button>
              <div>
                <a href={`https://www.youtube.com/watch?v=${p.video.id}`}>
                  Watch on YouTube ↗
                </a>
                {" · "}
                <a href={p.video.source}>Microsoft event page</a>
              </div>
            </div>
          </section>
        )}
        <Specifications product={p} />
        <section id="sources">
          <h2>Research sources</h2>
          {p.addedAt && (
            <p className="record-note">
              Added to the archive on{" "}
              <time dateTime={p.addedAt}>{archiveDate(p.addedAt)}</time>
            </p>
          )}
          {evidence.length ? (
            <ul>
              {evidence.map((s) => (
                <li key={s!.url}>
                  <a href={s!.url}>{s!.title}</a>
                  {s!.kind && <span> · {s!.kind}</span>}
                  {s!.publishedAt && (
                    <span>
                      {" "}
                      · Published{" "}
                      <time dateTime={s!.publishedAt}>{s!.publishedAt}</time>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              This historical description comes from the original archive and
              has not been independently reverified. Additional specifications
              have not been recorded.
            </p>
          )}
          {researchDate(p) && (
            <p>
              Research date:{" "}
              <time dateTime={researchDate(p)!}>{researchDate(p)}</time>.
            </p>
          )}
        </section>
        <section id="citation">
          <h2>Cite this entry</h2>
          <p>
            Research date: {researchDate(p) || "Not recorded"}. Research dates
            are not release dates or source publication dates.
          </p>
          <details open>
            <summary>Markdown citation</summary>
            <pre id="citation-markdown">
              <code>{cite.markdown}</code>
            </pre>
            <button hidden data-copy="citation-markdown">
              Copy Markdown citation
            </button>
          </details>
          <details>
            <summary>BibTeX citation</summary>
            <pre id="citation-bibtex">
              <code>{cite.bibtex}</code>
            </pre>
            <button hidden data-copy="citation-bibtex">
              Copy BibTeX citation
            </button>
          </details>
          <p id="citation-status" role="status" aria-live="polite" />
        </section>
        {(p.predecessor || p.successor) && (
          <section aria-label="Documented model relationships">
            <h2>Documented model relationships</h2>
            {[
              ["Predecessor", p.predecessor],
              ["Successor", p.successor],
            ].map(([label, id]) => {
              const other = products.find((other) => other.id === id);
              return other ? (
                <p key={String(label)}>
                  {label}: <a href={productPath(other)}>{other.name}</a>
                </p>
              ) : null;
            })}
          </section>
        )}
        <nav
          className="family-navigation"
          aria-label="Browse this product family"
        >
          <p>
            Chronological browsing within {family}. Records with unknown years
            appear last. Adjacent entries are not necessarily direct
            predecessors or successors.
          </p>
          {previous && (
            <a rel="prev" href={productPath(previous)}>
              ← {previous.name} ({year(previous)})
            </a>
          )}
          {next && (
            <a rel="next" href={productPath(next)}>
              {next.name} ({year(next)}) →
            </a>
          )}
          <small>Use ← / → keys when focus is outside controls.</small>
        </nav>

        <p>
          <a href={categoryPath(p.category)}>Browse all {p.category}</a> ·{" "}
          <a href={familyPath(family)}>Explore the {family} family</a>
          {p.year !== null && (
            <>
              {" "}
              ·{" "}
              <a href={eraPath(Math.floor(p.year / 10) * 10)}>
                More {Math.floor(p.year / 10) * 10}s hardware
              </a>
            </>
          )}
        </p>
        {related.length > 0 && (
          <section>
            <h2>Related {family} devices</h2>
            <ul>
              {related.map((other) => (
                <li key={other.id}>
                  <a href={productPath(other)}>{other.name}</a> · {year(other)}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p>
          <a className="primary" href="/#collection">
            Search and compare in the interactive collection
          </a>
        </p>
      </article>,
    ),
    schema: [
      {
        "@type": "WebPage",
        "@id": origin + path,
        name: p.name,
        url: origin + path,
        description: p.description,
        ...(modified ? { dateModified: modified } : {}),
        mainEntity: {
          "@type": "Product",
          name: p.name,
          description: p.description,
          category: p.category,
          model: p.name,
          ...(p.launchDate ? { releaseDate: p.launchDate } : {}),
          brand: { "@type": "Brand", name: brand },
          url: origin + path,
          ...(p.gallery?.length
            ? { image: p.gallery.map((item) => new URL(item.url, origin).href) }
            : {}),
          additionalProperty: Object.entries(recordedSpecifications(p)).map(
            ([name, value]) => ({ "@type": "PropertyValue", name, value }),
          ),
        },
      },
      {
        "@type": "TechArticle",
        "@id": origin + path + "#article",
        headline: p.name,
        description: p.description,
        url: origin + path,
        ...(modified ? { dateModified: modified } : {}),
        citation: evidence.map((source) => source!.url),
        about: { "@type": "Product", name: p.name },
      },
      breadcrumbSchema(origin, trail),
    ],
  };
}

export function developmentRecord(path: string, origin: string) {
  const p = inventory.find((item) => productPath(item) === path);
  const page = p
    ? devicePage(p, origin)
    : renderPages(origin, false).find((item) => item.path === path);
  if (!page) return;
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${page.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</title><link rel="stylesheet" href="/styles.css"></head><body>${page.body}${page.record ? '<script defer src="/record.js"></script>' : ""}</body></html>`;
}

export function renderExports(origin: string) {
  const references = [...inventory]
    .sort((a, b) => a.id - b.id)
    .map((p) => productMarkdown(p, origin));
  const llms = `# ${siteName}\n\n> Independent historical catalogue of ${products.length} hardware records. Specifications and dates may be incomplete; consult each entry's original sources.\n\n## Complete reference export\n- [All hardware records in Markdown](${origin}/llms-full.txt)\n- [Complete structured JSON inventory](${origin}/catalogue.json)\n- [Complete HTML catalogue](${origin}/catalogue/)\n- [Sitemap](${origin}/sitemap.xml)\n\n## Product families\n${allFamilies.map((f) => `- [${f}](${origin + familyPath(f)})`).join("\n")}\n\n## Research and attribution\nResearch dates describe archive review, not exact release dates or source publication dates. The archive is a curated selection, not an exhaustive product database. No blanket data or image license is declared; preserve linked source attribution and verify reuse rights with original owners.\n`;
  return [
    {
      path: "/catalogue.json",
      body: JSON.stringify(
        {
          schemaVersion: 1,
          recordCount: inventory.length,
          records: inventory.map((p) => ({
            ...p,
            releaseStatus: releaseStatus(p),
            partnerMade: partnerMade(p),
            url: origin + productPath(p),
          })),
        },
        null,
        2,
      ),
    },
    { path: "/llms.txt", body: llms },
    {
      path: "/llms-full.txt",
      body:
        `# ${siteName} — Complete reference\n\n${products.length} records. Original image and product rights remain with their respective owners. No blanket dataset license is declared.\n\n` +
        references.join("\n---\n\n"),
    },
    ...inventory.map((p) => ({
      path: markdownPath(p),
      body: productMarkdown(p, origin),
    })),
  ];
}
