import { MERAM_FORMS } from "./data/meram-forms.js";
import { HSE_FORMS } from "./data/hse-forms.js";
import { ADNOC_FORMS } from "./data/adnoc-forms.js";

export const GATEWAY_ENDPOINT = "/api/gateway";

export const PORTAL_TABS = [
  {
    id: "all",
    label: "All",
    badge: "36",
    description: "All 36 Zero Harm checklists (MERAM, HSE LSR & ADNOC Audit)",
  },
  {
    id: "meram",
    label: "MERAM",
    badge: "10",
    description: "Site safety, welfare, machinery, vehicle, electrical & WAH audits",
  },
  {
    id: "hse",
    label: "HSE LSR",
    badge: "11",
    description: "Life Saving Rules, PTW/JSA, confined space, lifting, H2S, WAH & radiation",
  },
  {
    id: "adnoc",
    label: "ADNOC",
    badge: "15",
    description: "ADNOC HSE-OS / HSE-GA Corporate Audit Standards",
  },
];

export const ALL_FORMS = {
  ...MERAM_FORMS,
  ...HSE_FORMS,
  ...ADNOC_FORMS,
};

export function getFormsByPortal(portalId) {
  if (portalId === "all") return Object.values(ALL_FORMS);
  return Object.values(ALL_FORMS).filter((form) => form.portal === portalId);
}

export function getFormConfig(formType) {
  return ALL_FORMS[formType] || null;
}

export function getQuestionCount(formConfig) {
  if (!formConfig || !Array.isArray(formConfig.categories)) return 0;
  return formConfig.categories.reduce(
    (sum, category) => sum + ((category.questions || category.items || []).length),
    0
  );
}
