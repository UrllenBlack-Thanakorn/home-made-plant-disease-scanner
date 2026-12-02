import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "../style.css";

const Icon = ({ name, size = 18 }) => {
  const paths = {
    leaf: <><path d="M19 4C12 4 5 8 5 15c0 2.2 1.8 4 4 4 7 0 10-7 10-15Z"/><path d="M5 19c2-4 5-7 10-9"/></>,
    arrow: <><path d="M5 12h13"/><path d="m13 6 6 6-6 6"/></>,
    external: <><path d="M14 5h5v5"/><path d="m19 5-8 8"/><path d="M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    upload: <><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/></>,
    camera: <><path d="M4 7h3l1.5-2h7L17 7h3v11H4Z"/><circle cx="12" cy="12" r="3"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    image: <><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m5 17 4-4 3 3 2-2 5 4"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

function Header({ open, setOpen }) {
  const [active, setActive] = useState(() => window.location.hash || "#home");
  const links = [["#home", "หน้าหลัก"], ["#scanner", "สแกนพืช"], ["#how-it-works", "วิธีใช้งาน"], ["#about", "เกี่ยวกับโครงการ"]];

  useEffect(() => {
    const sections = links.map(([id]) => document.querySelector(id)).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(`#${visible.target.id}`);
    }, { rootMargin: "-25% 0px -60% 0px", threshold: [0.05, 0.2, 0.5] });
    sections.forEach((section) => observer.observe(section));
    const onHashChange = () => setActive(window.location.hash || "#home");
    window.addEventListener("hashchange", onHashChange);
    return () => { observer.disconnect(); window.removeEventListener("hashchange", onHashChange); };
  }, []);

  const navigate = (id) => { setActive(id); setOpen(false); };
  return <header className="site-header"><a className="brand" href="#home" onClick={() => navigate("#home")}><span className="brand-mark"><Icon name="leaf" size={18}/></span><span>โฮมเมด <strong>เครื่องสแกนโรคพืช</strong></span></a><button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="เปิดเมนู" aria-expanded={open}><Icon name="menu"/></button><nav className={`main-nav${open ? " open" : ""}`}>{links.map(([id, label]) => <a className={active === id ? "active" : ""} href={id} key={id} onClick={() => navigate(id)}>{label}</a>)}</nav><a className="header-cta" href="#scanner" onClick={() => navigate("#scanner")}>สแกนพืช <Icon name="arrow" size={14}/></a></header>;
}

function Hero() {
  return <section className="hero section-wrap" id="home"><div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot"/>ตรวจสุขภาพพืชได้ง่ายขึ้น</span><h1>ต้นไม้แข็งแรง<br/>เริ่มจาก <em>การดูแลที่เร็วขึ้น</em></h1><p className="hero-description">ถ่ายภาพใบพืชเพื่อเริ่มตรวจสุขภาพเบื้องต้น ช่วยให้คุณสังเกตความผิดปกติได้เร็วขึ้น</p><div className="hero-actions"><a className="button button-primary" href="#scanner">เริ่มสแกนพืช <Icon name="arrow" size={15}/></a><a className="text-link" href="#how-it-works">ดูวิธีใช้งาน <Icon name="external" size={14}/></a></div><div className="hero-note"><Icon name="check" size={15}/> อัปโหลดภาพง่าย · อ่านผลลัพธ์ได้ทันที</div></div><div className="hero-art" aria-label="ต้นไม้ใบเขียวในกระถางดินเผาข้างหน้าต่าง"><div className="window-light"/><div className="plant-stem"/><div className="leaf leaf-one"/><div className="leaf leaf-two"/><div className="leaf leaf-three"/><div className="pot"/><div className="floating-card card-top"><span className="status-dot"/><span><strong>ดูแลต้นไม้</strong><small>เริ่มจากการสังเกตใกล้ๆ</small></span></div><div className="floating-card card-bottom"><Icon name="leaf" size={18}/><span><strong>หมั่นสังเกต</strong><small>เช็กใบเป็นประจำ</small></span></div></div></section>;
}

