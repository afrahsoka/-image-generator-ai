const promptEl = document.querySelector("#prompt");
const styleEl = document.querySelector("#style");
const aspectEl = document.querySelector("#aspect");
const categoryEl = document.querySelector("#category");
const ageEl = document.querySelector("#age");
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
const statusEl = document.querySelector("#prompt-status");
const warningsEl = document.querySelector("#doctor-warnings");
const qualityCard = document.querySelector("#quality-card");
let currentUrl = null;
let preparedPrompt = null;
let preparing = false;

const STYLE_LABELS = {
  "3d": "Premium 3D Objects",
  "2d": "Flat 2D Vector",
  realistic: "Realistic Photography",
  watercolor: "Watercolor Nature",
  anime: "Anime-inspired 2D",
  product: "Product Photography"
};

const TEMPLATES = {
  alphabet: { style: "3d", prompt: "A large letter A made from smooth pastel geometric blocks, displayed alone on a clean cream studio background." },
  numbers: { style: "3d", prompt: "A large number 3 beside three simple wooden counting cubes, neatly arranged on a pastel tabletop." },
  colors: { style: "2d", prompt: "A clear educational palette of six distinct color swatches arranged in a balanced grid on a soft cream background." },
  shapes: { style: "3d", prompt: "A neat collection of a sphere, cube, cone, and cylinder made from colorful matte material, evenly spaced on a plain background." },
  nature: { style: "watercolor", prompt: "A botanical study of three simple flowers, green leaves, and stems on textured watercolor paper, with generous white space." },
  objects: { style: "3d", prompt: "A neat still-life arrangement of school supplies including pencils, a ruler, an eraser, and a notebook on a pastel desk." },
  patterns: { style: "2d", prompt: "A seamless decorative pattern made from repeating circles, triangles, curved lines, and balanced pastel colors." },
  worksheets: { style: "2d", prompt: "A printable shape-matching worksheet with large empty geometric outlines, clear sections, and generous blank space for writing." }
};

function getPromptKey() {
  return JSON.stringify({
    prompt: promptEl.value.trim(),
    style: styleEl.value,
    aspect: aspectEl.value,
    category: categoryEl.value,
    age: ageEl.value
  });
}

