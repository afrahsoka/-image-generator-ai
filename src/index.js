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

const STYLE_PROMPTS = {
  "3d": "Premium high-end 3D animated character render, fully dimensional sculpted geometry, beautifully rounded but anatomically coherent forms, realistic detailed fur strands and soft fluffy textures where applicable, physically based materials, subtle subsurface scattering, natural reflections, rich ambient occlusion, soft global illumination, realistic contact shadows, cinematic three-point lighting, carefully controlled highlights, strong foreground and background depth, professional character rendering, refined surface details, natural proportions, visually rich and polished 3D storybook aesthetic. The subject must look like a real three-dimensional object, not a flat illustration or a 2D cartoon.",
  "2d": "clean 2D flat vector illustration, crisp confident outlines, simple readable shapes, deliberately flat color fills, minimal cel shading, graphic composition, polished editorial children's illustration; absolutely no 3D rendering, no photorealism",
  realistic: "photorealistic professional photography, physically plausible lighting, lifelike textures, natural color science, precise focus, realistic depth of field, fine detail; not cartoon, not illustration",
  watercolor: "traditional watercolor painting on subtly textured cold-press paper, translucent pigment washes, soft layered brushwork, delicate color blooms, hand-painted edges, artistic illustration; not 3D, not vector",
  anime: "original high-quality Japanese anime-inspired 2D artwork, expressive clean line art, carefully designed character features, controlled cel shading, painterly background, vibrant but balanced colors; not 3D, not photorealistic",
  product: "premium commercial product photography, professional studio lighting, controlled reflections, accurate product materials, clean refined backdrop, crisp focus, luxury advertising art direction; photographic, not illustrated"
};

const ASPECT_PROMPTS = {
  "1:1": "square 1:1 composition, centered subject with balanced space around it",
  "9:16": "vertical portrait 9:16 composition, important subject centered, generous safe space above and below, designed for vertical mobile video",
  "16:9": "wide landscape 16:9 composition, balanced horizontal scene, important subject near the center with room on both sides, designed for widescreen video",
  "3:4": "portrait 3:4 composition, centered clear subject with balanced top and bottom spacing, suitable for a printed page"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, model: MODEL, bindings: { workersAI: Boolean(env.AI), rateLimiter: Boolean(env.IMAGE_GENERATE_LIMITER) } });
    }

    if (url.pathname === "/api/generate" && request.method === "POST") {
      if (!env.AI) return json({ error: "خدمة توليد الصور غير مربوطة بعد." }, 503);

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "الطلب غير صالح." }, 400);
      }

      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (prompt.length < 3) return json({ error: "اكتب وصفاً للصورة أولاً." }, 400);
      if (prompt.length > MAX_PROMPT_LENGTH) {
        return json({ error: "الوصف طويل جداً. اختصره إلى 3000 حرف." }, 400);
      }

      if (typeof body.style !== "string" || !Object.hasOwn(STYLE_PROMPTS, body.style)) {
        return json({ error: "اختار ستايل واحد قبل إنشاء الصورة." }, 400);
      }
      const style = body.style;
      const aspect = Object.hasOwn(ASPECT_PROMPTS, body.aspectRatio) ? body.aspectRatio : "1:1";
      const qualityGuidance = [
        "one clear primary subject, immediately readable silhouette and focal point",
        "accurate subject proportions and coherent anatomy where applicable",
        "consistent perspective, clean edges, controlled lighting and balanced contrast",
        "intentional composition with enough breathing room around important details",
        "clear separation between the main subject and background, coherent scene depth, and readable fine details without visual clutter",
        "high-quality finish with coherent fine details, no duplicated features, no accidental distortions",
        "no captions, no lettering, no logo, no watermark"
      ].join(", ");
      const enhancedPrompt = [
        prompt,
        STYLE_PROMPTS[style],
        ASPECT_PROMPTS[aspect],
        qualityGuidance
      ].join(". ");

      // Fail closed if the protection binding is unavailable: do not call the AI model unprotected.
      if (!env.IMAGE_GENERATE_LIMITER) {
        return json({ error: "حماية التوليد غير متاحة حالياً. حاول لاحقاً." }, 503);
      }

      const clientIp = request.headers.get("cf-connecting-ip") || "unknown";
      try {
        const { success } = await env.IMAGE_GENERATE_LIMITER.limit({ key: clientIp });
        if (!success) {
          return new Response(JSON.stringify({
            error: "وصلت للحد المؤقت: 3 محاولات خلال دقيقة. انتظر قليلاً ثم حاول مجدداً."
          }), {
            status: 429,
            headers: {
              "content-type": "application/json; charset=utf-8",
              "cache-control": "no-store",
              "retry-after": "60",
              "x-content-type-options": "nosniff"
            }
          });
        }
      } catch (error) {
        console.error("Image generation rate-limit check failed", { name: error?.name, message: String(error?.message || "unknown").slice(0, 200) });
        return json({ error: "تعذر التحقق من حدّ الاستعمال. لم يتم إرسال طلب التوليد." }, 503);
      }

      try {
        // FLUX.1 Schnell supports prompt and steps (up to 8); keep 4 to limit free-tier usage.
        const result = await env.AI.run(MODEL, {
          prompt: enhancedPrompt,
          steps: 4
        });

        if (!result || typeof result.image !== "string") {
          return json({ error: "لم يرجع النموذج صورة قابلة للعرض. حاول مرة أخرى." }, 502);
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
        console.error("Workers AI image generation failed", { name: error?.name, message: String(error?.message || "unknown").slice(0, 240) });
        return json({
          error: "تعذر توليد الصورة حالياً. قد تكون حصة Workers AI غير متاحة أو وقع خطأ في النموذج. راجع Observability > Logs لمعرفة السبب."
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "المسار غير موجود." }, 404);
    return env.ASSETS.fetch(request);
  }
};
