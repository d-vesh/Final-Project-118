import {
  FeatureGenerator,
  generatorInput,
  completedSection,
} from "../IGenerator.ts";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { TinyTownScene } from "../../TinyTownScene.ts";
import { getTileCategory } from "./tileCategories.ts";
import { getTheme, getThemeNames, TintTheme } from "./tintthemes.ts";

export class TintTool implements FeatureGenerator {
  sceneGetter: () => TinyTownScene;

  constructor(sceneGetter: () => TinyTownScene) {
    this.sceneGetter = sceneGetter;
  }

  /**
   * Core tinting logic - applies a TintTheme to all tiles across all layers.
   */
  private applyThemeToScene(
    scene: TinyTownScene,
    theme: TintTheme,
  ): {
    tilesAffected: number;
  } {
    let tilesAffected = 0;
    const CANVAS_WIDTH = scene.CANVAS_WIDTH;
    const CANVAS_HEIGHT = scene.CANVAS_HEIGHT;

    // Helper: apply tint to a single Phaser tile
    const tintTile = (tile: Phaser.Tilemaps.Tile | null) => {
      if (!tile || tile.index < 0) return;
      const category = getTileCategory(tile.index);
      const color = theme[category];
      if (color !== undefined) {
        tile.tint = color;
        tilesAffected++;
      }
    };

    // Access internal layers via the scene's public API
    // We need to reach the layers - they're private, so we use type assertion
    const s = scene as any;

    // Tint grass layer
    if (s.grassLayer) {
      for (let y = 0; y < CANVAS_HEIGHT; y++) {
        for (let x = 0; x < CANVAS_WIDTH; x++) {
          tintTile(s.grassLayer.getTileAt(x, y));
        }
      }
    }

    // Tint feature layer
    if (s.featureLayer) {
      for (let y = 0; y < CANVAS_HEIGHT; y++) {
        for (let x = 0; x < CANVAS_WIDTH; x++) {
          tintTile(s.featureLayer.getTileAt(x, y));
        }
      }
    }

    // Tint all named layers
    for (const info of scene.namedLayers.values()) {
      const { width, height } = info.bounds;
      for (let localY = 0; localY < height; localY++) {
        for (let localX = 0; localX < width; localX++) {
          tintTile(info.layer.getTileAt(localX, localY));
        }
      }
    }

    return { tilesAffected };
  }

  toolCall = tool(
    async ({ theme, customTints }) => {
      const scene = this.sceneGetter();
      if (!scene) {
        return "Error: Tool Failed - No reference to scene.";
      }

      let resolvedTheme: TintTheme;
      let themeName: string;

      if (customTints) {
        // Parse custom per-category tints provided as JSON
        try {
          const parsed =
            typeof customTints === "string"
              ? JSON.parse(customTints)
              : customTints;

          // Convert hex strings like "#ff8800" or "0xff8800" to numbers
          resolvedTheme = {};
          for (const [category, value] of Object.entries(parsed)) {
            let colorNum: number;
            if (typeof value === "number") {
              colorNum = value;
            } else if (typeof value === "string") {
              const cleaned = (value as string)
                .replace(/^#/, "")
                .replace(/^0x/i, "");
              colorNum = parseInt(cleaned, 16);
            } else {
              continue;
            }
            (resolvedTheme as any)[category] = colorNum;
          }
          themeName = "custom";
        } catch (e) {
          return `Error: Could not parse customTints JSON. Expected format: {"grass": "#c8e8ff", "tree_green": "#ddeeff", ...}`;
        }
      } else if (theme) {
        const found = getTheme(theme);
        if (!found) {
          const available = getThemeNames().join(", ");
          return `Error: Unknown theme "${theme}". Available themes: ${available}`;
        }
        resolvedTheme = found;
        themeName = theme;
      } else {
        return `Error: You must provide either a theme name or customTints. Available themes: ${getThemeNames().join(", ")}`;
      }

      try {
        const { tilesAffected } = this.applyThemeToScene(scene, resolvedTheme);

        const categoryList = Object.entries(resolvedTheme)
          .map(
            ([cat, color]) =>
              `  ${cat}: #${(color as number).toString(16).padStart(6, "0")}`,
          )
          .join("\n");

        return (
          `Tint applied successfully!\n` +
          `- Theme: ${themeName}\n` +
          `- Tiles affected: ${tilesAffected}\n` +
          `- Color mapping:\n${categoryList}`
        );
      } catch (e) {
        console.error("TintTool failed:", e);
        return `Error: Failed to apply tint - ${e instanceof Error ? e.message : "Unknown error"}`;
      }
    },
    {
      name: "applyTint",
      schema: z.object({
        theme: z
          .string()
          .optional()
          .describe(
            `Name of a preset tint theme to apply to the whole map. ` +
              `Available themes: ${getThemeNames().join(", ")}. ` +
              `Use "default" to remove all tints and restore original colors.`,
          ),
        customTints: z
          .string()
          .optional()
          .describe(
            `JSON string of custom per-category tint colors. ` +
              `Categories: grass, dirt, tree_green, tree_yellow, path, house_roof, house_wall, castle, fence, decor, item. ` +
              `Colors as hex strings. Example: '{"grass":"#90e870","tree_green":"#60d840","castle":"#c0c8b0"}'`,
          ),
      }),
      description:
        `Applies a color tint to all tiles on the map to create seasonal, biome, or stylistic effects. ` +
        `Use a preset theme name (winter, autumn, desert, swamp, burnt, night, spring, default) ` +
        `or provide custom per-category hex colors via customTints. ` +
        `The "default" theme removes all tints and restores original tile colors. ` +
        `Tints are purely visual and do not change tile IDs. ` +
        `This affects the entire map, not just the current selection.`,
    },
  );

  // Required by FeatureGenerator interface - not used for tinting (no tile placement)
  generate(_mapSection: generatorInput, _args?: any): completedSection {
    return {
      name: "TintTool",
      description: "Tinting does not place tiles",
      grid: [],
      points_of_interest: new Map(),
    };
  }
}
