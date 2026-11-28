const promptEl = document.querySelector("#prompt");
const styleEl = document.querySelector("#style");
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
      body: JSON.stringify({ prompt, style: styleEl.value })
    });

    if (!response.ok) {
      let message = "تعذر إنشاء الصورة. حاول مرة أخرى.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }

    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) throw new Error("استلمنا استجابة غير صالحة للصورة.");
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(blob);

    const image = document.createElement("img");
    image.src = currentUrl;
    image.alt = prompt;
    preview.append(image);
    preview.classList.add("has-image");
    actions.classList.remove("hidden");
    download.href = currentUrl;
    previewTitle.textContent = "تم إنشاء الصورة";
    previewHint.textContent = "";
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
