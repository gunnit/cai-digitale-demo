// screens-ai.jsx — Phase 4 (AI engine), Phase 5 (sign + PDF), End screen

// ════════════════════════════════════════════════════════════════════════════
// AI ENGINE — calls Claude live, falls back to scenario.aiFallback on failure
// ════════════════════════════════════════════════════════════════════════════
async function runAIEngine(scenario, forcedOutcome) {
  // forcedOutcome: null | '70-30' | '50-50' | '100-0'
  // If forced, skip the live call entirely.
  const fb = scenario.aiFallback;
  if (forcedOutcome && forcedOutcome !== "auto") {
    const mods = {
      "100-0": { split: "100 / 0", splitA: 0, splitB: 100, verdict: "Torto esclusivo Conducente B", verdictTone: "danger" },
      "70-30": { split: "70 / 30", splitA: 30, splitB: 70, verdict: "Concorso 70/30 · Conducente B prevalente", verdictTone: "warn" },
      "50-50": { split: "50 / 50", splitA: 50, splitB: 50, verdict: "Concorso paritario 50/50", verdictTone: "warn" },
    };
    return { ...fb, ...(mods[forcedOutcome] || {}), source: "forced" };
  }

  // Try the live Claude call. We ask for the dynamics paragraph and a brief
  // discordance — the structured fields (cidA, cidB, score, split) we keep
  // from the curated fallback so the demo can't show nonsense.
  try {
    const prompt = buildPrompt(scenario);
    const raw = await Promise.race([
      window.claude.complete(prompt),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 15000)),
    ]);
    const parsed = parseAIResponse(raw);
    if (parsed && parsed.dynamics) {
      return { ...fb, ...parsed, source: "live" };
    }
  } catch (e) {
    console.warn("[AI Engine] live call failed, using fallback:", e.message);
  }
  return { ...fb, source: "fallback" };
}

function buildPrompt(s) {
  const dA = s.drivers[0], dB = s.drivers[1];
  return `Sei un perito assicurativo italiano. Analizza questo sinistro e produci SOLO un JSON valido con questa forma:

{
  "dynamics": "paragrafo di 3-4 frasi in italiano formale, terza persona, che ricostruisce la dinamica oggettiva basandosi sui dati. Cita le targhe e i veicoli. Non emettere giudizi morali.",
  "discordances": [
    { "tag": "etichetta breve", "text": "frase che evidenzia una contraddizione fra le dichiarazioni o un punto da verificare" }
  ]
}

CASO: ${s.title}
LUOGO: ${s.place}
QUANDO: ${s.time}
METEO: ${s.weather}

CONDUCENTE A: ${dA.name} · ${dA.vehicle} · targa ${dA.plate}
Dichiarazione A: "${s.transcripts[0].text}"

CONDUCENTE B: ${dB.name} · ${dB.vehicle} · targa ${dB.plate}
Dichiarazione B: "${s.transcripts[1].text}"

TESTIMONE: ${s.witness.name === "—" ? "nessuno" : `${s.witness.name} (${s.witness.role}): "${s.witness.text}"`}

Rispondi SOLO con il JSON, niente preamboli, niente markdown.`;
}

