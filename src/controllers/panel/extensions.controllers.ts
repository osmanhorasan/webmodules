/**
 * @fileoverview Eklentiler / UI Kit paneli
 * @module panel/extensions
 */
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { getMessages } from "../../i18n";
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type {
  ExtensionConflictPolicy,
  ExtensionExportOptions,
  ExtensionInstallResult,
  ExtensionKind,
  ExtensionPackage,
  ExtensionRegistryEntry,
  InstalledExtension,
} from "../../modules/extension/index";
import {
  downloadWmkitBytes,
  parseExtensionPackage,
  packExtensionToWmkit,
} from "../extension/extension-pack.helpers";
import { getExtensionRegistryClient } from "../extension/extension-registry.controllers";
import { seedDemoUiKitRegistry } from "../extension/demo-ui-kit.helpers";
import { compareSemVer, parseSemVer } from "../extension/extension-semver.helpers";

export const EXTENSIONS_PANEL_ROOT_CLASS = "wm-extensions-panel" as const;

const ICON_DETAIL = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2v3.6M8 5.2v.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const ICON_DETAIL_OPEN = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.5 8 10.5 12 6.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_ENABLE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.2 3.8a4.2 4.2 0 1 1-1.4 6.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M8 2.5v5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const ICON_DISABLE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 5.2a4.2 4.2 0 1 0 5.6 5.6M3.5 3.5l9 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const ICON_REMOVE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6 4.5V3.4c0-.5.4-.9.9-.9h2.2c.5 0 .9.4.9.9v1.1M5.2 4.5l.5 8c0 .5.4.9.9.9h3.8c.5 0 .9-.4.9-.9l.5-8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function iconBtn(
  doc: Document,
  opts: {
    readonly title: string;
    readonly icon: string;
    readonly danger?: boolean;
    readonly active?: boolean;
    readonly onClick: () => void;
  },
): HTMLButtonElement {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = "wm-ext-icon-btn";
  if (opts.danger) btn.classList.add("is-danger");
  if (opts.active) btn.classList.add("is-active");
  btn.title = opts.title;
  btn.setAttribute("aria-label", opts.title);
  btn.innerHTML = opts.icon;
  btn.addEventListener("click", opts.onClick);
  return btn;
}

export interface ExtensionsPanelEditorHost {
  listExtensions(): readonly InstalledExtension[];
  installExtension(
    pkg: ExtensionPackage,
    options?: {
      conflict?: ExtensionConflictPolicy;
      source?: "file" | "registry";
      allowUpdate?: boolean;
    },
  ): ExtensionInstallResult;
  uninstallExtension(
    id: string,
    options?: { keepContent?: boolean },
  ): { ok: boolean; errors: readonly string[] };
  setExtensionEnabled(
    id: string,
    enabled: boolean,
  ): { ok: boolean; errors: readonly string[] };
  exportUiKit(options: ExtensionExportOptions): ExtensionPackage;
  getProject(): ProjectSchema;
  publishExtension?(pkg: ExtensionPackage): Promise<void>;
}

export interface ExtensionsPanelMountOptions {
  readonly container: HTMLElement;
  readonly editor: ExtensionsPanelEditorHost;
}

export interface ExtensionsPanelMountResult {
  refresh(): void;
  destroy(): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function tExt() {
  return getMessages().extensions;
}

function openModal(
  doc: Document,
  title: string,
  bodyNode: HTMLElement,
  actions: HTMLElement,
  onDismiss?: () => void,
): () => void {
  // Backdrop + dialog kardeş: dialog her zaman karartmanın ÜSTÜNDE boyanır.
  // wm-theme-scope: body'ye eklenince CSS değişkenleri (bg) gelmezse kutu şeffaf kalıyordu.
  const root = el(doc, "div", "wm-ext-modal-root wm-theme-scope");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");

  const backdrop = el(doc, "div", "wm-ext-modal-overlay");
  const dialog = el(doc, "div", "wm-ext-modal");
  const head = el(doc, "div", "wm-ext-modal-head", title);
  const body = el(doc, "div", "wm-ext-modal-body");
  body.appendChild(bodyNode);
  const foot = el(doc, "div", "wm-ext-modal-foot");
  foot.appendChild(actions);
  dialog.append(head, body, foot);
  root.append(backdrop, dialog);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.remove();
  };
  backdrop.addEventListener("click", () => {
    close();
    onDismiss?.();
  });
  doc.body.appendChild(root);
  return close;
}

