import { describe, expect, it, beforeEach } from "vitest";
import {
  projectNeedsOnboarding,
  dismissOnboardingThisSession,
  isOnboardingDismissedThisSession,
  clearOnboardingDismiss,
  markOnboardingDone,
  isOnboardingDone,
  clearOnboardingDone,
  setOnboardingWizardLifecycle,
  getOnboardingWizardLifecycle,
  slugifyOnboarding,
} from "./onboarding-wizard.helpers";

describe("onboarding helpers", () => {
  beforeEach(() => {
    clearOnboardingDone();
    setOnboardingWizardLifecycle("idle");
  });

  it("needs onboarding when project missing or nameless", () => {
    expect(projectNeedsOnboarding(null)).toBe(true);
    expect(
      projectNeedsOnboarding({ metadata: { name: "", version: "1.0.0" } }),
    ).toBe(true);
  });

  it("needs onboarding when no pages", () => {
    expect(
      projectNeedsOnboarding({
        metadata: { name: "Demo", version: "1.0.0" },
        pages: [],
      }),
    ).toBe(true);
  });

  it("does not need onboarding when pages exist", () => {
    expect(
      projectNeedsOnboarding({
        metadata: { name: "Demo", version: "1.0.0" },
        pages: [
          {
            id: "p1" as never,
            name: "home",
            title: "Home",
            route: "/",
            content: [],
          },
        ],
      }),
    ).toBe(false);
  });

  it("session dismiss sticks then clears", () => {
    expect(isOnboardingDismissedThisSession()).toBe(false);
    dismissOnboardingThisSession();
    expect(isOnboardingDismissedThisSession()).toBe(true);
    clearOnboardingDismiss();
    expect(isOnboardingDismissedThisSession()).toBe(false);
  });

  it("marks done persistently", () => {
    expect(isOnboardingDone()).toBe(false);
    markOnboardingDone();
    expect(isOnboardingDone()).toBe(true);
    expect(isOnboardingDismissedThisSession()).toBe(true);
  });

  it("lifecycle done marks persisted flag", () => {
    setOnboardingWizardLifecycle("done");
    expect(getOnboardingWizardLifecycle()).toBe("done");
    expect(isOnboardingDone()).toBe(true);
  });

  it("slugifies turkish titles", () => {
    expect(slugifyOnboarding("Ana Sayfa")).toBe("ana-sayfa");
    expect(slugifyOnboarding("Başlık Örnek")).toBe("baslik-ornek");
  });
});
