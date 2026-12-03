// Plain helpers with no database access, so they can also be used in browser components.
export const MOODS = ["Wedding", "Office", "Evening", "Daily", "Gift"] as const;
export const splitMoods = (v: string) => v.split(",").map((x) => x.trim()).filter((x) => (MOODS as readonly string[]).includes(x));
export const splitAngles = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

// Transparent cut-outs of product photos (background removed). Where one exists, the bottle is shown as a real 3D object you can spin.
export const CUTOUTS: Record<string, string> = {
  "/images/sample-oud.jpg": "/images/sample-oud-cut.webp",
};
export function cutoutFor(image: string): string | undefined {
  return CUTOUTS[image];
}
