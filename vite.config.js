import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function plantNetProxy(apiKey) {
  return {
    name: "plantnet-disease-proxy",
    configureServer(server) {
      server.middlewares.use("/api/analyze", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          return res.end("Method not allowed");
        }

        try {
          let body = "";
          for await (const chunk of req) body += chunk;
          const { image, mimeType = "image/jpeg" } = JSON.parse(body);
          if (!image) throw new Error("No image received");

          const imageBuffer = Buffer.from(image, "base64");
          const form = new FormData();
          form.append("images", new Blob([imageBuffer], { type: mimeType }), "plant-image");
          form.append("organs", "leaf");

          const response = await fetch(
            `https://my-api.plantnet.org/v2/diseases/identify?lang=en&nb-results=3&api-key=${encodeURIComponent(apiKey)}`,
            { method: "POST", body: form },
          );
          const payload = await response.json();
          res.setHeader("Content-Type", "application/json");
          res.statusCode = response.status;
          return res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          return res.end(JSON.stringify({ message: error.message || "Analysis failed" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [react(), plantNetProxy(env.PLANTNET_API_KEY)] };
});
