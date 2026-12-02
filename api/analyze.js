const readBody = async (req) => {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || "{}");
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });
  if (!process.env.PLANTNET_API_KEY) return res.status(500).json({ message: "PLANTNET_API_KEY is not configured" });

  try {
    const { image, mimeType = "image/jpeg" } = await readBody(req);
    if (!image) return res.status(400).json({ message: "No image received" });

    const form = new FormData();
    form.append("images", new Blob([Buffer.from(image, "base64")], { type: mimeType }), "plant-image");
    form.append("organs", "leaf");

    const response = await fetch(
      `https://my-api.plantnet.org/v2/diseases/identify?lang=en&nb-results=3&api-key=${encodeURIComponent(process.env.PLANTNET_API_KEY)}`,
      { method: "POST", body: form },
    );
    const payload = await response.json();
    return res.status(response.status).json(payload);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Analysis failed" });
  }
}