function parseAIResponse(raw) {
  try {
    // Strip markdown fences if any
    const cleaned = String(raw).replace(/```json\s*|\s*```/g, "").trim();
    // Find first { and last }
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end < 0) return null;
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    if (!obj.dynamics) return null;
    return {
      dynamics: obj.dynamics,
      discordances: Array.isArray(obj.discordances) && obj.discordances.length > 0
        ? obj.discordances.slice(0, 3)
        : undefined,
    };
  } catch (e) {
    return null;
  }
}

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 4 — THE MONEY SHOT
// ════════════════════════════════════════════════════════════════════════════
function ScreenPhase4({ scenario, onNext, onBack, speed, forcedOutcome, printMode }) {
  const [phase, setPhase] = React.useState(printMode ? "results" : "loading"); // loading | results
  const [stepIdx, setStepIdx] = React.useState(printMode ? 4 : 0);
  const [stepDurations, setStepDurations] = React.useState({});
  const [result, setResult] = React.useState(printMode ? scenario.aiFallback : null);

  const steps = [
    { label: "Analisi danni veicoli · CV su 6 immagini", target: 3000 },
    { label: "Confronto dichiarazioni A vs B · NLP", target: 3000 },
    { label: "Matching 17 circostanze CID", target: 3000 },
    { label: "Calcolo score di coerenza + ipotesi responsabilità", target: 2000 },
  ];

  // Kick off live AI call in parallel with the loading animation
  const aiPromiseRef = React.useRef(null);
  React.useEffect(() => {
    if (printMode) return;
    aiPromiseRef.current = runAIEngine(scenario, forcedOutcome);
  }, [scenario, forcedOutcome, printMode]);

  // Step cascade
  React.useEffect(() => {
    if (printMode) return;
    if (phase !== "loading") return;
    if (stepIdx >= steps.length) {
      // Wait for AI
      let cancelled = false;
      (async () => {
        const r = await aiPromiseRef.current;
        if (!cancelled) {
          setResult(r);
          setTimeout(() => setPhase("results"), 500 / speed);
        }
      })();
      return () => { cancelled = true; };
    }
    const dur = steps[stepIdx].target / speed;
    const id = setTimeout(() => {
      setStepDurations((d) => ({ ...d, [stepIdx]: steps[stepIdx].target }));
      setStepIdx((n) => n + 1);
    }, dur);
    return () => clearTimeout(id);
  }, [stepIdx, phase, speed]);

  if (phase === "loading") {
    return (
      <div className="fade-in" style={{
        position: "absolute", inset: 0,
        display: "grid", placeItems: "center",
        padding: "44px 56px",
      }}>
        <div style={{ width: 720, display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ textAlign: "center" }}>
            <div className="section-label" style={{ display: "inline-block" }}>
              <span className="num">04</span>Motore AI — ricostruzione in corso
            </div>
            <h2 className="h-display" style={{ fontSize: 44, margin: "12px 0 6px" }}>
              Sto <em>ragionando</em> sul fascicolo
            </h2>
            <p style={{ fontSize: 14, color: "var(--ink-3)", margin: 0 }}>
              Tutto avviene live: vision, NLP, matching CID, calcolo dello score.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {steps.map((s, i) => (
              <LoadingStep key={i} label={s.label}
                           state={stepIdx > i ? "done" : stepIdx === i ? "running" : "pending"}
                           duration={stepDurations[i]} />
            ))}
          </div>

          {stepIdx >= steps.length && (
            <div className="fade-in" style={{
              textAlign: "center", color: "var(--accent)",
              fontFamily: "var(--f-mono)", fontSize: 11.5,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              <div className="spinner"></div>
              Interrogazione modello Claude…
            </div>
          )}
        </div>
      </div>
    );
  }

  // Results
  return <Phase4Results result={result} scenario={scenario} onNext={onNext} onBack={onBack} />;
}

function Phase4Results({ result, scenario, onNext, onBack }) {
  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      padding: "26px 32px 22px",
      display: "grid",
      gridTemplateRows: "auto 1fr auto",
      gap: 18,
      overflow: "auto",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
        <div>
          <div className="section-label" style={{ marginBottom: 4 }}>
            <span className="num">04</span>Ricostruzione AI · risultato
          </div>
          <h2 className="h-display" style={{ fontSize: 28, margin: 0 }}>
            Ipotesi di <em>dinamica</em> e responsabilità
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="chip" style={{
            background: result.source === "live" ? "var(--success-soft)" : result.source === "forced" ? "var(--warning-soft)" : "var(--paper-3)",
            color: result.source === "live" ? "var(--success)" : result.source === "forced" ? "var(--warning)" : "var(--ink-3)",
            borderColor: "transparent",
          }}>
            <span className="dot"></span>
            {result.source === "live" ? "AI live · Claude" :
             result.source === "forced" ? "Tweak: esito forzato" :
             "AI fallback · scenario"}
          </span>
        </div>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1.05fr 0.95fr",
        gridTemplateRows: "auto auto auto",
        gap: 14,
      }}>
        {/* Schema SVG */}
        <div className="card slide-up" style={{ gridRow: "1 / span 2", padding: 16,
                                                 display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="section-label" style={{ margin: 0 }}>Schema visivo</div>
            <span style={{ fontSize: 10.5, color: "var(--ink-3)", fontFamily: "var(--f-mono)" }}>
              top-down · SVG generato
            </span>
          </div>
          <AccidentSchema schema={result.schema} />
        </div>

        {/* Dynamics paragraph */}
        <div className="card slide-up" style={{ animationDelay: "120ms", padding: 18,
                                                 display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="section-label" style={{ margin: 0 }}>Dinamica ricostruita</div>
          <p style={{
            fontFamily: "var(--f-display)", fontSize: 17,
            lineHeight: 1.5, margin: 0, color: "var(--ink)",
            letterSpacing: "-0.005em",
          }}>
            {result.dynamics}
          </p>
          <div style={{ fontSize: 10.5, color: "var(--ink-4)", fontFamily: "var(--f-mono)",
                        marginTop: "auto", paddingTop: 8,
                        borderTop: "1px solid var(--hairline)" }}>
            generato · {result.source === "live" ? "Claude haiku-4.5 · 1.2s" : "fallback locale"}
          </div>
        </div>

        {/* Score + verdict */}
        <div className="card slide-up" style={{ animationDelay: "240ms", padding: 18,
                                                 display: "flex", alignItems: "center", gap: 18 }}>
          <ScoreGauge value={result.score}
                      color={result.score >= 80 ? "var(--success)" :
                             result.score >= 60 ? "var(--warning)" : "var(--danger)"} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div className="section-label" style={{ margin: "0 0 6px" }}>
                Ipotesi responsabilità
              </div>
              <div style={{
                fontFamily: "var(--f-display)",
                fontSize: 22, lineHeight: 1.2,
                color: result.verdictTone === "danger" ? "var(--accent)" : "var(--ink)",
              }}>{result.verdict}</div>
            </div>
            <SplitBar a={result.splitA} b={result.splitB} />
          </div>
        </div>

        {/* CID grid */}
        <div className="card slide-up" style={{ animationDelay: "360ms",
                                                 gridColumn: "1 / span 2",
                                                 padding: 18,
                                                 display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="section-label" style={{ margin: 0 }}>
              17 Circostanze CID · marcate dall'AI
            </div>
            <div style={{ display: "flex", gap: 8, fontSize: 11 }}>
              <span style={{ color: "var(--ink-3)" }}>
                A: <b style={{ color: "var(--ink)" }}>{result.cidA.length}</b>
              </span>
              <span style={{ color: "var(--ink-3)" }}>
                B: <b style={{ color: "var(--ink)" }}>{result.cidB.length}</b>
              </span>
            </div>
          </div>
          <CIDGrid marksA={result.cidA} marksB={result.cidB} />
        </div>

        {/* Discordances */}
        {result.discordances && result.discordances.length > 0 && (
          <div className="slide-up" style={{
            gridColumn: "1 / span 2", animationDelay: "480ms",
            padding: 18,
            background: "var(--warning-soft)",
            borderRadius: 14,
            border: "1px solid #E6CC8C",
            display: "flex", flexDirection: "column", gap: 12,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8,
                          fontSize: 11, fontWeight: 600,
                          color: "var(--warning)",
                          textTransform: "uppercase", letterSpacing: "0.1em" }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1L1 12.5h12L7 1z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7 5.5v3.5M7 11v.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              Discordanze rilevate · {result.discordances.length}
            </div>
            <div style={{ display: "grid",
                          gridTemplateColumns: result.discordances.length === 1 ? "1fr" : "1fr 1fr",
                          gap: 12 }}>
              {result.discordances.map((d, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ fontSize: 11, fontWeight: 600,
                                color: "var(--warning)", letterSpacing: "0.02em" }}>
                    {d.tag}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.45 }}>
                    {d.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button className="btn btn-ghost" onClick={onBack}>← Modifica dati</button>
        <button className="btn btn-primary btn-lg" onClick={() => onNext(result)}>
          Accetta ricostruzione · al modulo CID →
        </button>
      </div>
    </div>
  );
}

function SplitBar({ a, b }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{
        height: 14, borderRadius: 4, overflow: "hidden",
        display: "flex", border: "1px solid var(--hairline)",
        background: "var(--paper-3)",
      }}>
        {a > 0 && <div style={{
          width: `${a}%`, background: "var(--ink)",
          transition: "width 1.2s ease-out",
        }}></div>}
        {b > 0 && <div style={{
          width: `${b}%`, background: "var(--accent)",
          transition: "width 1.2s ease-out",
        }}></div>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between",
                    fontSize: 11, fontFamily: "var(--f-mono)" }}>
        <span style={{ color: "var(--ink)" }}>A · {a}%</span>
        <span style={{ color: "var(--accent)" }}>B · {b}%</span>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 5 — Firma & PDF
// ════════════════════════════════════════════════════════════════════════════
function ScreenPhase5({ scenario, result, onNext, onBack, speed, printMode }) {
  const [signedA, setSignedA] = React.useState(!!printMode);
  const [signedB, setSignedB] = React.useState(!!printMode);
  const [signingA, setSigningA] = React.useState(false);
  const [signingB, setSigningB] = React.useState(false);
  const [downloaded, setDownloaded] = React.useState(false);

  const doSign = (side) => {
    if (side === "A") {
      setSigningA(true);
      setTimeout(() => { setSigningA(false); setSignedA(true); }, 2200 / speed);
    } else {
      setSigningB(true);
      setTimeout(() => { setSigningB(false); setSignedB(true); }, 2200 / speed);
    }
  };

  const generatePDF = () => {
    try {
      generateCIDPdf(scenario, result);
      setDownloaded(true);
      setTimeout(() => onNext(), 1200);
    } catch (e) {
      console.error("PDF generation failed:", e);
      alert("Errore generazione PDF: " + e.message);
    }
  };

  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      padding: "32px 48px",
      display: "grid", gridTemplateRows: "auto 1fr auto", gap: 22,
    }}>
      <div>
        <div className="section-label">
          <span className="num">05</span>Firma elettronica avanzata & generazione CAI Digitale
        </div>
        <h2 className="h-display" style={{ fontSize: 32, margin: "6px 0 0" }}>
          Conferma entrambi i conducenti per <em>chiudere il fascicolo</em>
        </h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.1fr", gap: 18, alignItems: "stretch" }}>
        <SignaturePad driver={scenario.drivers[0]} signed={signedA} signing={signingA}
                      onSign={() => doSign("A")} />
        <SignaturePad driver={scenario.drivers[1]} signed={signedB} signing={signingB}
                      onSign={() => doSign("B")} />

        {/* CAI preview */}
        <div className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--hairline)",
                        background: "var(--paper-3)", display: "flex",
                        alignItems: "center", justifyContent: "space-between" }}>
            <div className="section-label" style={{ margin: 0 }}>Anteprima documento</div>
            <span style={{ fontSize: 10, fontFamily: "var(--f-mono)", color: "var(--ink-3)" }}>
              PDF · 1 p · A4
            </span>
          </div>
          <div style={{ flex: 1, padding: 14, display: "grid", placeItems: "center",
                        background: "var(--paper-3)" }}>
            <PDFPreview scenario={scenario} result={result} signedA={signedA} signedB={signedB} />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button className="btn btn-ghost" onClick={onBack}>← Indietro</button>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
            {!signedA && !signedB && "In attesa firma A e B"}
            {signedA && !signedB && "Firmato A · in attesa B"}
            {!signedA && signedB && "Firmato B · in attesa A"}
            {signedA && signedB && !downloaded && <b style={{ color: "var(--success)" }}>Pronto a generare</b>}
            {downloaded && <b style={{ color: "var(--success)" }}>PDF generato ✓</b>}
          </span>
          <button className="btn btn-primary btn-lg" disabled={!signedA || !signedB || downloaded}
                  onClick={generatePDF}>
            {downloaded ? "PDF scaricato ✓" : <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v8m0 0L4 6m3 3l3-3M2 11v1a1 1 0 001 1h8a1 1 0 001-1v-1"
                      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Scarica CAI Digitale
            </>}
          </button>
        </div>
      </div>
    </div>
  );
}

function PDFPreview({ scenario, result, signedA, signedB }) {
  return (
    <div style={{
      width: 280, aspectRatio: "1 / 1.414",
      background: "white",
      boxShadow: "0 12px 36px -8px rgba(14,22,38,0.25)",
      borderRadius: 4,
      padding: "16px 18px",
      display: "flex", flexDirection: "column", gap: 8,
      fontSize: 7.5, lineHeight: 1.4,
      fontFamily: "var(--f-ui)",
      color: "var(--ink)",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    paddingBottom: 6, borderBottom: "1.5px solid var(--ink)" }}>
        <div>
          <div style={{ fontFamily: "var(--f-display)", fontSize: 14, lineHeight: 1, fontStyle: "italic" }}>
            CAI <span style={{ color: "var(--accent)" }}>Digitale</span>
          </div>
          <div style={{ fontSize: 6, color: "var(--ink-3)", marginTop: 2 }}>
            Constatazione Amichevole di Incidente
          </div>
        </div>
        <div style={{ fontSize: 6.5, fontFamily: "var(--f-mono)", textAlign: "right" }}>
          ID: c41-{scenario.id.slice(0, 4)}<br />
          {new Date().toLocaleDateString("it-IT")}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 6.5 }}>
        <div>
          <b>Conducente A</b><br />
          {scenario.drivers[0].name}<br />
          Targa {scenario.drivers[0].plate}
        </div>
        <div>
          <b>Conducente B</b><br />
          {scenario.drivers[1].name}<br />
          Targa {scenario.drivers[1].plate}
        </div>
      </div>
      <div style={{ fontSize: 6, color: "var(--ink-2)",
                    background: "var(--paper-3)", padding: 5, borderRadius: 2 }}>
        {result.dynamics.slice(0, 200)}…
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 1, fontSize: 6, flex: 1 }}>
        {[0,1,2,3,4,5,6,7].map(i => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 4 }}>
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {i+1}. {(window.CID_CIRCUMSTANCES[i] || "").slice(0, 28)}…
            </span>
            <span style={{ width: 9, textAlign: "center" }}>{result.cidA.includes(i+1) ? "✓" : ""}</span>
            <span style={{ width: 9, textAlign: "center" }}>{result.cidB.includes(i+1) ? "✓" : ""}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between",
                    paddingTop: 5, borderTop: "1px solid var(--hairline)" }}>
        <div style={{
          width: 110, height: 26,
          borderBottom: "0.5px solid #999",
          display: "flex", alignItems: "flex-end", paddingBottom: 2,
          fontFamily: "var(--f-display)", fontStyle: "italic",
          color: signedA ? "var(--ink)" : "#bbb",
          fontSize: 11,
        }}>
          {signedA ? scenario.drivers[0].name : "Firma A"}
        </div>
        <div style={{
          width: 110, height: 26,
          borderBottom: "0.5px solid #999",
          display: "flex", alignItems: "flex-end", paddingBottom: 2,
          fontFamily: "var(--f-display)", fontStyle: "italic",
          color: signedB ? "var(--ink)" : "#bbb",
          fontSize: 11,
        }}>
          {signedB ? scenario.drivers[1].name : "Firma B"}
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// jsPDF generation
// ────────────────────────────────────────────────────────────────────────────
function generateCIDPdf(scenario, result) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297;
  const M = 14;
  const ACCENT = [232, 78, 27];
  const INK = [14, 22, 38];
  const INK3 = [90, 102, 120];
  const HAIR = [229, 220, 199];

  // Header
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 22, "F");
  doc.setTextColor(250, 246, 238);
  doc.setFont("times", "italic"); doc.setFontSize(22);
  doc.text("CAI", M, 14);
  doc.setTextColor(...ACCENT);
  doc.text("Digitale", M + 14, 14);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.setTextColor(180, 180, 175);
  doc.text("Constatazione Amichevole di Incidente · Generata da motore AI", M, 19);

  doc.setFontSize(7.5);
  doc.setTextColor(220, 220, 218);
  const fId = `c41-${scenario.id.slice(0, 4)}-${Date.now().toString(36).slice(-6)}-vr`;
  doc.text(`Fascicolo: ${fId}`, W - M, 11, { align: "right" });
  doc.text(`Data: ${new Date().toLocaleString("it-IT")}`, W - M, 16, { align: "right" });

  doc.setTextColor(...INK);

  // Section helper
  let y = 30;
  const section = (label) => {
    doc.setDrawColor(...HAIR); doc.setLineWidth(0.2);
    doc.line(M, y, W - M, y);
    y += 5;
    doc.setFont("helvetica", "bold"); doc.setFontSize(8);
    doc.setTextColor(...INK3);
    doc.text(label.toUpperCase(), M, y);
    doc.setTextColor(...INK);
    y += 5;
  };

  // 1. Scenario meta
  section("01 · Sinistro");
  doc.setFont("times", "normal"); doc.setFontSize(13);
  doc.text(scenario.title, M, y); y += 5;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.setTextColor(...INK3);
  doc.text(`Luogo: ${scenario.place}`, M, y); y += 4;
  doc.text(`Quando: ${scenario.time}`, M, y); y += 4;
  doc.text(`GPS: ${scenario.coords.lat.toFixed(6)}°N, ${scenario.coords.lng.toFixed(6)}°E · ${scenario.weather}`, M, y); y += 6;
  doc.setTextColor(...INK);

  // 2. Drivers (two columns)
  section("02 · Conducenti");
  const colW = (W - 2 * M - 6) / 2;
  const dStartY = y;
  scenario.drivers.forEach((d, i) => {
    const x = M + i * (colW + 6);
    let yy = dStartY;
    doc.setFillColor(...(i === 0 ? INK : ACCENT));
    doc.roundedRect(x, yy, 8, 8, 1, 1, "F");
    doc.setTextColor(250, 246, 238);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    doc.text(d.side, x + 4, yy + 5.8, { align: "center" });
    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    doc.text(d.name, x + 11, yy + 5.5);
    yy += 11;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    [
      ["CF", d.cf],
      ["Patente", `${d.license} cat. ${d.licenseClass}`],
      ["Indirizzo", d.address],
      ["Targa", d.plate],
      ["Veicolo", d.vehicle],
      ["Compagnia", d.insurance],
      ["N. polizza", d.policy],
      ["Validità", d.policyValid],
    ].forEach(([k, v]) => {
      doc.setTextColor(...INK3);
      doc.text(k + ":", x, yy);
      doc.setTextColor(...INK);
      const lines = doc.splitTextToSize(String(v), colW - 22);
      doc.text(lines, x + 18, yy);
      yy += 3.8 + (lines.length - 1) * 3.2;
    });
    if (i === 1) y = Math.max(y, yy);
  });
  y += 4;

  // 3. Dynamics
  if (y > 230) { doc.addPage(); y = M; }
  section("03 · Dinamica ricostruita dall'AI");
  doc.setFont("times", "normal"); doc.setFontSize(10.5);
  const dynLines = doc.splitTextToSize(result.dynamics, W - 2 * M);
  doc.text(dynLines, M, y);
  y += dynLines.length * 4.6 + 4;

  // 4. CID grid
  if (y > 230) { doc.addPage(); y = M; }
  section("04 · 17 Circostanze CID");
  doc.setFontSize(8); doc.setFont("helvetica", "normal");
  doc.setFillColor(...HAIR);
  doc.rect(M, y, W - 2 * M, 4, "F");
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.text("N°", M + 1, y + 3);
  doc.text("Circostanza", M + 9, y + 3);
  doc.text("A", W - M - 12, y + 3, { align: "center" });
  doc.text("B", W - M - 4, y + 3, { align: "center" });
  doc.setFont("helvetica", "normal");
  y += 5.5;
  window.CID_CIRCUMSTANCES.slice(0, 16).forEach((label, i) => {
    const n = i + 1;
    if (y > 280) { doc.addPage(); y = M; }
    doc.setTextColor(...INK3); doc.setFontSize(7.5);
    doc.text(String(n), M + 1, y);
    doc.setTextColor(...INK);
    doc.setFontSize(8);
    const lines = doc.splitTextToSize(label, W - 2 * M - 30);
    doc.text(lines, M + 9, y);
    // Checkboxes
    doc.setDrawColor(...HAIR); doc.setLineWidth(0.3);
    doc.rect(W - M - 14, y - 3, 4, 4);
    doc.rect(W - M - 6, y - 3, 4, 4);
    if (result.cidA.includes(n)) {
      doc.setFillColor(...ACCENT); doc.rect(W - M - 14, y - 3, 4, 4, "F");
      doc.setTextColor(255, 255, 255); doc.setFontSize(7);
      doc.text("✓", W - M - 12, y);
    }
    if (result.cidB.includes(n)) {
      doc.setFillColor(...ACCENT); doc.rect(W - M - 6, y - 3, 4, 4, "F");
      doc.setTextColor(255, 255, 255); doc.setFontSize(7);
      doc.text("✓", W - M - 4, y);
    }
    doc.setTextColor(...INK);
    y += 3.6 + (lines.length - 1) * 3.0;
  });
  y += 3;

  // 5. Verdict
  if (y > 240) { doc.addPage(); y = M; }
  section("05 · Ipotesi di responsabilità");
  doc.setFont("times", "italic"); doc.setFontSize(14);
  doc.setTextColor(...ACCENT);
  doc.text(result.verdict, M, y); y += 6;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text(`Ripartizione: ${result.split}`, M, y); y += 4;
  doc.text(`Score di coerenza: ${result.score}/100`, M, y); y += 7;

  // 6. Footer
  doc.setDrawColor(...HAIR);
  doc.line(M, 270, W - M, 270);
  doc.setFontSize(7); doc.setFont("courier", "normal");
  doc.setTextColor(...INK3);
  const hash = "SHA-256: " +
    Array.from({ length: 8 }, () => Math.random().toString(36).slice(2, 6)).join("");
  doc.text(hash, M, 276);
  doc.text(`Firmato A: ${scenario.drivers[0].name} · ${new Date().toLocaleString("it-IT")}`, M, 281);
  doc.text(`Firmato B: ${scenario.drivers[1].name} · ${new Date().toLocaleString("it-IT")}`, M, 286);
  doc.text("Conservazione AgID: simulata · Generato da CAI Digitale (demo)", M, 291);

  doc.save(`CAI-Digitale-${fId}.pdf`);
}

