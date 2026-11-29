const promptEl = document.querySelector("#prompt");
const styleEl = document.querySelector("#style");
const modelEl = document.querySelector("#model");
const modelCapabilityNote = document.querySelector("#model-capability-note");
const dimensionsNote = document.querySelector("#dimensions-note");
const comparisonPromptsEl = document.querySelector("#comparison-prompts");
const scorecardButton = document.querySelector("#download-scorecard");
const aspectEl = document.querySelector("#aspect");
const resolutionEl = document.querySelector("#resolution");
const testAccessKeyEl = document.querySelector("#test-access-key");
const button = document.querySelector("#generate");
const buttonLabel = document.querySelector("#button-label");
const preview = document.querySelector("#preview");
const previewTitle = document.querySelector("#preview-title");
const previewHint = document.querySelector("#preview-hint");
const loader = document.querySelector("#loader");
const errorBox = document.querySelector("#error");
const actions = document.querySelector("#result-actions");
const download = document.querySelector("#download");
const fixedPromptEl = document.querySelector("#fixed-prompt");
const originalPromptEl = document.querySelector("#original-prompt");
const translationStatus = document.querySelector("#translation-status");
const warningsEl = document.querySelector("#doctor-warnings");
const qualityCard = document.querySelector("#quality-card");
const characterUpload = document.querySelector("#character-upload");
const characterThumb = document.querySelector("#character-thumb");
const characterStatus = document.querySelector("#character-status");
const characterDescription = document.querySelector("#character-description");
const unlockCharacter = document.querySelector("#unlock-character");

let currentUrl = null;
let lockedCharacter = null;
let preparedPrompt = null;
let preparing = false;
let currentTestId = "CUSTOM";
let generationStartedAt = 0;
let comparisonResults = [];
const SCORECARD_STORAGE_KEY = "image-generator-ai-model-scorecard-v1";
const CHARACTER_STORAGE_KEY = "image-generator-ai-character-v1";

const STYLE_LOCKS = {
  "2d": "Flat 2D vector illustration only, clean lines, simple flat colors, no 3D, no dimensional rendering, no shadows, no photorealism.",
  "3d": "Premium 3D animated character render only, soft sculpted 3D geometry, dimensional materials, soft global illumination, no 2D, no flat illustration, no vector art.",
  realistic: "Professional photograph, photorealism only, lifelike materials and natural camera detail, no cartoon, no illustration, no anime.",
  watercolor: "Traditional watercolor painting only, translucent pigment washes and textured paper, no 3D render, no photorealistic photography, no vector art.",
  anime: "2D anime artwork only, clean expressive line art and controlled cel shading, no 3D render, no photorealistic photography.",
  product: "Professional commercial product photograph only, realistic studio photography, no cartoon, no illustration, no 3D character render."
};

const PROMPT_TEMPLATES = {
  "baby-fox": {
    style: "3d",
    prompt: "A tiny adorable orange baby fox sitting beside a small red mushroom in a magical green forest, fluffy soft fur, sweet expressive eyes, gentle curious expression, moss and tiny flowers, charming storybook environment, full body, centered subject, subject fills 60% of the frame"
  },
  "white-rabbit": {
    style: "3d",
    prompt: "A cute little white rabbit sitting in a sunny meadow among tiny daisies, soft fluffy fur, gentle friendly expression, pink inner ears, child-friendly educational storybook scene, full body, centered subject, subject fills 60% of the frame"
  },
  "tall-girl": {
    style: "2d",
    prompt: "A tall friendly girl character standing confidently in a simple cheerful classroom, colorful modest outfit, warm welcoming expression, clean shapes and clear readable silhouette, full body, centered subject, subject fills 60% of the frame"
  },
  "miss-berry": {
    style: "3d",
    prompt: "Miss Berry, the same kind educational teacher character, large brown eyes, round thin glasses, pink floral hijab with tiny white flowers and strawberry details, matching pink floral blouse, long blue denim skirt, strawberry heart brooch, warm welcoming expression, full body, centered subject, subject fills 60% of the frame"
  },
  villa: {
    style: "realistic",
    prompt: "A beautiful small family villa with a welcoming garden, pastel exterior, clear architectural details, soft daylight, flowers near the entrance, inviting peaceful atmosphere, centered building, balanced composition"
  },
  "flower-garden": {
    style: "watercolor",
    prompt: "A cheerful flower garden filled with colorful simple flowers, butterflies, soft green leaves and a gentle sunny sky, delicate hand-painted details, child-friendly educational picture-book scene, balanced composition"
  }
};

