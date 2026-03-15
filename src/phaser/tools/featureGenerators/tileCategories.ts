/**
 * Tile categories for recoloring purposes.
 * IDs based on TileDatabase.json (0–131).
 *
 * Tileset layout reference:
 *   Grass:        0–2
 *   Trees green:  4–8, 16–20, 28–32
 *   Trees yellow: 3, 9–11, 15, 21–23, 27, 33–35
 *   Paths/dirt:   39–43
 *   Fences:       44–47, 56–59, 68–71, 80–82
 *   House roofs:  48–55, 60–67        (top half of house tiles)
 *   House walls:  72–79, 84–91        (bottom half of house tiles — walls, windows, doors)
 *   Decor:        83, 92–95, 104–107, 115–119
 *   Items:        57, 127–131
 *   Castle:       96–126
 */

export type TileCategory =
  | "grass"
  | "dirt"
  | "tree_green"
  | "tree_yellow"
  | "path"
  | "house_roof"
  | "house_wall"
  | "castle"
  | "fence"
  | "decor"
  | "item";

export const TILE_CATEGORY_MAP: Record<number, TileCategory> = {
  // ── Grass ──────────────────────────────────────────────────────────
  0: "grass",
  1: "grass",
  2: "grass",

  // ── Green trees ────────────────────────────────────────────────────
  // Row 0: single green tree top + trunk
  4: "tree_green",
  5: "tree_green",
  // Row 0-1: 2×2 green tree stack
  6: "tree_green",
  7: "tree_green",
  8: "tree_green",
  // Row 1: green tree continuations
  16: "tree_green",
  17: "tree_green",
  18: "tree_green",
  19: "tree_green",
  20: "tree_green",
  // Row 2: green tree bottoms
  28: "tree_green",
  29: "tree_green",
  30: "tree_green",
  31: "tree_green",
  32: "tree_green",

  // ── Yellow/autumn trees ────────────────────────────────────────────
  3: "tree_yellow",
  9: "tree_yellow",
  10: "tree_yellow",
  11: "tree_yellow",
  15: "tree_yellow",
  21: "tree_yellow",
  22: "tree_yellow",
  23: "tree_yellow",
  27: "tree_yellow",
  33: "tree_yellow",
  34: "tree_yellow",
  35: "tree_yellow",

  // ── Dirt / path tiles ──────────────────────────────────────────────
  39: "dirt",
  40: "dirt",
  41: "dirt",
  42: "dirt",
  43: "path", // stone path

  // ── Fences ─────────────────────────────────────────────────────────
  44: "fence",
  45: "fence",
  46: "fence",
  47: "fence",
  56: "fence",
  58: "fence",
  68: "fence",
  69: "fence",
  70: "fence",
  71: "fence",
  80: "fence",
  81: "fence",
  82: "fence",

  // ── House roofs (rows 3-4 of tileset: roof tiles) ──────────────────
  // Brown/red roof set
  48: "house_roof",
  49: "house_roof",
  50: "house_roof",
  51: "house_roof",
  52: "house_roof",
  53: "house_roof",
  54: "house_roof",
  55: "house_roof",
  // Grey roof set
  60: "house_roof",
  61: "house_roof",
  62: "house_roof",
  63: "house_roof",
  64: "house_roof",
  65: "house_roof",
  66: "house_roof",
  67: "house_roof",

  // ── House walls (rows 4-5: wall, window, door tiles) ───────────────
  // Brown wall set
  72: "house_wall",
  73: "house_wall",
  74: "house_wall",
  75: "house_wall",
  76: "house_wall",
  77: "house_wall",
  78: "house_wall",
  79: "house_wall",
  // Grey wall set
  84: "house_wall",
  85: "house_wall",
  86: "house_wall",
  87: "house_wall",
  88: "house_wall",
  89: "house_wall",
  90: "house_wall",
  91: "house_wall",

  // ── Decor ──────────────────────────────────────────────────────────
  57: "decor", // wheelbarrow
  83: "decor", // sign
  92: "decor", // well top
  93: "decor",
  94: "decor",
  95: "decor",
  104: "decor", // well bottom
  105: "decor",
  106: "decor",
  107: "decor",
  115: "decor",
  116: "decor",
  117: "decor",
  118: "decor",
  119: "decor",

  // ── Items ──────────────────────────────────────────────────────────
  127: "item",
  128: "item",
  129: "item",
  130: "item",
  131: "item",

  // ── Castle ─────────────────────────────────────────────────────────
  96: "castle",
  97: "castle",
  98: "castle",
  99: "castle",
  100: "castle",
  101: "castle",
  102: "castle",
  103: "castle",
  108: "castle",
  109: "castle",
  110: "castle",
  111: "castle",
  112: "castle",
  113: "castle",
  114: "castle",
  120: "castle",
  121: "castle",
  122: "castle",
  123: "castle",
  124: "castle",
  125: "castle",
  126: "castle",
};

/**
 * Returns the category for a given tile ID, defaulting to "grass" for unknowns.
 */
export function getTileCategory(tileId: number): TileCategory {
  return TILE_CATEGORY_MAP[tileId] ?? "grass";
}