function askUninstall(
  doc: Document,
  name: string,
): Promise<{ confirmed: boolean; keepContent: boolean } | null> {
  const t = tExt();
  return new Promise((resolve) => {
    const body = el(doc, "div");
    body.appendChild(el(doc, "p", "wm-ext-modal-text", t.uninstallBody));
    const label = el(doc, "label", "wm-ext-check-label");
    const check = doc.createElement("input");
    check.type = "checkbox";
    check.checked = true;
    check.className = "wm-ext-check";
    label.append(check, doc.createTextNode(` ${t.uninstallDeleteContent}`));
    body.appendChild(label);

    const actions = el(doc, "div", "wm-ext-modal-actions");
    let settled = false;
    const finish = (
      value: { confirmed: boolean; keepContent: boolean } | null,
    ) => {
      if (settled) return;
      settled = true;
      close();
      resolve(value);
    };
    const close = openModal(doc, t.uninstallTitle(name), body, actions, () =>
      finish(null),
    );
    const cancel = el(doc, "button", "wm-ext-btn", t.uninstallCancel);
    cancel.type = "button";
    cancel.addEventListener("click", () => finish(null));
    const ok = el(doc, "button", "wm-ext-btn wm-ext-btn-danger", t.uninstallConfirm);
    ok.type = "button";
    ok.addEventListener("click", () =>
      finish({ confirmed: true, keepContent: !check.checked }),
    );
    actions.append(cancel, ok);
  });
}

function summarizeInstall(
  res: ExtensionInstallResult,
): string {
  const t = tExt();
  return t.installSummary(
    res.skippedIds.length,
    res.replacedIds.length,
    res.renamed.length,
  );
}

