import { useState, useEffect, useRef, useCallback } from "react";
import * as d3 from "d3";

// ─── THEME & CONSTANTS ──────────────────────────────────────────────────────

const T = {
  bg: "#080b10", surface: "rgba(255,255,255,0.025)", surfaceHover: "rgba(255,255,255,0.04)",
  border: "rgba(255,255,255,0.06)", borderLight: "rgba(255,255,255,0.03)",
  text: "rgba(255,255,255,0.85)", textMuted: "rgba(255,255,255,0.45)", textDim: "rgba(255,255,255,0.25)",
  gold: "#fbbf24", blue: "#63caff", red: "#ff6b6b", green: "#22c55e", purple: "#a78bfa", orange: "#f97316", cyan: "#06b6d4",
  font: "'Satoshi', 'DM Sans', -apple-system, sans-serif", mono: "'JetBrains Mono', 'Fira Code', monospace"
};

const CRITERIA = [
  { id: "headline", label: "Headline", icon: "H", fw: "Schwartz", guide: "5=Entra nella conversazione mentale. 3=Generico. 1=Irrilevante." },
  { id: "subheadline", label: "Sub-Headline", icon: "S", fw: "Collier", guide: "5=Completa headline con specificità. 3=Presente. 1=Assente." },
  { id: "awareness", label: "Consapevolezza", icon: "A", fw: "Schwartz", guide: "5=Perfettamente calibrato sul target. 3=Parziale. 1=Fuori target." },
  { id: "uniqueMechanism", label: "Meccanismo Unico", icon: "M", fw: "Schwartz", guide: "5=Unico e difendibile. 3=Debole. 1=Commodity." },
  { id: "socialProof", label: "Riprova Sociale", icon: "R", fw: "Cialdini", guide: "5=Stratificata e specifica. 3=Presente. 1=Assente." },
  { id: "authority", label: "Autorità", icon: "AU", fw: "Cialdini", guide: "5=Indiscutibile. 3=Presente. 1=Assente." },
  { id: "cta", label: "CTA", icon: "C", fw: "Halbert", guide: "5=Irresistibile, bassa frizione. 3=Presente. 1=Assente." },
  { id: "objections", label: "Obiezioni", icon: "O", fw: "Collier", guide: "5=Tutte neutralizzate. 3=Alcune. 1=Ignorate." },
  { id: "futurePacing", label: "Future Pacing", icon: "F", fw: "Collier", guide: "5=Visualizzazione potente. 3=Presente. 1=Assente." },
  { id: "scarcity", label: "Scarsità", icon: "U", fw: "Cialdini", guide: "5=Reale e credibile. 3=Presente. 1=Forzata/Assente." },
  { id: "copyFlow", label: "Flusso Copy", icon: "FL", fw: "Halbert", guide: "5=Ipnotico. 3=Discreto. 1=Illeggibile." },
  { id: "offer", label: "Offerta", icon: "€", fw: "Schwartz", guide: "5=Irresistibile. 3=Chiara. 1=Incomprensibile." }
];

const AWARENESS_LEVELS = [
  { id: "unaware", label: "Unaware", color: "#ef4444", d: "Non sa di avere un problema" },
  { id: "problemAware", label: "Problem Aware", color: "#f97316", d: "Sa del problema, non conosce soluzioni" },
  { id: "solutionAware", label: "Solution Aware", color: "#eab308", d: "Conosce soluzioni, non il tuo prodotto" },
  { id: "productAware", label: "Product Aware", color: "#22c55e", d: "Conosce il prodotto, non è convinto" },
  { id: "mostAware", label: "Most Aware", color: "#3b82f6", d: "Vuole comprare, serve la spinta" }
];

const BENCH = CRITERIA.reduce((a, c) => ({ ...a, [c.id]: 5 }), {});

const ECOLORS = {
  "Paura": { bg: "#dc262618", b: "#dc2626", t: "#fca5a5", i: "😰" },
  "Desiderio": { bg: "#f59e0b18", b: "#f59e0b", t: "#fcd34d", i: "✨" },
  "Curiosità": { bg: "#8b5cf618", b: "#8b5cf6", t: "#c4b5fd", i: "🔍" },
  "Fiducia": { bg: "#22c55e18", b: "#22c55e", t: "#86efac", i: "🤝" },
  "Urgenza": { bg: "#ef444418", b: "#ef4444", t: "#fca5a5", i: "⚡" },
  "Frustrazione": { bg: "#f9731618", b: "#f97316", t: "#fdba74", i: "😤" },
  "Speranza": { bg: "#06b6d418", b: "#06b6d4", t: "#67e8f9", i: "🌅" },
  "Sollievo": { bg: "#10b98118", b: "#10b981", t: "#6ee7b7", i: "😌" },
  "Esclusività": { bg: "#a855f718", b: "#a855f7", t: "#d8b4fe", i: "👑" },
  "Confusione": { bg: "#6b728018", b: "#6b7280", t: "#d1d5db", i: "❓" },
};

// ─── SHARED UI COMPONENTS ───────────────────────────────────────────────────

