/**
 * @fileoverview İlk açılış kurulum sihirbazı (proje + ilk sayfa)
 * @module onboarding/wizard
 */
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { getMessages } from "../../i18n";
import {
  setOnboardingWizardLifecycle,
  slugifyOnboarding,
} from "./onboarding-wizard.helpers";

export interface OnboardingWizardValues {
  readonly projectName: string;
  readonly pageTitle: string;
  readonly pageName: string;
  readonly pageRoute: string;
}

export interface OnboardingWizardOpenOptions {
  readonly container: HTMLElement;
  readonly initialProjectName?: string;
  readonly onComplete: (values: OnboardingWizardValues) => void;
  readonly onDismiss: () => void;
}

export interface OnboardingWizardHandle {
  readonly close: () => void;
}

export namespace OnboardingWizardController {
  export function open(
    options: OnboardingWizardOpenOptions,
  ): OnboardingWizardHandle {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);
    const t = () => getMessages().onboarding;

    // Varsa eski sihirbaz katmanını temizle (StrictMode / çift open)
    options.container
      .querySelectorAll(".wm-onboarding-root")
      .forEach((node) => node.remove());

    setOnboardingWizardLifecycle("open");

    const root = doc.createElement("div");
    root.className = "wm-onboarding-root wm-theme-scope";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");

    const backdrop = doc.createElement("div");
    backdrop.className = "wm-onboarding-backdrop";

    const card = doc.createElement("div");
    card.className = "wm-onboarding-card";

    const header = doc.createElement("div");
    header.className = "wm-onboarding-header";
    const title = doc.createElement("h2");
    title.className = "wm-onboarding-title";
    const subtitle = doc.createElement("p");
    subtitle.className = "wm-onboarding-subtitle";
    header.append(title, subtitle);

    const steps = doc.createElement("div");
    steps.className = "wm-onboarding-steps";
    const stepProject = doc.createElement("span");
    stepProject.className = "wm-onboarding-step is-active";
    stepProject.dataset.step = "1";
    const stepPage = doc.createElement("span");
    stepPage.className = "wm-onboarding-step";
    stepPage.dataset.step = "2";
    steps.append(stepProject, stepPage);

    const form = doc.createElement("form");
    form.className = "wm-onboarding-form";
    form.noValidate = true;

    const body = doc.createElement("div");
    body.className = "wm-onboarding-body";

    const foot = doc.createElement("div");
    foot.className = "wm-onboarding-foot";

    const err = doc.createElement("p");
    err.className = "wm-onboarding-error";
    err.hidden = true;

    form.append(body, err, foot);
    card.append(header, steps, form);
    root.append(backdrop, card);
    options.container.appendChild(root);

    let step = 1;
    let settled = false;
    const values = {
      projectName:
        (options.initialProjectName ?? "").trim() || t().defaultProjectName,
      pageTitle: t().defaultPageTitle,
      pageName: "",
      pageRoute: "/",
    };

    const field = (
      labelText: string,
      input: HTMLInputElement,
      hint?: string,
    ): HTMLLabelElement => {
      const label = doc.createElement("label");
      label.className = "wm-onboarding-field";
      const span = doc.createElement("span");
      span.className = "wm-onboarding-label";
      span.textContent = labelText;
      label.append(span, input);
      if (hint) {
        const h = doc.createElement("span");
        h.className = "wm-onboarding-hint";
        h.textContent = hint;
        label.appendChild(h);
      }
      return label;
    };

    const textInput = (
      name: string,
      value: string,
      placeholder?: string,
    ): HTMLInputElement => {
      const input = doc.createElement("input");
      input.type = "text";
      input.name = name;
      input.className = "wm-onboarding-input";
      input.value = value;
      if (placeholder) input.placeholder = placeholder;
      return input;
    };

    const setError = (message?: string) => {
      if (!message) {
        err.hidden = true;
        err.textContent = "";
        return;
      }
      err.hidden = false;
      err.textContent = message;
    };

    const close = () => {
      doc.removeEventListener("keydown", onKeyDown);
      root.remove();
    };

