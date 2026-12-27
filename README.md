# Microsoft Hardware Archive

An independent, responsive collection of Microsoft devices and selected Windows Phone partner hardware, spanning 1980–2026, with 256 records across 22 product categories.

## Run locally

Requires Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No API key or account is required.

```sh
npm run check    # TypeScript
npm run build    # Production output in dist/
npm run preview # Preview production output
npm test        # Browser regression tests
```

The Playwright configuration uses `/usr/bin/chromium`. Set `CHROMIUM_PATH` to your local Chrome/Chromium executable if it is installed elsewhere. Tests start Vite automatically when needed.

## Explore

Search device names, descriptions, families, years, or recorded USB and part identifiers. Combine family and era filters, sort chronologically or alphabetically, and switch between grid and list views. Search covers the full catalogue; follow the numbered page links to browse beyond the first 24 records. The Microsoft Store selection filter shows accessories from the researched Store page, without making stock claims. Use the heart button to save devices in this browser. Compare two or three devices. The comparison stays in this tab while you visit individual device pages. Press `/` to focus search. Dialogs support Escape, keyboard focus containment, and focus restoration.

Saved devices and theme preferences use local storage when available. Nothing is sent to a server. There are no seeded user reviews or placeholder shopping links.

## Content and provenance

- `data/products.ts`: original historical collection, with targeted corrections to Xbox Live, Arc Touch naming, and Natural Keyboard Elite identification.
- `data/catalogue.ts`: 136 researched additions with specifications, primary/secondary source links, local image attribution, and explicit missing-photo states. See [collection expansion notes](docs/COLLECTION_EXPANSION.md) and `data/catalogue-provenance.json`.
- `data/recent.ts`: five sourced 2026 additions, researched on 9 November 2026. Source announcements and introduction dates are displayed in product details. This is a selection, not a complete or automatically updated catalog.
- `data/images.ts` and `IMAGE_SOURCES.md`: image attribution and original source links. Images are stored locally, resized, and optimized. Wikimedia attribution and license links are shown in device details; Microsoft editorial photographs retain their source links.

Historical descriptions without an announcement link are labeled as historical entries rather than newly verified content. Models and availability vary by region. To add an entry, include a stable ID, a supported model year (or `null` when unconfirmed), recorded specifications, and source links. Add a photo or diagram only when its exact model and image credit can be established. Add recorded specifications only when supported by that source.

## Design

The interface uses locally built CSS, sage and forest accents, editorial typography, visible comparison and save controls, responsive family navigation, reduced-motion support, dark mode, and native accessible dialogs. It does not require a CSS CDN or a generative API at runtime.

This project is not affiliated with Microsoft. Product names and images remain the property of their respective owners.

The original Surface tabletop and Samsung SUR40 are catalogued in `data/tabletop.ts`, under the distinct **Surface Tabletop / PixelSense** product line. Their dated Microsoft sources distinguish announcement and shipping years. Both have credited images in the reference media catalogue.

## Complete inventory and research updates

`data/catalogue-provenance.json` now covers **all** source collections, including
legacy, recent, tabletop and researched additions. Regenerate it with
`npm run catalogue:manifest` after editing records. The production build also
exports `/catalogue.json` with canonical URLs and `/llms-full.txt` in Markdown.
Unknown metadata remains null; historical MSRP includes its dated regional
source. Source webpages are stored separately from local image URLs.

See [coverage and follow-up audits](docs/COVERAGE_AUDIT.md) for catalogue additions,
source methodology, disputed names, unconfirmed dates and remaining media gaps.

## Device reference pages

The collection, Time Corridor and generated pages share stable product IDs and image credits. Follow a card image, title or specifications link to open its full page at `/devices/<slug>/`. The optional Fly in control in Time Corridor still opens the photo viewer.

- Maintain primary image paths, credits and licence links in [reference media](data/reference-media.json) or the original product record. The collection and Time Corridor continue to use this image.
- Add extra views by product ID in [gallery.json](data/gallery.json). Each view has a local full-size WebP, thumbnail, pixel dimensions, caption, credit, source page and optional licence link. Store both files under `public/images/gallery/`. The first image is included automatically. See [image sources](IMAGE_SOURCES.md) for selection and attribution details.
- Supplement the collection summaries in [device details](data/device-details.json). Keys are product IDs. New values in `specs` override summary fields with the same label. Preserve the source list, specify model variants and leave out undocumented values.
- [The inventory](data/inventory.ts) combines these records for static HTML, JSON-LD, Markdown, JSON and the on-demand comparison. The main grid uses the shorter summaries. Highlights paraphrase linked Microsoft material. For video, supply the 11-character YouTube ID and link the Microsoft event page in the record’s sources. The player is created only after a visitor selects Play.
- Run `npm run catalogue:manifest` after data edits, followed by `npm run check`, `npm test`, `npm run build` and `npm run test:seo`.

## Keeping browse information current

- Set `addedAt` to the date a record joins the archive. Cards show this date for the first 30 days. New research, stock checks and gallery edits leave the date unchanged.
- Use `year: null` for an unconfirmed introduction year. The Undated filter, catalogue section and era page use this value.
- Check release and manufacturer information for each new record. Prototype and specialist program classifications live in `data/status.ts`. Partner-made devices can also appear in a release filter. Keep old family paths stable when changing display labels.
- For US Store listings, run `npm run catalogue:manifest`, then `npm run store:verify` with curl and internet access. The checker reads the matching US product's structured offers. It writes a dated snapshot only when every listing has a recognised offer. Review the changes and regenerate the catalogue manifest. The build itself never refreshes stock.
- Update `seo/image-descriptions.json` when changing a primary image. Each fragment follows the device name in social previews. Story chapters use stable IDs from `data/stories.ts`.