const Box = ({ children, style, ...p }) => <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: 14, ...style }} {...p}>{children}</div>;
const Label = ({ children, style }) => <div style={{ fontSize: 10, fontWeight: 700, color: T.textDim, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8, fontFamily: T.mono, ...style }}>{children}</div>;
const Btn = ({ children, onClick, disabled, accent, full, style }) => <button onClick={onClick} disabled={disabled} style={{ padding: "10px 20px", borderRadius: 8, border: "none", background: disabled ? `${accent || T.gold}30` : accent ? `linear-gradient(135deg, ${accent}, ${accent}cc)` : `linear-gradient(135deg, ${T.gold}, #f59e0b)`, color: accent ? "#fff" : T.bg, fontSize: 13, fontWeight: 700, cursor: disabled ? "wait" : "pointer", opacity: disabled ? 0.5 : 1, width: full ? "100%" : "auto", transition: "all 0.2s", ...style }}>{children}</button>;
const Input = ({ accent, ...p }) => <input {...p} style={{ width: "100%", padding: "9px 12px", borderRadius: 7, background: "rgba(255,255,255,0.03)", border: `1px solid ${accent || T.border}`, color: "#fff", fontSize: 12, outline: "none", fontFamily: T.font, boxSizing: "border-box", ...p.style }} />;
const Textarea = ({ ...p }) => <textarea {...p} style={{ width: "100%", padding: "12px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: `1px solid ${T.border}`, color: "rgba(255,255,255,0.7)", fontSize: 12, outline: "none", resize: "vertical", fontFamily: T.font, boxSizing: "border-box", lineHeight: 1.6, ...p.style }} />;

// ─── RADAR CHART ────────────────────────────────────────────────────────────

function Radar({ dA, dB, lA, lB, mode, w = 340, h = 340 }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current); svg.selectAll("*").remove();
    const m = 50, r = Math.min(w, h) / 2 - m, cx = w / 2, cy = h / 2, n = CRITERIA.length, as = (Math.PI * 2) / n;
    const g = svg.append("g").attr("transform", `translate(${cx},${cy})`);
    for (let i = 1; i <= 5; i++) g.append("circle").attr("r", (r / 5) * i).attr("fill", "none").attr("stroke", "rgba(255,255,255,0.06)");
    for (let i = 1; i <= 5; i++) g.append("text").attr("x", 3).attr("y", -(r / 5) * i - 2).text(i).attr("fill", "rgba(255,255,255,0.15)").attr("font-size", "8px").attr("font-family", T.mono);
    CRITERIA.forEach((c, i) => { const a = as * i - Math.PI / 2; g.append("line").attr("x1", 0).attr("y1", 0).attr("x2", Math.cos(a) * r).attr("y2", Math.sin(a) * r).attr("stroke", "rgba(255,255,255,0.06)"); g.append("text").attr("x", Math.cos(a) * (r + 18)).attr("y", Math.sin(a) * (r + 18)).attr("text-anchor", "middle").attr("dominant-baseline", "central").attr("fill", "rgba(255,255,255,0.4)").attr("font-size", "8px").attr("font-family", T.mono).text(c.icon); });
    const line = d3.lineRadial().radius(d => (d / 5) * r).angle((d, i) => i * as).curve(d3.curveLinearClosed);
    const cA = mode === "audit" ? T.gold : T.blue, cB = mode === "audit" ? T.green : T.red;
    if (dA && Object.keys(dA).length) { const v = CRITERIA.map(c => dA[c.id] || 0); g.append("path").datum(v).attr("d", line).attr("fill", `${cA}18`).attr("stroke", cA).attr("stroke-width", 2); v.forEach((val, i) => { const a = as * i - Math.PI / 2; g.append("circle").attr("cx", Math.cos(a) * (val / 5) * r).attr("cy", Math.sin(a) * (val / 5) * r).attr("r", 3).attr("fill", cA).attr("stroke", T.bg).attr("stroke-width", 2); }); }
    if (dB && Object.keys(dB).length) { const v = CRITERIA.map(c => dB[c.id] || 0); g.append("path").datum(v).attr("d", line).attr("fill", `${cB}0a`).attr("stroke", `${cB}60`).attr("stroke-width", 1.5).attr("stroke-dasharray", mode === "audit" ? "4,3" : "none"); if (mode !== "audit") v.forEach((val, i) => { const a = as * i - Math.PI / 2; g.append("circle").attr("cx", Math.cos(a) * (val / 5) * r).attr("cy", Math.sin(a) * (val / 5) * r).attr("r", 3).attr("fill", cB).attr("stroke", T.bg).attr("stroke-width", 2); }); }
  }, [dA, dB, mode, w, h]);
  const cA = mode === "audit" ? T.gold : T.blue, cB = mode === "audit" ? T.green : T.red;
  return <div><svg ref={ref} width={w} height={h} /><div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: -4 }}><div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 10, height: 2, background: cA }} /><span style={{ fontSize: 9, color: T.textDim, fontFamily: T.mono }}>{lA}</span></div><div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 10, height: 2, background: `${cB}80` }} /><span style={{ fontSize: 9, color: T.textDim, fontFamily: T.mono }}>{lB}</span></div></div></div>;
}

// ─── SCORE SLIDER ───────────────────────────────────────────────────────────

function Slider({ c, val, onChange, accent }) {
  const [guide, setGuide] = useState(false);
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.borderLight}`, borderRadius: 8, padding: "10px 12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 24, height: 24, borderRadius: 5, background: `${accent}12`, border: `1px solid ${accent}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: accent, fontFamily: T.mono }}>{c.icon}</span>
          <div><div style={{ fontSize: 11, fontWeight: 600, color: T.text }}>{c.label}</div><div style={{ fontSize: 8, color: T.textDim, fontFamily: T.mono }}>{c.fw}</div></div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button onClick={() => setGuide(!guide)} style={{ background: "none", border: "none", cursor: "pointer", color: guide ? accent : T.textDim, fontSize: 12, padding: "1px 4px" }}>?</button>
          <span style={{ fontSize: 18, fontWeight: 800, color: accent, fontFamily: T.mono, minWidth: 22, textAlign: "right" }}>{val || "–"}</span>
        </div>
      </div>
      {guide && <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 5, padding: "6px 8px", marginBottom: 6, fontSize: 9, color: T.textMuted, lineHeight: 1.5, borderLeft: `2px solid ${accent}30` }}>{c.guide}</div>}
      <div style={{ display: "flex", gap: 4 }}>{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => onChange(n)} style={{ flex: 1, height: 28, borderRadius: 5, border: val === n ? `2px solid ${accent}` : `1px solid ${T.borderLight}`, background: val === n ? `${accent}15` : "rgba(255,255,255,0.015)", color: val === n ? accent : T.textDim, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: T.mono, transition: "all 0.12s" }}>{n}</button>)}</div>
    </div>
  );
}

// ─── AWARENESS SELECTOR ─────────────────────────────────────────────────────

