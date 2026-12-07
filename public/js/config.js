import { MERAM_FORMS } from "./data/meram-forms.js";
import { HSE_FORMS } from "./data/hse-forms.js";

export const GATEWAY_ENDPOINT = "/api/gateway";

export const PORTAL_TABS = [
  {
    id: "meram",
    label: "Site Inspection",
    badge: "MERAM",
    description: "Site safety, welfare, machinery, vehicle, electrical & WAH audits",
  },
  {
    id: "hse",
    label: "HSE LSR",
    badge: "LSR",
    description: "Life Saving Rules, PTW/JSA, confined space, lifting, H2S & radiation",
  },
];

export const ALL_FORMS = {
  ...MERAM_FORMS,
  ...HSE_FORMS,
};

export function getFormsByPortal(portalId) {
  return Object.values(ALL_FORMS).filter((form) => form.portal === portalId);
}

export function getFormConfig(formType) {
  return ALL_FORMS[formType] || null;
}

export function getQuestionCount(formConfig) {
  if (!formConfig || !Array.isArray(formConfig.categories)) return 0;
  return formConfig.categories.reduce(
    (sum, category) => sum + (category.questions ? category.questions.length : 0),
    0
  );
}
