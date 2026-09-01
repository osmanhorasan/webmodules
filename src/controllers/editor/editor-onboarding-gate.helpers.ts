/**
 * @fileoverview Onboarding sihirbazı açma kararı
 * @module editor/onboarding-gate
 */

export type OnboardingWizardLifecycle = "idle" | "open" | "done";

export type OnboardingGateDecision =
  | { kind: "abort" }
  | { kind: "mark-complete" }
  | { kind: "skip-dismissed" }
  | { kind: "open"; resetLifecycle: boolean };

export function resolveOnboardingGate(input: {
  readonly destroyed: boolean;
  readonly featureEnabled: boolean;
  readonly uiEnabled: boolean;
  readonly alreadyHandled: boolean;
  readonly needsOnboarding: boolean;
  readonly doneFlag: boolean;
  readonly lifecycle: OnboardingWizardLifecycle;
  readonly dismissedThisSession: boolean;
}): OnboardingGateDecision {
  if (
    input.destroyed ||
    !input.featureEnabled ||
    !input.uiEnabled ||
    input.alreadyHandled
  ) {
    return { kind: "abort" };
  }

  if (!input.needsOnboarding) {
    return { kind: "mark-complete" };
  }

  const lifecycleDone = input.lifecycle === "done";
  if (input.doneFlag || lifecycleDone) {
    if (input.dismissedThisSession) {
      return { kind: "skip-dismissed" };
    }
    return { kind: "open", resetLifecycle: true };
  }

  if (input.dismissedThisSession) {
    return { kind: "skip-dismissed" };
  }

  return { kind: "open", resetLifecycle: false };
}
