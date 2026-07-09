/**
 * @fileoverview Stil paneli accordion bölüm kabuğu
 * @module ui/style-controls/section-shell
 */

const ICON_CHEVRON = `<svg class="wm-sp-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;

export interface StyleSectionShellOptions {
  readonly doc: Document;
  readonly title: string;
  readonly open?: boolean;
  readonly modified?: boolean;
}

export interface StyleSectionShellResult {
  readonly section: HTMLElement;
  readonly body: HTMLElement;
  setModified(modified: boolean): void;
}

export function createStyleSectionShell(
  options: StyleSectionShellOptions,
): StyleSectionShellResult {
  const { doc } = options;
  const section = doc.createElement("section");
  section.className = "wm-sp-section";
  if (options.open) section.classList.add("is-open");

  const toggle = doc.createElement("button");
  toggle.type = "button";
  toggle.className = "wm-sp-section-toggle";

  const titleWrap = doc.createElement("span");
  titleWrap.className = "wm-sp-section-title";
  titleWrap.textContent = options.title;

  const dot = doc.createElement("span");
  dot.className = "wm-sp-section-dot";
  dot.hidden = !options.modified;
  dot.title = "Bu bölümde özelleştirilmiş alanlar var";

  titleWrap.appendChild(dot);
  toggle.append(titleWrap, doc.createRange().createContextualFragment(ICON_CHEVRON));
  toggle.addEventListener("click", () => section.classList.toggle("is-open"));

  const body = doc.createElement("div");
  body.className = "wm-sp-section-body";

  section.append(toggle, body);

  return {
    section,
    body,
    setModified(modified: boolean) {
      dot.hidden = !modified;
      section.classList.toggle("has-modified", modified);
    },
  };
}
