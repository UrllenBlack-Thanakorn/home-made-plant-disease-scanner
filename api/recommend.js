const readBody = async (req) => {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || "{}");
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });
  if (!process.env.OPENTYPHOON_API_KEY) return res.status(500).json({ message: "OPENTYPHOON_API_KEY is not configured" });

  try {
    const { matches = [] } = await readBody(req);
    const findings = matches.length
      ? matches.map((item) => `${item.description || item.label || item.name || "Unknown condition"} (${Math.round((item.score || 0) * 100)}% confidence)`).join(", ")
      : "No likely disease match was returned";

    const response = await fetch("https://api.opentyphoon.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENTYPHOON_API_KEY}`,
      },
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
    if (!response.ok) return res.status(response.status).json({ message: payload.error?.message || "Typhoon recommendation failed" });
    return res.status(200).json({ recommendation: payload.choices?.[0]?.message?.content || "ยังสร้างคำแนะนำไม่ได้" });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Recommendation failed" });
  }
}