export namespace ExtensionsPanelController {
  export function mount(
    options: ExtensionsPanelMountOptions,
  ): ExtensionsPanelMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);
    seedDemoUiKitRegistry();
    const t = () => tExt();

    const root = el(doc, "div", EXTENSIONS_PANEL_ROOT_CLASS);
    options.container.replaceChildren(root);

    const header = el(doc, "header", "wm-ext-header");
    const titleEl = el(doc, "h2", "wm-ext-title", t().title);
    const subEl = el(doc, "p", "wm-ext-sub", t().subtitle);
    header.append(titleEl, subEl);

    const tabs = el(doc, "div", "wm-ext-tabs");
    const tabInstalled = el(doc, "button", "wm-ext-tab is-active", t().tabInstalled);
    tabInstalled.type = "button";
    const tabDiscover = el(doc, "button", "wm-ext-tab", t().tabDiscover);
    tabDiscover.type = "button";
    const tabExport = el(doc, "button", "wm-ext-tab", t().tabExport);
    tabExport.type = "button";
    tabs.append(tabInstalled, tabDiscover, tabExport);

    const toolbar = el(doc, "div", "wm-ext-toolbar");
    const fileInput = doc.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".wmkit,application/zip";
    fileInput.hidden = true;
    const installBtn = el(
      doc,
      "button",
      "wm-ext-btn wm-ext-btn-primary",
      t().installFromFile,
    );
    installBtn.type = "button";
    installBtn.addEventListener("click", () => fileInput.click());
    toolbar.append(installBtn, fileInput);

    const status = el(doc, "div", "wm-ext-status");
    const body = el(doc, "div", "wm-ext-body");

    root.append(header, tabs, toolbar, status, body);

    let activeTab: "installed" | "discover" | "export" = "installed";
    let discoverQuery = "";
    let discoverKind: ExtensionKind | "all" = "all";
    let expandedId: string | null = null;

    const setStatus = (msg: string, kind: "ok" | "err" | "info" = "info") => {
      status.textContent = msg;
      status.dataset.kind = kind;
    };

    const runInstall = async (
      pkg: ExtensionPackage,
      source: "file" | "registry",
    ) => {
      // Magaza / kurulum: içerik id'leri kit namespace'inde birleşir.
      // Aynı kit güncellemesi replace; kullanıcıya çakışma sormayız.
      const res = options.editor.installExtension(pkg, {
        conflict: "replace",
        source,
        allowUpdate: true,
      });
      if (res.ok) {
        const warn =
          res.warnings.length > 0 ? ` · ${res.warnings.join(" · ")}` : "";
        setStatus(
          `${t().installedOk(pkg.manifest.name)} · ${summarizeInstall(res)}${warn}`,
          res.warnings.length ? "info" : "ok",
        );
      } else {
        setStatus(res.errors.join("; "), "err");
      }
      render();
    };

    const renderInstalled = () => {
      body.replaceChildren();
      const list = options.editor.listExtensions();
      if (!list.length) {
        body.appendChild(el(doc, "div", "wm-ext-empty", t().emptyInstalled));
        return;
      }

      const ul = el(doc, "ul", "wm-ext-list");
      for (const ext of list) {
        const li = el(doc, "li", "wm-ext-item");
        if (!ext.enabled) li.classList.add("is-disabled");

        const head = el(doc, "div", "wm-ext-item-head");
        const titleWrap = el(doc, "div", "wm-ext-item-title-wrap");
        titleWrap.appendChild(el(doc, "div", "wm-ext-item-title", ext.name));

        const badges = el(doc, "div", "wm-ext-item-badges");
        const kindBadge = el(doc, "span", "wm-ext-badge", ext.kind);
        const verBadge = el(doc, "span", "wm-ext-badge", `v${ext.version}`);
        const statusBadge = el(
          doc,
          "span",
          `wm-ext-badge ${ext.enabled ? "is-ok" : "is-muted"}`,
          ext.enabled ? t().statusEnabled : t().statusDisabled,
        );
        badges.append(kindBadge, verBadge, statusBadge);
        titleWrap.appendChild(badges);

        const isOpen = expandedId === ext.id;
        const actions = el(doc, "div", "wm-ext-item-actions");
        actions.append(
          iconBtn(doc, {
            title: t().details,
            icon: isOpen ? ICON_DETAIL_OPEN : ICON_DETAIL,
            active: isOpen,
            onClick: () => {
              expandedId = isOpen ? null : ext.id;
              renderInstalled();
            },
          }),
          iconBtn(doc, {
            title: ext.enabled ? t().disable : t().enable,
            icon: ext.enabled ? ICON_DISABLE : ICON_ENABLE,
            onClick: () => {
              const res = options.editor.setExtensionEnabled(
                ext.id,
                !ext.enabled,
              );
              setStatus(
                res.ok
                  ? ext.enabled
                    ? t().disabledOk
                    : t().enabledOk
                  : res.errors.join("; "),
                res.ok ? "ok" : "err",
              );
              render();
            },
          }),
          iconBtn(doc, {
            title: t().remove,
            icon: ICON_REMOVE,
            danger: true,
            onClick: () => {
              void (async () => {
                const answer = await askUninstall(doc, ext.name);
                if (!answer?.confirmed) return;
                const res = options.editor.uninstallExtension(ext.id, {
                  keepContent: answer.keepContent,
                });
                setStatus(
                  res.ok
                    ? answer.keepContent
                      ? t().removedKeepOk
                      : t().removedOk
                    : res.errors.join("; "),
                  res.ok ? "ok" : "err",
                );
                render();
              })();
            },
          }),
        );
        head.append(titleWrap, actions);

        const meta = el(doc, "div", "wm-ext-item-meta", ext.id);

        const stats = el(doc, "div", "wm-ext-item-stats");
        const msg = t();
        const counts: Array<[string, number]> = [
          [msg.ownedChipComponent, ext.ownedIds.components?.length ?? 0],
          [msg.ownedChipLayout, ext.ownedIds.layouts?.length ?? 0],
          [msg.ownedChipTheme, ext.ownedIds.themes?.length ?? 0],
          [msg.ownedChipAsset, ext.ownedIds.assets?.length ?? 0],
          [msg.ownedChipApi, ext.ownedIds.apiEndpoints?.length ?? 0],
        ];
        stats.setAttribute(
          "aria-label",
          msg.ownedBreakdown(
            counts[0]![1],
            counts[1]![1],
            counts[2]![1],
            counts[3]![1],
            counts[4]![1],
          ),
        );
        for (const [label, count] of counts) {
          if (count <= 0) continue;
          const chip = el(doc, "span", "wm-ext-stat", `${label} ${count}`);
          stats.appendChild(chip);
        }
        if (!stats.childElementCount) {
          stats.appendChild(el(doc, "span", "wm-ext-stat is-empty", "—"));
        }

        li.append(head, meta, stats);

        if (isOpen) {
          const detail = el(doc, "div", "wm-ext-item-detail");
          detail.append(
            el(doc, "div", "wm-ext-item-meta", `${t().source}: ${ext.source}`),
            el(doc, "div", "wm-ext-item-meta", `${t().version}: ${ext.version}`),
            el(
              doc,
              "div",
              "wm-ext-item-meta",
              `${t().changelog}: ${t().noChangelog}`,
            ),
          );
          li.appendChild(detail);
        }

        ul.appendChild(li);
      }
      body.appendChild(ul);
    };

    const renderDiscover = async () => {
      body.replaceChildren();
      const filterRow = el(doc, "div", "wm-ext-discover-filters");
      const search = doc.createElement("input");
      search.className = "wm-ext-input";
      search.placeholder = t().searchPlaceholder;
      search.value = discoverQuery;
      const kindSelect = doc.createElement("select");
      kindSelect.className = "wm-ext-input wm-ext-select";
      const kinds: Array<{ value: ExtensionKind | "all"; label: string }> = [
        { value: "all", label: t().kindAll },
        { value: "ui-kit", label: t().kindUiKit },
        { value: "plugin", label: t().kindPlugin },
        { value: "bundle", label: t().kindBundle },
      ];
      for (const k of kinds) {
        const opt = doc.createElement("option");
        opt.value = k.value;
        opt.textContent = k.label;
        if (k.value === discoverKind) opt.selected = true;
        kindSelect.appendChild(opt);
      }
      filterRow.append(search, kindSelect);
      body.appendChild(filterRow);

      const loading = el(doc, "div", "wm-ext-empty", t().loading);
      body.appendChild(loading);

      const applyFilters = (entries: readonly ExtensionRegistryEntry[]) => {
        let list = [...entries];
        const q = discoverQuery.trim().toLowerCase();
        if (q) {
          list = list.filter(
            (e) =>
              e.id.toLowerCase().includes(q) ||
              e.name.toLowerCase().includes(q) ||
              (e.description ?? "").toLowerCase().includes(q),
          );
        }
        if (discoverKind !== "all") {
          list = list.filter((e) => e.kind === discoverKind);
        }
        return list;
      };

      const paint = async () => {
        try {
          const client = getExtensionRegistryClient();
          const all = await client.search(discoverQuery);
          loading.remove();
          const filtered = applyFilters(all);
          const existingList = body.querySelector(".wm-ext-list");
          existingList?.remove();
          body.querySelector(".wm-ext-empty:not(:first-child)")?.remove();

          if (!filtered.length) {
            body.appendChild(el(doc, "div", "wm-ext-empty", t().registryEmpty));
            return;
          }

          const ul = el(doc, "ul", "wm-ext-list");
          const installed = new Map(
            options.editor.listExtensions().map((e) => [e.id, e]),
          );
          for (const entry of filtered) {
            const li = el(doc, "li", "wm-ext-item");
            const main = el(doc, "div", "wm-ext-item-main");
            const cur = installed.get(entry.id);
            let badge = "";
            if (cur) {
              const a = parseSemVer(cur.version);
              const b = parseSemVer(entry.version);
              if (a && b && compareSemVer(b, a) > 0) {
                badge = ` · ${t().updateAvailable}`;
              }
            }
            main.append(
              el(doc, "div", "wm-ext-item-title", entry.name),
              el(
                doc,
                "div",
                "wm-ext-item-meta",
                `${entry.id} · v${entry.version} · ${entry.kind}${entry.description ? ` — ${entry.description}` : ""}${badge}`,
              ),
            );
            const actions = el(doc, "div", "wm-ext-item-actions");
            let label = t().install;
            if (cur) {
              const a = parseSemVer(cur.version);
              const b = parseSemVer(entry.version);
              label =
                a && b && compareSemVer(b, a) > 0 ? t().update : t().reinstall;
            }
            const btn = el(doc, "button", "wm-ext-btn wm-ext-btn-primary", label);
            btn.type = "button";
            btn.addEventListener("click", async () => {
              try {
                const buf = await client.download(entry.id, entry.version);
                const pkg = await parseExtensionPackage(buf);
                await runInstall(pkg, "registry");
              } catch (err) {
                setStatus(
                  err instanceof Error ? err.message : String(err),
                  "err",
                );
              }
            });
            actions.appendChild(btn);
            li.append(main, actions);
            ul.appendChild(li);
          }
          body.appendChild(ul);
        } catch (err) {
          loading.remove();
          body.appendChild(
            el(
              doc,
              "div",
              "wm-ext-empty",
              err instanceof Error ? err.message : String(err),
            ),
          );
        }
      };

      search.addEventListener("input", () => {
        discoverQuery = search.value;
        void paint();
      });
      kindSelect.addEventListener("change", () => {
        discoverKind = kindSelect.value as ExtensionKind | "all";
        void paint();
      });

      await paint();
    };

    const renderExport = () => {
      body.replaceChildren();
      const form = el(doc, "div", "wm-ext-export");
      const project = options.editor.getProject();

      const idInput = doc.createElement("input");
      idInput.className = "wm-ext-input";
      idInput.placeholder = "acme.cards";
      idInput.value = "my.ui-kit";
      const nameInput = doc.createElement("input");
      nameInput.className = "wm-ext-input";
      nameInput.placeholder = "My UI Kit";
      nameInput.value = "My UI Kit";
      const versionInput = doc.createElement("input");
      versionInput.className = "wm-ext-input";
      versionInput.value = "1.0.0";
      const descInput = doc.createElement("textarea");
      descInput.className = "wm-ext-input wm-ext-textarea";
      descInput.rows = 2;

      const selected = {
        components: new Set<string>(
          (project.components ?? []).map((c) => String(c.id)),
        ),
        layouts: new Set<string>(
          (project.layouts ?? []).map((l) => String(l.id)),
        ),
        themes: new Set<string>((project.themes ?? []).map((th) => String(th.id))),
        assets: new Set<string>((project.assets ?? []).map((a) => String(a.id))),
        api: new Set<string>(
          (project.api?.endpoints ?? []).map((e) => String(e.id)),
        ),
      };

      const pickSection = (
        label: string,
        items: ReadonlyArray<{ id: ID; name?: string; title?: string }>,
        set: Set<string>,
      ) => {
        const wrap = el(doc, "div", "wm-ext-pick-section");
        wrap.appendChild(el(doc, "div", "wm-ext-label", label));
        if (!items.length) {
          wrap.appendChild(el(doc, "div", "wm-ext-item-meta", "—"));
          return wrap;
        }
        for (const item of items) {
          const row = el(doc, "label", "wm-ext-check-label");
          const cb = doc.createElement("input");
          cb.type = "checkbox";
          cb.className = "wm-ext-check";
          cb.checked = set.has(String(item.id));
          cb.addEventListener("change", () => {
            if (cb.checked) set.add(String(item.id));
            else set.delete(String(item.id));
          });
          const title =
            item.name ?? item.title ?? String(item.id);
          row.append(cb, doc.createTextNode(` ${title}`));
          wrap.appendChild(row);
        }
        return wrap;
      };

      const picks = el(doc, "div", "wm-ext-picks");
      picks.appendChild(el(doc, "div", "wm-ext-label", t().exportSelectContent));
      const pickActions = el(doc, "div", "wm-ext-pick-actions");
      const allBtn = el(doc, "button", "wm-ext-btn", t().exportSelectAll);
      allBtn.type = "button";
      const noneBtn = el(doc, "button", "wm-ext-btn", t().exportSelectNone);
      noneBtn.type = "button";
      pickActions.append(allBtn, noneBtn);
      picks.appendChild(pickActions);

      const sections = [
        pickSection(t().exportComponents, project.components ?? [], selected.components),
        pickSection(t().exportLayouts, project.layouts ?? [], selected.layouts),
        pickSection(t().exportThemes, project.themes ?? [], selected.themes),
        pickSection(t().exportAssets, project.assets ?? [], selected.assets),
        pickSection(
          t().exportApi,
          project.api?.endpoints ?? [],
          selected.api,
        ),
      ];
      for (const s of sections) picks.appendChild(s);

      allBtn.addEventListener("click", () => {
        for (const s of sections) {
          s.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach(
            (cb) => {
              cb.checked = true;
              cb.dispatchEvent(new Event("change"));
            },
          );
        }
      });
      noneBtn.addEventListener("click", () => {
        for (const s of sections) {
          s.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach(
            (cb) => {
              cb.checked = false;
              cb.dispatchEvent(new Event("change"));
            },
          );
        }
      });

      const buildOptions = (): ExtensionExportOptions => ({
        id: idInput.value.trim() || "my.ui-kit",
        name: nameInput.value.trim() || "My UI Kit",
        version: versionInput.value.trim() || "1.0.0",
        description: descInput.value.trim() || undefined,
        componentIds: [...selected.components] as ID[],
        layoutIds: [...selected.layouts] as ID[],
        themeIds: [...selected.themes] as ID[],
        assetIds: [...selected.assets] as ID[],
        apiEndpointIds: [...selected.api] as ID[],
      });

      const exportBtn = el(
        doc,
        "button",
        "wm-ext-btn wm-ext-btn-primary",
        t().exportDownload,
      );
      exportBtn.type = "button";
      exportBtn.addEventListener("click", () => {
        try {
          const pkg = options.editor.exportUiKit(buildOptions());
          const bytes = packExtensionToWmkit(pkg);
          downloadWmkitBytes(bytes, `${pkg.manifest.id}.wmkit`, doc);
          setStatus(t().exportDownloaded(pkg.manifest.id), "ok");
        } catch (err) {
          setStatus(err instanceof Error ? err.message : String(err), "err");
        }
      });

      form.append(
        el(doc, "label", "wm-ext-label", t().exportKitId),
        idInput,
        el(doc, "label", "wm-ext-label", t().exportName),
        nameInput,
        el(doc, "label", "wm-ext-label", t().exportVersion),
        versionInput,
        el(doc, "label", "wm-ext-label", t().exportDescription),
        descInput,
        picks,
        exportBtn,
      );

      if (options.editor.publishExtension) {
        const publishBtn = el(
          doc,
          "button",
          "wm-ext-btn",
          t().publishToRegistry,
        );
        publishBtn.type = "button";
        publishBtn.addEventListener("click", () => {
          void (async () => {
            try {
              const pkg = options.editor.exportUiKit(buildOptions());
              await options.editor.publishExtension?.(pkg);
              setStatus(t().publishedOk, "ok");
            } catch (err) {
              setStatus(err instanceof Error ? err.message : String(err), "err");
            }
          })();
        });
        form.appendChild(publishBtn);
      }

      body.appendChild(form);
    };

    const render = () => {
      const messages = t();
      titleEl.textContent = messages.title;
      subEl.textContent = messages.subtitle;
      tabInstalled.textContent = messages.tabInstalled;
      tabDiscover.textContent = messages.tabDiscover;
      tabExport.textContent = messages.tabExport;
      installBtn.textContent = messages.installFromFile;

      tabInstalled.classList.toggle("is-active", activeTab === "installed");
      tabDiscover.classList.toggle("is-active", activeTab === "discover");
      tabExport.classList.toggle("is-active", activeTab === "export");
      toolbar.hidden = activeTab !== "installed";
      if (activeTab === "installed") renderInstalled();
      else if (activeTab === "discover") void renderDiscover();
      else renderExport();
    };

    tabInstalled.addEventListener("click", () => {
      activeTab = "installed";
      render();
    });
    tabDiscover.addEventListener("click", () => {
      activeTab = "discover";
      render();
    });
    tabExport.addEventListener("click", () => {
      activeTab = "export";
      render();
    });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      fileInput.value = "";
      if (!file) return;
      void (async () => {
        try {
          const pkg = await parseExtensionPackage(file);
          await runInstall(pkg, "file");
        } catch (err) {
          setStatus(err instanceof Error ? err.message : String(err), "err");
        }
      })();
    });

    render();

    return {
      refresh: render,
      destroy() {
        root.remove();
      },
    };
  }
}