const SCORECARD_COLUMNS = [
  "run_id","model_id","model_name","test_id","style","prompt_sha256",
  "requested_width","requested_height","actual_width","actual_height","seed",
  "elapsed_ms","output_format","usage_or_cost","style_fidelity_1_10",
  "detail_quality_1_10","prompt_adherence_1_10","color_lighting_1_10",
  "artifact_control_1_10","weighted_score_1_10","review_notes"
];

function loadScorecard() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCORECARD_STORAGE_KEY) || "[]");
    comparisonResults = Array.isArray(saved) ? saved : [];
  } catch {
    comparisonResults = [];
  }
  if (scorecardButton) scorecardButton.disabled = comparisonResults.length === 0;
}

function recordComparisonResult(record) {
  comparisonResults.push(record);
  try { localStorage.setItem(SCORECARD_STORAGE_KEY, JSON.stringify(comparisonResults)); } catch {}
  if (scorecardButton) scorecardButton.disabled = comparisonResults.length === 0;
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

function exportScorecard() {
  if (!comparisonResults.length) return;
  const rows = [SCORECARD_COLUMNS.join(",")];
  comparisonResults.forEach(record => {
    rows.push(SCORECARD_COLUMNS.map(column => csvCell(record[column])).join(","));
  });
  const blob = new Blob([rows.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "model-comparison-scorecard.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function loadComparisonPrompts() {
  if (!comparisonPromptsEl) return;
  try {
    const response = await fetch("/model-comparison-prompts.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Prompt set unavailable.");
    const data = await response.json();
    comparisonPromptsEl.replaceChildren();
    data.tests.forEach(test => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "prompt-chip";
      button.textContent = test.style.toUpperCase() + " · " + test.id;
      button.addEventListener("click", () => {
        currentTestId = test.id;
        styleEl.value = test.style;
        promptEl.value = test.prompt;
        preparedPrompt = null;
        updatePromptDoctor();
        preparePrompt();
      });
      comparisonPromptsEl.append(button);
    });
  } catch {
    comparisonPromptsEl.textContent = "The fixed comparison prompts could not be loaded.";
  }
}

const STYLE_LABELS = {
  "2d": "2D",
  "3d": "3D",
  realistic: "Photorealistic",
  watercolor: "Watercolor",
  anime: "Anime 2D",
  product: "Product Photography"
};

function hasArabic(text) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function getWarnings(prompt) {
  const warnings = [];
  const has3d = /\b3d\b|three[- ]dimensional/i.test(prompt);
  const has2d = /\b2d\b|flat vector|flat illustration/i.test(prompt);
  const hasIllustration = /\billustration\b|\bdrawing\b|\bvector\b/i.test(prompt);
  const hasRealistic = /\brealistic\b|\bphotorealistic\b|\bphotograph\b|\bphoto\b/i.test(prompt);
  if ((has3d && hasIllustration) || (has2d && hasRealistic)) {
    warnings.push({ type: "danger", text: "You mixed 2D and 3D" });
  }
  const wordCount = prompt.trim() ? prompt.trim().split(/\s+/).length : 0;
  if (wordCount > 60) warnings.push({ type: "warning", text: "Prompt too long" });
  return { warnings, wordCount };
}

function getPromptKey() {
  return [promptEl.value.trim(), styleEl.value, aspectEl.value, resolutionEl.value, lockedCharacter ? "locked" : "unlocked"].join("|");
}

function renderPromptPreview(prepared) {
  originalPromptEl.textContent = prepared.originalPrompt || promptEl.value.trim() || "Your original prompt will appear here.";
  fixedPromptEl.textContent = prepared.finalPrompt || "Choose a style and enter a prompt to preview the final English prompt.";
}

async function preparePrompt(force = false) {
  const prompt = promptEl.value.trim();
  const style = styleEl.value;
  if (!prompt || !style || prompt.length < 3) {
    preparedPrompt = null;
    renderPromptPreview({ originalPrompt: prompt, finalPrompt: "" });
    updateGenerateState();
    return null;
  }

  originalPromptEl.textContent = prompt;
  if (hasArabic(prompt)) {
    preparedPrompt = null;
    fixedPromptEl.textContent = "English only. Rewrite your description in English to prepare the final prompt.";
    translationStatus.textContent = "Arabic is not supported. Please enter an English prompt.";
    errorBox.textContent = "English prompts only. Please rewrite your image description in English.";
    errorBox.classList.remove("hidden");
    updateGenerateState();
    return null;
  }

  const key = getPromptKey();
  if (!force && preparedPrompt?.key === key) return preparedPrompt;
  if (preparing) return null;

  preparing = true;
  translationStatus.textContent = "Preparing English prompt...";
  fixedPromptEl.textContent = "Preparing your final English prompt...";
  updateGenerateState();

  try {
    const response = await fetch("/api/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt,
        style,
        aspectRatio: aspectEl.value,
        characterLocked: Boolean(lockedCharacter)
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not prepare the prompt.");
    preparedPrompt = { ...data, key };
    renderPromptPreview(preparedPrompt);
    translationStatus.textContent = "English prompt ready. Review it below.";
    return preparedPrompt;
  } catch (error) {
    preparedPrompt = null;
    fixedPromptEl.textContent = "The final English prompt could not be prepared.";
    translationStatus.textContent = "Prompt preparation failed.";
    errorBox.textContent = error.message || "Could not prepare the prompt.";
    errorBox.classList.remove("hidden");
    return null;
  } finally {
    preparing = false;
    updateGenerateState();
  }
}

function updateGenerateState() {
  const valid = Boolean(promptEl.value.trim().length >= 3 && styleEl.value && testAccessKeyEl.value.trim().length >= 16);
  button.disabled = !valid || button.dataset.loading === "true" || preparing;
}

function updatePromptDoctor() {
  const prompt = promptEl.value.trim();
  document.querySelector("#char-count").textContent = promptEl.value.length + " / 3000";
  const { warnings } = getWarnings(prompt);
  warningsEl.replaceChildren();
  warnings.forEach(item => {
    const row = document.createElement("p");
    row.className = "doctor-warning " + item.type;
    row.textContent = item.text;
    warningsEl.append(row);
  });
  originalPromptEl.textContent = prompt || "Your original prompt will appear here.";
  if (!prompt || !styleEl.value) fixedPromptEl.textContent = "Choose a style and enter a prompt to preview the final English prompt.";
  if (preparedPrompt?.key !== getPromptKey()) {
    preparedPrompt = null;
    translationStatus.textContent = hasArabic(prompt) ? "English only. Please rewrite your description in English." : "Your English prompt will be prepared automatically.";
  }
  updateGenerateState();
}

function clearPreviewImage() {
  preview.querySelector("img")?.remove();
  preview.classList.remove("has-image");
}

function setLoading(loading) {
  button.dataset.loading = loading ? "true" : "false";
  updateGenerateState();
  buttonLabel.textContent = loading ? "Generating image..." : "Generate Image";
  loader.classList.toggle("hidden", !loading);
  errorBox.classList.add("hidden");
  if (loading && !currentUrl) {
    previewTitle.textContent = "Creating your image";
    previewHint.textContent = "This may take a little while.";
  }
}

function calculatePromptScore(prompt, style) {
  const anatomyTerms = /\b(full body|face|eyes|hands|feet|anatomy|proportions|limbs|character)\b/i;
  const lightingTerms = /\b(light|lighting|sunlight|soft light|shadow|cinematic|studio|daylight|glow)\b/i;
  const wordCount = prompt.trim().split(/\s+/).length;
  const anatomy = Math.min(10, 6 + (anatomyTerms.test(prompt) ? 2 : 0) + (/\b(full body|correct anatomy|proportions)\b/i.test(prompt) ? 1 : 0) + (wordCount >= 12 ? 1 : 0));
  const lighting = Math.min(10, 6 + (lightingTerms.test(prompt) ? 2 : 0) + (/\b(soft|balanced|natural|cinematic)\b/i.test(prompt) ? 1 : 0) + (wordCount >= 12 ? 1 : 0));
  const { warnings } = getWarnings(prompt);
  const consistency = warnings.some(w => w.type === "danger") ? 5 : 9;
  let tip = "Your prompt is balanced. Add one detail about the character's expression or setting if needed.";
  if (anatomy < 8) tip = "Describe the subject, body, and facial features more clearly to improve anatomy.";
  else if (lighting < 8) tip = "Specify the lighting, such as soft morning light or balanced studio lighting.";
  else if (consistency < 8) tip = "Remove conflicting style terms and keep one visual style.";
  return { anatomy, lighting, consistency, label: STYLE_LABELS[style] || style, tip };
}

function showQualityScore(prompt, style) {
  const score = calculatePromptScore(prompt, style);
  document.querySelector("#anatomy-score").textContent = score.anatomy + "/10";
  document.querySelector("#lighting-score").textContent = score.lighting + "/10";
  document.querySelector("#style-score").textContent = score.label;
  document.querySelector("#improvement-tip").textContent = "Tip: " + score.tip;
  qualityCard.classList.remove("hidden");
}

async function generate() {
  let prepared = preparedPrompt?.key === getPromptKey() ? preparedPrompt : await preparePrompt();
  if (!prepared) return;
  await new Promise(resolve => requestAnimationFrame(resolve));

  if (hasArabic(prepared.englishSubject)) {
    errorBox.textContent = "English prompts only. Please rewrite your image description in English.";
    errorBox.classList.remove("hidden");
    return;
  }

  generationStartedAt = performance.now();
  setLoading(true);
  qualityCard.classList.add("hidden");
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json", "x-model-test-key": testAccessKeyEl.value.trim() },
      body: JSON.stringify({
        englishSubject: prepared.englishSubject,
        style: styleEl.value,
        model: modelEl.value,
        aspectRatio: aspectEl.value,
        resolution: resolutionEl.value,
        characterLocked: Boolean(lockedCharacter)
      })
    });
    if (!response.ok) {
      let message = "Could not generate the image. Please try again.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }

    const generatedBlob = await response.blob();
    if (!generatedBlob.type.startsWith("image/")) throw new Error("The server returned an invalid image.");
    clearPreviewImage();
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(generatedBlob);
    const image = document.createElement("img");
    image.src = currentUrl;
    image.alt = prepared.englishSubject;
    preview.append(image);
    preview.classList.add("has-image");
    actions.classList.remove("hidden");
    download.href = currentUrl;
    download.download = "image-generator-ai-" + modelEl.value + "-" + resolutionEl.value + (generatedBlob.type === "image/jpeg" ? ".jpg" : ".png");
    previewTitle.textContent = "Image created";
    const modelName = response.headers.get("x-image-model") || modelEl.value;
    const dimensionsLabel = response.headers.get("x-image-dimensions") || "Model-default dimensions";
    previewHint.textContent = modelName + " · " + dimensionsLabel + (modelName === "flux-1-schnell" ? " · native output size; requested dimensions are not supported" : " · " + resolutionEl.value + " quality");
    showQualityScore(prepared.englishSubject, styleEl.value);
    const requestedLongEdge = resolutionEl.value === "high" ? 1536 : 1024;
    const requestedDimensions = {
      "1:1": [requestedLongEdge, requestedLongEdge],
      "9:16": [Math.round(requestedLongEdge * 9 / 16), requestedLongEdge],
      "16:9": [requestedLongEdge, Math.round(requestedLongEdge * 9 / 16)],
      "3:4": [Math.round(requestedLongEdge * 3 / 4), requestedLongEdge]
    }[aspectEl.value] || ["", ""];
    const actualDimensions = (response.headers.get("x-image-dimensions") || "").split("x");
    recordComparisonResult({
      run_id: new Date().toISOString(),
      model_id: modelEl.value,
      model_name: modelEl.value,
      test_id: currentTestId,
      style: styleEl.value,
      prompt_sha256: "",
      requested_width: requestedDimensions[0],
      requested_height: requestedDimensions[1],
      actual_width: actualDimensions.length === 2 ? actualDimensions[0] : "",
      actual_height: actualDimensions.length === 2 ? actualDimensions[1] : "",
      seed: modelEl.value === "flux-1-schnell" ? "not-supported" : "not-set",
      elapsed_ms: Math.round(performance.now() - generationStartedAt),
      output_format: generatedBlob.type,
      usage_or_cost: "",
      style_fidelity_1_10: "",
      detail_quality_1_10: "",
      prompt_adherence_1_10: "",
      color_lighting_1_10: "",
      artifact_control_1_10: "",
      weighted_score_1_10: "",
      review_notes: modelEl.value === "flux-1-schnell" ? "Native output dimensions; requested width/height unsupported." : ""
    });
  } catch (error) {
    errorBox.textContent = error.message || "An unexpected error occurred.";
    errorBox.classList.remove("hidden");
    previewTitle.textContent = "Image was not created";
    previewHint.textContent = "Check your connection and try again.";
  } finally {
    setLoading(false);
  }
}

function renderCharacter() {
  if (!lockedCharacter) {
    characterThumb.replaceChildren();
    const placeholder = document.createElement("span");
    placeholder.textContent = "♡";
    characterThumb.append(placeholder);
    characterStatus.textContent = "No saved character";
    characterDescription.textContent = "Upload a reference image to save it on this device.";
    unlockCharacter.classList.add("hidden");
    return;
  }
  const image = document.createElement("img");
  image.src = lockedCharacter;
  image.alt = "Saved character reference";
  characterThumb.replaceChildren(image);
  characterStatus.textContent = "Character Locked";
  characterDescription.textContent = "Saved on this device. Strong consistency instructions will be added to the prompt.";
  unlockCharacter.classList.remove("hidden");
}

function loadSavedCharacter() {
  try {
    lockedCharacter = localStorage.getItem(CHARACTER_STORAGE_KEY);
  } catch {
    lockedCharacter = null;
  }
  renderCharacter();
}

characterUpload.addEventListener("change", async () => {
  const file = characterUpload.files?.[0];
  if (!file || !file.type.startsWith("image/")) return;
  try {
    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(sourceUrl);
    const compressed = canvas.toDataURL("image/jpeg", 0.78);
    localStorage.setItem(CHARACTER_STORAGE_KEY, compressed);
    lockedCharacter = compressed;
    preparedPrompt = null;
    renderCharacter();
    updatePromptDoctor();
    preparePrompt();
  } catch {
    errorBox.textContent = "Could not save the image. Try a smaller JPG or PNG image.";
    errorBox.classList.remove("hidden");
  } finally {
    characterUpload.value = "";
  }
});

unlockCharacter.addEventListener("click", () => {
  try { localStorage.removeItem(CHARACTER_STORAGE_KEY); } catch {}
  lockedCharacter = null;
  preparedPrompt = null;
  renderCharacter();
  updatePromptDoctor();
  preparePrompt();
});

document.querySelectorAll(".prompt-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const template = PROMPT_TEMPLATES[chip.dataset.template];
    if (!template) return;
    styleEl.value = template.style;
    promptEl.value = template.prompt;
    preparedPrompt = null;
    updatePromptDoctor();
    preparePrompt();
    promptEl.focus();
  });
});

