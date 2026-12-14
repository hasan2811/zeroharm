import { getQuestionCount } from "./config.js";

function val(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

export function runValidationCheck(formConfig, sigState) {
  const errors = [];
  if (!formConfig) return errors;

  if (!val("meta_date")) {
    errors.push({ id: "meta_date", field: "Audit Date", msg: "Date must be selected.", isName: false });
  }
  if (!val("meta_contractor")) {
    errors.push({ id: "meta_contractor", field: "Contractor", msg: "Contractor company is required.", isName: false });
  }
  if (!val("meta_location")) {
    errors.push({ id: "meta_location", field: "Location", msg: "Area / Site location is required.", isName: false });
  }
  if (!val("meta_conductedBy")) {
    errors.push({ id: "meta_conductedBy", field: "Inspected By", msg: "Name of Inspector is required.", isName: false });
  }

  if (formConfig.requiresVehicleDetails) {
    if (!val("meta_driverName")) {
      errors.push({ id: "meta_driverName", field: "Driver Name", msg: "Driver full name is required.", isName: false });
    }
    if (!val("meta_vehicleReg")) {
      errors.push({ id: "meta_vehicleReg", field: "Vehicle Reg. No.", msg: "Vehicle registration number is required.", isName: false });
    }
    if (!val("meta_kilometer")) {
      errors.push({ id: "meta_kilometer", field: "Kilometer", msg: "Current vehicle kilometer/odometer is required.", isName: false });
    }
  }

  if (formConfig.requiresPtwDetails) {
    if (!val("meta_reportNo")) {
      errors.push({ id: "meta_reportNo", field: "Report No.", msg: "Report number is required.", isName: false });
    }
    if (!val("meta_permitNo")) {
      errors.push({ id: "meta_permitNo", field: "Permit No.", msg: "Permit number is required.", isName: false });
    }
    if (!val("meta_permitType")) {
      errors.push({ id: "meta_permitType", field: "Permit Type", msg: "Permit type is required.", isName: false });
    }
    if (!val("meta_workDesc")) {
      errors.push({ id: "meta_workDesc", field: "Work Description", msg: "Work description is required.", isName: false });
    }
  }

  if (formConfig.portal === "adnoc") {
    if (formConfig.key === "adnoc_ptw" && !val("adnoc_permitNumberType")) {
      errors.push({ id: "adnoc_permitNumberType", field: "Permit Number & Type", msg: "Permit Number & Type is required.", isName: false });
    }
    if ((formConfig.key === "adnoc_jsa" || formConfig.key === "adnoc_simop") && !val("adnoc_timeCheck")) {
      errors.push({ id: "adnoc_timeCheck", field: "Time of Check", msg: "Time of Check is required.", isName: false });
    }
    if (formConfig.key === "adnoc_jsa" && !val("adnoc_jsaRefNumber")) {
      errors.push({ id: "adnoc_jsaRefNumber", field: "JSA Reference Number", msg: "JSA Reference Number is required.", isName: false });
    }
    if (formConfig.key === "adnoc_simop" && !val("adnoc_refDocNum")) {
      errors.push({ id: "adnoc_refDocNum", field: "Reference Document No", msg: "Reference Document No is required.", isName: false });
    }
  }

  let qIndex = 0;
  formConfig.categories.forEach((cat) => {
    const qList = cat.questions || cat.items || [];
    qList.forEach(() => {
      qIndex++;
      const selected = document.querySelector(`input[name="q_${qIndex}"]:checked`);
      if (!selected) {
        errors.push({
          id: `${qIndex}`,
          field: `Question ${qIndex}`,
          msg: "Select an answer option.",
          isName: false,
        });
      } else if (selected.value === "No" && formConfig.requiresRemarkOnNo !== false) {
        const noteInput = document.querySelector(`input[name="note_${qIndex}"]`);
        if (!noteInput || !noteInput.value.trim()) {
          errors.push({
            id: `note_${qIndex}`,
            field: `Remarks for Q${qIndex}`,
            msg: 'Action / remarks details are required when choosing "No".',
            isName: true,
          });
        }
      }
    });
  });

  if (formConfig.requiresWorkerRefs) {
    const refs = document.querySelector('textarea[name="worker_references"]');
    if (refs && !refs.value.trim()) {
      errors.push({
        id: "worker_references",
        field: "Worker References",
        msg: "Labour reference names and mobile numbers must be filled.",
        isName: true,
      });
    }
  }

  if (!sigState.hasSignature) {
    errors.push({
      id: "signatureCanvas",
      field: "Inspector Signature",
      msg: "Your authorization signature is required.",
      isName: false,
    });
  }

  if (formConfig.requiresDriverSig && !sigState.hasDriverSignature) {
    errors.push({
      id: "driverSignatureCanvas",
      field: "Driver Signature",
      msg: "Driver signature is required.",
      isName: false,
    });
  }

  return errors;
}

export function computeProgress(formConfig, sigState) {
  const errors = runValidationCheck(formConfig, sigState);
  const totalQuestions = getQuestionCount(formConfig);

  let totalItems = 5 + totalQuestions; // 4 base metadata + 1 inspector signature
  if (formConfig.requiresWorkerRefs) totalItems += 1;
  if (formConfig.requiresVehicleDetails) totalItems += 3;
  if (formConfig.requiresDriverSig) totalItems += 1;
  if (formConfig.requiresPtwDetails) totalItems += 4; // reportNo, permitNo, permitType, workDesc

  const completedItems = Math.max(0, totalItems - errors.length);
  const percent = totalItems > 0 ? Math.min(100, Math.round((completedItems / totalItems) * 100)) : 0;

  return { totalItems, completedItems, percent, errors };
}
