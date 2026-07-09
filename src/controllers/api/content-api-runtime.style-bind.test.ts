import { describe, expect, it } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ProjectSchema } from "../../modules/project/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { writeStyleFieldBind } from "../ui/style-controls/style-bind.helpers";
import { DEFAULT_LIGHT_THEME } from "../../modules/theme/theme.defaults";
import { ContentApiRuntimeController } from "./content-api-runtime.controllers";

describe("ContentApiRuntimeController style binds", () => {
  it("resolveLivePreviewProject resolves theme style binds into base layer", async () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div", {
      attributes: { style: "padding: 1rem" } as Record<string, unknown>,
    });
    element = writeStyleFieldBind(element, "color", "theme.primary");

    const project: ProjectSchema = {
      metadata: { name: "Bind test", version: "1.0.0" },
      pages: [
        {
          id: "page-1" as ID,
          name: "home",
          title: "Home",
          route: "/" as Path,
          content: [element],
        },
      ],
    };

    const resolved = await ContentApiRuntimeController.resolveLivePreviewProject(
      project,
      { ...DEFAULT_LIGHT_THEME, colors: { primary: "#112233" } },
    );

    const style = String(
      (resolved.pages?.[0]?.content?.[0]?.attributes as Record<string, unknown>)?.style ?? "",
    );
    expect(style).toContain("color: #112233");
    expect(style).toContain("padding: 1rem");
  });
});
