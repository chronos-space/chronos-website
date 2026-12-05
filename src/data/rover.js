// The rover story's data (Program 01): what each part is, and the labels
// that point at parts while the story plays. Used by
// src/components/rover/RoverStory.astro and src/three/rover-experience.js.

export const PART_COPY = {
  chassis: [
    "Chassis & structure",
    "A red aluminum deck supports the mechanical and electronic assemblies.",
  ],
  bracket: [
    "Motor mounts",
    "Drilled metal brackets align the gearmotor shafts and carry loads into the chassis.",
  ],
  support: [
    "Sensor support",
    "A formed bracket positions the distance sensor at the front of the platform.",
  ],
  motor: [
    "DC geared motors",
    "Four geared motors turn electrical energy into controlled wheel movement.",
  ],
  wheel: [
    "Four wheels & hubs",
    "Rubber treads provide contact with the ground; each hub seats on its own motor shaft.",
  ],
  battery: [
    "Battery pack",
    "A rechargeable two-cell pack supplies the platform through its power connections.",
  ],
  controller: [
    "Microcontroller",
    "An ESP32-style development board illustrates where the control program can run.",
  ],
  driver: [
    "Motor driver",
    "Driver electronics connect low-power control signals to the four motors.",
  ],
  sensor: [
    "Distance sensor",
    "An ultrasonic sensor illustrates distance measurement as an input to a control system.",
  ],
  wiring: [
    "Wiring & connectors",
    "Individual leads connect power, control, motors, and sensing into one system.",
  ],
};

/** Labels on the model: [part, start, end (story progress), name, detail]. */
export const ANNOTATIONS = [
  ["chassis", 0.23, 0.34, "CHASSIS", "STRUCTURAL DESIGN"],
  ["motor-1", 0.37, 0.48, "DC MOTORS", "MOTION"],
  ["wheel-1", 0.51, 0.63, "WHEEL HUBS", "AXLE ALIGNMENT"],
  ["controller", 0.69, 0.78, "CONTROLLER", "ELECTRONICS"],
  ["sensor", 0.79, 0.85, "SENSORS", "INPUT"],
];
