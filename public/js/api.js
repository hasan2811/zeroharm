import { GATEWAY_ENDPOINT } from "./config.js";
import { createSubmittingController, showConnectionErrorModal, showStatusModal } from "./ui.js";

function readVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

export function buildSubmissionPayload(formConfig, pads) {
  const metadata = {
    date: readVal("meta_date"),
    contractor: readVal("meta_contractor"),
    location: readVal("meta_location"),
    specificLocation: readVal("meta_specificLocation"),
    conductedBy: readVal("meta_conductedBy"),
  };

  if (formConfig.requiresVehicleDetails) {
    metadata.driverName = readVal("meta_driverName");
    metadata.vehicleReg = readVal("meta_vehicleReg").toUpperCase();
    metadata.kilometer = readVal("meta_kilometer");
  }

  if (formConfig.requiresPtwDetails) {
    metadata.reportNo = readVal("meta_reportNo");
    metadata.permitNo = readVal("meta_permitNo");
    metadata.permitType = readVal("meta_permitType");
    metadata.designation = readVal("meta_designation");
    metadata.workDesc = readVal("meta_workDesc");
    metadata.paName = readVal("meta_paName");
    metadata.aaName = readVal("meta_aaName");
    metadata.piName = readVal("meta_piName");
    metadata.jpName = readVal("meta_jpName");
    metadata.subcontractor = readVal("meta_subcontractor");
    metadata.inspector2Name = readVal("meta_inspector2Name");
    metadata.inspector2Designation = readVal("meta_inspector2Designation");
  }

  const answers = {};
  const checkedRadios = document.querySelectorAll('#questionsContainer input[type="radio"]:checked');
  checkedRadios.forEach((input) => {
    const qId = input.name.split("_")[1];
    const noteInput = document.querySelector(`input[name="note_${qId}"]`);
    const entry = {
      status: input.value,
      notes: noteInput ? noteInput.value : "",
    };
    if (formConfig.includeQuestionTextInAnswer) {
      const card = document.getElementById(`q_card_${qId}`);
      entry.question = card?.dataset?.questionText || "";
    }
    answers[qId] = entry;
  });

  document.querySelectorAll("#questionsContainer textarea").forEach((ta) => {
    answers[ta.name] = ta.value.trim();
  });

  const payload = {
    formType: formConfig.key,
    metadata,
    answers,
    signatureData: pads.inspector.toDataURL(),
  };

  if (formConfig.portal === "hse") {
    payload.inspector2SignatureData =
      formConfig.optionalInspector2Sig && pads.sigState.hasInspector2Signature
        ? pads.inspector2.toDataURL()
        : null;
  } else {
    payload.driverSignatureData = formConfig.requiresDriverSig ? pads.driver.toDataURL() : null;
  }

  return payload;
}

export async function submitToGateway({ portal, payload, onSuccessReset }) {
  const loader = createSubmittingController();
  loader.start();

  try {
    const endpoint = `${GATEWAY_ENDPOINT}?portal=${encodeURIComponent(portal)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => null);

    if (response.status === 429 && result && result.limitReached) {
      loader.close();
      showStatusModal({
        title: "Daily Limit Reached",
        message:
          result.message ||
          "Maximum daily limit of 30 checklists has been reached. Please try again tomorrow.",
      });
      return;
    }

    if (!response.ok || !result) {
      loader.close();
      const errMsg =
        (result && result.message) || `Gateway returned HTTP ${response.status}.`;
      showConnectionErrorModal(errMsg, () => submitToGateway({ portal, payload, onSuccessReset }));
      return;
    }

    if (result.status === "success") {
      loader.complete();
      setTimeout(() => {
        loader.close();
        showStatusModal({
          title: "Success",
          message: "Inspection records logged and PDF report created successfully.",
          pdfUrl: result.pdfUrl || null,
          pdfDownloadUrl: result.pdfDownloadUrl || null,
          onDone: onSuccessReset,
        });
      }, 420);
    } else {
      loader.close();
      showStatusModal({
        title: "Error",
        message: "Failed to save: " + (result.message || "Unknown server response."),
      });
    }
  } catch (err) {
    loader.close();
    console.error("Gateway submission error:", err);
    showConnectionErrorModal(
      "A network or gateway error occurred while uploading.",
      () => submitToGateway({ portal, payload, onSuccessReset })
    );
  }
}
