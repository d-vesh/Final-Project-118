import {
  FeatureGenerator,
  generatorInput,
  completedSection,
} from "../IGenerator.ts";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { TinyTownScene } from "../../TinyTownScene.ts";
import { TILE_CATEGORY_MAP } from "./tileCategories.ts";

const TILE_SIZE = 16;
const TILE_MARGIN = 1;
const TILE_SPACING = 2;
const TILES_PER_ROW = 12;

function getTilePixelRect(tileId: number): { x: number; y: number } {
  const col = tileId % TILES_PER_ROW;
  const row = Math.floor(tileId / TILES_PER_ROW);
  return {
    x: TILE_MARGIN + col * (TILE_SIZE + TILE_SPACING),
    y: TILE_MARGIN + row * (TILE_SIZE + TILE_SPACING),
  };
}

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace(/^#/, "").replace(/^0x/i, "");
  const num = parseInt(cleaned, 16);
  return { r: (num >> 16) & 0xff, g: (num >> 8) & 0xff, b: num & 0xff };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h /= 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function buildRecoloredTileCanvas(
  tilesetCtx: CanvasRenderingContext2D,
  tileId: number,
  targetR: number,
  targetG: number,
  targetB: number,
): HTMLCanvasElement {
  const { x: srcX, y: srcY } = getTilePixelRect(tileId);
  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = TILE_SIZE;
  tileCanvas.height = TILE_SIZE;
  const tileCtx = tileCanvas.getContext("2d", { willReadFrequently: true })!;

  const imgData = tilesetCtx.getImageData(srcX, srcY, TILE_SIZE, TILE_SIZE);
  const data = imgData.data;
  const [targetH, targetS, targetL] = rgbToHsl(targetR, targetG, targetB);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2],
      a = data[i + 3];
    if (a < 30) continue;
    const [, , l] = rgbToHsl(r, g, b);

    if (l < 0.15 || l > 0.92) continue;

    const adjustedL = l * 0.4 + targetL * 0.6;
    const [nr, ng, nb] = hslToRgb(targetH, Math.min(targetS, 1.0), adjustedL);
    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
  }

  tileCtx.putImageData(imgData, 0, 0);
  return tileCanvas;
}

export class RecolorTool implements FeatureGenerator {
  sceneGetter: () => TinyTownScene;
  private canvasCache = new Map<string, HTMLCanvasElement>();

  // Now tracking the originalTileId so we know when it gets built over
  private overlays: {
    x: number;
    y: number;
    rt: Phaser.GameObjects.RenderTexture;
    originalTileId: number;
  }[] = [];
  private cleanupRegistered = false;

  constructor(sceneGetter: () => TinyTownScene) {
    this.sceneGetter = sceneGetter;
  }

  private ensureRegistered(): void {
    if (this.cleanupRegistered) return;
    try {
      const scene = this.sceneGetter();
      if (scene) {
        scene.registerOverlayCleanup(() => this.clearOverlays());

        // AUTO-CLEANUP LOOP: Checks twice a second if tiles have been replaced
        scene.time.addEvent({
          delay: 500,
          loop: true,
          callback: () => {
            const pixelSize = TILE_SIZE * ((scene as any).SCALE || 1);
            this.overlays = this.overlays.filter((o) => {
              if (!o.rt || !o.rt.scene) return false;

              const tx = Math.floor(o.x / pixelSize);
              const ty = Math.floor(o.y / pixelSize);

              let currentTopTileId = -1;
              let handled = false;

              for (const info of scene.namedLayers.values()) {
                const b = info.bounds;
                if (
                  tx >= b.x &&
                  tx < b.x + b.width &&
                  ty >= b.y &&
                  ty < b.y + b.height
                ) {
                  const tile = info.layer.getTileAt(tx - b.x, ty - b.y);
                  if (tile && tile.index >= 0) {
                    currentTopTileId = tile.index;
                    handled = true;
                    break;
                  }
                }
              }

              if (!handled) {
                const s = scene as any;
                const ft = s.featureLayer?.getTileAt(tx, ty);
                if (ft && ft.index >= 0) {
                  currentTopTileId = ft.index;
                } else {
                  const gt = s.grassLayer?.getTileAt(tx, ty);
                  if (gt && gt.index >= 0) {
                    currentTopTileId = gt.index;
                  }
                }
              }

              // If a new tile was placed here, destroy the old color overlay!
              if (currentTopTileId !== o.originalTileId) {
                o.rt.destroy();
                return false;
              }
              return true;
            });
          },
        });

        this.cleanupRegistered = true;
      }
    } catch {
      // Scene not ready yet — will retry next call
    }
  }

