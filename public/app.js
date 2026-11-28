const promptEl = document.querySelector("#prompt");
const styleEl = document.querySelector("#style");
const aspectEl = document.querySelector("#aspect");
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
const warningsEl = document.querySelector("#doctor-warnings");
const qualityCard = document.querySelector("#quality-card");
const characterUpload = document.querySelector("#character-upload");
const characterThumb = document.querySelector("#character-thumb");
const characterStatus = document.querySelector("#character-status");
const characterDescription = document.querySelector("#character-description");
const unlockCharacter = document.querySelector("#unlock-character");
let currentUrl = null;
let lockedCharacter = null;
const CHARACTER_STORAGE_KEY = "image-generator-ai-character-v1";

const STYLE_LOCKS = {
  "2d": "flat 2D vector illustration only, clean lines, simple flat colors, no 3D, no dimensional rendering, no realistic shadows, no photorealism",
  "3d": "premium 3D animated character render only, soft sculpted 3D geometry, dimensional materials, soft global illumination, no 2D, no flat illustration, no vector art",
  realistic: "professional photograph, photorealism only, lifelike materials and natural camera detail, no cartoon, no illustration, no anime",
  watercolor: "traditional watercolor painting only, translucent pigment washes and textured paper, no 3D render, no photorealistic photography, no vector art",
  anime: "2D anime artwork only, clean expressive line art and controlled cel shading, no 3D render, no photorealistic photography",
  product: "professional commercial product photograph only, realistic studio photography, no cartoon, no illustration, no 3D character render"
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

const STYLE_LABELS = {
  "2d": "2D",
  "3d": "3D",
  realistic: "Photorealistic",
  watercolor: "Watercolor",
  anime: "Anime 2D",
  product: "Product Photo"
};

function getOutputSize(ratio) {
  const sizes = {
    "1:1": [1024, 1024],
    "9:16": [576, 1024],
    "16:9": [1024, 576],
    "3:4": [768, 1024]
  };
  return sizes[ratio] || sizes["1:1"];
}

function getWarnings(prompt) {
  const warnings = [];
  const has3d = /\b3d\b|three[- ]dimensional/i.test(prompt);
  const has2d = /\b2d\b|flat vector|flat illustration/i.test(prompt);
  const hasIllustration = /\billustration\b|\bdrawing\b|\bvector\b/i.test(prompt);
  const hasRealistic = /\brealistic\b|\bphotorealistic\b|\bphotograph\b|\bphoto\b/i.test(prompt);
  if ((has3d && (hasIllustration || has2d)) || (has2d && hasRealistic)) {
    warnings.push({ type: "danger", text: "خلطتي بين 2D و3D أو بين الرسم والواقعية. اختاري ستايل واحد وخلي الوصف تابع ليه." });
  }
  const wordCount = prompt.trim() ? prompt.trim().split(/\s+/).length : 0;
  if (wordCount > 60) warnings.push({ type: "warning", text: "الوصف طويل بزاف (+60 كلمة). حيدي التكرار وخلي غير التفاصيل المهمة." });
  const hasNegative = /\b(no\s+text|no\s+watermark|without\s+text|without\s+watermark)\b/i.test(prompt) || /بدون\s+(نص|كتابة|علامة مائية)/.test(prompt);
  if (!hasNegative) warnings.push({ type: "info", text: "زدنا تلقائياً: no text, no watermark." });
  return { warnings, hasNegative, wordCount };
}

function buildFixedPrompt() {
  const subject = promptEl.value.trim();
  const style = styleEl.value;
  if (!subject || !style) return "";
  const characterInstruction = lockedCharacter
    ? "Keep the same character 100% consistent: same face, same outfit, same colors, same hairstyle or head covering, same defining details, consistent proportions and correct anatomy."
    : "";
  const negative = STYLE_LOCKS[style] + (getWarnings(subject).hasNegative ? "" : ", no text, no watermark");
  const composition = "Main subject clearly readable, centered composition, full body when showing a character, subject fills about 60% of the frame, balanced breathing room, uncluttered background.";
  const lighting = "Soft balanced lighting, clear focal point, coherent perspective, refined details and clean edges.";
  return [subject, characterInstruction, STYLE_LOCKS[style], lighting, composition, negative].filter(Boolean).join("\n\n");
}

function updatePromptDoctor() {
  const prompt = promptEl.value.trim();
  document.querySelector("#char-count").textContent = promptEl.value.length + " / 1200";
  const { warnings } = getWarnings(prompt);
  warningsEl.replaceChildren();
  warnings.forEach(item => {
    const row = document.createElement("p");
    row.className = "doctor-warning " + item.type;
    row.textContent = item.text;
    warningsEl.append(row);
  });
  const fixed = buildFixedPrompt();
  fixedPromptEl.textContent = fixed || "اختاري الستايل وكتبي وصف الصورة باش نشوفو النسخة المصححة هنا.";
  button.disabled = !styleEl.value || prompt.length < 3 || button.dataset.loading === "true";
}

function clearPreviewImage() {
  preview.querySelector("img")?.remove();
  preview.classList.remove("has-image");
}

function setLoading(loading) {
  button.dataset.loading = loading ? "true" : "false";
  button.disabled = loading || !styleEl.value || promptEl.value.trim().length < 3;
  buttonLabel.textContent = loading ? "جارٍ إنشاء الصورة..." : "5. إنشاء الصورة";
  loader.classList.toggle("hidden", !loading);
  errorBox.classList.add("hidden");
  if (loading && !currentUrl) {
    previewTitle.textContent = "نصنع صورتك الآن";
    previewHint.textContent = "قد يستغرق الأمر بعض الوقت";
  }
}

async function formatImage(blob, ratio) {
  const sourceUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();
    const [width, height] = getOutputSize(ratio);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تجهيز مقاس الصورة على هذا الجهاز.");
    context.fillStyle = "#171923";
    context.fillRect(0, 0, width, height);
    const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const coverWidth = image.naturalWidth * coverScale;
    const coverHeight = image.naturalHeight * coverScale;
    context.save();
    context.filter = "blur(24px) brightness(0.72)";
    context.drawImage(image, (width - coverWidth) / 2 - 28, (height - coverHeight) / 2 - 28, coverWidth + 56, coverHeight + 56);
    context.restore();
    const containScale = Math.min(width / image.naturalWidth, height / image.naturalHeight) * 0.96;
    const foregroundWidth = image.naturalWidth * containScale;
    const foregroundHeight = image.naturalHeight * containScale;
    context.save();
    context.shadowColor = "rgba(0,0,0,.24)";
    context.shadowBlur = 18;
    context.drawImage(image, (width - foregroundWidth) / 2, (height - foregroundHeight) / 2, foregroundWidth, foregroundHeight);
    context.restore();
    return await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("تعذر حفظ الصورة بالمقاس المختار.")), "image/jpeg", 0.94);
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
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
  let tip = "الوصف متوازن؛ زيدي تفصيلاً واحداً عن تعبير الشخصية أو مكانها إذا احتجتي.";
  if (anatomy < 8) tip = "زيدي وصفاً واضحاً للشخصية، الجسم، والملامح باش يتحسن وضوح التشريح.";
  else if (lighting < 8) tip = "حددي نوع الإضاءة، مثلاً ضوء صباح ناعم أو إضاءة استوديو متوازنة.";
  else if (consistency < 8) tip = "حيدي كلمات الستايل المتعارضة وخلي اختيار واحد فقط.";
  return { anatomy, lighting, consistency, label: STYLE_LABELS[style] || style, tip };
}

