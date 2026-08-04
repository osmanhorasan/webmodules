/**
 * @fileoverview İlk açılış sihirbazı — boş proje / sayfasız proje tespiti
 * @module onboarding/helpers
 */
import type { ProjectSchema } from "../../modules/project/index";
import { slugifyPathSegment } from "../page/page-tree.helpers";

const SESSION_DISMISS_KEY = "webmodules.onboarding.dismissed";
const DONE_KEY = "webmodules.onboarding.done";

/** Projede henüz sayfa yoksa kurulum sihirbazı gerekir */
export function projectNeedsOnboarding(
  project: ProjectSchema | undefined | null,
): boolean {
  if (!project?.metadata?.name?.trim()) return true;
  return !(project.pages?.length);
}

export function isOnboardingDone(
  storage: Storage | undefined = getLocalStorage(),
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markOnboardingDone(
  storage: Storage | undefined = getLocalStorage(),
): void {
  dismissOnboardingThisSession();
  if (!storage) return;
  try {
    storage.setItem(DONE_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function clearOnboardingDone(
  storage: Storage | undefined = getLocalStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(DONE_KEY);
  } catch {
    /* ignore */
  }
  clearOnboardingDismiss();
}

export function isOnboardingDismissedThisSession(
  storage: Storage | undefined = getSessionStorage(),
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(SESSION_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissOnboardingThisSession(
  storage: Storage | undefined = getSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(SESSION_DISMISS_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function clearOnboardingDismiss(
  storage: Storage | undefined = getSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(SESSION_DISMISS_KEY);
  } catch {
    /* ignore */
  }
}

/** Sihirbaz zaten açık mı / tamamlandı mı — StrictMode çift mount için */
let wizardLifecycle: "idle" | "open" | "done" = "idle";

export function getOnboardingWizardLifecycle(): typeof wizardLifecycle {
  return wizardLifecycle;
}

export function setOnboardingWizardLifecycle(
  next: typeof wizardLifecycle,
): void {
  wizardLifecycle = next;
  if (next === "done") markOnboardingDone();
}

function getSessionStorage(): Storage | undefined {
  try {
    return typeof sessionStorage !== "undefined" ? sessionStorage : undefined;
  } catch {
    return undefined;
  }
}

function getLocalStorage(): Storage | undefined {
  try {
    return typeof localStorage !== "undefined" ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

export function slugifyOnboarding(value: string): string {
  return slugifyPathSegment(value);
}
