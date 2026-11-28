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
      const ratios = {
        square: [1024, 1024],
        portrait: [768, 1024],
        landscape: [1024, 768]
      };
      const [width, height] = ratios[body.ratio] || ratios.square;
      const styleText = {
        realistic: "photorealistic, professional photography, rich natural detail",
        "3d": "premium soft 3D render, refined materials, beautiful studio lighting",
        illustration: "high quality digital illustration, polished composition",
        watercolor: "delicate watercolor painting, artistic paper texture",
        anime: "original anime-inspired illustration, clean expressive details",
        product: "premium commercial product photography, clean studio setup"
      }[style];

      try {
        const image = await env.AI.run(MODEL, {
          prompt: `${prompt}. Style: ${styleText}. High quality, carefully composed.`,
          width,
          height,
          num_steps: 4
        });

        const headers = {
          "content-type": "image/png",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff"
        };

        if (image instanceof ReadableStream || image instanceof Uint8Array || image instanceof ArrayBuffer) {
          return new Response(image, { headers });
        }
        if (image && image.image) {
          const bytes = typeof image.image === "string"
            ? Uint8Array.from(atob(image.image), c => c.charCodeAt(0))
            : image.image;
          return new Response(bytes, { headers });
        }
        return json({ error: "لم يرجع النموذج صورة قابلة للعرض. حاول مرة أخرى." }, 502);
      } catch (error) {
        return json({
          error: "تعذر توليد الصورة حالياً. قد تكون الحصة المجانية مستهلكة أو الخدمة غير متاحة.",
          detail: "AI generation request failed"
        }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "المسار غير موجود." }, 404);
    return env.ASSETS.fetch(request);
  }
};