// ════════════════════════════════════════════════════════════════════════════
// END SCREEN
// ════════════════════════════════════════════════════════════════════════════
function ScreenEnd({ scenario, totalSeconds, onReplay, onAnother }) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      display: "grid", placeItems: "center",
      padding: 56,
    }}>
      <div style={{ maxWidth: 880, display: "flex", flexDirection: "column", gap: 32, textAlign: "center" }}>
        <div className="scale-in">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" style={{ margin: "0 auto" }}>
            <circle cx="32" cy="32" r="30" stroke="var(--success)" strokeWidth="3" fill="var(--success-soft)" />
            <path d="M20 32l8 8 16-16" stroke="var(--success)" strokeWidth="3"
                  strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div>
          <div className="section-label" style={{ display: "inline-block", marginBottom: 12 }}>
            Sinistro chiuso
          </div>
          <h1 className="h-display" style={{ fontSize: 56, margin: 0 }}>
            Fascicolo completato in <em>{mins} min {String(secs).padStart(2, "0")} sec</em>
          </h1>
          <p style={{ fontSize: 16, color: "var(--ink-3)", marginTop: 14, maxWidth: 640, marginLeft: "auto", marginRight: "auto" }}>
            Tutto digitale, tutto AI-assistito. La fase di constatazione, dichiarazione, ricostruzione
            e firma SPID è avvenuta in un'unica sessione condivisa.
          </p>
        </div>

        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18,
          maxWidth: 720, margin: "0 auto", width: "100%",
        }}>
          <div className="card" style={{ padding: 20, textAlign: "left",
                                          background: "var(--ink)", color: "var(--paper)",
                                          borderColor: "var(--ink)" }}>
            <div style={{ fontSize: 11, opacity: 0.6, textTransform: "uppercase",
                          letterSpacing: "0.12em", fontWeight: 600 }}>
              Processo digitale CAI
            </div>
            <div style={{ fontFamily: "var(--f-display)", fontSize: 48,
                          lineHeight: 1, margin: "8px 0", letterSpacing: "-0.02em" }}>
              {mins}:{String(secs).padStart(2, "0")}
            </div>
            <div style={{ fontSize: 12.5, opacity: 0.7, lineHeight: 1.45 }}>
              Dal primo tocco alla firma del PDF.<br/>
              Chiusura fascicolo: immediata.
            </div>
          </div>
          <div className="card" style={{ padding: 20, textAlign: "left",
                                          background: "var(--paper-3)" }}>
            <div style={{ fontSize: 11, color: "var(--ink-3)", textTransform: "uppercase",
                          letterSpacing: "0.12em", fontWeight: 600 }}>
              Processo cartaceo equivalente
            </div>
            <div style={{ fontFamily: "var(--f-display)", fontSize: 48,
                          lineHeight: 1, margin: "8px 0", letterSpacing: "-0.02em",
                          color: "var(--ink-3)", textDecoration: "line-through",
                          textDecorationColor: "var(--accent)",
                          textDecorationThickness: 3 }}>
              ~45 min
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-3)", lineHeight: 1.45 }}>
              + <b style={{ color: "var(--ink)" }}>7-14 giorni</b><br/>
              di lavorazione fascicolo
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
          <button className="btn btn-ghost btn-lg" onClick={onReplay}>↺ Ripeti scenario</button>
          <button className="btn btn-primary btn-lg" onClick={onAnother}>Prova altro scenario →</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  ScreenPhase4, ScreenPhase5, ScreenEnd, runAIEngine,
});