  private getCanvas(
    tilesetCtx: CanvasRenderingContext2D,
    tileId: number,
    colorHex: string,
    targetR: number,
    targetG: number,
    targetB: number,
  ): HTMLCanvasElement {
    const key = `${tileId}_${colorHex}`;
    if (!this.canvasCache.has(key)) {
      this.canvasCache.set(
        key,
        buildRecoloredTileCanvas(tilesetCtx, tileId, targetR, targetG, targetB),
      );
    }
    return this.canvasCache.get(key)!;
  }

  private applySelectionRecolor(
    scene: TinyTownScene,
    tileIds: Set<number>,
    colorHex: string,
  ): { tilesAffected: number; error?: string } {
    const game = (scene as any).game as Phaser.Game;
    const SCALE = (scene as any).SCALE as number;
    this.ensureRegistered();

    const texture = game.textures.get("tiny_town_tiles");
    if (!texture)
      return { tilesAffected: 0, error: "Texture 'tiny_town_tiles' not found" };

    const sourceImage = texture.getSourceImage() as
      | HTMLImageElement
      | HTMLCanvasElement;
    if (!sourceImage)
      return { tilesAffected: 0, error: "Could not get tileset source image" };

    const tilesetCanvas = document.createElement("canvas");
    const imgEl = sourceImage as HTMLImageElement;
    tilesetCanvas.width =
      imgEl.naturalWidth ||
      imgEl.width ||
      (sourceImage as HTMLCanvasElement).width;
    tilesetCanvas.height =
      imgEl.naturalHeight ||
      imgEl.height ||
      (sourceImage as HTMLCanvasElement).height;
    const tilesetCtx = tilesetCanvas.getContext("2d", {
      willReadFrequently: true,
    })!;
    tilesetCtx.drawImage(sourceImage as CanvasImageSource, 0, 0);

    let targetR: number, targetG: number, targetB: number;
    try {
      ({ r: targetR, g: targetG, b: targetB } = parseHexColor(colorHex));
    } catch {
      return { tilesAffected: 0, error: `Invalid color: ${colorHex}` };
    }

    const colorSlug = colorHex.replace(/[^a-f0-9]/gi, "");
    for (const tileId of tileIds) {
      const texKey = `rc_${tileId}_${colorSlug}`;
      if (!game.textures.exists(texKey)) {
        const c = this.getCanvas(
          tilesetCtx,
          tileId,
          colorHex,
          targetR,
          targetG,
          targetB,
        );
        if (c.width === 0 || c.height === 0) continue;
        game.textures.addCanvas(texKey, c);
      }
    }

    const s = scene as any;
    const selStartX: number = Math.min(
      s.selectionStart?.x ?? 0,
      s.selectionEnd?.x ?? 0,
    );
    const selStartY: number = Math.min(
      s.selectionStart?.y ?? 0,
      s.selectionEnd?.y ?? 0,
    );
    const { width: selWidth, height: selHeight } = scene.getCombinedSelection();

    if (selWidth === 0 || selHeight === 0) {
      return {
        tilesAffected: 0,
        error: "No active selection. Please select a region first.",
      };
    }

    let tilesAffected = 0;
    const pixelSize = TILE_SIZE * SCALE;

    const stamp = (tileId: number, worldX: number, worldY: number) => {
      if (!tileIds.has(tileId)) return;
      const texKey = `rc_${tileId}_${colorSlug}`;
      if (!game.textures.exists(texKey)) return;

      const px = worldX * pixelSize;
      const py = worldY * pixelSize;

      this.overlays = this.overlays.filter((o) => {
        if (Math.abs(o.x - px) < 1 && Math.abs(o.y - py) < 1) {
          o.rt.destroy();
          return false;
        }
        return true;
      });

      const rt = scene.add.renderTexture(px, py, pixelSize, pixelSize);
      rt.setOrigin(0, 0);
      rt.setDepth(50);

      if (SCALE !== 1) {
        rt.draw(texKey, 0, 0);
        rt.setScale(SCALE);
      } else {
        rt.draw(texKey, 0, 0);
      }

      this.overlays.push({ x: px, y: py, rt, originalTileId: tileId });
      tilesAffected++;
    };

    const grassLayer = s.grassLayer as Phaser.Tilemaps.TilemapLayer | null;
    const featureLayer = s.featureLayer as Phaser.Tilemaps.TilemapLayer | null;

    for (let y = selStartY; y < selStartY + selHeight; y++) {
      for (let x = selStartX; x < selStartX + selWidth; x++) {
        let handled = false;
        for (const info of scene.namedLayers.values()) {
          const b = info.bounds;
          if (x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height) {
            const tile = info.layer.getTileAt(x - b.x, y - b.y);
            if (tile && tile.index >= 0) {
              stamp(tile.index, x, y);
              handled = true;
              break;
            }
          }
        }
        if (handled) continue;

        const ft = featureLayer?.getTileAt(x, y);
        if (ft && ft.index >= 0) {
          stamp(ft.index, x, y);
          continue;
        }

        const gt = grassLayer?.getTileAt(x, y);
        if (gt && gt.index >= 0) stamp(gt.index, x, y);
      }
    }

    return { tilesAffected };
  }