function Scanner() {
  const [file, setFile] = useState(null), [preview, setPreview] = useState(""), [message, setMessage] = useState("ภาพของคุณจะถูกใช้ในเดโมนี้เท่านั้น และจะไม่ถูกอัปโหลดไปที่อื่น"), [result, setResult] = useState(null), [recommendation, setRecommendation] = useState(""), [recommendationLoading, setRecommendationLoading] = useState(false), [dragging, setDragging] = useState(false), [loading, setLoading] = useState(false);
  const selectFile = (nextFile) => { if (!nextFile) return; if (!nextFile.type.startsWith("image/")) return setMessage("กรุณาเลือกไฟล์รูปภาพ"); if (nextFile.size > 10 * 1024 * 1024) return setMessage("ไฟล์มีขนาดเกิน 10 MB กรุณาเลือกไฟล์ที่เล็กลง"); setFile(nextFile); setPreview(URL.createObjectURL(nextFile)); setResult(null); setRecommendation(""); setMessage(`${nextFile.name} พร้อมสำหรับการวิเคราะห์`); };
  const analyze = async () => { if (!file) return; setLoading(true); setResult(null); setRecommendation(""); setMessage("กำลังตรวจสอบภาพใบพืช…"); try { const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.onerror = reject; reader.readAsDataURL(file); }); const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: base64, mimeType: file.type }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message || "ไม่สามารถวิเคราะห์ภาพได้"); setResult(data); setMessage("วิเคราะห์เสร็จแล้ว กำลังเรียบเรียงคำแนะนำการดูแล…"); setRecommendationLoading(true); const recommendationResponse = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matches: data.results || [] }) }); const recommendationData = await recommendationResponse.json(); if (recommendationResponse.ok) setRecommendation(recommendationData.recommendation || "ยังไม่มีคำแนะนำ"); else setRecommendation(`ยังสร้างคำแนะนำไม่ได้: ${recommendationData.message || "เกิดข้อผิดพลาด"}`); setMessage("วิเคราะห์เสร็จแล้ว ตรวจสอบผลลัพธ์และคำแนะนำด้านล่างได้เลย"); } catch (error) { setMessage(error.message || "วิเคราะห์ไม่สำเร็จ กรุณาลองใช้ภาพอื่น"); } finally { setLoading(false); setRecommendationLoading(false); } };
  return <section className="scanner-section" id="scanner"><div className="section-wrap scanner-grid"><div className="section-heading"><span className="eyebrow">เครื่องสแกนพืช</span><h2>มาตรวจสุขภาพ<br/><em>ต้นไม้ของคุณกัน</em></h2><p>อัปโหลดภาพใบพืชที่ชัดเจน เพื่อให้ระบบตรวจสอบเบื้องต้นได้แม่นยำขึ้น ควรถ่ายในที่แสงเพียงพอและเห็นบริเวณที่มีอาการชัดเจน</p><ul className="tips-list"><li><Icon name="check" size={16}/>ถ่ายใบพืชให้เห็นชัด</li><li><Icon name="check" size={16}/>หลีกเลี่ยงภาพเบลอหรือมืดเกินไป</li><li><Icon name="check" size={16}/>ให้เห็นบริเวณที่มีอาการในภาพ</li></ul></div><Upload file={file} preview={preview} dragging={dragging} setDragging={setDragging} selectFile={selectFile} message={message} result={result} recommendation={recommendation} recommendationLoading={recommendationLoading} loading={loading} analyze={analyze}/></div></section>;
}

