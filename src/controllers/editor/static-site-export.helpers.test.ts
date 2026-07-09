import { describe, expect, it } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  buildStaticSiteZip,
  exportStaticSiteZip,
  listExportablePageIds,
} from "./static-site-export.helpers";

function sampleProject(): ProjectSchema {
  return {
    metadata: { name: "Export Demo", version: "1.0.0" },
    pages: [
      {
        id: "page-home" as ID,
        name: "home",
        title: "Ana",
        route: "/" as Path,
        published: true,
        content: [
          {
            tag: "h1",
            content: "Merhaba",
          },
        ],
      },
      {
        id: "page-draft" as ID,
        name: "draft",
        title: "Taslak",
        route: "/draft" as Path,
        published: false,
        content: [
          {
            tag: "p",
            content: "Taslak sayfa",
          },
        ],
      },
    ],
  };
}

describe("static-site-export", () => {
  it("exports all pages by default", () => {
    const project = sampleProject();
    expect(listExportablePageIds(project)).toEqual(["page-home", "page-draft"]);
    const result = buildStaticSiteZip(project);
    expect(result.pageCount).toBe(2);
    expect(result.skippedPageCount).toBe(0);
    expect(result.blob.type).toBe("application/zip");
  });

  it("filters published-only pages", () => {
    const project = sampleProject();
    expect(listExportablePageIds(project, true)).toEqual(["page-home"]);
    const result = buildStaticSiteZip(project, { publishedOnly: true });
    expect(result.pageCount).toBe(1);
  });

  it("exportStaticSiteZip returns a Blob", () => {
    const blob = exportStaticSiteZip(sampleProject());
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(0);
  });
});
