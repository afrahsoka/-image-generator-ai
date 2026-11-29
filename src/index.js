const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const TRANSLATION_MODEL = "@cf/meta/m2m100-1.2b";
const MAX_PROMPT_LENGTH = 3000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function hasArabic(text) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

const STYLE_PROMPTS = {
  "3d": "Premium high-end 3D animated character render, fully dimensional sculpted geometry, beautifully rounded but anatomically coherent forms, realistic detailed fur strands and soft fluffy textures where applicable, physically based materials, subtle subsurface scattering, natural reflections, rich ambient occlusion, soft global illumination, realistic contact shadows, cinematic three-point lighting, carefully controlled highlights, strong foreground and background depth, professional character rendering, refined surface details, natural proportions, visually rich and polished 3D storybook aesthetic. The subject must look like a real three-dimensional object, not a flat illustration or a 2D cartoon.",
  "2d": "Clean 2D flat vector illustration, crisp confident outlines, simple readable shapes, deliberately flat color fills, minimal cel shading, graphic composition, polished editorial children's illustration; absolutely no 3D rendering, no photorealism.",
  realistic: "Photorealistic professional photography, physically plausible lighting, lifelike textures, natural color science, precise focus, realistic depth of field, fine detail; not cartoon, not illustration.",
  watercolor: "Traditional watercolor painting on subtly textured cold-press paper, translucent pigment washes, soft layered brushwork, delicate color blooms, hand-painted edges, artistic illustration; not 3D, not vector.",
  anime: "Original high-quality Japanese anime-inspired 2D artwork, expressive clean line art, carefully designed character features, controlled cel shading, painterly background, vibrant but balanced colors; not 3D, not photorealistic.",
  product: "Premium commercial product photography, professional studio lighting, controlled reflections, accurate product materials, clean refined backdrop, crisp focus, luxury advertising art direction; photographic, not illustrated."
};

const STYLE_LOCKS = {
  "3d": "Premium 3D render only, dimensional materials and geometry, no flat 2D illustration or vector art.",
  "2d": "Flat 2D illustration only, crisp outlines and flat color fills, no 3D rendering or photorealism.",
  realistic: "Photorealistic photography only, natural camera detail, no cartoon or illustration.",
  watercolor: "Watercolor painting only, translucent pigment washes and textured paper, no 3D render or photography.",
  anime: "2D anime artwork only, expressive line art and cel shading, no 3D render or photorealistic photography.",
  product: "Commercial product photography only, realistic studio photography, no cartoon or illustration."
};

const ASPECT_PROMPTS = {
  "1:1": "Square 1:1 composition, centered subject with balanced space around it.",
  "9:16": "Vertical portrait 9:16 composition, important subject centered, generous safe space above and below, designed for vertical mobile video.",
  "16:9": "Wide landscape 16:9 composition, balanced horizontal scene, important subject near the center with room on both sides, designed for widescreen video.",
  "3:4": "Portrait 3:4 composition, centered clear subject with balanced top and bottom spacing, suitable for a printed page."
};

function buildEnhancedPrompt(subject, style, aspect, characterLocked) {
  const lower = subject.toLowerCase();
  const characterTerms = /\b(character|girl|boy|woman|man|person|child|baby|teacher|fox|rabbit|bunny|bear|cat|dog|animal|princess|farmer)\b/i;
  const windowTerms = /\b(window|looking out|look out|looking through|gazing outside|watching outside)\b/i;
  const additions = [];
  if (characterLocked) {
    additions.push("Keep same character 100% identical, same face, same outfit, same colors, same hairstyle, correct anatomy, 5 fingers.");
  }
  if (characterTerms.test(lower)) {
    additions.push("Front view, full face visible.");
  }
  if (windowTerms.test(lower)) {
    additions.push("Seen from front, smiling, standing INSIDE the room, behind the window, not in the water.");
  }
  additions.push("Full bleed image, edge-to-edge, no border, no frame, no vignette, no blurry outer background, clean edge.");
  const qualityGuidance = [
    "One clear primary subject, immediately readable silhouette and focal point",
    "Accurate subject proportions and coherent anatomy where applicable",
    "Consistent perspective, clean edges, controlled lighting and balanced contrast",
    "Intentional composition with enough breathing room around important details",
    "Clear separation between the main subject and background, coherent scene depth, and readable fine details without visual clutter",
    "High-quality finish with coherent fine details, no duplicated features, no accidental distortions",
    "No captions, no lettering, no logo, no watermark"
  ].join(", ");
  const sections = [
    subject,
    ...additions,
    STYLE_PROMPTS[style],
    STYLE_LOCKS[style],
    ASPECT_PROMPTS[aspect],
    qualityGuidance
  ].filter(Boolean);
  const fullPrompt = sections.join(" ");
  if (fullPrompt.length <= 2048) return fullPrompt;

  const suffix = sections.slice(1).join(" ");
  const subjectBudget = Math.max(80, 2048 - suffix.length - 1);
  let shortenedSubject = subject.slice(0, subjectBudget);
  if (shortenedSubject.length < subject.length) {
    shortenedSubject = shortenedSubject.replace(/\\s+\\S*$/, "").trim() + "…";
  }
  return [shortenedSubject, ...sections.slice(1)].join(" ").slice(0, 2048);
}

