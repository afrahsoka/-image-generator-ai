const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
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
  "2d": "Professional hand-crafted 2D children's book illustration with a clearly flat graphic look, confident clean dark or color-matched outlines, simplified appealing shapes, deliberate silhouette design, solid carefully chosen color blocks, restrained two-tone cel shading, subtle paper grain, balanced editorial composition, consistent line weight, charming expressive details, polished print-ready artwork. Keep the image unmistakably two-dimensional with no volumetric 3D forms, no realistic camera effects, no photographic textures, and no glossy 3D lighting.",
  realistic: "High-end natural photograph captured with a professional full-frame camera, physically accurate materials and believable proportions, authentic fine surface texture, natural daylight with realistic shadow falloff, carefully exposed highlights and shadows, true-to-life color and white balance, optical depth of field appropriate to the scene, sharp primary subject with natural background detail, professional editorial photography, lifelike rather than stylized. No illustration, painting, anime, CGI, or cartoon appearance.",
  watercolor: "Beautiful traditional watercolor artwork painted by hand on visible cold-press cotton paper, transparent pigment layers, soft wet-on-wet color transitions, delicate granulation, natural pigment blooms, gentle brush edges, varied water-rich washes, subtle pencil details only where appropriate, harmonious limited palette, airy luminous composition, authentic handmade picture-book painting. Preserve the softness and irregularity of real watercolor; avoid crisp vector edges, digital airbrush gradients, photorealism, and 3D rendering.",
  anime: "Polished original 2D anime illustration, expressive character design, clean intentional ink line art with varied line weight, large readable expressive eyes when characters are present, carefully shaped hair and clothing, precise cel-shaded light and shadow planes, rich but controlled anime color palette, dynamic yet clear composition, beautifully illustrated background with layered depth, professional animation key-art finish. Strictly 2D drawn artwork, not 3D CGI, not a photograph, not western flat vector art.",
  product: "Premium photorealistic commercial product photograph for a professional advertising campaign, product shown as the clear hero with accurate shape, proportions, material, color and surface finish, clean seamless studio backdrop, refined softbox key light and subtle fill light, realistic grounded contact shadow, controlled reflections that match the material, crisp label-free product details unless text is explicitly requested, precise focus, tasteful negative space, luxury catalogue art direction. Must look like a real camera photograph of a physical product, never an illustration, 3D cartoon, or fantasy render."
};