document.querySelector("#copy-prompt").addEventListener("click", async () => {
  const prepared = preparedPrompt?.key === getPromptKey() ? preparedPrompt : await preparePrompt();
  if (!prepared) return;
  try {
    await navigator.clipboard.writeText(prepared.finalPrompt);
    document.querySelector("#copy-prompt").textContent = "Copied final prompt ✓";
    setTimeout(() => { document.querySelector("#copy-prompt").textContent = "Copy Final English Prompt"; }, 1800);
  } catch {
    errorBox.textContent = "Clipboard access is unavailable. Select and copy the prompt from the preview box.";
    errorBox.classList.remove("hidden");
  }
});

promptEl.addEventListener("input", () => {
  currentTestId = "CUSTOM";
  updatePromptDoctor();
});
promptEl.addEventListener("blur", () => preparePrompt());
styleEl.addEventListener("change", () => {
  currentTestId = "CUSTOM";
  preparedPrompt = null;
  updatePromptDoctor();
  preparePrompt();
});
aspectEl.addEventListener("change", () => {
  preparedPrompt = null;
  updatePromptDoctor();
  preparePrompt();
});
resolutionEl.addEventListener("change", () => {
  preparedPrompt = null;
  updatePromptDoctor();
  preparePrompt();
});
function updateModelCapabilityNotes() {
  const schnell = modelEl.value === "flux-1-schnell";
  if (modelCapabilityNote) {
    modelCapabilityNote.textContent = schnell
      ? "Schnell accepts prompt + steps only. Width, height, and seed controls are not supported; output dimensions are model-defined."
      : "Klein uses multipart input and supports explicit width and height.";
  }
  if (dimensionsNote) {
    dimensionsNote.textContent = schnell
      ? "Schnell returns its native output dimensions. The aspect-ratio and resolution selectors do not set actual image dimensions for this model."
      : "Klein supports the selected aspect ratio and resolution. Higher resolution may use more AI allowance.";
  }
}
modelEl.addEventListener("change", updateModelCapabilityNotes);
updateModelCapabilityNotes();
scorecardButton?.addEventListener("click", exportScorecard);
loadScorecard();
loadComparisonPrompts();
testAccessKeyEl.addEventListener("input", updateGenerateState);
button.addEventListener("click", generate);
document.querySelector("#new-image").addEventListener("click", () => {
  promptEl.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
window.addEventListener("pagehide", () => {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
});

loadSavedCharacter();
updatePromptDoctor();
if (promptEl.value.trim() && styleEl.value) preparePrompt();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