async function applyRateLimit(request, env) {
  if (!env.IMAGE_GENERATE_LIMITER) {
    return json({ error: "Usage protection is unavailable. Please try again later." }, 503);
  }
  const clientIp = request.headers.get("cf-connecting-ip") || "unknown";
  try {
    const { success } = await env.IMAGE_GENERATE_LIMITER.limit({ key: clientIp });
    if (!success) {
      return json({ error: "Temporary limit reached: 3 requests per minute. Please wait and try again." }, 429);
    }
    return null;
  } catch (error) {
    console.error("Image generation rate-limit check failed", {
      name: error?.name,
      message: String(error?.message || "unknown").slice(0, 200)
    });
    return json({ error: "Could not verify the usage limit. No AI request was sent." }, 503);
  }
}

async function preparePrompt(request, env) {
  if (!env.AI) return json({ error: "The AI service is not connected." }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const originalPrompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (originalPrompt.length < 3) return json({ error: "Enter an image description first." }, 400);
  if (originalPrompt.length > MAX_PROMPT_LENGTH) return json({ error: "Prompt is too long. Keep it under 3,000 characters." }, 400);
  if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
    return json({ error: "Choose one image style before continuing." }, 400);
  }

  let englishSubject = originalPrompt;
  if (hasArabic(originalPrompt)) {
    const limited = await applyRateLimit(request, env);
    if (limited) return limited;
    try {
      const result = await env.AI.run(TRANSLATION_MODEL, {
        text: originalPrompt,
        source_lang: "ar",
        target_lang: "en"
      });
      englishSubject = typeof result?.translated_text === "string" ? result.translated_text.trim() : "";
      if (!englishSubject || hasArabic(englishSubject)) {
        return json({ error: "Arabic-to-English translation did not return a clean English prompt. Please rephrase and try again." }, 502);
      }
    } catch (error) {
      console.error("Prompt translation failed", {
        name: error?.name,
        message: String(error?.message || "unknown").slice(0, 240)
      });
      return json({ error: "Could not translate this Arabic prompt. No image was generated. Please try again later." }, 502);
    }
  }

  const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
  const finalPrompt = buildEnhancedPrompt(englishSubject, body.style, aspect, body.characterLocked === true);
  return json({ originalPrompt, englishSubject, finalPrompt });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        model: MODEL,
        translationModel: TRANSLATION_MODEL,
        bindings: { workersAI: Boolean(env.AI), rateLimiter: Boolean(env.IMAGE_GENERATE_LIMITER) }
      });
    }

    if (url.pathname === "/api/prepare" && request.method === "POST") {
      return preparePrompt(request, env);
    }

    if (url.pathname === "/api/generate" && request.method === "POST") {
      if (!env.AI) return json({ error: "The AI service is not connected." }, 503);
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid request." }, 400);
      }

      const prompt = typeof body.englishSubject === "string" ? body.englishSubject.trim() : "";
      if (prompt.length < 3) return json({ error: "Prepare an English prompt before generating." }, 400);
      if (prompt.length > MAX_PROMPT_LENGTH) return json({ error: "Prompt is too long. Keep it under 3,000 characters." }, 400);
      if (hasArabic(prompt)) return json({ error: "Arabic text cannot be sent to the image model. Translate the prompt to English first." }, 400);
      if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
        return json({ error: "Choose one image style before generating." }, 400);
      }

      const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
      const enhancedPrompt = buildEnhancedPrompt(prompt, body.style, aspect, body.characterLocked === true);
      const limited = await applyRateLimit(request, env);
      if (limited) return limited;

      try {
        const result = await env.AI.run(MODEL, { prompt: enhancedPrompt, steps: 4 });
        if (!result || typeof result.image !== "string") {
          return json({ error: "The model did not return a displayable image. Please try again." }, 502);
        }
        const binary = atob(result.image);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        return new Response(bytes, {
          headers: {
            "content-type": "image/jpeg",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff"
          }
        });
      } catch (error) {
        console.error("Workers AI image generation failed", {
          name: error?.name,
          message: String(error?.message || "unknown").slice(0, 240)
        });
        return json({
          error: "Image generation is unavailable right now. The Workers AI daily allowance may be exhausted, or the model returned an error. Check Cloudflare Observability > Logs."
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Route not found." }, 404);
    return env.ASSETS.fetch(request);
  }
};