function Awareness({ val, onChange, label }) {
  return <Box><Label>{label} — Schwartz</Label><div style={{ display: "flex", flexDirection: "column", gap: 3 }}>{AWARENESS_LEVELS.map(l => <button key={l.id} onClick={() => onChange(l.id)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 9px", borderRadius: 6, border: val === l.id ? `2px solid ${l.color}` : `1px solid ${T.borderLight}`, background: val === l.id ? `${l.color}10` : "transparent", cursor: "pointer", textAlign: "left" }}><div style={{ width: 7, height: 7, borderRadius: "50%", background: val === l.id ? l.color : "rgba(255,255,255,0.1)" }} /><div><div style={{ fontSize: 10, fontWeight: 600, color: val === l.id ? l.color : T.textMuted }}>{l.label}</div><div style={{ fontSize: 8, color: T.textDim }}>{l.d}</div></div></button>)}</div></Box>;
}

// ─── RESULTS PANEL ──────────────────────────────────────────────────────────

function Results({ sA, sB, nA, nB, mode }) {
  const tA = CRITERIA.reduce((s, c) => s + (sA[c.id] || 0), 0), tB = CRITERIA.reduce((s, c) => s + (sB[c.id] || 0), 0), max = 60;
  const pA = Math.round((tA / max) * 100), pB = Math.round((tB / max) * 100);
  const gr = p => p >= 90 ? { g: "A+", c: T.green, l: "Eccellente" } : p >= 80 ? { g: "A", c: T.green, l: "Ottima" } : p >= 70 ? { g: "B+", c: "#84cc16", l: "Buona" } : p >= 60 ? { g: "B", c: "#eab308", l: "Discreta" } : p >= 50 ? { g: "C", c: T.orange, l: "Sufficiente" } : p >= 35 ? { g: "D", c: "#ef4444", l: "Insufficiente" } : { g: "F", c: "#dc2626", l: "Critica" };
  const gA = gr(pA), gB = gr(pB);
  const acA = mode === "audit" ? T.gold : T.blue, acB = mode === "audit" ? T.green : T.red;
  const weak = CRITERIA.filter(c => sA[c.id] && sA[c.id] <= 2).map(c => c.label);
  const strong = CRITERIA.filter(c => sA[c.id] && sA[c.id] >= 4).map(c => c.label);

  const Card = ({ name, total, perc, grade, accent }) => (
    <div style={{ background: `linear-gradient(135deg, ${accent}06, ${accent}02)`, border: `1px solid ${accent}18`, borderRadius: 11, padding: 14, textAlign: "center" }}>
      <div style={{ fontSize: 9, color: T.textDim, letterSpacing: "0.08em", textTransform: "uppercase" }}>{name}</div>
      <div style={{ fontSize: 40, fontWeight: 900, color: grade.c, fontFamily: T.mono, lineHeight: 1, marginTop: 3 }}>{grade.g}</div>
      <div style={{ fontSize: 11, color: grade.c, fontWeight: 600, marginTop: 2 }}>{grade.l}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: "rgba(255,255,255,0.55)", fontFamily: T.mono, marginTop: 5 }}>{total}<span style={{ fontSize: 11, color: T.textDim }}>/{max}</span></div>
      <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.04)", borderRadius: 2, marginTop: 7, overflow: "hidden" }}><div style={{ width: `${perc}%`, height: "100%", background: grade.c, borderRadius: 2, transition: "width 0.5s" }} /></div>
      <div style={{ fontSize: 9, color: T.textDim, marginTop: 3, fontFamily: T.mono }}>{perc}%</div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: mode === "ab" ? "1fr 1fr" : "1fr", gap: 8 }}>
        <Card name={nA} total={tA} perc={pA} grade={gA} accent={acA} />
        {mode === "ab" && <Card name={nB} total={tB} perc={pB} grade={gB} accent={acB} />}
      </div>
      <Box style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: mode === "ab" ? "1fr 40px 40px 40px" : "1fr 40px 40px", padding: "7px 10px", background: "rgba(255,255,255,0.02)", fontSize: 8, fontWeight: 700, color: T.textDim, letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: T.mono }}>
          <div>Criterio</div><div style={{ textAlign: "center" }}>{mode === "audit" ? "Sc" : "A"}</div>{mode === "ab" && <div style={{ textAlign: "center" }}>B</div>}<div style={{ textAlign: "center" }}>Δ</div>
        </div>
        {CRITERIA.map((c, i) => { const a = sA[c.id] || 0, b = mode === "audit" ? 5 : (sB[c.id] || 0), d = a - b; return (
          <div key={c.id} style={{ display: "grid", gridTemplateColumns: mode === "ab" ? "1fr 40px 40px 40px" : "1fr 40px 40px", padding: "5px 10px", borderTop: `1px solid ${T.borderLight}`, background: i % 2 ? "rgba(255,255,255,0.008)" : "transparent", alignItems: "center" }}>
            <div style={{ color: T.textMuted, fontSize: 10 }}>{c.label}</div>
            <div style={{ textAlign: "center", fontWeight: 700, color: acA, fontFamily: T.mono, fontSize: 11 }}>{a || "–"}</div>
            {mode === "ab" && <div style={{ textAlign: "center", fontWeight: 700, color: acB, fontFamily: T.mono, fontSize: 11 }}>{b || "–"}</div>}
            <div style={{ textAlign: "center", fontWeight: 700, fontFamily: T.mono, fontSize: 10, color: d > 0 ? T.green : d < 0 ? "#ef4444" : T.textDim }}>{a && b ? (d > 0 ? `+${d}` : d === 0 ? "=" : d) : "–"}</div>
          </div>); })}
      </Box>
      {(strong.length > 0 || weak.length > 0) && <Box><Label>Diagnosi — {nA}</Label>{strong.length > 0 && <div style={{ marginBottom: 5 }}><span style={{ fontSize: 10, color: T.green, fontWeight: 600 }}>Forza: </span><span style={{ fontSize: 10, color: T.textMuted }}>{strong.join(", ")}</span></div>}{weak.length > 0 && <div><span style={{ fontSize: 10, color: "#ef4444", fontWeight: 600 }}>Criticità: </span><span style={{ fontSize: 10, color: T.textMuted }}>{weak.join(", ")}</span></div>}</Box>}
    </div>
  );
}

// ─── MODE: EMOTIONAL HEATMAP ────────────────────────────────────────────────