function showQualityScore(prompt, style) {
  const score = calculatePromptScore(prompt, style);
  document.querySelector("#anatomy-score").textContent = score.anatomy + "/10";
  document.querySelector("#lighting-score").textContent = score.lighting + "/10";
  document.querySelector("#style-score").textContent = score.label;
  document.querySelector("#improvement-tip").textContent = "نصيحة: " + score.tip;
  qualityCard.classList.remove("hidden");
}

async function generate() {
  const prompt = promptEl.value.trim();
  const style = styleEl.value;
  if (!style) {
    errorBox.textContent = "اختاري ستايل واحد قبل إنشاء الصورة.";
    errorBox.classList.remove("hidden");
    styleEl.focus();
    return;
  }
  if (prompt.length < 3) {
    errorBox.textContent = "اكتبي وصف الصورة قبل البدء.";
    errorBox.classList.remove("hidden");
    promptEl.focus();
    return;
  }

  const fixedPrompt = buildFixedPrompt();
  setLoading(true);
  qualityCard.classList.add("hidden");
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: fixedPrompt, style, aspectRatio: aspectEl.value })
    });
    if (!response.ok) {
      let message = "تعذر إنشاء الصورة. حاول مرة أخرى.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }
    const generatedBlob = await response.blob();
    if (!generatedBlob.type.startsWith("image/")) throw new Error("استلمنا استجابة غير صالحة للصورة.");
    const outputBlob = await formatImage(generatedBlob, aspectEl.value);
    clearPreviewImage();
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(outputBlob);
    const image = document.createElement("img");
    image.src = currentUrl;
    image.alt = prompt;
    preview.append(image);
    preview.classList.add("has-image");
    actions.classList.remove("hidden");
    download.href = currentUrl;
    download.download = "image-generator-ai-" + aspectEl.value.replace(":", "x") + ".jpg";
    previewTitle.textContent = "تم إنشاء الصورة";
    const [outWidth, outHeight] = getOutputSize(aspectEl.value);
    previewHint.textContent = outWidth + " × " + outHeight + " px · " + aspectEl.value;
    showQualityScore(prompt, style);
  } catch (error) {
    errorBox.textContent = error.message || "حدث خطأ غير متوقع.";
    errorBox.classList.remove("hidden");
    previewTitle.textContent = "لم يتم إنشاء الصورة";
    previewHint.textContent = "تحقق من الاتصال ثم حاول مرة أخرى";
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
    characterStatus.textContent = "ما كايناش شخصية محفوظة";
    characterDescription.textContent = "حمّلي صورة مرجعية باش نحفظوها فهاد الجهاز.";
    unlockCharacter.classList.add("hidden");
    return;
  }
  const image = document.createElement("img");
  image.src = lockedCharacter;
  image.alt = "صورة الشخصية المحفوظة";
  characterThumb.replaceChildren(image);
  characterStatus.textContent = "🔒 Character Locked";
  characterDescription.textContent = "الصورة محفوظة فهاد الجهاز وغادي نضيفو تعليمات الثبات للـPrompt.";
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
    renderCharacter();
    updatePromptDoctor();
  } catch {
    errorBox.textContent = "ما قدرناش نحفظو الصورة. جربي صورة أصغر أو صيغة JPG.";
    errorBox.classList.remove("hidden");
  } finally {
    characterUpload.value = "";
  }
});

