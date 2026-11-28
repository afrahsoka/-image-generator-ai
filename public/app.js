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
let currentUrl = null;

promptEl.addEventListener("input", () => {
  document.querySelector("#char-count").textContent = promptEl.value.length + " / 1200";
});

function clearPreviewImage() {
  preview.querySelector("img")?.remove();
  preview.classList.remove("has-image");
}

function setLoading(loading) {
  button.disabled = loading;
  buttonLabel.textContent = loading ? "جارٍ إنشاء الصورة..." : "إنشاء الصورة";
  loader.classList.toggle("hidden", !loading);
  errorBox.classList.add("hidden");
  actions.classList.add("hidden");
  if (loading) {
    clearPreviewImage();
    previewTitle.textContent = "نصنع صورتك الآن";
    previewHint.textContent = "قد يستغرق الأمر بعض الوقت";
  }
}

function getOutputSize(ratio) {
  const sizes = {
    "1:1": [1024, 1024],
    "9:16": [576, 1024],
    "16:9": [1024, 576],
    "3:4": [768, 1024]
  };
  return sizes[ratio] || sizes["1:1"];
}

// FLUX.1 Schnell returns a square image. This creates a true output canvas
// in the selected dimensions while keeping the complete generated image visible.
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

    // Soft blurred extension fills the extra canvas area without cutting off the subject.
    const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const coverWidth = image.naturalWidth * coverScale;
    const coverHeight = image.naturalHeight * coverScale;
    context.save();
    context.filter = "blur(24px) brightness(0.72)";
    context.drawImage(
      image,
      (width - coverWidth) / 2 - 28,
      (height - coverHeight) / 2 - 28,
      coverWidth + 56,
      coverHeight + 56
    );
    context.restore();

    const containScale = Math.min(width / image.naturalWidth, height / image.naturalHeight) * 0.96;
    const foregroundWidth = image.naturalWidth * containScale;
    const foregroundHeight = image.naturalHeight * containScale;
    context.save();
    context.shadowColor = "rgba(0,0,0,.24)";
    context.shadowBlur = 18;
    context.drawImage(
      image,
      (width - foregroundWidth) / 2,
      (height - foregroundHeight) / 2,
      foregroundWidth,
      foregroundHeight
    );
    context.restore();

    const output = await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("تعذر حفظ الصورة بالمقاس المختار.")), "image/jpeg", 0.94);
    });
    return output;
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function generate() {
  const prompt = promptEl.value.trim();
  if (prompt.length < 3) {
    errorBox.textContent = "اكتب وصفاً للصورة قبل البدء.";
    errorBox.classList.remove("hidden");
    promptEl.focus();
    return;
  }

  setLoading(true);
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt,
        style: styleEl.value,
        aspectRatio: aspectEl.value
      })
    });

    if (!response.ok) {
      let message = "تعذر إنشاء الصورة. حاول مرة أخرى.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }

    const generatedBlob = await response.blob();
    if (!generatedBlob.type.startsWith("image/")) throw new Error("استلمنا استجابة غير صالحة للصورة.");

    const outputBlob = await formatImage(generatedBlob, aspectEl.value);
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(outputBlob);

    const image = document.createElement("img");
    image.src = currentUrl;
    image.alt = prompt;
    preview.append(image);
    preview.classList.add("has-image");
    actions.classList.remove("hidden");
    download.href = currentUrl;
    download.download = `image-generator-ai-${aspectEl.value.replace(":", "x")}.jpg`;
    previewTitle.textContent = "تم إنشاء الصورة";
    const [outWidth, outHeight] = getOutputSize(aspectEl.value);
    previewHint.textContent = `${outWidth} × ${outHeight} px · ${aspectEl.value}`;
  } catch (error) {
    clearPreviewImage();
    errorBox.textContent = error.message || "حدث خطأ غير متوقع.";
    errorBox.classList.remove("hidden");
    previewTitle.textContent = "لم يتم إنشاء الصورة";
    previewHint.textContent = "تحقق من الاتصال ثم حاول مرة أخرى";
  } finally {
    setLoading(false);
  }
}

button.addEventListener("click", generate);
document.querySelector("#new-image").addEventListener("click", () => {
  promptEl.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
window.addEventListener("pagehide", () => {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