  public clearOverlays(): void {
    this.overlays.forEach((o) => o.rt.destroy());
    this.overlays = [];
  }

  toolCall = tool(
    async ({ tileIds, category, color, clearAll }) => {
      const scene = this.sceneGetter();
      if (!scene) return "Error: No reference to scene.";

      if (clearAll) {
        this.clearOverlays();
        return "All recolor overlays cleared.";
      }

      let resolvedTileIds: number[] = [];
      if (tileIds && tileIds.length > 0) {
        resolvedTileIds = tileIds;
      } else if (category) {
        resolvedTileIds = Object.entries(TILE_CATEGORY_MAP)
          .filter(([, cat]) => cat === category)
          .map(([id]) => parseInt(id));
        if (resolvedTileIds.length === 0) {
          return (
            `Error: No tiles found for category "${category}". ` +
            `Valid categories: grass, dirt, tree_green, tree_yellow, path, house_roof, house_wall, castle, fence, decor, item`
          );
        }
      } else {
        return "Error: Provide tileIds, a category name, or clearAll=true.";
      }

      if (!color) return "Error: color is required.";

      try {
        const result = this.applySelectionRecolor(
          scene,
          new Set(resolvedTileIds),
          color,
        );
        if (result.error) return `Error: ${result.error}`;

        return (
          `Recolor applied to selection!\n` +
          `- Tiles affected: ${result.tilesAffected}\n` +
          `- Color: ${color}\n` +
          `- Scope: current selection only\n` +
          `- To remove all recoloring, call with clearAll=true`
        );
      } catch (e) {
        return `Error: ${e instanceof Error ? e.message : String(e)}`;
      }
    },
    {
      name: "recolorTiles",
      schema: z.object({
        tileIds: z
          .array(z.number())
          .optional()
          .describe("Specific tile IDs to recolor within the selection."),
        category: z
          .string()
          .optional()
          .describe(
            "Recolor all tiles of a category within the current selection. Categories: grass, dirt, tree_green, tree_yellow, path, house_roof, house_wall, castle, fence, decor, item.",
          ),
        color: z
          .string()
          .optional()
          .describe(
            "Target color as hex string. Examples: '#ff69b4' pink, '#ffff00' yellow, '#4488ff' blue.",
          ),
        clearAll: z
          .boolean()
          .optional()
          .describe(
            "If true, removes all recolor overlays from the entire map.",
          ),
      }),
      description:
        "Recolors tiles within the CURRENT SELECTION only using pixel-level hue/saturation replacement. " +
        "Specify a category (e.g. 'tree_green') or specific tileIds, plus a color. ",
    },
  );

  generate(_mapSection: generatorInput, _args?: any): completedSection {
    return {
      name: "RecolorTool",
      description: "Pixel recoloring does not place tiles",
      grid: [],
      points_of_interest: new Map(),
    };
  }
}
