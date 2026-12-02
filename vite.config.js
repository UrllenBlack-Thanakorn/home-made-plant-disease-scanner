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

function typhoonProxy(apiKey) {
  return {
    name: "typhoon-recommendation-proxy",
    configureServer(server) {
      server.middlewares.use("/api/recommend", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          return res.end("Method not allowed");
        }

        try {
          let body = "";
          for await (const chunk of req) body += chunk;
          const { matches = [] } = JSON.parse(body || "{}");
          const findings = matches.length
            ? matches.map((item) => `${item.description || item.label || item.name || "Unknown condition"} (${Math.round((item.score || 0) * 100)}% confidence)`).join(", ")
            : "No likely disease match was returned";
          const response = await fetch("https://api.opentyphoon.ai/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: "typhoon-v2.5-30b-a3b-instruct",
              temperature: 0.3,
              max_tokens: 420,
              messages: [
                { role: "system", content: "คุณเป็นผู้ช่วยดูแลต้นไม้ ตอบเป็นภาษาไทยที่เข้าใจง่ายและกระชับ ให้คำแนะนำทั่วไปเท่านั้น ห้ามอ้างว่าเป็นการวินิจฉัยที่แน่นอน ห้ามแนะนำการผสมหรือปริมาณสารเคมี และควรแนะนำให้แยกต้นที่มีอาการ สังเกตอาการ และปรึกษาผู้เชี่ยวชาญเมื่ออาการรุนแรง ตอบเป็นหัวข้อสั้นๆ โดยไม่ใช้ Markdown table" },
                { role: "user", content: `ผลจากระบบวิเคราะห์ภาพใบพืชมีรายการต่อไปนี้: ${findings}\n\nช่วยสรุปคำแนะนำการดูแลเบื้องต้น 3-5 ข้อ และบอกสิ่งที่ควรสังเกตต่อ โดยขึ้นต้นด้วยคำว่า "คำแนะนำเบื้องต้น"` },
              ],
            }),
          });
          const payload = await response.json();
          res.setHeader("Content-Type", "application/json");
          res.statusCode = response.status;
          return res.end(JSON.stringify(response.ok ? { recommendation: payload.choices?.[0]?.message?.content || "ยังสร้างคำแนะนำไม่ได้" } : { message: payload.error?.message || "Typhoon recommendation failed" }));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          return res.end(JSON.stringify({ message: error.message || "Recommendation failed" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [react(), plantNetProxy(env.PLANTNET_API_KEY), typhoonProxy(env.OPENTYPHOON_API_KEY)] };
});
