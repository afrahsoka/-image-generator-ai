const MODEL = "@cf/black-forest-labs/flux-1-schnell";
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

const FORBIDDEN_SUBJECTS = /\b(humans?|people|persons?|men|women|girls?|boys?|kids?|children|child|bab(?:y|ies)|infants?|faces?|portraits?|mascots?|puppets?|dolls?|figurines?|action figures?|characters?|creatures?|teachers?|educators?|students?|instructors?|parents?|adults?|animals?|mammals?|birds?|fish|fishes|insects?|butterflies|bees|ants|spiders|snakes|lizards|frogs|fox(?:es)?|rabbits?|bunnies|bears?|cats?|dogs?|horses?|deer|lions?|tigers?|elephants?|monkeys?|owls?|parrots?|ducks?|chickens?|cows?|sheep|goats?|pigs?|whales?|dolphins?|sharks?|turtles?|crabs?|octopuses?|dinosaurs?|unicorns?|dragons?|mermaids?|fairies?|elves?|centaurs?|monsters?|zombies?|ghosts?|pets?|wildlife)\b/i;
function hasForbiddenSubject(text) {
  const audienceSafe = text
    .replace(/\bfor (?:young )?(?:children|kids|students|learners)\b/gi, " ")
    .replace(/\b(?:child|kid)[ -]friendly\b/gi, " ")
    .replace(/\bbaby (?:blue|pink)\b/gi, " ")
    .replace(/\bbird['’]s-eye view\b/gi, "aerial view")
    .replace(/\bfish-eye lens\b/gi, "wide-angle lens");
  const tokens = audienceSafe.split(/(?<=[.!?;,])\s+/);
  return tokens.some(part => {
    const cleaned = part.replace(/\b(?:no|without|exclude|excluding|avoid|avoiding|free of)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|girls?|boys?|kids?|children|child|bab(?:y|ies)|infants?|faces?|portraits?|mascots?|puppets?|dolls?|figurines?|action figures?|characters?|creatures?|teachers?|educators?|students?|instructors?|parents?|adults?|animals?|mammals?|birds?|fish|fishes|insects?|butterflies|bees|ants|spiders|snakes|lizards|frogs|fox(?:es)?|rabbits?|bunnies|bears?|cats?|dogs?|horses?|deer|lions?|tigers?|elephants?|monkeys?|owls?|parrots?|ducks?|chickens?|cows?|sheep|goats?|pigs?|whales?|dolphins?|sharks?|turtles?|crabs?|octopuses?|dinosaurs?|unicorns?|dragons?|mermaids?|fairies?|elves?|centaurs?|monsters?|zombies?|ghosts?|pets?|wildlife)\b/gi, " ");
    return FORBIDDEN_SUBJECTS.test(cleaned);
  });
}

function detectImageMime(bytes) {
  if (bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
      bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    return "image/jpeg";
  }
  if (bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return null;
}

const STYLE_PROMPTS = {
  "3d": "Premium polished 3D render of non-living educational objects, plants, flowers, trees, buildings, geometric forms, or abstract patterns only; smooth dimensional geometry, refined materials, soft global illumination, controlled highlights, clean contact shadows, balanced depth, professional studio finish. Never depict people, faces, animals, birds, fish, insects, mascots, puppets, or character-like living figures.",
  "2d": "Professional flat 2D vector illustration for educational print materials; crisp outlines, simplified geometric forms, clear color blocks, consistent line weight, balanced spacing, clean print-ready composition. Depict only non-living objects, plants, flowers, trees, buildings, shapes, letters, numbers, or abstract patterns.",
  realistic: "High-quality realistic still-life or nature photography of non-living objects, plants, flowers, trees, buildings, and landscapes; accurate materials, natural light, believable shadows, precise focus, true-to-life colors, uncluttered composition. No people or animals.",
  watercolor: "Traditional watercolor painting of plants, flowers, trees, landscapes, buildings, still-life objects, or abstract educational motifs; transparent pigment layers, visible paper texture, gentle brush edges, harmonious palette, airy composition. No living creatures.",
  anime: "Original 2D anime-inspired decorative illustration limited to non-living educational objects, plants, flowers, trees, buildings, letters, numbers, geometric shapes, and patterns; clean line art, cel-shaded color planes, polished graphic finish. No people, faces, animals, or character designs.",
  product: "Premium commercial product photography of non-living products and educational objects; accurate shape, proportions, material, color and surface finish, clean studio backdrop, softbox lighting, realistic contact shadow, precise focus, tasteful negative space. No people, animals, mascots, or character-like objects."
};

const STYLE_LOCKS = {
  "3d": "Non-living subject only; premium dimensional 3D materials and geometry.",
  "2d": "Flat 2D vector artwork only; non-living educational subjects.",
  realistic: "Still-life, object, plant, building, or landscape photography only; no living creatures.",
  watercolor: "Traditional watercolor of non-living subjects, plants, or landscapes only.",
  anime: "2D anime-inspired graphic treatment for non-living subjects only; no character designs.",
  product: "Photorealistic commercial product photography of non-living objects only."
};

const ASPECT_PROMPTS = {
  "1:1": "Square 1:1 composition, centered subject with balanced space around it.",
  "9:16": "Vertical portrait 9:16 composition, important subject centered, generous safe space above and below, designed for vertical mobile video.",
  "16:9": "Wide landscape 16:9 composition, balanced horizontal scene, important subject near the center with room on both sides, designed for widescreen video.",
  "3:4": "Portrait 3:4 composition, centered clear subject with balanced top and bottom spacing, suitable for a printed page."
};

const CATEGORY_GUIDANCE = {
  alphabet: "Educational alphabet learning artwork with one clear letter as the main focus, simple supporting non-living objects, readable layout, generous whitespace.",
  numbers: "Educational number learning artwork with clear numeral hierarchy, simple counting objects that are non-living, balanced spacing.",
  colors: "Color-learning artwork with clearly separated color swatches, harmonious palette, simple labels left blank for later typesetting.",
  shapes: "Geometric shape-learning artwork with distinct basic shapes, clean edges, consistent scale, uncluttered layout.",
  nature: "Nature and plant learning artwork featuring flowers, leaves, trees, seeds, gardens, and landscapes; no animals or other creatures.",
  objects: "Everyday object learning artwork featuring school, home, and classroom objects arranged clearly for children.",
  patterns: "Decorative art and pattern-learning artwork using repeating geometry, lines, textures, and non-living motifs.",
  worksheets: "Printable educational worksheet layout with clear sections, simple exercises, generous writing space, and no embedded words unless requested."
};

const AGE_GUIDANCE = {
  "2-3": "For ages 2–3: very simple large forms, few elements, strong contrast, minimal visual detail.",
  "4-5": "For ages 4–5: simple recognizable forms, moderate detail, clear grouping, friendly balanced layout.",
  "6-8": "For ages 6–8: slightly richer detail, organized information hierarchy, purposeful visual learning cues."
};

function buildEnhancedPrompt(subject, style, aspect, category, ageGroup) {
  const additions = [
    CATEGORY_GUIDANCE[category],
    AGE_GUIDANCE[ageGroup],
    "Non-living subjects only. Plants, flowers, trees, landscapes, buildings, letters, numbers, geometric shapes, and ordinary objects are allowed.",
    "Clean composition, clear focal point, accurate object proportions, consistent perspective, refined materials, controlled lighting, balanced contrast, uncluttered background.",
    "Full-bleed composition with clean edges; no border, frame, vignette, captions, logos, or watermark."
  ];
  const sections = [subject, ...additions, STYLE_PROMPTS[style], STYLE_LOCKS[style], ASPECT_PROMPTS[aspect]].filter(Boolean);
  const fullPrompt = sections.join(" ");
  if (fullPrompt.length <= 2048) return fullPrompt;
  const suffix = sections.slice(1).join(" ");
  const budget = Math.max(80, 2048 - suffix.length - 1);
  let shortened = subject.slice(0, budget);
  if (shortened.length < subject.length) shortened = shortened.replace(/\s+\S*$/, "").trim() + "…";
  return [shortened, ...sections.slice(1)].join(" ").slice(0, 2048);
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

  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request body." }, 400);

  const originalPrompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (originalPrompt.length < 3) return json({ error: "Enter an image description first." }, 400);
  if (originalPrompt.length > MAX_PROMPT_LENGTH) return json({ error: "Prompt is too long. Keep it under 3,000 characters." }, 400);
  if (hasArabic(originalPrompt)) return json({ error: "English prompts only. Please rewrite your image description in English." }, 400);
  if (hasForbiddenSubject(originalPrompt)) return json({ error: "This studio only creates non-living educational subjects. Remove people, faces, animals, birds, fish, insects, mascots, puppets, and character-like figures. Plants and flowers are allowed." }, 400);
  if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
    return json({ error: "Choose one image style before continuing." }, 400);
  }

  const englishSubject = originalPrompt;

  const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
  const category = Object.hasOwn(CATEGORY_GUIDANCE, body.category) ? body.category : "objects";
  const ageGroup = Object.hasOwn(AGE_GUIDANCE, body.ageGroup) ? body.ageGroup : "4-5";
  const finalPrompt = buildEnhancedPrompt(englishSubject, body.style, aspect, category, ageGroup);
  return json({ originalPrompt, englishSubject, finalPrompt });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        model: MODEL,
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

      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request body." }, 400);

      const prompt = typeof body.englishSubject === "string" ? body.englishSubject.trim() : "";
      if (prompt.length < 3) return json({ error: "Prepare an English prompt before generating." }, 400);
      if (prompt.length > MAX_PROMPT_LENGTH) return json({ error: "Prompt is too long. Keep it under 3,000 characters." }, 400);
      if (hasArabic(prompt)) return json({ error: "Arabic text cannot be sent to the image model. Translate the prompt to English first." }, 400);
      if (hasForbiddenSubject(prompt)) return json({ error: "This studio only creates non-living educational subjects. Remove people, faces, animals, birds, fish, insects, mascots, puppets, and character-like figures. Plants and flowers are allowed." }, 400);
      if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
        return json({ error: "Choose one image style before generating." }, 400);
      }

      const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
      const category = Object.hasOwn(CATEGORY_GUIDANCE, body.category) ? body.category : "objects";
      const ageGroup = Object.hasOwn(AGE_GUIDANCE, body.ageGroup) ? body.ageGroup : "4-5";
      const enhancedPrompt = buildEnhancedPrompt(prompt, body.style, aspect, category, ageGroup);
      const limited = await applyRateLimit(request, env);
      if (limited) return limited;

      try {
        const result = await env.AI.run(MODEL, { prompt: enhancedPrompt, steps: 4 });
        if (!result || typeof result.image !== "string") {
          return json({ error: "The model did not return a displayable image. Please try again." }, 502);
        }
        const binary = atob(result.image);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        const imageMime = detectImageMime(bytes);
        if (!imageMime) {
          return json({ error: "The image model returned an unsupported image format." }, 502);
        }
        return new Response(bytes, {
          headers: {
            "content-type": imageMime,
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
