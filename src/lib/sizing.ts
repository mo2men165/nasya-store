/** Garment measurements in cm, laid flat. */
export const TOP_CHART = [["XS", 48, 64], ["S", 51, 68], ["M", 54, 71], ["L", 57, 74], ["XL", 60, 77], ["XXL", 63, 80]] as const;
export const WAIST_CHART = [["28", 72, 96], ["30", 77, 98], ["32", 82, 100], ["34", 87, 102], ["36", 92, 103], ["38", 97, 104]] as const;

/** A simple starting point from height and weight, limited to the sizes this item comes in. */
export function suggestSize(height: number, weight: number, sizes: string[]) {
  const numeric = /^\d+$/.test(sizes[0] ?? "");
  const scale = numeric ? ["28", "30", "32", "34", "36", "38"] : ["XS", "S", "M", "L", "XL", "XXL"];
  const steps = [52, 62, 73, 84, 96];
  const adjusted = weight + (height - 172) * 0.25;
  let i = steps.filter((s) => adjusted >= s).length;
  while (i > 0 && !sizes.includes(scale[i])) i--;
  return sizes.includes(scale[i]) ? scale[i] : sizes[0];
}