    const settleDismiss = () => {
      if (settled) return;
      settled = true;
      setOnboardingWizardLifecycle("idle");
      options.onDismiss();
      close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        settleDismiss();
      }
    };
    doc.addEventListener("keydown", onKeyDown);

    const goNextFromProject = (nameInput: HTMLInputElement) => {
      const name = nameInput.value.trim();
      if (!name) {
        setError(t().projectNameRequired);
        nameInput.focus();
        return;
      }
      values.projectName = name;
      step = 2;
      render();
    };

    const finishCreate = (
      titleInput: HTMLInputElement,
      nameInput: HTMLInputElement,
      routeInput: HTMLInputElement,
    ) => {
      if (settled) return;
      const pageTitle = titleInput.value.trim();
      if (!pageTitle) {
        setError(t().pageTitleRequired);
        titleInput.focus();
        return;
      }
      const pageName =
        nameInput.value.trim() || slugifyOnboarding(pageTitle) || "anasayfa";
      let pageRoute = routeInput.value.trim() || "/";
      if (!pageRoute.startsWith("/")) pageRoute = `/${pageRoute}`;

      values.pageTitle = pageTitle;
      values.pageName = pageName;
      values.pageRoute = pageRoute;

      settled = true;
      setOnboardingWizardLifecycle("done");
      close();
      options.onComplete({ ...values });
    };

    const render = () => {
      const messages = t();
      setError();
      stepProject.classList.toggle("is-active", step === 1);
      stepProject.classList.toggle("is-done", step > 1);
      stepPage.classList.toggle("is-active", step === 2);
      stepProject.textContent = messages.stepProject;
      stepPage.textContent = messages.stepPage;

      body.replaceChildren();
      foot.replaceChildren();

      if (step === 1) {
        title.textContent = messages.title;
        subtitle.textContent = messages.subtitleProject;
        const nameInput = textInput(
          "projectName",
          values.projectName,
          messages.projectNamePlaceholder,
        );
        body.appendChild(
          field(messages.projectName, nameInput, messages.projectNameHint),
        );
        nameInput.focus();
        nameInput.select();

        const later = doc.createElement("button");
        later.type = "button";
        later.className = "wm-onboarding-btn is-ghost";
        later.textContent = messages.later;
        later.addEventListener("click", (event) => {
          event.preventDefault();
          settleDismiss();
        });

        const next = doc.createElement("button");
        next.type = "submit";
        next.className = "wm-onboarding-btn is-primary";
        next.textContent = messages.next;

        form.onsubmit = (event) => {
          event.preventDefault();
          goNextFromProject(nameInput);
        };

        foot.append(later, next);
        return;
      }

      title.textContent = messages.titlePage;
      subtitle.textContent = messages.subtitlePage;

      const titleInput = textInput(
        "pageTitle",
        values.pageTitle,
        messages.pageTitlePlaceholder,
      );
      const nameInput = textInput(
        "pageName",
        values.pageName || slugifyOnboarding(values.pageTitle),
        messages.pageNamePlaceholder,
      );
      const routeInput = textInput(
        "pageRoute",
        values.pageRoute,
        messages.pageRoutePlaceholder,
      );

      body.append(
        field(messages.pageTitle, titleInput),
        field(messages.pageName, nameInput, messages.pageNameHint),
        field(messages.pageRoute, routeInput),
      );
      titleInput.focus();
      titleInput.select();

      titleInput.addEventListener("input", () => {
        if (!nameInput.dataset.touched) {
          nameInput.value = slugifyOnboarding(titleInput.value) || "anasayfa";
        }
      });
      nameInput.addEventListener("input", () => {
        nameInput.dataset.touched = "1";
      });

      const back = doc.createElement("button");
      back.type = "button";
      back.className = "wm-onboarding-btn is-ghost";
      back.textContent = messages.back;
      back.addEventListener("click", (event) => {
        event.preventDefault();
        values.pageTitle = titleInput.value.trim() || values.pageTitle;
        values.pageName = nameInput.value.trim();
        values.pageRoute = routeInput.value.trim() || "/";
        step = 1;
        render();
      });

      const finish = doc.createElement("button");
      finish.type = "submit";
      finish.className = "wm-onboarding-btn is-primary";
      finish.textContent = messages.finish;

      form.onsubmit = (event) => {
        event.preventDefault();
        finishCreate(titleInput, nameInput, routeInput);
      };

      // Enter → submit (finish); Geri type=button — Enter ile tetiklenmez
      foot.append(back, finish);
    };

    render();
    return {
      close: () => {
        if (!settled) {
          settled = true;
          setOnboardingWizardLifecycle("idle");
        }
        close();
      },
    };
  }
}
