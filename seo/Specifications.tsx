import { Product } from "../types";
import { recordedSpecifications } from "../data/metadata";
import { productFamily } from "../data/families";

const sections = [
  [
    "Performance & storage",
    /processor|cpu|chipset|system.on.chip|graphics|\bgpu\b|\bram\b|memory|storage|flash drive|comput(e|ing)|expansion/i,
  ],
  [
    "Display, cameras & audio",
    /display|screen|aspect ratio|panel type|pixel|refresh|camera|optics|lens|frame rate|megapixel|video|image resolution|focus|zoom|field of view|audio|microphone|speaker|sound|headphone|driver|impedance|radio tuner/i,
  ],
  [
    "Input & interaction",
    /input|track|wheel|control|button|scroll|pressure|layout|gesture|switch|axes|feedback|sensor|keys|keyboard|palm rest|touchpad|optical|dpi|pen\b|biometrics|sensitivity|motion|sensing|hat switch|polling/i,
  ],
  [
    "Connections & compatibility",
    /port|connect|interface|usb|wireless|wi-fi|radio|bluetooth|compatib|network|ethernet|frequency band|host|operating system|software|security|platform|modem|sync|adapter|receiver|power delivery|antenna/i,
  ],
  [
    "Power & physical design",
    /power|batter|charg|size|dimension|depth|diameter|width|height|weight|mass|material|finish|colour|color|exterior|mount|grip|cable|protection|shape|stand|design|form factor|hinge|lighting|wrist|enclosure/i,
  ],
  ["Other features", /./],
] as const;

const archiveField =
  /^(manufacturer|launch date|part number|historical msrp|lifecycle|usb identifiers|record scope|status|product status|added to archive|microsoft store \(us\)|fcc identifiers|introduction|.* sku)$/i;

export default function Specifications({ product }: { product: Product }) {
  const archive: Record<string, string> = {
    "Introduction / release year": product.year?.toString() ?? "Unconfirmed",
    Category: product.category,
    "Product family": productFamily(product),
  };
  const groups: { title: string; rows: Record<string, string> }[] =
    sections.map(([title]) => ({ title, rows: {} }));
  for (const [key, value] of Object.entries(recordedSpecifications(product))) {
    const group = sections.findIndex(([, pattern]) => pattern.test(key));
    const target =
      archiveField.test(key) || group < 0 ? archive : groups[group].rows;
    target[key] = value;
  }
  groups.push({ title: "Archive information", rows: archive });
  return (
    <section id="specifications">
      <h2>Technical specifications</h2>
      <p className="record-note">
        {product.lifecycle?.status === "unreleased"
          ? "These details describe a prototype or announced design."
          : "Specifications reflect documented models. Options can vary by region and configuration."}
      </p>
      <table className="record-specs">
        <caption className="sr-only">
          {product.name} technical specifications
        </caption>
        <colgroup>
          <col className="record-field" />
          <col />
        </colgroup>
        {groups
          .filter((group) => Object.keys(group.rows).length)
          .map(({ title, rows }) => (
            <tbody key={title}>
              <tr>
                <th className="record-group" scope="rowgroup" colSpan={2}>
                  {title}
                </th>
              </tr>
              {Object.entries(rows).map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          ))}
      </table>
      {product.dateLabel && <p className="record-note">{product.dateLabel}</p>}
    </section>
  );
}
