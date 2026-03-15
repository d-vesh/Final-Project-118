import { TileCategory } from "./tileCategories.ts";

/**
 * A tint theme maps each tile category to a Phaser-compatible hex tint color.
 * Use 0xffffff for "no tint" (original color).
 * Phaser tint is multiplicative, so 0xffffff = identity, darker values darken the tile.
 */
export type TintTheme = Partial<Record<TileCategory, number>>;

/**
 * Named tint themes available to the AI.
 */
export const TINT_THEMES: Record<string, TintTheme> = {
  /**
   * Default - removes all tints (restores original tile colors)
   */
  default: {
    grass: 0xffffff,
    dirt: 0xffffff,
    tree_green: 0xffffff,
    tree_yellow: 0xffffff,
    path: 0xffffff,
    house_roof: 0xffffff,
    house_wall: 0xffffff,
    castle: 0xffffff,
    fence: 0xffffff,
    decor: 0xffffff,
    item: 0xffffff,
  },

  /**
   * Winter - blankets everything in icy blue-white tones
   */
  winter: {
    grass: 0xc8e8ff, // icy blue-white
    dirt: 0xd8eaf8, // pale frost
    tree_green: 0xddeeff, // snow-dusted canopy
    tree_yellow: 0xe8f4ff, // frosted yellow
    path: 0xc0d8f0, // cold stone
    house_roof: 0xaaccee, // grey-blue roof snow
    house_wall: 0xe0ecf8, // pale wall
    castle: 0xc8ddf0, // cold grey stone
    fence: 0xddeeff,
    decor: 0xe8f0ff,
    item: 0xffffff,
  },

  /**
   * Autumn - warm orange and red tones
   */
  autumn: {
    grass: 0xe8c87a, // golden-yellow grass
    dirt: 0xc8a060, // warm earth
    tree_green: 0xe07030, // green trees go fiery red-orange
    tree_yellow: 0xe8a030, // warm gold
    path: 0xb89060, // autumn dirt path
    house_roof: 0xc06030, // deep red-brown roof
    house_wall: 0xd8a870, // warm sandstone
    castle: 0xc09060, // warm grey-brown
    fence: 0xc0905a,
    decor: 0xe8b870,
    item: 0xffffff,
  },

  /**
   * Desert - sandy, bleached and sun-scorched
   */
  desert: {
    grass: 0xe8d090, // dry yellow sand
    dirt: 0xd4a855, // sandy dirt
    tree_green: 0xa8c050, // drought-stressed foliage
    tree_yellow: 0xd4a030, // parched yellow
    path: 0xd8b870, // sandy path
    house_roof: 0xd4904a, // sun-baked clay roof
    house_wall: 0xe8c880, // pale sandstone
    castle: 0xd8b870, // bleached sandstone
    fence: 0xd4b060,
    decor: 0xe8c878,
    item: 0xffffff,
  },

  /**
   * Swamp - murky greens and dark muddy tones
   */
  swamp: {
    grass: 0x607840, // dark sickly green
    dirt: 0x504030, // dark mud
    tree_green: 0x4a6830, // dark swampy canopy
    tree_yellow: 0x888040, // yellowed, sickly
    path: 0x584838, // muddy path
    house_roof: 0x507850, // mouldy green roof
    house_wall: 0x708060, // overgrown wall
    castle: 0x505c40, // mossy stone
    fence: 0x607040,
    decor: 0x809060,
    item: 0xaaaaaa,
  },

  /**
   * Burnt - charred, dark, post-fire devastation
   */
  burnt: {
    grass: 0x403020, // scorched earth
    dirt: 0x302010, // ash-black
    tree_green: 0x502010, // charred stumps
    tree_yellow: 0x603010, // burnt orange-black
    path: 0x383028, // dark ash path
    house_roof: 0x402818, // burnt timber
    house_wall: 0x504030, // smoke-stained walls
    castle: 0x484038, // fire-darkened stone
    fence: 0x382810,
    decor: 0x504030,
    item: 0x808080,
  },

  /**
   * Night - deep blues and purples, moonlit scene
   */
  night: {
    grass: 0x203060, // deep midnight blue-green
    dirt: 0x182840, // dark earth
    tree_green: 0x182848, // dark shadowed canopy
    tree_yellow: 0x282860, // night-time purple tinge
    path: 0x202840, // dark stone
    house_roof: 0x202858, // dark roof
    house_wall: 0x283060, // dimly lit wall
    castle: 0x202038, // near-black stone
    fence: 0x283048,
    decor: 0x384060,
    item: 0x8888cc,
  },

  /**
   * Spring - fresh, bright, vibrant new growth
   */
  spring: {
    grass: 0x90e870, // vivid fresh green
    dirt: 0xc8b060, // warm fertile soil
    tree_green: 0x60d840, // bright new leaves
    tree_yellow: 0xe8d040, // yellow blossom
    path: 0xc0a858, // warm path
    house_roof: 0xf07050, // cheerful red roof
    house_wall: 0xf0e8c0, // warm white wall
    castle: 0xc0c8b0, // soft grey stone
    fence: 0xe0c880,
    decor: 0xf0e080,
    item: 0xffffff,
  },
};

/**
 * Returns all available theme names.
 */
export function getThemeNames(): string[] {
  return Object.keys(TINT_THEMES);
}

/**
 * Resolves a theme by name. Returns undefined if not found.
 */
export function getTheme(name: string): TintTheme | undefined {
  return TINT_THEMES[name.toLowerCase()];
}