function Upload({ file, preview, dragging, setDragging, selectFile, message, result, recommendation, recommendationLoading, loading, analyze }) {
  const input = useRef(); const matches = result?.results || [];
  return <div className="upload-card"><div className="upload-card-heading"><div><span className="upload-step">ขั้นตอนที่ 01</span><h3>อัปโหลดภาพใบพืช</h3></div><span className="camera-icon"><Icon name="camera"/></span></div><label className={`drop-zone${dragging ? " dragover" : ""}`} htmlFor="plantImage" onDragEnter={(e) => { e.preventDefault(); setDragging(true); }} onDragOver={(e) => e.preventDefault()} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); selectFile(e.dataTransfer.files[0]); }}><input ref={input} type="file" id="plantImage" accept="image/*" hidden onChange={(e) => selectFile(e.target.files[0])}/>{!preview ? <div id="uploadPrompt"><span className="upload-icon"><Icon name="upload"/></span><strong>เลือกภาพหรือถ่ายภาพใหม่</strong><span className="muted">JPG, PNG หรือ WEBP · ขนาดไม่เกิน 10 MB</span><span className="button button-outline">เลือกภาพ</span></div> : <div className="preview-wrap"><img src={preview} alt="ภาพใบพืชที่เลือก"/><span className="change-image">เลือกภาพอื่น</span></div>}</label><p className="upload-message" role="status">{message}</p><button className="button button-primary button-full" disabled={!file || loading} onClick={analyze}>{loading ? "กำลังวิเคราะห์…" : "วิเคราะห์ภาพใบพืช"} {!loading && <Icon name="arrow" size={15}/>}</button>{result && <div className="demo-result"><strong>{matches.length ? "ผลลัพธ์ที่มีแนวโน้ม" : "ไม่พบโรคที่ตรงกัน"}</strong>{matches.length ? <ol>{matches.map((item) => <li key={item.name}>{item.description || item.label || item.name || "ไม่ทราบชื่อโรค"} <span>{Math.round((item.score || 0) * 100)}%</span></li>)}</ol> : <p>ระบบได้รับภาพแล้ว แต่ยังไม่พบโรคที่มีแนวโน้มตรงกันจากฐานข้อมูล</p>}</div>}{result && <div className="recommendation-card"><div className="recommendation-heading"><Icon name="leaf" size={17}/><strong>คำแนะนำการดูแลจาก Typhoon</strong></div>{recommendationLoading ? <p>กำลังเรียบเรียงคำแนะนำ…</p> : <p className="recommendation-text">{recommendation}</p>}<small>คำแนะนำนี้เป็นข้อมูลเบื้องต้น ไม่ใช่การวินิจฉัยจากผู้เชี่ยวชาญ</small></div>}</div>;
}

function HowItWorks() { const steps = [["image", "ถ่ายภาพ", "เลือกภาพใบพืชที่ชัดเจนและต้องการตรวจสอบ"], ["camera", "วิเคราะห์ภาพ", "ระบบจะตรวจสอบภาพเพื่อค้นหาสัญญาณของโรคที่อาจเกิดขึ้น"], ["leaf", "อ่านคำแนะนำ", "ดูผลลัพธ์เบื้องต้นและแนวทางการดูแลต้นไม้"]]; return <section className="how-section section-wrap" id="how-it-works"><div className="center-heading"><span className="eyebrow">วิธีใช้งาน</span><h2>สามขั้นตอนง่ายๆ</h2><p>กระบวนการที่ตรงไปตรงมา สำหรับการดูแลต้นไม้ในทุกวัน</p></div><div className="steps-grid">{steps.map(([icon, title, text], i) => <article className="step-card" key={title}><span className="step-number">0{i + 1}</span><div className="step-icon"><Icon name={icon} size={20}/></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>; }

function App() { const [open, setOpen] = useState(false); return <><Header open={open} setOpen={setOpen}/><main><Hero/><Scanner/><HowItWorks/><section className="about-band" id="about"><div className="section-wrap about-inner"><div><span className="eyebrow">เกี่ยวกับโครงการ</span><h2>ดูแลต้นไม้ได้ดีขึ้น<br/>ด้วยความเข้าใจที่มากขึ้น</h2></div><p>เครื่องสแกนโรคพืชโฮมเมดเป็นโปรเจกต์ต้นแบบที่ช่วยให้เข้าถึงข้อมูลสุขภาพพืชได้ง่ายขึ้นผ่านการตรวจสอบจากภาพ</p></div></section></main><footer className="site-footer"><a className="brand footer-brand" href="#home"><span className="brand-mark"><Icon name="leaf" size={16}/></span><span>โฮมเมด <strong>เครื่องสแกนโรคพืช</strong></span></a><p>© {new Date().getFullYear()} เครื่องสแกนโรคพืชโฮมเมด · โปรเจกต์ต้นแบบ</p></footer></>; }

createRoot(document.getElementById("root")).render(<App/>);
