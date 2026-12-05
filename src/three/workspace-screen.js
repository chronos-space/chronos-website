import * as THREE from "three";

// This real, executable example is business software, not an actuator controller.
export function summarizeOrders(orders) {
  const open = orders.filter((order) => order.status !== "done");
  return {
    open: open.length,
    hours: open.reduce((total, order) => total + order.estimateHours, 0),
  };
}
export const DEMO_ORDERS = [
  {
    ref: "WO-001",
    title: "Client portal",
    status: "in progress",
    estimateHours: 6,
  },
  {
    ref: "WO-002",
    title: "Data integration",
    status: "review",
    estimateHours: 3.5,
  },
  { ref: "WO-003", title: "Monthly export", status: "done", estimateHours: 2 },
];

export function createSoftwareScreen() {
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = 900;
  const c = canvas.getContext("2d"),
    texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const summary = summarizeOrders(DEMO_ORDERS);
  let last = -1;
  const text = (
    value,
    x,
    y,
    color = "#9bb2bf",
    size = 22,
    font = "monospace",
  ) => {
    c.fillStyle = color;
    c.font = `${size}px ${font}`;
    c.fillText(value, x, y);
  };
  const line = (x, y, w, color = "#243b49") => {
    c.fillStyle = color;
    c.fillRect(x, y, w, 1);
  };
  function update(active) {
    const state = active ? 1 : 0;
    if (state === last) return;
    last = state;
    c.fillStyle = "#0b151d";
    c.fillRect(0, 0, 1440, 900);
    c.fillStyle = "#182a36";
    c.fillRect(0, 0, 1440, 62);
    text("CHRONOS / DEVELOPMENT", 28, 40, "#e3ecef", 23);
    text("LOCAL EXAMPLE", 1190, 40, "#8faab9", 19);
    c.fillStyle = "#10202b";
    c.fillRect(0, 62, 235, 790);
    text("PROJECT FILES", 26, 112, "#7695a7", 18);
    text("service-workspace", 26, 168, "#e3ecef", 21);
    for (const [i, file] of [
      "src/",
      "  orders.js",
      "  routes.js",
      "  client.js",
      "tests/",
      "  orders.test.js",
      "package.json",
    ].entries()) {
      if (i === 1) {
        c.fillStyle = "#243b49";
        c.fillRect(12, 208, 210, 44);
      }
      text(file, 28, 210 + i * 48, i === 1 ? "#e3ecef" : "#91a9b7", 21);
    }
    c.fillStyle = "#1a2b36";
    c.fillRect(235, 62, 760, 58);
    line(235, 119, 760);
    text("orders.js", 263, 100, "#e3ecef", 23);
    text("JavaScript", 814, 100, "#7391a4", 18);
    const source = summarizeOrders.toString().split("\n");
    source.forEach((sourceLine, i) => {
      const y = 174 + i * 32;
      text(String(i + 1).padStart(2, " "), 256, y, "#526d7e", 18);
      let x = 309;
      const tokens =
        sourceLine.match(
          /'[^']*'|\b(?:export|function|const|return)\b|\b(?:filter|reduce|length|hours|open)\b|[^'\w]+|\w+/g,
        ) || [];
      for (const token of tokens) {
        const color = token.startsWith("'")
          ? "#c49c86"
          : /^(export|function|const|return)$/.test(token)
            ? "#d17b70"
            : /^(filter|reduce|length|hours|open)$/.test(token)
              ? "#8fb8ca"
              : "#d6e3e9";
        text(token, x, y, color, 20);
        x += c.measureText(token).width;
      }
    });
    if (active) {
      c.fillStyle = "#c9dce5";
      c.fillRect(310, 581, 2, 23);
    }
    line(254, 610, 724);
    text("TEST OUTPUT", 264, 652, "#6f91a4", 18);
    text("orders.test.js", 264, 695, "#d8e5eb", 20);
    text("summary matches sample records", 264, 734, "#8eafbd", 19);
    text(
      `${summary.open} open orders / ${summary.hours} estimated hours`,
      264,
      774,
      "#93b7c8",
      19,
    );
    c.fillStyle = "#10212b";
    c.fillRect(995, 62, 445, 790);
    line(995, 119, 445);
    text("APPLICATION PREVIEW", 1020, 101, "#93afbd", 18);
    text("Work orders", 1020, 172, "#e3ecef", 31, "sans-serif");
    text("Sample business application", 1020, 208, "#829eaf", 19);
    text(String(summary.open), 1020, 279, "#e3ecef", 44);
    text("OPEN", 1080, 277, "#7899aa", 18);
    text(String(summary.hours), 1220, 279, "#c77970", 36);
    text("HOURS", 1320, 277, "#7899aa", 17);
    line(1020, 314, 390);
    DEMO_ORDERS.forEach((order, i) => {
      const y = 361 + i * 115;
      text(order.ref, 1020, y, "#708fa1", 17);
      text(order.title, 1020, y + 33, "#d9e6ec", 24, "sans-serif");
      text(
        order.status,
        1020,
        y + 64,
        order.status === "done" ? "#839eaa" : "#aebfc8",
        18,
      );
      line(1020, y + 83, 390);
    });
    c.fillStyle = "#243b49";
    c.fillRect(0, 852, 1440, 48);
    text("JavaScript   /   UTF-8", 24, 883, "#a7bdc9", 18);
    text("ILLUSTRATIVE BUILD / 3 SAMPLE RECORDS", 1000, 883, "#a7bdc9", 16);
    texture.needsUpdate = true;
  }
  update(false);
  return { texture, canvas, update, summary };
}