const FORBIDDEN = /\b(humans?|people|persons?|men|women|girls?|boys?|kids?|children|child|bab(?:y|ies)|infants?|faces?|portraits?|mascots?|puppets?|dolls?|figurines?|action figures?|characters?|creatures?|teachers?|educators?|students?|instructors?|parents?|adults?|animals?|mammals?|birds?|fish|fishes|insects?|butterflies|bees|ants|spiders|snakes|lizards|frogs|fox(?:es)?|rabbits?|bunnies|bears?|cats?|dogs?|horses?|deer|lions?|tigers?|elephants?|monkeys?|owls?|parrots?|ducks?|chickens?|cows?|sheep|goats?|pigs?|whales?|dolphins?|sharks?|turtles?|crabs?|octopuses?|dinosaurs?|unicorns?|dragons?|mermaids?|fairies?|elves?|centaurs?|monsters?|zombies?|ghosts?|pets?|wildlife)\b/i;
function validatePrompt(prompt) {
  const audienceSafe = prompt
    .replace(/\bfor (?:young )?(?:children|kids|students|learners)\b/gi, " ")
    .replace(/\b(?:child|kid)[ -]friendly\b/gi, " ")
    .replace(/\bbaby (?:blue|pink)\b/gi, " ")
    .replace(/\bbird['’]s-eye view\b/gi, "aerial view")
    .replace(/\bfish-eye lens\b/gi, "wide-angle lens");
  const tokens = audienceSafe.split(/(?<=[.!?;,])\s+/);
  return tokens.some(part => {
    const cleaned = part.replace(/\b(?:no|without|exclude|excluding|avoid|avoiding|free of)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|girls?|boys?|kids?|children|child|bab(?:y|ies)|infants?|faces?|portraits?|mascots?|puppets?|dolls?|figurines?|action figures?|characters?|creatures?|teachers?|educators?|students?|instructors?|parents?|adults?|animals?|mammals?|birds?|fish|fishes|insects?|butterflies|bees|ants|spiders|snakes|lizards|frogs|fox(?:es)?|rabbits?|bunnies|bears?|cats?|dogs?|horses?|deer|lions?|tigers?|elephants?|monkeys?|owls?|parrots?|ducks?|chickens?|cows?|sheep|goats?|pigs?|whales?|dolphins?|sharks?|turtles?|crabs?|octopuses?|dinosaurs?|unicorns?|dragons?|mermaids?|fairies?|elves?|centaurs?|monsters?|zombies?|ghosts?|pets?|wildlife)\b/gi, " ");
    return FORBIDDEN.test(cleaned);
  });
}

function getWarnings(prompt) {
  const warnings = [];
  if (validatePrompt(prompt)) warnings.push({ type: "danger", text: "Living creatures and human-like subjects are not allowed. Use non-living objects, plants, flowers, trees, shapes, or landscapes." });
  const has3d = /\b3d\b|three[- ]dimensional/i.test(prompt);
  const has2d = /\b2d\b|flat vector|flat illustration/i.test(prompt);
  const hasPhoto = /\bphotograph|photorealistic|realistic photo\b/i.test(prompt);
  if ((has3d && has2d) || (has2d && hasPhoto)) warnings.push({ type: "warning", text: "Your prompt contains mixed visual styles. Keep one style for a clearer result." });
  if (prompt.trim().split(/\s+/).filter(Boolean).length > 65) warnings.push({ type: "warning", text: "Long prompts can be harder to control. Consider simplifying the description." });
  return warnings;
}

function renderPromptPreview(prepared) {
  originalPromptEl.textContent = prepared.originalPrompt || promptEl.value.trim() || "Your original prompt will appear here.";
  fixedPromptEl.textContent = prepared.finalPrompt || "Choose a category, style, and prompt to preview the final prompt.";
}

function updateGenerateState() {
  const prompt = promptEl.value.trim();
  const blocked = getWarnings(prompt).some(item => item.type === "danger");
  button.disabled = prompt.length < 3 || !styleEl.value || blocked || preparing || button.dataset.loading === "true";
}

function updatePromptDoctor() {
  const prompt = promptEl.value.trim();
  document.querySelector("#char-count").textContent = promptEl.value.length + " / 3000";
  const warnings = getWarnings(prompt);
  warningsEl.replaceChildren();
  warnings.forEach(item => {
    const row = document.createElement("p");
    row.className = "doctor-warning " + item.type;
    row.textContent = item.text;
    warningsEl.append(row);
  });
  originalPromptEl.textContent = prompt || "Your original prompt will appear here.";
  if (!prompt || !styleEl.value) fixedPromptEl.textContent = "Choose a category, style, and prompt to preview the final prompt.";
  if (preparedPrompt?.key !== getPromptKey()) {
    preparedPrompt = null;
    statusEl.textContent = "The prompt will be checked before generation.";
  }
  updateGenerateState();
}

async function preparePrompt() {
  const prompt = promptEl.value.trim();
  if (prompt.length < 3 || !styleEl.value || getWarnings(prompt).some(item => item.type === "danger")) {
    preparedPrompt = null;
    updateGenerateState();
    return null;
  }
  const key = getPromptKey();
  if (preparedPrompt?.key === key) return preparedPrompt;
  if (preparing) return null;
  preparing = true;
  statusEl.textContent = "Preparing your prompt...";
  updateGenerateState();
  try {
    const response = await fetch("/api/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt,
        style: styleEl.value,
        aspectRatio: aspectEl.value,
        category: categoryEl.value,
        ageGroup: ageEl.value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not prepare the prompt.");
    if (key !== getPromptKey()) {
      statusEl.textContent = "Your settings changed while the prompt was being checked. Generate again to prepare the latest version.";
      return null;
    }
    preparedPrompt = { ...data, key };
    renderPromptPreview(preparedPrompt);
    statusEl.textContent = "Prompt checked. Review the final version below.";
    return preparedPrompt;
  } catch (error) {
    preparedPrompt = null;
    statusEl.textContent = "Prompt preparation failed.";
    errorBox.textContent = error.message || "Could not prepare the prompt.";
    errorBox.classList.remove("hidden");
    return null;
  } finally {
    preparing = false;
    updateGenerateState();
  }
}

function setLoading(loading) {
  button.dataset.loading = loading ? "true" : "false";
  buttonLabel.textContent = loading ? "Generating image..." : "Generate Image";
  loader.classList.toggle("hidden", !loading);
  if (loading && !currentUrl) {
    previewTitle.textContent = "Creating your image";
    previewHint.textContent = "This may take a little while.";
  }
  updateGenerateState();
}

function clearPreviewImage() {
  preview.querySelector("img")?.remove();
  preview.classList.remove("has-image");
}

function calculatePromptScore(prompt) {
  const composition = Math.min(10, 6 + (/\b(centered|balanced|grid|spacing|layout|composition)\b/i.test(prompt) ? 2 : 0) + (/\bbackground|foreground\b/i.test(prompt) ? 1 : 0) + (prompt.split(/\s+/).length > 12 ? 1 : 0));
  const lighting = Math.min(10, 6 + (/\b(light|lighting|sunlight|soft light|shadow|studio|daylight)\b/i.test(prompt) ? 2 : 0) + (/\bsoft|natural|balanced\b/i.test(prompt) ? 1 : 0) + (prompt.split(/\s+/).length > 12 ? 1 : 0));
  const material = Math.min(10, 6 + (/\b(material|texture|paper|wood|metal|glass|fabric|watercolor|vector|photography)\b/i.test(prompt) ? 2 : 0) + (STYLE_LABELS[styleEl.value] ? 1 : 0) + (getWarnings(prompt).some(w => w.type === "warning") ? 0 : 1));
  return { composition, lighting, material };
}

function showQualityScore(prompt) {
  const score = calculatePromptScore(prompt);
  document.querySelector("#composition-score").textContent = score.composition + "/10";
  document.querySelector("#lighting-score").textContent = score.lighting + "/10";
  document.querySelector("#material-score").textContent = score.material + "/10";
  document.querySelector("#improvement-tip").textContent = "Estimated from prompt wording only. This is not visual image analysis.";
  qualityCard.classList.remove("hidden");
}

async function generate() {
  const prepared = preparedPrompt?.key === getPromptKey() ? preparedPrompt : await preparePrompt();
  if (!prepared) return;
  setLoading(true);
  qualityCard.classList.add("hidden");
  errorBox.classList.add("hidden");
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        englishSubject: prepared.englishSubject,
        style: styleEl.value,
        aspectRatio: aspectEl.value,
        category: categoryEl.value,
        ageGroup: ageEl.value
      })
    });
    if (!response.ok) {
      let message = "Could not generate the image. Please try again.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) throw new Error("The server returned an invalid image.");
    clearPreviewImage();
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(blob);
    const image = document.createElement("img");
    image.src = currentUrl;
    image.alt = prepared.englishSubject;
    preview.append(image);
    preview.classList.add("has-image");
    actions.classList.remove("hidden");
    download.href = currentUrl;
    const ext = ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" })[blob.type] || "img";
    download.download = "image-generator-ai." + ext;
    previewTitle.textContent = "Image created";
    previewHint.textContent = "Review the result before using it in learning materials.";
    showQualityScore(prepared.englishSubject);
  } catch (error) {
    errorBox.textContent = error.message || "An unexpected error occurred.";
    errorBox.classList.remove("hidden");
    previewTitle.textContent = "Image was not created";
    previewHint.textContent = "Check your connection and try again.";
  } finally {
    setLoading(false);
  }
}