function ModeEmotional() {
  const [copy, setCopy] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);

  const run = async () => {
    if (!copy.trim()) return; setLoading(true); setErr(""); setData(null);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4000, messages: [{ role: "user", content: `Sei un esperto di copywriting e psicologia della persuasione (Schwartz, Collier, Cialdini, Halbert). Analizza il copy sezione per sezione. Per ogni sezione identifica: emozione dominante (tra: Paura, Desiderio, Curiosità, Fiducia, Urgenza, Frustrazione, Speranza, Sollievo, Esclusività, Confusione), intensità 1-10, perché. Poi verdetto sul flusso emotivo. RISPONDI SOLO JSON valido senza backtick: {"sections":[{"text":"primi 40 char...","emotion":"Paura","intensity":8,"why":"spiegazione"}],"verdict":{"flow_score":7,"balance":"...","gaps":"...","suggestions":"..."}}\n\nCOPY:\n${copy}` }] }) });
      const d = await r.json(); const t = d.content.map(i => i.text || "").join(""); setData(JSON.parse(t.replace(/```json|```/g, "").trim()));
    } catch (e) { setErr("Errore. Riprova."); } setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Box><Label>Incolla il copy della landing page</Label><Textarea value={copy} onChange={e => setCopy(e.target.value)} rows={8} placeholder="Incolla qui il copy completo..." /><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}><span style={{ fontSize: 9, color: T.textDim, fontFamily: T.mono }}>{copy.length} char</span><Btn onClick={run} disabled={loading || !copy.trim()} accent={T.purple}>{loading ? "Analisi..." : "Analizza Emozioni →"}</Btn></div></Box>
      {err && <div style={{ padding: 10, borderRadius: 7, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5", fontSize: 11 }}>{err}</div>}
      {data && <>
        <Box>
          <Label>Mappa Emotiva dello Scroll</Label>
          <div style={{ display: "flex", gap: 2, marginBottom: 14, height: 44, alignItems: "flex-end" }}>{data.sections.map((s, i) => { const e = ECOLORS[s.emotion] || ECOLORS["Confusione"]; return <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}><span style={{ fontSize: 7, fontFamily: T.mono, color: T.textDim }}>{s.intensity}</span><div style={{ width: "100%", height: `${s.intensity * 3.5}px`, background: e.b, borderRadius: "2px 2px 0 0", opacity: 0.7 }} /></div>; })}</div>
          <div style={{ display: "flex", gap: 2, marginBottom: 12 }}>{data.sections.map((s, i) => { const e = ECOLORS[s.emotion] || ECOLORS["Confusione"]; return <div key={i} style={{ flex: 1, height: 20, background: e.b, borderRadius: 3, opacity: 0.55, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 9 }}>{e.i}</span></div>; })}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 12 }}>{[...new Set(data.sections.map(s => s.emotion))].map(em => { const e = ECOLORS[em] || ECOLORS["Confusione"]; return <div key={em} style={{ display: "flex", alignItems: "center", gap: 3, padding: "2px 6px", borderRadius: 3, background: e.bg }}><span style={{ fontSize: 9 }}>{e.i}</span><span style={{ fontSize: 8, color: e.t, fontWeight: 600 }}>{em}</span></div>; })}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>{data.sections.map((s, i) => { const e = ECOLORS[s.emotion] || ECOLORS["Confusione"]; return (
            <div key={i} style={{ display: "flex", gap: 8, padding: "8px 10px", borderRadius: 7, background: e.bg, borderLeft: `3px solid ${e.b}` }}>
              <div style={{ fontSize: 14 }}>{e.i}</div>
              <div style={{ flex: 1 }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}><span style={{ fontSize: 10, fontWeight: 700, color: e.t }}>{s.emotion}</span><span style={{ fontSize: 9, fontFamily: T.mono, color: T.textDim }}>{s.intensity}/10</span></div><div style={{ fontSize: 9, color: T.textDim, fontStyle: "italic", marginBottom: 3 }}>"{s.text}"</div><div style={{ fontSize: 9, color: T.textMuted, lineHeight: 1.5 }}>{s.why}</div></div>
            </div>); })}</div>
        </Box>
        {data.verdict && <Box style={{ background: `linear-gradient(135deg, ${T.purple}0a, ${T.purple}03)`, borderColor: `${T.purple}25` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}><Label style={{ marginBottom: 0 }}>Verdetto Flusso Emotivo</Label><div style={{ fontSize: 24, fontWeight: 900, color: T.purple, fontFamily: T.mono }}>{data.verdict.flow_score}<span style={{ fontSize: 12, color: T.textDim }}>/10</span></div></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}><div><span style={{ fontSize: 10, color: T.purple, fontWeight: 600 }}>Equilibrio: </span><span style={{ fontSize: 10, color: T.textMuted }}>{data.verdict.balance}</span></div><div><span style={{ fontSize: 10, color: T.orange, fontWeight: 600 }}>Buchi: </span><span style={{ fontSize: 10, color: T.textMuted }}>{data.verdict.gaps}</span></div><div><span style={{ fontSize: 10, color: T.green, fontWeight: 600 }}>Suggerimenti: </span><span style={{ fontSize: 10, color: T.textMuted }}>{data.verdict.suggestions}</span></div></div>
        </Box>}
      </>}
    </div>
  );
}

// ─── MODE: OBJECTION SIMULATOR ──────────────────────────────────────────────

