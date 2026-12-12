const MODEL = "@cf/black-forest-labs/flux-1-schnell";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/generate") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405 }
        );
      }

      if (!env.AI) {
        return Response.json(
          { error: "AI service is not configured." },
          { status: 500 }
        );
      }

      try {
        const body = await request.json();
        const prompt = body.prompt;

        if (
          typeof prompt !== "string" ||
          !prompt.trim() ||
          prompt.length > 2048
        ) {
          return Response.json(
            { error: "Prompt must contain between 1 and 2048 characters." },
            { status: 400 }
          );
        }

        const result = await env.AI.run(MODEL, {
          prompt: prompt.trim()
        });

        if (!result || !result.image) {
          throw new Error("The image model returned no image.");
        }

        return Response.json({
          image: result.image
        });

      } catch (error) {
        return Response.json(
          { error: error.message || "Image generation failed." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