const STYLE_LOCKS = {
  "3d": "Premium 3D render only, dimensional materials and geometry, no flat 2D illustration or vector art.",
  "2d": "Clearly flat hand-drawn 2D illustration only, clean outlines and solid color areas, no volumetric forms, CGI, or photographic realism.",
  realistic: "Natural photorealistic camera photography only, lifelike materials and physically plausible light, no illustration, painting, anime, or CGI.",
  watercolor: "Traditional hand-painted watercolor on textured paper only, transparent pigment washes and visible brushwork, no vector art, digital airbrush, photography, or 3D.",
  anime: "Original 2D anime drawing only, expressive ink line art and cel shading, no 3D CGI, photography, watercolor, or flat vector illustration.",
  product: "Photorealistic commercial studio product photography only, accurate physical materials and controlled studio reflections, no illustration or cartoon rendering."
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
    shortenedSubject = shortenedSubject.replace(/\s+\S*$/, "").trim() + "…";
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
  if (hasArabic(originalPrompt)) return json({ error: "English prompts only. Please rewrite your image description in English." }, 400);
  if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
    return json({ error: "Choose one image style before continuing." }, 400);
  }

  const englishSubject = originalPrompt;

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
        models: [
          "@cf/black-forest-labs/flux-1-schnell",
          "@cf/black-forest-labs/flux-2-klein-4b"
        ],
        testEnabled: env.MODEL_TEST_ENABLED === "true",
        bindings: { workersAI: Boolean(env.AI), rateLimiter: Boolean(env.IMAGE_GENERATE_LIMITER) }
      });
    }

    // Isolated FLUX.2 Klein 4B test route. Disabled unless both deployment
    // guards are configured; it never changes the production MODEL constant.
    if (url.pathname === "/api/test/klein-4b" && request.method === "POST") {
      if (env.MODEL_TEST_ENABLED !== "true" || !env.MODEL_TEST_KEY) {
        return json({ error: "Model test route is disabled." }, 404);
      }
      if (request.headers.get("x-model-test-key") !== env.MODEL_TEST_KEY) {
        return json({ error: "Unauthorized test request." }, 401);
      }
      if (!env.AI) return json({ error: "The AI service is not connected." }, 503);

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid request." }, 400);
      }

      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (prompt.length < 3 || prompt.length > MAX_PROMPT_LENGTH) {
        return json({ error: "Prompt must be between 3 and 3,000 characters." }, 400);
      }
      if (hasArabic(prompt)) {
        return json({ error: "English prompts only." }, 400);
      }
      if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
        return json({ error: "Choose a supported image style." }, 400);
      }

      // Keep test output at 512x512 so comparisons use a controlled,
      // lower-resolution output instead of the model's larger default.
      const enhancedPrompt = buildEnhancedPrompt(prompt, body.style, "1:1", false);
      const limited = await applyRateLimit(request, env);
      if (limited) return limited;

      try {
        const form = new FormData();
        form.append("prompt", enhancedPrompt);
        form.append("width", "512");
        form.append("height", "512");
        const serialized = new Response(form);
        const result = await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", {
          multipart: {
            body: serialized.body,
            contentType: serialized.headers.get("content-type")
          }
        });
        if (!result || typeof result.image !== "string") {
          return json({ error: "Klein 4B did not return a displayable image." }, 502);
        }
        const binary = atob(result.image);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        return new Response(bytes, {
          headers: {
            "content-type": "image/png",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
            "x-image-model": "flux-2-klein-4b"
          }
        });
      } catch (error) {
        console.error("FLUX.2 Klein 4B test failed", {
          name: error?.name,
          message: String(error?.message || "unknown").slice(0, 240)
        });
        return json({
          error: "Klein 4B test failed. Check Cloudflare Observability > Logs."
        }, 502);
      }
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

      if (env.MODEL_TEST_ENABLED !== "true" || !env.MODEL_TEST_KEY) {
        return json({ error: "The isolated model test generator is not enabled yet." }, 503);
      }
      if (request.headers.get("x-model-test-key") !== env.MODEL_TEST_KEY) {
        return json({ error: "Enter the private test key to use this isolated generator." }, 401);
      }

      if (body.model !== undefined && !["flux-1-schnell", "flux-2-klein-4b"].includes(body.model)) {
        return json({ error: "Choose FLUX.1 Schnell or FLUX.2 Klein 4B." }, 400);
      }
      const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
      const requestedModel = body.model === "flux-1-schnell" ? "flux-1-schnell" : "flux-2-klein-4b";
      const selectedModel = requestedModel === "flux-1-schnell"
        ? "@cf/black-forest-labs/flux-1-schnell"
        : MODEL;
      const resolution = body.resolution === "high" ? "high" : "standard";
      const longEdge = resolution === "high" ? 1536 : 1024;
      const dimensions = {
        "1:1": [longEdge, longEdge],
        "9:16": [Math.round(longEdge * 9 / 16), longEdge],
        "16:9": [longEdge, Math.round(longEdge * 9 / 16)],
        "3:4": [Math.round(longEdge * 3 / 4), longEdge]
      };
      const [width, height] = dimensions[aspect];
      const enhancedPrompt = buildEnhancedPrompt(prompt, body.style, aspect, body.characterLocked === true);
      const limited = await applyRateLimit(request, env);
      if (limited) return limited;

      try {
        let result;
        let outputDimensions = "model-default";
        if (requestedModel === "flux-1-schnell") {
          // Official Workers AI schema for Schnell: prompt + steps only.
          // It does not accept requested width, height, or seed controls.
          result = await env.AI.run(selectedModel, {
            prompt: enhancedPrompt,
            steps: 4
          });
        } else {
          const form = new FormData();
          form.append("prompt", enhancedPrompt);
          form.append("width", String(width));
          form.append("height", String(height));
          const serialized = new Response(form);
          result = await env.AI.run(selectedModel, {
            multipart: {
              body: serialized.body,
              contentType: serialized.headers.get("content-type")
            }
          });
          outputDimensions = width + "x" + height;
        }
        if (!result || typeof result.image !== "string") {
          return json({ error: selectedModel + " did not return a displayable image." }, 502);
        }
        const binary = atob(result.image);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        return new Response(bytes, {
          headers: {
            "content-type": requestedModel === "flux-1-schnell" ? "image/jpeg" : "image/png",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
            "x-image-model": requestedModel,
            "x-image-dimensions": outputDimensions
          }
        });
      } catch (error) {
        console.error("Model comparison generation failed", {
          model: requestedModel,
          name: error?.name,
          message: String(error?.message || "unknown").slice(0, 240)
        });
        return json({
          error: "Image generation failed for " + requestedModel + ". Check Cloudflare Observability > Logs."
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Route not found." }, 404);
    return env.ASSETS.fetch(request);
  }
};