function ModeObjections() {
  const [copy, setCopy] = useState(""); const [aw, setAw] = useState("solutionAware"); const [niche, setNiche] = useState(""); const [loading, setLoading] = useState(false); const [err, setErr] = useState(""); const [sim, setSim] = useState(null);
  const tc = v => v >= 7 ? T.green : v >= 4 ? "#eab308" : "#ef4444";
  const bc = { "Sì": T.green, "Forse": "#eab308", "No": "#ef4444" };

  const run = async () => {
    if (!copy.trim()) return; setLoading(true); setErr(""); setSim(null);
    const al = AWARENESS_LEVELS.find(a => a.id === aw)?.label || "Solution Aware";
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4000, messages: [{ role: "user", content: `Sei un prospect reale. Livello consapevolezza Schwartz: "${al}". ${niche ? `Nicchia: ${niche}.` : ""} Leggi il copy sezione per sezione e per ogni sezione scrivi: pensiero interno, obiezioni, se risolve obiezioni precedenti, fiducia 1-10, intenzione di continuare 1-10. Alla fine: comprerei? (Sì/No/Forse), perché, obiezioni irrisolte, cosa convince, cosa fa quasi chiudere. RISPONDI SOLO JSON valido senza backtick: {"sections":[{"text":"40char...","thought":"...","objections":["..."],"resolved_previous":false,"trust":6,"continue_reading":7}],"verdict":{"would_buy":"Forse","reason":"...","unresolved_objections":["..."],"strongest_point":"...","almost_left":"..."}}\n\nCOPY:\n${copy}` }] }) });
      const d = await r.json(); const t = d.content.map(i => i.text || "").join(""); setSim(JSON.parse(t.replace(/```json|```/g, "").trim()));
    } catch (e) { setErr("Errore. Riprova."); } setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Box><Label>Configura il Prospect</Label>
        <Input value={niche} onChange={e => setNiche(e.target.value)} placeholder="Nicchia (es: chirurgia refrattiva, parrucchiere luxury...)" style={{ marginBottom: 8 }} />
        <div style={{ fontSize: 9, fontWeight: 600, color: T.textDim, marginBottom: 5 }}>Consapevolezza:</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginBottom: 10 }}>{AWARENESS_LEVELS.map(l => <button key={l.id} onClick={() => setAw(l.id)} style={{ padding: "4px 8px", borderRadius: 5, border: aw === l.id ? `2px solid ${l.color}` : `1px solid ${T.borderLight}`, background: aw === l.id ? `${l.color}12` : "transparent", color: aw === l.id ? l.color : T.textDim, fontSize: 9, fontWeight: 600, cursor: "pointer" }}>{l.label}</button>)}</div>
        <Textarea value={copy} onChange={e => setCopy(e.target.value)} rows={8} placeholder="Incolla il copy della landing..." />
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}><Btn onClick={run} disabled={loading || !copy.trim()} accent="#ef4444">{loading ? "Simulazione..." : "Simula Prospect →"}</Btn></div>
      </Box>
      {err && <div style={{ padding: 10, borderRadius: 7, background: "rgba(239,68,68,0.1)", color: "#fca5a5", fontSize: 11 }}>{err}</div>}
      {sim && <>
        <Box><Label>Curva di Fiducia</Label><div style={{ display: "flex", gap: 2, height: 44, alignItems: "flex-end" }}>{sim.sections.map((s, i) => <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}><span style={{ fontSize: 7, fontFamily: T.mono, color: tc(s.trust) }}>{s.trust}</span><div style={{ width: "100%", height: `${s.trust * 3.8}px`, background: tc(s.trust), borderRadius: "2px 2px 0 0", opacity: 0.7 }} /></div>)}</div><div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}><span style={{ fontSize: 7, color: T.textDim, fontFamily: T.mono }}>↑ Fiducia</span><span style={{ fontSize: 7, color: T.textDim, fontFamily: T.mono }}>Scroll →</span></div></Box>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{sim.sections.map((s, i) => (
          <Box key={i} style={{ borderLeft: `3px solid ${tc(s.trust)}`, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}><span style={{ fontSize: 9, color: T.textDim, fontStyle: "italic" }}>"{s.text}"</span><div style={{ display: "flex", gap: 6 }}><span style={{ fontSize: 8, fontFamily: T.mono, color: tc(s.trust) }}>🤝{s.trust}</span><span style={{ fontSize: 8, fontFamily: T.mono, color: tc(s.continue_reading) }}>📖{s.continue_reading}</span></div></div>
            <div style={{ background: `${T.blue}0c`, borderRadius: 6, padding: "6px 8px", marginBottom: 5 }}><div style={{ fontSize: 8, color: T.blue, fontWeight: 600, marginBottom: 1 }}>💭 Pensiero:</div><div style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{s.thought}</div></div>
            {s.objections?.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{s.objections.map((o, j) => <div key={j} style={{ display: "flex", alignItems: "flex-start", gap: 4, padding: "4px 6px", borderRadius: 4, background: "rgba(239,68,68,0.06)" }}><span style={{ fontSize: 9 }}>⚠️</span><span style={{ fontSize: 9, color: T.textMuted }}>{o}</span></div>)}</div>}
            {s.resolved_previous && <div style={{ marginTop: 3, fontSize: 8, color: T.green }}>✅ Risolve obiezioni precedenti</div>}
          </Box>))}</div>
        {sim.verdict && <Box style={{ background: `linear-gradient(135deg, rgba(239,68,68,0.06), rgba(239,68,68,0.02))`, borderColor: "rgba(239,68,68,0.18)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}><Label style={{ marginBottom: 0 }}>Verdetto Prospect</Label><div style={{ padding: "3px 12px", borderRadius: 5, background: `${bc[sim.verdict.would_buy] || "#eab308"}18`, border: `1px solid ${bc[sim.verdict.would_buy] || "#eab308"}35` }}><span style={{ fontSize: 13, fontWeight: 900, color: bc[sim.verdict.would_buy] || "#eab308" }}>{sim.verdict.would_buy === "Sì" ? "COMPRO ✓" : sim.verdict.would_buy === "No" ? "NON COMPRO ✗" : "FORSE..."}</span></div></div>
          <div style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.6, marginBottom: 10 }}>{sim.verdict.reason}</div>
          {sim.verdict.unresolved_objections?.length > 0 && <div style={{ marginBottom: 5 }}><span style={{ fontSize: 9, color: "#ef4444", fontWeight: 600 }}>Irrisolte: </span><span style={{ fontSize: 9, color: T.textMuted }}>{sim.verdict.unresolved_objections.join(" · ")}</span></div>}
          <div style={{ marginBottom: 5 }}><span style={{ fontSize: 9, color: T.green, fontWeight: 600 }}>Convince: </span><span style={{ fontSize: 9, color: T.textMuted }}>{sim.verdict.strongest_point}</span></div>
          <div><span style={{ fontSize: 9, color: T.orange, fontWeight: 600 }}>Quasi chiuso: </span><span style={{ fontSize: 9, color: T.textMuted }}>{sim.verdict.almost_left}</span></div>
        </Box>}
      </>}
    </div>
  );
}

// ─── MODE: UNIQUENESS SCORE ─────────────────────────────────────────────────

