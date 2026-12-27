import { products } from "./products";

function device(id: number) {
  const product = products.find((p) => p.id === id);
  if (!product) throw new Error(`Missing story device ${id}`);
  return product;
}

export const stories = [
  {
    path: "/stories/intellimouse/",
    title: "How the IntelliMouse got its shape",
    family: "IntelliMouse",
    cover: device(39),
    intro:
      "Look at the wheel, the thumb rest and the underside. Each tells a different part of the IntelliMouse story.",
    chapters: [
      {
        product: device(36),
        title: "A wheel between two buttons",
        text: "Reading a long document used to mean moving the pointer over to a narrow scroll bar. The first IntelliMouse put a clickable wheel under the index finger. You could roll through the page while keeping the pointer on the line you were reading.",
      },
      {
        product: device(39),
        title: "The ball disappears",
        text: "Turn the Explorer over and the biggest change comes into view. An optical sensor tracked the desk, doing away with the rolling ball and the rollers that collected lint. On top, two new buttons tucked into the thumb rest put browser navigation within reach.",
      },
      {
        product: device(235),
        title: "A wheel that leans sideways",
        text: "Wide spreadsheets posed a problem for a wheel that only rolled forward and back. The Explorer 4.0 added a sideways tilt, so a finger could move across columns as well as down rows.",
      },
      {
        product: device(42),
        title: "A familiar grip returns",
        text: "For the Classic, Microsoft returned to the Explorer 3.0 profile. Compare the long slope towards the front buttons and the scooped left side with the earlier Explorer. Inside, a BlueTrack sensor took over tracking duties.",
      },
      {
        product: device(43),
        title: "A gaming sensor in the same silhouette",
        text: "The Pro kept the curved grip and brought in a gaming sensor. One of the easiest changes to spot is at the back, where the glow of the tail light became customisable.",
      },
    ],
  },
  {
    path: "/stories/surface-pro/",
    title: "The changing angles of Surface Pro",
    family: "Surface Pro",
    cover: device(108),
    intro:
      "Follow the kickstand, the screen and the pen through six designs for a computer that moves between a desk and your hands.",
    chapters: [
      {
        product: device(95),
        title: "A PC balanced on a kickstand",
        text: "The original Pro fitted an Intel processor and desktop Windows behind a 10.6-inch screen. A hinged flap at the back held the display upright, leaving the keyboard cover free to fold away.",
      },
      {
        product: device(9),
        title: "A lower angle for drawing",
        text: "Surface Pro 3 stretched the screen to 12 inches and changed its proportions from 16:9 to 3:2. The continuously adjustable stand could lean back for drawing or sit upright for typing. The taller screen also left more room for a page in portrait orientation.",
      },
      {
        product: device(19),
        title: "The pen gets a home",
        text: "The thinner Pro X paired an Arm-based SQ1 chip with mobile broadband. Its optional Signature Keyboard hid a charging cradle for the flat Slim Pen just above the keys. Fold the keyboard against the display and the pen travelled inside.",
      },
      {
        product: device(104),
        title: "Faster ink on a larger screen",
        text: "A 13-inch panel with a refresh rate of up to 120 Hz made it easier to follow a pen stroke as it appeared. The Pro 8 also brought the keyboard’s pen storage to the Intel line.",
      },
      {
        product: device(108),
        title: "The pen moves to the back",
        text: "The compact 12-inch Pro moved charging to the back of the tablet. A magnetic attachment holds the Slim Pen there, so you can leave the keyboard at home and still carry a charged pen.",
      },
      {
        product: device(21),
        title: "A wider view on calls",
        text: "The 13-inch 12th Edition widened the view from the front camera. Prop it up on a table and more of the people around it can fit in the frame. The kickstand that once held a small PC upright now helps point a Quad HD camera around the room.",
      },
    ],
  },
];
