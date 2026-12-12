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
          { error: "Cloudflare AI binding is not configured." },
          { status: 500 }
        );
      }

      try {
        const body = await request.json();
        const prompt = body.prompt;

        if (
          typeof prompt !== "string" ||
          !prompt.trim() ||
          prompt.length > 10000
        ) {
          return Response.json(
            { error: "Invalid image prompt." },
            { status: 400 }
          );
        }

        const result = await env.AI.run(MODEL, {
          prompt: prompt.trim()
        });

        let imageBytes;

        if (result instanceof Response) {
          imageBytes = await result.arrayBuffer();
        } else if (result instanceof ReadableStream) {
          imageBytes = await new Response(result).arrayBuffer();
        } else if (result instanceof ArrayBuffer) {
          imageBytes = result;
        } else if (result?.image) {
          imageBytes = result.image;
        } else {
          throw new Error("No image was returned by the model.");
        }

        if (!imageBytes || imageBytes.byteLength === 0) {
          throw new Error("The generated image is empty.");
        }

        let binary = "";
        const bytes = imageBytes instanceof ArrayBuffer
          ? new Uint8Array(imageBytes)
          : imageBytes;

        for (let i = 0; i < bytes.length; i += 32768) {
          binary += String.fromCharCode(
            ...bytes.subarray(i, i + 32768)
          );
        }

        const image = btoa(binary);

        return Response.json({ image });

      } catch (error) {
        return Response.json(
          {
            error: error.message || "Image generation failed."
          },
          { status: 500 }
        );
      }
    }

    return new Response("Realistic Batch Image Studio API is running.", {
      headers: { "content-type": "text/plain" }
    });
  }
};
