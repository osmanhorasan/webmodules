/**
 * @fileoverview Simülatör cihaz seçim paneli
 * @module simulator/device-panel
 */
import {
  SIMULATOR_CATEGORIES,
  SIMULATOR_RECENT_STORAGE_KEY,
  getDevicesByCategory,
  getSimulatorDevice,
} from "./device-catalog";
import { DEVICE_CATEGORY_LABELS, type SimulatorDevice } from "./simulator.types";

export interface DevicePanelMountOptions {
  readonly container: HTMLElement;
  readonly activeDeviceId: string;
  readonly onSelect: (device: SimulatorDevice) => void;
}

export interface DevicePanelMountResult {
  readonly root: HTMLElement;
  setActiveDevice(deviceId: string): void;
  refreshRecent(): void;
}

const RECENT_LIMIT = 5;

function readRecentDeviceIds(): string[] {
  try {
    const raw = localStorage.getItem(SIMULATOR_RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === "string");
  } catch {
    return [];
  }
}

export function pushRecentDeviceId(deviceId: string): void {
  const recent = readRecentDeviceIds().filter((id) => id !== deviceId);
  recent.unshift(deviceId);
  try {
    localStorage.setItem(
      SIMULATOR_RECENT_STORAGE_KEY,
      JSON.stringify(recent.slice(0, RECENT_LIMIT)),
    );
  } catch {
    /* storage unavailable */
  }
}

function deviceCardIcon(category: SimulatorDevice["category"]): string {
  const isTablet = category.includes("tablet");
  const isWeb = category === "web";
  if (isWeb) {
    return `<svg viewBox="0 0 24 32" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 21h6M12 18v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
  if (isTablet) {
    return `<svg viewBox="0 0 24 32" aria-hidden="true"><rect x="4" y="2" width="16" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="26" r="1" fill="currentColor"/></svg>`;
  }
  return `<svg viewBox="0 0 24 32" aria-hidden="true"><rect x="6" y="1" width="12" height="30" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="27" r="1" fill="currentColor"/></svg>`;
}

export namespace DevicePanelController {
  export function mount(options: DevicePanelMountOptions): DevicePanelMountResult {
    const doc = options.container.ownerDocument;
    let activeDeviceId = options.activeDeviceId;
    let query = "";

    const root = doc.createElement("aside");
    root.className = "wm-simulator-panel";
    root.setAttribute("aria-label", "Cihaz seçici");

    const search = doc.createElement("input");
    search.type = "search";
    search.className = "wm-simulator-panel-search";
    search.placeholder = "Cihaz ara…";
    search.setAttribute("aria-label", "Cihaz ara");

    const recentSection = doc.createElement("div");
    recentSection.className = "wm-simulator-panel-recent";

    const list = doc.createElement("div");
    list.className = "wm-simulator-panel-list";

    root.append(search, recentSection, list);
    options.container.appendChild(root);

    const renderRecent = () => {
      recentSection.replaceChildren();
      const recentTitle = doc.createElement("div");
      recentTitle.className = "wm-simulator-panel-section-title";
      recentTitle.textContent = "Sekmede görünen cihazlar";
      recentSection.appendChild(recentTitle);

      const row = doc.createElement("div");
      row.className = "wm-simulator-panel-recent-row";
      row.setAttribute("role", "list");

      const ids = readRecentDeviceIds();
      if (!ids.length) {
        const empty = doc.createElement("span");
        empty.className = "wm-simulator-panel-recent-empty";
        empty.textContent = "Henüz yok";
        row.appendChild(empty);
      } else {
        for (const id of ids) {
          const device = getSimulatorDevice(id);
          if (!device) continue;
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "wm-simulator-panel-recent-btn";
          btn.title = device.label;
          btn.setAttribute("aria-label", device.label);
          btn.innerHTML = deviceCardIcon(device.category);
          btn.addEventListener("click", () => options.onSelect(device));
          row.appendChild(btn);
        }
      }

      recentSection.appendChild(row);
    };

    const matchesQuery = (device: SimulatorDevice): boolean => {
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        device.label.toLowerCase().includes(q) ||
        device.id.toLowerCase().includes(q)
      );
    };

    const renderList = () => {
      list.replaceChildren();

      for (const category of SIMULATOR_CATEGORIES) {
        const devices = getDevicesByCategory(category).filter(matchesQuery);
        if (!devices.length) continue;

        const section = doc.createElement("section");
        section.className = "wm-simulator-panel-section";

        const title = doc.createElement("h3");
        title.className = "wm-simulator-panel-section-title";
        title.textContent = DEVICE_CATEGORY_LABELS[category];
        section.appendChild(title);

        const grid = doc.createElement("div");
        grid.className = "wm-simulator-panel-grid";

        for (const device of devices) {
          const card = doc.createElement("button");
          card.type = "button";
          card.className = "wm-simulator-panel-card";
          card.dataset.deviceId = device.id;
          card.title = device.label;
          card.setAttribute("aria-label", device.label);
          if (device.id === activeDeviceId) card.classList.add("is-active");

          const icon = doc.createElement("span");
          icon.className = "wm-simulator-panel-card-icon";
          icon.innerHTML = deviceCardIcon(device.category);

          const label = doc.createElement("span");
          label.className = "wm-simulator-panel-card-label";
          label.textContent = device.label;

          card.append(icon, label);

          if (device.meta?.badge) {
            const badge = doc.createElement("span");
            badge.className = `wm-simulator-panel-badge is-${device.meta.badge}`;
            badge.textContent = device.meta.badge === "new" ? "NEW" : "PRO";
            card.appendChild(badge);
          }

          card.addEventListener("click", () => options.onSelect(device));
          grid.appendChild(card);
        }

        section.appendChild(grid);
        list.appendChild(section);
      }
    };

    const render = () => {
      renderRecent();
      renderList();
    };

    search.addEventListener("input", () => {
      query = search.value;
      renderList();
    });

    render();

    return {
      root,
      setActiveDevice(deviceId: string) {
        activeDeviceId = deviceId;
        for (const card of list.querySelectorAll(".wm-simulator-panel-card")) {
          card.classList.toggle(
            "is-active",
            card instanceof HTMLElement && card.dataset.deviceId === deviceId,
          );
        }
      },
      refreshRecent: renderRecent,
    };
  }
}