document.querySelectorAll(".template-chip").forEach(chip => {
  chip.addEventListener("click", async () => {
    const category = chip.dataset.category;
    const template = TEMPLATES[category];
    if (!template) return;
    categoryEl.value = category;
    styleEl.value = template.style;
    promptEl.value = template.prompt;
    preparedPrompt = null;
    updatePromptDoctor();
    await preparePrompt();
    promptEl.focus();
  });
});

document.querySelector("#copy-prompt").addEventListener("click", async () => {
  const prepared = preparedPrompt?.key === getPromptKey() ? preparedPrompt : await preparePrompt();
  if (!prepared) return;
  try {
    await navigator.clipboard.writeText(prepared.finalPrompt);
    document.querySelector("#copy-prompt").textContent = "Copied ✓";
  } catch {
    errorBox.textContent = "Clipboard access is unavailable. Select and copy the prompt from the preview box.";
    errorBox.classList.remove("hidden");
  }
});

promptEl.addEventListener("input", updatePromptDoctor);
promptEl.addEventListener("blur", preparePrompt);
[styleEl, aspectEl, categoryEl, ageEl].forEach(element => element.addEventListener("change", () => {
  preparedPrompt = null;
  updatePromptDoctor();
  preparePrompt();
}));
button.addEventListener("click", generate);
document.querySelector("#new-image").addEventListener("click", () => {
  promptEl.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
window.addEventListener("pagehide", () => { if (currentUrl) URL.revokeObjectURL(currentUrl); });
updatePromptDoctor();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}


const workbookButton = document.querySelector("#create-workbook");
if (workbookButton) {
  workbookButton.addEventListener("click", () => {
    const status = document.querySelector("#workbook-status");
    const result = window.PrintableStudio?.create({
      ageGroup: ageEl.value,
      paperSize: document.querySelector("#paper-size").value,
      printStyle: document.querySelector("#print-style").value,
      packType: document.querySelector("#pack-type").value
    });
    if (!result?.ok) {
      status.textContent = result?.error || "The printable builder is unavailable. Refresh the page and try again.";
      status.classList.add("workbook-error");
      return;
    }
    status.classList.remove("workbook-error");
    status.textContent = result.pageCount + " pages prepared: " + result.title + ". In the print dialog, choose Save as PDF or print on paper.";
  });
}


// Unified platform shortcuts: select the relevant workbook pack and age before opening it.
document.querySelectorAll("[data-hub-pack]").forEach(card => {
  card.addEventListener("click", () => {
    document.querySelector("#pack-type").value = card.dataset.hubPack;
    ageEl.value = card.dataset.hubAge;
    ageEl.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelector("#workbook-studio").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
document.querySelectorAll("[data-resource-pack]").forEach(card => {
  card.addEventListener("click", () => {
    document.querySelector("#pack-type").value = card.dataset.resourcePack;
    ageEl.value = card.dataset.resourceAge;
    ageEl.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelectorAll("[data-resource-pack]").forEach(item => item.classList.toggle("selected", item === card));
    document.querySelector("#workbook-studio").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
