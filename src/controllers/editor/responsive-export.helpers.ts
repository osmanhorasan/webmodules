/**
 * @fileoverview Statik export için responsive @media CSS üretimi
 * @module editor/responsive-export
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ProjectSchema } from "../../modules/project/index";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import {
  readBreakpointOverrides,
  type StyleBreakpointPreset,
} from "../html/responsive-style.helpers";

const BREAKPOINT_MEDIA: Record<StyleBreakpointPreset, string> = {
  mobile: `@media (max-width: ${CANVAS_VIEWPORT_WIDTHS.mobile}px)`,
  tablet: `@media (max-width: ${CANVAS_VIEWPORT_WIDTHS.tablet}px)`,
  desktop: `@media (max-width: ${CANVAS_VIEWPORT_WIDTHS.desktop}px)`,
};

function walkElements(
  nodes: readonly HTMLElementTypes[] | undefined,
  visit: (node: HTMLElementTypes, elementId: string) => void,
): void {
  if (!nodes?.length) return;
  for (const node of nodes) {
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;
    const id = attrs[BLOCK_ELEMENT_ATTR];
    if (id !== undefined && id !== null) {
      visit(node, String(id));
    }
    if (node.children?.length) walkElements(node.children, visit);
  }
}

export function collectResponsiveCssRules(project: ProjectSchema): string[] {
  const rules: string[] = [];

  const emitForNode = (node: HTMLElementTypes, elementId: string) => {
    const overrides = readBreakpointOverrides(node);
    for (const preset of ["mobile", "tablet", "desktop"] as const) {
      const style = overrides[preset]?.trim();
      if (!style) continue;
      rules.push(
        `${BREAKPOINT_MEDIA[preset]} { [${BLOCK_ELEMENT_ATTR}="${elementId}"] { ${style} } }`,
      );
    }
  };

  for (const page of project.pages ?? []) {
    walkElements(buildCanvasContentForPage(page, project), emitForNode);
  }

  for (const component of project.components ?? []) {
    walkElements([component.element], emitForNode);
  }

  return rules;
}

export function buildResponsiveExportCss(project: ProjectSchema): string {
  const rules = collectResponsiveCssRules(project);
  return rules.join("\n");
}

export function countResponsiveExportRules(project: ProjectSchema): number {
  return collectResponsiveCssRules(project).length;
}
