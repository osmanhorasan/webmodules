import { describe, expect, it } from "vitest";
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  DEFAULT_THEME_PRESETS,
  FAMILY_BLUE_ID,
  FAMILY_NEUTRAL_ID,
  FAMILY_RED_ID,
} from "../../modules/theme/theme.defaults";
import {
  generateThemeFamilyPair,
  lightenHex,
  darkenHex,
} from "./theme-palette.helpers";
import { ThemeLibraryController } from "./theme-library.controllers";

function emptyProject(): ProjectSchema {
  return {
    metadata: { name: "t", version: "1" },
    themes: DEFAULT_THEME_PRESETS.map((t) => ({ ...t })),
    theme: DEFAULT_THEME_PRESETS[0],
    config: { defaultTheme: DEFAULT_THEME_PRESETS[0]!.id },
  };
}

describe("theme-palette.helpers", () => {
  it("lighten/darken hex üretir", () => {
    expect(lightenHex("#000000", 1)).toBe("#ffffff");
    expect(darkenHex("#ffffff", 1)).toBe("#000000");
  });

  it("primary’den light+dark çift üretir", () => {
    const pair = generateThemeFamilyPair({
      name: "Emerald",
      primary: "#16a34a",
      familyId: "family-emerald" as ID,
      lightThemeId: "theme-emerald-light" as ID,
      darkThemeId: "theme-emerald-dark" as ID,
    });

    expect(pair.familyId).toBe("family-emerald");
    expect(pair.light.mode).toBe("light");
    expect(pair.dark.mode).toBe("dark");
    expect(pair.light.pairedThemeId).toBe(pair.dark.id);
    expect(pair.dark.pairedThemeId).toBe(pair.light.id);
    expect(pair.light.colors?.primary).toBe("#16a34a");
    expect(pair.dark.colors?.background).toBe("#0f172a");
    expect(pair.light.familyId).toBe("family-emerald");
    expect(pair.light.swatch).toBe("#16a34a");
  });
});

describe("ThemeLibraryController families", () => {
  it("listFamilies Neutral/Red/Blue döner", () => {
    const families = ThemeLibraryController.listFamilies(emptyProject());
    expect(families.map((f) => f.id)).toEqual([
      FAMILY_NEUTRAL_ID,
      FAMILY_BLUE_ID,
      FAMILY_RED_ID,
    ]);
  });

  it("createFamily light+dark ekler", () => {
    const next = ThemeLibraryController.createFamily(emptyProject(), {
      name: "Pink",
      primary: "#db2777",
    });
    const families = ThemeLibraryController.listFamilies(next);
    expect(families.some((f) => f.name === "Pink")).toBe(true);
    const pink = families.find((f) => f.name === "Pink")!;
    expect(next.themes?.some((t) => t.id === pink.lightThemeId)).toBe(true);
    expect(next.themes?.some((t) => t.id === pink.darkThemeId)).toBe(true);
    expect(ThemeLibraryController.getActiveThemeId(next)).toBe(pink.lightThemeId);
  });

  it("setActiveFamily dark yüzü seçer", () => {
    const project = emptyProject();
    const next = ThemeLibraryController.setActiveFamily(
      project,
      FAMILY_RED_ID,
      "dark",
    );
    expect(ThemeLibraryController.getActiveThemeId(next)).toBe(
      "theme-red-dark",
    );
  });

  it("setActiveFamily system paired dark bağlar", () => {
    const next = ThemeLibraryController.setActiveFamily(
      emptyProject(),
      FAMILY_BLUE_ID,
      "system",
    );
    const active = ThemeLibraryController.getActiveTheme(next);
    expect(active.id).toBe("theme-blue-light");
    expect(active.mode).toBe("system");
    expect(active.pairedThemeId).toBe("theme-blue-dark");
  });
});