function ModeUniqueness() {
  const [myCopy, setMyCopy] = useState("");
  const [competitors, setCompetitors] = useState([{ name: "", copy: "" }, { name: "", copy: "" }]);
  const [niche, setNiche] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const canvasRef = useRef();

  const updateComp = (idx, field, val) => { const c = [...competitors]; c[idx] = { ...c[idx], [field]: val }; setCompetitors(c); };
  const addComp = () => { if (competitors.length < 4) setCompetitors([...competitors, { name: "", copy: "" }]); };
  const removeComp = (idx) => { if (competitors.length > 1) setCompetitors(competitors.filter((_, i) => i !== idx)); };

  const run = async () => {
    if (!myCopy.trim() || !competitors.some(c => c.copy.trim())) return;
    setLoading(true); setErr(""); setResult(null);
    const comps = competitors.filter(c => c.copy.trim()).map((c, i) => `COMPETITOR ${c.name || (i + 1)}:\n${c.copy}`).join("\n\n---\n\n");
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4000, messages: [{ role: "user", content: `Sei un esperto di copywriting strategico e analisi competitiva, specializzato in Eugene Schwartz (sofisticazione del mercato) e posizionamento unico.

Analizza il copy della LANDING TARGET rispetto ai COMPETITOR e valuta il POSIZIONAMENTO UNICO su 3 assi:

1. PROMESSE (1-10): Quanto le promesse sono UNICHE rispetto ai competitor? Promettono tutti la stessa cosa o il target si differenzia?
2. MECCANISMI (1-10): Il "come" è unico? C'è un meccanismo unico nominato, spiegato, difendibile? O è generico come i competitor?
3. PROVE (1-10): Le prove (testimonianze, numeri, credenziali, case study) sono differenzianti o dello stesso tipo dei competitor?

Per ogni asse: punteggio, cosa dice il target vs cosa dicono i competitor, e se c'è vera differenziazione.

Poi dai:
- uniqueness_score: media dei 3 assi
- sophistication_level: livello di sofisticazione del mercato (1-5, dove 5 = tutti dicono le stesse cose)
- overlap_phrases: frasi o concetti che il target CONDIVIDE con i competitor (copia-incolla o parafrasi simili)
- unique_elements: elementi che SOLO il target ha
- recommendations: come differenziarsi di più su ogni asse

${niche ? `Nicchia: ${niche}` : ""}

RISPONDI SOLO JSON valido senza backtick:
{"axes":{"promesse":{"score":7,"target_says":"...","competitors_say":"...","analysis":"..."},"meccanismi":{"score":5,"target_says":"...","competitors_say":"...","analysis":"..."},"prove":{"score":8,"target_says":"...","competitors_say":"...","analysis":"..."}},"uniqueness_score":6.7,"sophistication_level":3,"sophistication_label":"...","overlap_phrases":["frase 1","frase 2"],"unique_elements":["elemento 1","elemento 2"],"recommendations":{"promesse":"...","meccanismi":"...","prove":"..."},"verdict":"giudizio complessivo in 2-3 frasi"}

LANDING TARGET:
${myCopy}

---

${comps}` }] }) });
      const d = await r.json(); const t = d.content.map(i => i.text || "").join(""); setResult(JSON.parse(t.replace(/```json|```/g, "").trim()));
    } catch (e) { setErr("Errore nell'analisi. Riprova."); console.error(e); } setLoading(false);
  };

  // Draw uniqueness triangle
  useEffect(() => {
    if (!result || !canvasRef.current) return;
    const svg = d3.select(canvasRef.current); svg.selectAll("*").remove();
    const w = 300, h = 280, cx = w / 2, cy = h / 2 + 10;
    const axes = [
      { label: "Promesse", angle: -Math.PI / 2, score: result.axes.promesse.score },
      { label: "Meccanismi", angle: -Math.PI / 2 + (2 * Math.PI / 3), score: result.axes.meccanismi.score },
      { label: "Prove", angle: -Math.PI / 2 + (4 * Math.PI / 3), score: result.axes.prove.score }
    ];
    const maxR = 100;
    const g = svg.append("g").attr("transform", `translate(${cx},${cy})`);
    
    // Grid
    for (let i = 2; i <= 10; i += 2) {
      const pts = axes.map(a => [Math.cos(a.angle) * (maxR * i / 10), Math.sin(a.angle) * (maxR * i / 10)]);
      g.append("polygon").attr("points", pts.map(p => p.join(",")).join(" ")).attr("fill", "none").attr("stroke", "rgba(255,255,255,0.06)");
    }
    // Axis lines
    axes.forEach(a => { g.append("line").attr("x1", 0).attr("y1", 0).attr("x2", Math.cos(a.angle) * maxR).attr("y2", Math.sin(a.angle) * maxR).attr("stroke", "rgba(255,255,255,0.08)"); });
    // Labels
    axes.forEach(a => { const lx = Math.cos(a.angle) * (maxR + 28), ly = Math.sin(a.angle) * (maxR + 28); g.append("text").attr("x", lx).attr("y", ly).attr("text-anchor", "middle").attr("dominant-baseline", "central").attr("fill", T.cyan).attr("font-size", "10px").attr("font-weight", "700").attr("font-family", T.mono).text(a.label); });
    // Score labels on axes
    axes.forEach(a => { const sx = Math.cos(a.angle) * (maxR * a.score / 10), sy = Math.sin(a.angle) * (maxR * a.score / 10); g.append("text").attr("x", sx + 10).attr("y", sy - 8).attr("fill", T.cyan).attr("font-size", "12px").attr("font-weight", "800").attr("font-family", T.mono).text(a.score); });
    // Data shape
    const pts = axes.map(a => [Math.cos(a.angle) * (maxR * a.score / 10), Math.sin(a.angle) * (maxR * a.score / 10)]);
    g.append("polygon").attr("points", pts.map(p => p.join(",")).join(" ")).attr("fill", `${T.cyan}18`).attr("stroke", T.cyan).attr("stroke-width", 2);
    // Dots
    pts.forEach(p => { g.append("circle").attr("cx", p[0]).attr("cy", p[1]).attr("r", 4).attr("fill", T.cyan).attr("stroke", T.bg).attr("stroke-width", 2); });
  }, [result]);

  const scoreColor = s => s >= 8 ? T.green : s >= 6 ? "#eab308" : s >= 4 ? T.orange : "#ef4444";
  const sophColor = s => s >= 4 ? "#ef4444" : s >= 3 ? T.orange : s >= 2 ? "#eab308" : T.green;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Box>
        <Label>La tua Landing Page</Label>
        {niche !== undefined && <Input value={niche} onChange={e => setNiche(e.target.value)} placeholder="Nicchia/settore (opzionale)" style={{ marginBottom: 8 }} />}
        <Textarea value={myCopy} onChange={e => setMyCopy(e.target.value)} rows={6} placeholder="Incolla il copy della TUA landing page..." />
      </Box>

      {competitors.map((comp, idx) => (
        <Box key={idx}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <Label style={{ marginBottom: 0 }}>Competitor {idx + 1}</Label>
            {competitors.length > 1 && <button onClick={() => removeComp(idx)} style={{ background: "none", border: "none", color: "#ef4444", fontSize: 11, cursor: "pointer", padding: "2px 6px" }}>✕</button>}
          </div>
          <Input value={comp.name} onChange={e => updateComp(idx, "name", e.target.value)} placeholder={`Nome competitor ${idx + 1}`} style={{ marginBottom: 6 }} />
          <Textarea value={comp.copy} onChange={e => updateComp(idx, "copy", e.target.value)} rows={4} placeholder={`Copy del competitor ${idx + 1}...`} />
        </Box>
      ))}

      {competitors.length < 4 && <button onClick={addComp} style={{ padding: "8px", borderRadius: 7, border: `1px dashed ${T.border}`, background: "transparent", color: T.textMuted, fontSize: 11, cursor: "pointer" }}>+ Aggiungi Competitor</button>}

      <Btn onClick={run} disabled={loading || !myCopy.trim() || !competitors.some(c => c.copy.trim())} accent={T.cyan} full>{loading ? "Analisi in corso..." : "Calcola Uniqueness Score →"}</Btn>

      {err && <div style={{ padding: 10, borderRadius: 7, background: "rgba(239,68,68,0.1)", color: "#fca5a5", fontSize: 11 }}>{err}</div>}

      {result && <>
        {/* Main score */}
        <Box style={{ textAlign: "center", background: `linear-gradient(135deg, ${T.cyan}08, ${T.cyan}02)`, borderColor: `${T.cyan}20` }}>
          <Label style={{ marginBottom: 4 }}>Uniqueness Score</Label>
          <div style={{ fontSize: 56, fontWeight: 900, color: scoreColor(result.uniqueness_score), fontFamily: T.mono, lineHeight: 1 }}>{result.uniqueness_score.toFixed(1)}</div>
          <div style={{ fontSize: 11, color: scoreColor(result.uniqueness_score), fontWeight: 600, marginTop: 2 }}>{result.uniqueness_score >= 8 ? "Altamente Unico" : result.uniqueness_score >= 6 ? "Buona Differenziazione" : result.uniqueness_score >= 4 ? "Differenziazione Debole" : "Commodity — Urgente Differenziarsi"}<span style={{ fontSize: 12, color: T.textDim }}>/10</span></div>
          <div style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 5, background: `${sophColor(result.sophistication_level)}12`, border: `1px solid ${sophColor(result.sophistication_level)}30` }}>
            <span style={{ fontSize: 9, color: sophColor(result.sophistication_level), fontWeight: 700 }}>Sofisticazione Mercato: {result.sophistication_level}/5</span>
            {result.sophistication_label && <span style={{ fontSize: 8, color: T.textDim }}>— {result.sophistication_label}</span>}
          </div>
        </Box>

        {/* Triangle chart */}
        <Box style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
          <svg ref={canvasRef} width={300} height={280} />
        </Box>

        {/* 3 axes detail */}
        {["promesse", "meccanismi", "prove"].map(axis => {
          const a = result.axes[axis];
          const labels = { promesse: "Promesse", meccanismi: "Meccanismi", prove: "Prove" };
          const icons = { promesse: "💎", meccanismi: "⚙️", prove: "📊" };
          return (
            <Box key={axis} style={{ borderLeft: `3px solid ${scoreColor(a.score)}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ fontSize: 14 }}>{icons[axis]}</span><span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{labels[axis]}</span></div>
                <span style={{ fontSize: 22, fontWeight: 900, color: scoreColor(a.score), fontFamily: T.mono }}>{a.score}<span style={{ fontSize: 11, color: T.textDim }}>/10</span></span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ background: `${T.cyan}0a`, borderRadius: 6, padding: "6px 8px" }}><div style={{ fontSize: 8, color: T.cyan, fontWeight: 600, marginBottom: 2 }}>TU dici:</div><div style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{a.target_says}</div></div>
                <div style={{ background: "rgba(239,68,68,0.05)", borderRadius: 6, padding: "6px 8px" }}><div style={{ fontSize: 8, color: "#ef4444", fontWeight: 600, marginBottom: 2 }}>COMPETITOR dicono:</div><div style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{a.competitors_say}</div></div>
                <div style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{a.analysis}</div>
              </div>
            </Box>
          );
        })}

        {/* Overlaps and uniques */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <Box>
            <Label>Sovrapposizioni</Label>
            {result.overlap_phrases?.map((p, i) => <div key={i} style={{ fontSize: 9, color: "#ef4444", padding: "3px 0", borderBottom: `1px solid ${T.borderLight}`, lineHeight: 1.4 }}>⚠️ {p}</div>)}
          </Box>
          <Box>
            <Label>Solo Tu</Label>
            {result.unique_elements?.map((p, i) => <div key={i} style={{ fontSize: 9, color: T.green, padding: "3px 0", borderBottom: `1px solid ${T.borderLight}`, lineHeight: 1.4 }}>✦ {p}</div>)}
          </Box>
        </div>

        {/* Recommendations */}
        <Box style={{ background: `linear-gradient(135deg, ${T.cyan}06, ${T.cyan}02)`, borderColor: `${T.cyan}18` }}>
          <Label>Come Differenziarsi</Label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div><span style={{ fontSize: 10, color: T.cyan, fontWeight: 600 }}>💎 Promesse: </span><span style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{result.recommendations.promesse}</span></div>
            <div><span style={{ fontSize: 10, color: T.cyan, fontWeight: 600 }}>⚙️ Meccanismi: </span><span style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{result.recommendations.meccanismi}</span></div>
            <div><span style={{ fontSize: 10, color: T.cyan, fontWeight: 600 }}>📊 Prove: </span><span style={{ fontSize: 10, color: T.textMuted, lineHeight: 1.5 }}>{result.recommendations.prove}</span></div>
          </div>
        </Box>

        {/* Verdict */}
        {result.verdict && <Box><Label>Verdetto Finale</Label><div style={{ fontSize: 11, color: T.text, lineHeight: 1.7 }}>{result.verdict}</div></Box>}
      </>}
    </div>
  );
}

// ─── MAIN APP ───────────────────────────────────────────────────────────────

export default function App() {
  const [mode, setMode] = useState("audit");
  const [tab, setTab] = useState("scores");
  const [side, setSide] = useState("a");
  const [nA, setNA] = useState(""); const [nB, setNB] = useState("");
  const [uA, setUA] = useState(""); const [uB, setUB] = useState("");
  const [sA, setSA] = useState({}); const [sB, setSB] = useState({});
  const [awA, setAwA] = useState(null); const [awB, setAwB] = useState(null);
  const [ntA, setNtA] = useState(""); const [ntB, setNtB] = useState("");

  const hs = useCallback((s, id, v) => { if (s === "a") setSA(p => ({ ...p, [id]: v })); else setSB(p => ({ ...p, [id]: v })); }, []);
  const reset = () => { setSA({}); setSB({}); setNA(""); setNB(""); setUA(""); setUB(""); setAwA(null); setAwB(null); setNtA(""); setNtB(""); setTab("scores"); setSide("a"); };

  const fA = Object.keys(sA).length, fB = Object.keys(sB).length, tc = CRITERIA.length;
  const acA = mode === "audit" ? T.gold : T.blue, acB = T.red;
  const isScore = mode === "audit" || mode === "ab";

  const MODES = [
    { id: "audit", l: "Audit", d: "Benchmark", i: "🎯" },
    { id: "ab", l: "A/B", d: "Confronto", i: "⚔️" },
    { id: "emotional", l: "Emotiva", d: "AI Map", i: "🧠" },
    { id: "objections", l: "Obiezioni", d: "Simulatore", i: "👤" },
    { id: "uniqueness", l: "Unicità", d: "Score", i: "🔬" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: "#fff", fontFamily: T.font, position: "relative" }}>
      <div style={{ position: "fixed", inset: 0, opacity: 0.3, pointerEvents: "none", background: "radial-gradient(ellipse at 15% 0%, rgba(251,191,36,0.03) 0%, transparent 50%), radial-gradient(ellipse at 85% 100%, rgba(6,182,212,0.03) 0%, transparent 50%)" }} />
      <div style={{ position: "relative", maxWidth: 520, margin: "0 auto", padding: "0 14px" }}>
        {/* Header */}
        <div style={{ paddingTop: 28, paddingBottom: 16, textAlign: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 5, padding: "3px 10px", marginBottom: 10 }}>
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: T.gold, boxShadow: `0 0 6px ${T.gold}40` }} />
            <span style={{ fontSize: 9, fontWeight: 700, color: T.textDim, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: T.mono }}>Landing Audit Suite</span>
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: T.cyan, boxShadow: `0 0 6px ${T.cyan}40` }} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em", background: "linear-gradient(135deg, #fff 0%, rgba(255,255,255,0.55) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", margin: 0, lineHeight: 1.2 }}>Landing Page<br />Comparator</h1>
          <p style={{ fontSize: 9, color: T.textDim, marginTop: 5, fontFamily: T.mono, letterSpacing: "0.05em" }}>SCHWARTZ · COLLIER · CIALDINI · HALBERT</p>
        </div>

        {/* Mode selector */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 3, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 9, padding: 3, marginBottom: 16 }}>
          {MODES.map(m => <button key={m.id} onClick={() => { setMode(m.id); reset(); }} style={{ padding: "7px 2px", borderRadius: 6, border: "none", background: mode === m.id ? "rgba(255,255,255,0.06)" : "transparent", cursor: "pointer", textAlign: "center" }}>
            <div style={{ fontSize: 13, lineHeight: 1 }}>{m.i}</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: mode === m.id ? "#fff" : T.textDim, marginTop: 2 }}>{m.l}</div>
            <div style={{ fontSize: 7, color: T.textDim }}>{m.d}</div>
          </button>)}
        </div>

        {/* AI Modes */}
        {mode === "emotional" && <div style={{ paddingBottom: 32 }}><ModeEmotional /></div>}
        {mode === "objections" && <div style={{ paddingBottom: 32 }}><ModeObjections /></div>}
        {mode === "uniqueness" && <div style={{ paddingBottom: 32 }}><ModeUniqueness /></div>}

        {/* Score Modes */}
        {isScore && <>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <Input value={nA} onChange={e => setNA(e.target.value)} placeholder={mode === "audit" ? "Nome Landing" : "Landing A"} accent={`${acA}25`} />
              {mode === "ab" && <Input value={nB} onChange={e => setNB(e.target.value)} placeholder="Landing B" accent={`${acB}25`} />}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Input value={uA} onChange={e => setUA(e.target.value)} placeholder="URL (opz.)" style={{ fontSize: 10, fontFamily: T.mono, color: T.textDim }} />
              {mode === "ab" && <Input value={uB} onChange={e => setUB(e.target.value)} placeholder="URL (opz.)" style={{ fontSize: 10, fontFamily: T.mono, color: T.textDim }} />}
            </div>
          </div>
          <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, marginBottom: 14 }}>
            {[{ id: "scores", l: "Valutazione", c: mode === "ab" ? `${fA + fB}/${tc * 2}` : `${fA}/${tc}` }, { id: "results", l: "Risultati" }].map(t => <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: "9px 4px", border: "none", borderBottom: tab === t.id ? `2px solid ${T.gold}` : "2px solid transparent", background: "transparent", cursor: "pointer", color: tab === t.id ? "#fff" : T.textDim, fontSize: 11, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>{t.l}{t.c && <span style={{ fontSize: 8, padding: "1px 4px", borderRadius: 3, background: T.surface, color: T.textDim, fontFamily: T.mono }}>{t.c}</span>}</button>)}
          </div>
          {tab === "scores" && <div>
            {mode === "ab" && <div style={{ display: "flex", background: T.surface, borderRadius: 6, padding: 2, marginBottom: 12, gap: 2 }}>
              {[{ id: "a", l: nA || "Landing A", ac: acA, f: fA }, { id: "b", l: nB || "Landing B", ac: acB, f: fB }].map(l => <button key={l.id} onClick={() => setSide(l.id)} style={{ flex: 1, padding: 6, borderRadius: 5, border: "none", background: side === l.id ? `${l.ac}10` : "transparent", borderLeft: side === l.id ? `3px solid ${l.ac}` : "3px solid transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}><span style={{ fontSize: 10, fontWeight: 600, color: side === l.id ? l.ac : T.textDim }}>{l.l}</span><span style={{ fontSize: 8, padding: "1px 3px", borderRadius: 2, background: T.surface, color: T.textDim, fontFamily: T.mono }}>{l.f}/{tc}</span></button>)}
            </div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>{CRITERIA.map(c => <Slider key={c.id} c={c} val={mode === "audit" || side === "a" ? sA[c.id] : sB[c.id]} onChange={v => hs(mode === "audit" || side === "a" ? "a" : "b", c.id, v)} accent={mode === "audit" ? acA : side === "a" ? acA : acB} />)}</div>
            <div style={{ marginTop: 12 }}><Awareness val={mode === "audit" || side === "a" ? awA : awB} onChange={v => { if (mode === "audit" || side === "a") setAwA(v); else setAwB(v); }} label={mode === "audit" ? (nA || "Landing") : (side === "a" ? (nA || "A") : (nB || "B"))} /></div>
            <Textarea value={mode === "audit" || side === "a" ? ntA : ntB} onChange={e => { if (mode === "audit" || side === "a") setNtA(e.target.value); else setNtB(e.target.value); }} placeholder="Note..." rows={2} style={{ marginTop: 12 }} />
            <Btn onClick={() => setTab("results")} full style={{ marginTop: 14, marginBottom: 28 }}>Vedi Risultati →</Btn>
          </div>}
          {tab === "results" && <div style={{ paddingBottom: 28 }}>
            <Box style={{ display: "flex", justifyContent: "center", padding: "8px 0", marginBottom: 12 }}><Radar dA={sA} dB={mode === "audit" ? BENCH : sB} lA={nA || (mode === "audit" ? "Landing" : "A")} lB={mode === "audit" ? "Benchmark" : (nB || "B")} mode={mode} /></Box>
            <Results sA={sA} sB={mode === "audit" ? BENCH : sB} nA={nA || (mode === "audit" ? "Landing" : "A")} nB={mode === "audit" ? "Benchmark" : (nB || "B")} mode={mode} />
            <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
              <button onClick={() => setTab("scores")} style={{ flex: 1, padding: 9, borderRadius: 7, background: T.surface, border: `1px solid ${T.border}`, color: T.textMuted, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>← Modifica</button>
              <button onClick={reset} style={{ flex: 1, padding: 9, borderRadius: 7, background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.12)", color: "#ef4444", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Reset</button>
            </div>
          </div>}
        </>}
      </div>
    </div>
  );
}
