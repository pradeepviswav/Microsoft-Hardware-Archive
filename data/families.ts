import { Product } from "../types";

// Give residual groups distinct display names while keeping their published URLs.
export const familyLabels: Record<string, string> = {
  Mice: "Other mice",
  Keyboards: "Other keyboards",
  Accessories: "Other accessories",
  Audio: "Other audio",
  Phones: "HTC Windows Phone",
  "Expansion Cards": "PC expansion boards",
  Trackballs: "Microsoft trackballs",
  Security: "Fingerprint readers",
  Development: "Windows developer kits",
  Toys: "ActiMates",
  "Research Prototypes": "TouchLight",
  "Mixed Reality": "IVAS",
  Webcams: "RoundTable",
};

/** Product lines sit inside broad navigation categories; generations remain individual records. */
export function productFamily(product: Product): string {
  const name = product.name;
  const rules: [RegExp, string][] = [
    [
      /Surface 1\.0 \(tabletop\)|Samsung SUR40/,
      "Surface Tabletop / PixelSense",
    ],
    [/Surface Neo/, "Surface Neo"],
    [
      /^Microsoft (Mouse(?: 2\.0| \(Gray-Eyed\)| \(Dove Bar\))?|Serial Mouse|Bus Mouse)$/,
      "Original Microsoft mice",
    ],
    [/^Surface (Slim )?Pen/, "Surface pens"],
    [/^Surface (?:Precision |Mobile )?Mouse/, "Surface mice"],
    [/^Surface .*Keyboard/, "Surface keyboards"],
    [/^Microsoft Universal .*Keyboard/, "Universal keyboards"],
    [/^Microsoft Wedge /, "Wedge peripherals"],
    [/^Microsoft Explorer (Mini )?Mouse/, "Explorer mice"],
    [/MSN Companion/, "MSN Companion"],
    [/Natural.*Mouse/i, "Natural mice"],
    [/Bluetooth (Mobile|Notebook) Mouse/, "Bluetooth mobile mice"],
    [/Comfort Curve Keyboard/, "Comfort Curve keyboards"],
    [/Digital Media.*Keyboard/, "Digital Media keyboards"],
    [/Wireless Entertainment Desktop/, "Wireless Entertainment desktops"],
    [/Surface Pro/, "Surface Pro"],
    [/Surface Laptop Studio/, "Surface Laptop Studio"],
    [/Surface Laptop Go/, "Surface Laptop Go"],
    [/Surface Laptop SE/, "Surface Laptop SE"],
    [/Surface Laptop Ultra/, "Surface Laptop Ultra"],
    [/Surface Laptop/, "Surface Laptop"],
    [/Surface Book/, "Surface Book"],
    [/Surface Studio/, "Surface Studio"],
    [/Surface Go/, "Surface Go"],
    [/Surface Duo/, "Surface Duo"],
    [/Surface Hub/, "Surface Hub"],
    [/^Surface (RT|2|3)$/, "Surface RT and Surface tablets"],
    [/IntelliMouse/i, "IntelliMouse"],
    [/Natural.*Keyboard/i, "Natural keyboards"],
    [/Sculpt/, "Sculpt peripherals"],
    [/SideWinder/i, "SideWinder"],
    [/Arc.*Mouse/, "Arc mice"],
    [/LifeCam/, "LifeCam"],
    [/LifeChat/, "LifeChat"],
    [
      /^Microsoft Modern (Webcam|USB|Wireless Headset)/,
      "Microsoft Modern meeting accessories",
    ],
    [/Lumia/, "Lumia"],
    [/Kin (ONE|TWO)/, "Kin"],
    [/HoloLens/, "HoloLens"],
    [/Kinect/, "Kinect sensors"],
    [/Microsoft Band/, "Microsoft Band"],
    [/Zune/, "Zune"],
    [/Broadband/, "Broadband Networking"],
    [/Xbox Adaptive/, "Xbox adaptive inputs"],
    [/Xbox Elite/, "Xbox Elite controllers"],
    [/Xbox Wireless Controller/, "Xbox wireless controllers"],
    [/Xbox Wireless Headset/, "Xbox audio"],
    [/Xbox Series/, "Xbox Series X|S"],
    [/Xbox One/, "Xbox One"],
    [/Xbox 360/, "Xbox 360"],
    [/^Xbox$/, "Original Xbox"],
    [/Microsoft Adaptive/, "Microsoft Adaptive Accessories"],
    [/Surface Headphones/, "Surface Headphones"],
    [/Surface Earbuds/, "Surface Earbuds"],
    [/Dock/, "Docks and connectivity"],
  ];
  return (
    rules.find(([pattern]) => pattern.test(name))?.[1] ??
    familyLabels[product.category] ??
    product.category
  );
}
