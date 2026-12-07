import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const readBody = async (req) => {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || "{}");
};

const runLocalModel = ({ image, mimeType }) => new Promise((resolve, reject) => {
  // The .pth loader is kept in Python because PyTorch is not a Node dependency.
  // It accepts base64 on stdin so the uploaded image is never written to disk.
  const script = fileURLToPath(new URL("../model/infer.py", import.meta.url));
  const modelPath = process.env.PLANT_MODEL_PATH;
  if (!modelPath) return reject(new Error("PLANT_MODEL_PATH is not configured"));

  const child = spawn(process.env.PYTHON_BIN || "python3", [
    script,
    "--model",
    path.resolve(modelPath),
    "--mime",
    mimeType,
  ], { env: process.env });
  let stdout = "";
  let stderr = "";
  const timeout = setTimeout(() => child.kill("SIGTERM"), Number(process.env.PLANT_MODEL_TIMEOUT_MS || 15000));
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.on("error", reject);
  child.on("close", (code) => {
    clearTimeout(timeout);
    if (code !== 0) return reject(new Error(stderr.trim() || `Local model exited with code ${code}`));
    try { resolve(JSON.parse(stdout)); } catch { reject(new Error("Local model returned invalid JSON")); }
  });
  child.stdin.end(Buffer.from(image, "base64"));
});

const runPlantNet = async ({ image, mimeType }) => {
  // API mode is the guaranteed fallback when local PyTorch is unavailable or fails.
  if (!process.env.PLANTNET_API_KEY) throw new Error("PLANTNET_API_KEY is not configured");
  const form = new FormData();
  form.append("images", new Blob([Buffer.from(image, "base64")], { type: mimeType }), "plant-image");
  form.append("organs", "leaf");
  const response = await fetch(
    `https://my-api.plantnet.org/v2/diseases/identify?lang=en&nb-results=3&api-key=${encodeURIComponent(process.env.PLANTNET_API_KEY)}`,
    { method: "POST", body: form },
  );
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || `Pl@ntNet returned ${response.status}`);
  return payload;
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const { image, mimeType = "image/jpeg" } = await readBody(req);
    if (!image) return res.status(400).json({ message: "No image received" });

    const mode = (process.env.PLANT_MODEL_MODE || "auto").toLowerCase();
    let localError = null;
    if (mode === "local" || (mode === "auto" && process.env.PLANT_MODEL_PATH)) {
      try {
        const payload = await runLocalModel({ image, mimeType });
        return res.status(200).json({ ...payload, source: "local-pth", mode: "local" });
      } catch (error) {
        localError = error;
        // Do not fail the scan just because the optional local model is broken.
        // The next branch deliberately falls through to the remote API.
      }
    }

    try {
      const payload = await runPlantNet({ image, mimeType });
      return res.status(200).json({ ...payload, source: "plantnet-api", mode: "api", fallback: Boolean(localError) });
    } catch (apiError) {
      const reason = localError ? `Local model: ${localError.message}; API: ${apiError.message}` : apiError.message;
      return res.status(502).json({ message: reason || "Analysis failed" });
    }
  } catch (error) {
    return res.status(500).json({ message: error.message || "Analysis failed" });
  }
}