unlockCharacter.addEventListener("click", () => {
  try { localStorage.removeItem(CHARACTER_STORAGE_KEY); } catch {}
  lockedCharacter = null;
  renderCharacter();
  updatePromptDoctor();
});

document.querySelectorAll(".prompt-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const template = PROMPT_TEMPLATES[chip.dataset.template];
    if (!template) return;
    styleEl.value = template.style;
    promptEl.value = template.prompt;
    updatePromptDoctor();
    promptEl.focus();
  });
});

document.querySelector("#copy-prompt").addEventListener("click", async () => {
  const text = buildFixedPrompt();
  if (!text) {
    errorBox.textContent = "اختاري الستايل وكتبي الوصف أولاً.";
    errorBox.classList.remove("hidden");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    document.querySelector("#copy-prompt").textContent = "تم نسخ الـPrompt ✓";
    setTimeout(() => { document.querySelector("#copy-prompt").textContent = "نسخ الـPrompt المصحح"; }, 1800);
  } catch {
    errorBox.textContent = "النسخ غير متاح في هاد المتصفح. حددي النص من صندوق المعاينة ونسخيه.";
    errorBox.classList.remove("hidden");
  }
});

promptEl.addEventListener("input", updatePromptDoctor);
styleEl.addEventListener("change", updatePromptDoctor);
aspectEl.addEventListener("change", updatePromptDoctor);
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
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
