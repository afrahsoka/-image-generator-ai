const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_PROMPT_LENGTH = 1200;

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, model: MODEL });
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
        return json({ error: "الوصف طويل جداً. اختصره إلى 1200 حرف." }, 400);
      }

      const styles = ["realistic", "3d", "illustration", "watercolor", "anime", "product"];
      const style = styles.includes(body.style) ? body.style : "realistic";
      const styleText = {
        realistic: "photorealistic, professional photography, rich natural detail",
        "3d": "premium soft 3D render, refined materials, beautiful studio lighting",
        illustration: "high quality digital illustration, polished composition",
        watercolor: "delicate watercolor painting, artistic paper texture",
        anime: "original anime-inspired illustration, clean expressive details",
        product: "premium commercial product photography, clean studio setup"
      }[style];

      try {
        // FLUX.1 Schnell accepts prompt and steps; dimensions are fixed by the model.
        const result = await env.AI.run(MODEL, {
          prompt: `${prompt}. Style: ${styleText}. High quality, carefully composed.`,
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
      } catch {
        return json({
          error: "تعذر توليد الصورة حالياً. قد تكون الحصة المجانية مستهلكة أو الخدمة غير متاحة."
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "المسار غير موجود." }, 404);
    return env.ASSETS.fetch(request);
  }
};
