// screens.jsx — all phase screens for CAI Digitale

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 0 — Scenario Picker
// ════════════════════════════════════════════════════════════════════════════
function ScreenPicker({ onPick, scenarios }) {
  const [hover, setHover] = React.useState(null);
  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      display: "grid", gridTemplateRows: "auto 1fr",
      padding: "44px 56px 32px",
    }}>
      <div style={{ marginBottom: 32, display: "flex", alignItems: "flex-end",
                    justifyContent: "space-between", gap: 32 }}>
        <div style={{ maxWidth: 720 }}>
          <div className="section-label">
            <span className="num">00</span>Scegli scenario · ambiente sandbox demo
          </div>
          <h1 className="h-display" style={{ fontSize: 60, margin: "8px 0 14px" }}>
            Quale <em>sinistro</em> vogliamo<br/>simulare oggi?
          </h1>
          <p style={{ fontSize: 15, color: "var(--ink-3)", maxWidth: 560, margin: 0 }}>
            Cinque casi tipici della casistica RC Auto italiana, ognuno con
            doppia testimonianza, foto danni, dati polizza, GPS. La ricostruzione
            in Fase 4 è generata <b style={{ color: "var(--ink)" }}>live</b> dal motore AI.
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <span className="chip chip-ink"><span className="dot" style={{ background: "var(--accent)" }}></span>DEMO ENVIRONMENT</span>
          <div style={{ fontSize: 11, color: "var(--ink-3)", fontFamily: "var(--f-mono)" }}>
            cai-digitale.staging.v0.4.2
          </div>
        </div>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
        gap: 18,
        alignContent: "start",
      }}>
        {scenarios.map((s, i) => (
          <button
            key={s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onPick(s)}
            className="slide-up"
            style={{
              animationDelay: `${i * 80}ms`,
              appearance: "none", border: "1px solid var(--hairline)",
              background: hover === s.id ? "var(--ink)" : "var(--paper-2)",
              color: hover === s.id ? "var(--paper)" : "var(--ink)",
              padding: 0, textAlign: "left",
              borderRadius: 14,
              overflow: "hidden",
              transition: "all 0.18s ease",
              transform: hover === s.id ? "translateY(-4px)" : "none",
              boxShadow: hover === s.id ? "0 18px 36px -16px rgba(14,22,38,0.4)" : "none",
              cursor: "pointer",
              display: "flex", flexDirection: "column",
            }}
          >
            <div style={{
              padding: "26px 18px 18px",
              fontSize: 40, lineHeight: 1,
              background: hover === s.id ? "rgba(255,255,255,0.05)" : "var(--paper-3)",
              borderBottom: hover === s.id ? "1px solid rgba(255,255,255,0.08)" : "1px solid var(--hairline)",
              transition: "background 0.18s",
            }}>{s.icon}</div>
            <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
              <div style={{
                fontSize: 15, fontWeight: 600, lineHeight: 1.2,
                letterSpacing: "-0.01em",
              }}>{s.title}</div>
              <div style={{
                fontSize: 11.5, color: hover === s.id ? "rgba(250,246,238,0.6)" : "var(--ink-3)",
                lineHeight: 1.4, flex: 1,
              }}>{s.subtitle}</div>
              <div style={{
                fontSize: 10, fontFamily: "var(--f-mono)",
                color: hover === s.id ? "var(--accent)" : "var(--ink-3)",
                display: "flex", justifyContent: "space-between", marginTop: 8,
                letterSpacing: 0.3,
              }}>
                <span>{s.duration}</span>
                <span>{hover === s.id ? "AVVIA →" : `#0${i + 1}`}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 1 — Apertura Stanza (theater: UUID, GPS, timestamp)
// ════════════════════════════════════════════════════════════════════════════
function ScreenPhase1({ scenario, onNext, speed, printMode }) {
  const [step, setStep] = React.useState(printMode ? 7 : 0);
  const [uuid, setUuid] = React.useState(
    printMode ? `c41-${scenario.id.slice(0, 4)}-${Date.now().toString(36)}-vr` : ""
  );
  const [tsTick, setTsTick] = React.useState(0);

  // UUID slot-machine effect
  React.useEffect(() => {
    if (printMode) return;
    let frame;
    const target = `c41-${scenario.id.slice(0, 4)}-${Date.now().toString(36)}-vr`;
    const start = performance.now();
    const dur = 1500 / speed;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const len = target.length;
      const stable = Math.floor(p * len);
      const scrambled = target.split("").map((c, i) =>
        i < stable ? c : "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]
      ).join("");
      setUuid(scrambled);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scenario.id, speed, printMode]);

  // Sequence steps
  React.useEffect(() => {
    if (printMode) return;
    const timings = [800, 1600, 2400, 3400, 4400, 5400, 6400];
    const timers = timings.map((t, i) =>
      setTimeout(() => setStep(i + 1), t / speed)
    );
    return () => timers.forEach(clearTimeout);
  }, [speed, printMode]);

  // Timestamp ticker
  React.useEffect(() => {
    if (printMode) return;
    const id = setInterval(() => setTsTick((n) => n + 1), 47);
    return () => clearInterval(id);
  }, [printMode]);

  const showAuto = step >= 7;
  React.useEffect(() => {
    if (printMode) return;
    if (showAuto) {
      const id = setTimeout(onNext, 1400 / speed);
      return () => clearTimeout(id);
    }
  }, [showAuto, onNext, speed, printMode]);

  const now = new Date(2026, 4, 25, 8, 47, 12 + Math.floor(tsTick / 21));
  const fmtTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      display: "grid", gridTemplateColumns: "1fr 1fr",
      gap: 0,
    }}>
      {/* Left: theater stage */}
      <div style={{
        padding: "44px 48px",
        display: "flex", flexDirection: "column", gap: 22,
        borderRight: "1px solid var(--hairline)",
        background: "var(--paper-2)",
      }}>
        <div className="section-label">
          <span className="num">01</span>Apertura stanza sinistro
        </div>
        <h2 className="h-display" style={{ fontSize: 36, margin: 0 }}>
          Allestimento <em>fascicolo digitale</em>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
          {[
            { i: 1, label: "Generazione identificativo fascicolo", value: uuid, mono: true },
            { i: 2, label: "Timestamp ufficiale (server INAF)", value: `${fmtTime} CEST · ${now.toLocaleDateString("it-IT")}`, mono: true },
            { i: 3, label: "Geolocalizzazione GPS validata", value: `${scenario.coords.lat.toFixed(4)} N, ${scenario.coords.lng.toFixed(4)} E · ${scenario.place}`, mono: false },
            { i: 4, label: "Identificazione Conducente A", value: scenario.drivers[0].name, badge: "SPID OK" },
            { i: 5, label: "Identificazione Conducente B", value: scenario.drivers[1].name, badge: "SPID OK" },
            { i: 6, label: "Apertura stanza condivisa real-time", value: "Stanza #" + scenario.id.toUpperCase().slice(0, 6) + " · attiva", check: true },
          ].map((row) => (
            <StepRow key={row.i} active={step >= row.i} step={row} />
          ))}
        </div>

        {step >= 6 && (
          <div className="scale-in" style={{
            marginTop: 10, padding: "14px 18px",
            borderRadius: 12,
            background: "var(--success-soft)",
            color: "var(--success)",
            display: "flex", alignItems: "center", gap: 10,
            fontWeight: 500, fontSize: 14,
          }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="10" fill="var(--success)" />
              <path d="M6 10.5l2.5 2.5L14 7.5" stroke="white" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Stanza operativa — tutti i partecipanti connessi.
          </div>
        )}
      </div>

      {/* Right: Map with pin */}
      <div style={{ position: "relative", overflow: "hidden",
                    background: "var(--paper-3)" }}>
        <MapMock scenario={scenario} step={step} speed={speed} />

        {/* HUD overlay */}
        <div style={{
          position: "absolute", top: 24, left: 24, right: 24,
          display: "flex", justifyContent: "space-between",
          fontFamily: "var(--f-mono)", fontSize: 10,
          color: "var(--ink-3)",
        }}>
          <span>VERONA · I.G.M. 1:25000</span>
          <span>LIVE FEED · 47.3 fps</span>
        </div>

        {step >= 3 && (
          <div className="slide-up" style={{
            position: "absolute", bottom: 24, left: 24, right: 24,
            background: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(8px)",
            borderRadius: 12,
            padding: "14px 16px",
            border: "1px solid var(--hairline)",
            display: "flex", flexDirection: "column", gap: 4,
          }}>
            <div style={{ fontSize: 11, color: "var(--ink-3)",
                          textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Luogo accertato
            </div>
            <div style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)" }}>
              {scenario.place}
            </div>
            <div style={{ fontSize: 11, color: "var(--ink-3)",
                          fontFamily: "var(--f-mono)" }}>
              {scenario.coords.lat.toFixed(6)}°N · {scenario.coords.lng.toFixed(6)}°E
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StepRow({ active, step }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 14,
      opacity: active ? 1 : 0.35,
      transition: "opacity 0.3s ease",
    }}>
      <div style={{
        width: 22, height: 22, flexShrink: 0,
        borderRadius: 5,
        background: active ? (step.check ? "var(--success)" : "var(--ink)") : "var(--paper-3)",
        color: "var(--paper)",
        display: "grid", placeItems: "center",
        fontFamily: "var(--f-mono)", fontSize: 10,
        border: active ? "0" : "1px solid var(--hairline)",
        transition: "all 0.3s ease",
      }}>
        {active && (step.check ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2L4.8 8.5L9.5 3.5" stroke="white" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : step.i)}
        {!active && <span style={{ color: "var(--ink-3)" }}>{step.i}</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11.5, color: "var(--ink-3)",
                      textTransform: "uppercase", letterSpacing: "0.06em",
                      marginBottom: 2 }}>
          {step.label}
        </div>
        <div style={{
          fontSize: step.mono ? 12.5 : 13.5,
          fontFamily: step.mono ? "var(--f-mono)" : "inherit",
          color: "var(--ink)", fontWeight: step.mono ? 500 : 500,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {active ? step.value : "—"}
          {step.badge && active && (
            <span className="chip chip-trust" style={{ marginLeft: 8 }}>
              <span className="dot"></span>{step.badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function MapMock({ scenario, step, speed }) {
  // Stylized topographic map with a pin that drops at step >= 3
  const pinX = 50, pinY = 50; // percent
  return (
    <svg width="100%" height="100%" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice"
         style={{ display: "block" }}>
      <defs>
        <pattern id="topo" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M0 40 Q20 20 40 40 T80 40" stroke="rgba(14,22,38,0.06)" strokeWidth="1" fill="none" />
          <path d="M0 60 Q20 40 40 60 T80 60" stroke="rgba(14,22,38,0.06)" strokeWidth="1" fill="none" />
        </pattern>
        <radialGradient id="bg-gradient">
          <stop offset="0%" stopColor="#F2EDDF" />
          <stop offset="100%" stopColor="#E8DFC9" />
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#bg-gradient)" />
      <rect width="600" height="800" fill="url(#topo)" />

      {/* Adige river — schematic */}
      <path d="M-50,200 C100,180 200,300 350,280 S550,420 650,400"
            fill="none" stroke="#A8C5D9" strokeWidth="22" opacity="0.5" strokeLinecap="round" />
      <path d="M-50,200 C100,180 200,300 350,280 S550,420 650,400"
            fill="none" stroke="#7FB0CC" strokeWidth="2" opacity="0.4" />

      {/* Road network */}
      <g stroke="rgba(14,22,38,0.18)" fill="none" strokeWidth="2">
        <path d="M0,140 L600,180" />
        <path d="M0,360 L600,340" />
        <path d="M0,540 L600,580" />
        <path d="M0,720 L600,700" />
        <path d="M120,0 L150,800" />
        <path d="M300,0 L320,800" />
        <path d="M460,0 L480,800" />
      </g>
      <g stroke="rgba(14,22,38,0.08)" fill="none" strokeWidth="1">
        {[60, 240, 420, 600, 780].map((y) => (
          <path key={y} d={`M0,${y} L600,${y - 10}`} />
        ))}
        {[60, 200, 380, 540].map((x) => (
          <path key={x} d={`M${x},0 L${x + 5},800`} />
        ))}
      </g>

      {/* Block shapes (city blocks) */}
      <g fill="rgba(14,22,38,0.04)" stroke="rgba(14,22,38,0.1)" strokeWidth="0.5">
        <rect x="50" y="50" width="60" height="80" />
        <rect x="180" y="50" width="100" height="80" />
        <rect x="330" y="50" width="120" height="90" />
        <rect x="470" y="50" width="80" height="70" />
        <rect x="50" y="200" width="60" height="120" />
        <rect x="340" y="200" width="100" height="120" />
        <rect x="50" y="380" width="80" height="140" />
        <rect x="180" y="380" width="100" height="120" />
        <rect x="330" y="380" width="110" height="140" />
        <rect x="470" y="380" width="90" height="120" />
        <rect x="50" y="560" width="70" height="130" />
        <rect x="190" y="560" width="100" height="120" />
      </g>

      {/* Concentric scan rings (animated) */}
      {step >= 2 && (
        <g transform={`translate(${600 * pinX / 100}, ${800 * pinY / 100})`}>
          {[0, 1, 2].map((i) => (
            <circle key={i} r="40" cx="0" cy="0" fill="none"
                    stroke="var(--accent)" strokeWidth="2" opacity="0.4"
                    style={{
                      animation: `mapScan ${2 / speed}s ease-out infinite`,
                      animationDelay: `${i * 0.5 / speed}s`,
                      transformOrigin: "center",
                    }} />
          ))}
        </g>
      )}

      {/* Pin */}
      {step >= 3 && (
        <g transform={`translate(${600 * pinX / 100}, ${800 * pinY / 100})`}
           style={{ animation: `pinDrop ${0.6 / speed}s cubic-bezier(0.34, 1.56, 0.64, 1) both` }}>
          <ellipse cx="0" cy="2" rx="14" ry="3" fill="rgba(0,0,0,0.18)" />
          <path d="M0,-38 C-14,-38 -22,-28 -22,-18 C-22,-2 0,14 0,14 C0,14 22,-2 22,-18 C22,-28 14,-38 0,-38 Z"
                fill="var(--accent)" stroke="white" strokeWidth="2.5" />
          <circle cx="0" cy="-19" r="6" fill="white" />
        </g>
      )}

      <style>{`
        @keyframes pinDrop {
          from { transform: translate(${600 * pinX / 100}px, ${800 * pinY / 100 - 80}px); opacity: 0; }
          to { transform: translate(${600 * pinX / 100}px, ${800 * pinY / 100}px); opacity: 1; }
        }
        @keyframes mapScan {
          0% { r: 20; opacity: 0.6; }
          100% { r: 120; opacity: 0; }
        }
      `}</style>
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 2 — Dati & Foto
// ════════════════════════════════════════════════════════════════════════════
function ScreenPhase2({ scenario, onNext, onBack }) {
  const [photoIdx, setPhotoIdx] = React.useState(0);
  const visible = scenario.damages.slice(photoIdx, photoIdx + 3);

  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      padding: "28px 36px 24px",
      display: "grid",
      gridTemplateRows: "auto 1fr auto",
      gap: 18,
      overflow: "auto",
    }}>
      <div style={{ display: "flex", alignItems: "flex-end",
                    justifyContent: "space-between", gap: 24 }}>
        <div>
          <div className="section-label" style={{ marginBottom: 4 }}>
            <span className="num">02</span>Acquisizione dati & evidenze fotografiche
          </div>
          <h2 className="h-display" style={{ fontSize: 30, margin: 0 }}>
            Documenti, polizze e <em>danni rilevati</em>
          </h2>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ textAlign: "right", fontSize: 11.5, color: "var(--ink-3)" }}>
            Fonti incrociate: ANIA · Motorizzazione · INAIL
          </div>
          <span className="chip chip-success"><span className="dot"></span>Cross-check polizze OK</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "start" }}>
        {/* Left col: Driver A */}
        <div className="slide-up" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <DriverDataCard driver={scenario.drivers[0]} ocrConfidence={98} />
          <div className="card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)", textTransform: "uppercase",
                            letterSpacing: "0.1em", fontWeight: 600 }}>
                Dichiarazione vocale · A
              </div>
              <span className="chip">
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                  <rect x="4.5" y="2" width="3" height="6" rx="1.5" fill="currentColor" />
                  <path d="M2.5 6.5C2.5 8.43 4.07 10 6 10C7.93 10 9.5 8.43 9.5 6.5M6 10v1.5" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                ASR · 0:18
              </span>
            </div>
            <ChatBubble side="A" {...scenario.transcripts[0]} accent="var(--ink)" />
          </div>
        </div>

        {/* Right col: Driver B */}
        <div className="slide-up" style={{ animationDelay: "120ms", display: "flex", flexDirection: "column", gap: 14 }}>
          <DriverDataCard driver={scenario.drivers[1]} ocrConfidence={96} />
          <div className="card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 11, color: "var(--ink-3)", textTransform: "uppercase",
                            letterSpacing: "0.1em", fontWeight: 600 }}>
                Dichiarazione vocale · B
              </div>
              <span className="chip">
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                  <rect x="4.5" y="2" width="3" height="6" rx="1.5" fill="currentColor" />
                  <path d="M2.5 6.5C2.5 8.43 4.07 10 6 10C7.93 10 9.5 8.43 9.5 6.5M6 10v1.5" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                ASR · 0:22
              </span>
            </div>
            <ChatBubble side="B" {...scenario.transcripts[1]} accent="var(--accent)" />
          </div>
        </div>

        {/* Damage photos — full width */}
        <div className="slide-up" style={{
          gridColumn: "1 / -1", animationDelay: "240ms",
          display: "flex", flexDirection: "column", gap: 12,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="section-label" style={{ margin: 0 }}>
              <span className="num">2.3</span>Carosello foto danni · {scenario.damages.length} elementi rilevati
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPhotoIdx(Math.max(0, photoIdx - 1))}
                      disabled={photoIdx === 0}>←</button>
              <span style={{ fontSize: 11, fontFamily: "var(--f-mono)", color: "var(--ink-3)" }}>
                {photoIdx + 1}-{Math.min(photoIdx + 3, scenario.damages.length)} / {scenario.damages.length}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={() => setPhotoIdx(Math.min(scenario.damages.length - 3, photoIdx + 1))}
                      disabled={photoIdx + 3 >= scenario.damages.length}>→</button>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
            {visible.map((d, i) => (
              <DamagePhotoCard key={photoIdx + i} idx={photoIdx + i} label={d.label} side={d.side} />
            ))}
          </div>
        </div>
      </div>

      {/* Footer CTA */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        paddingTop: 8,
      }}>
        <button className="btn btn-ghost" onClick={onBack}>← Indietro</button>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <span style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
            <b style={{ color: "var(--ink)" }}>{scenario.transcripts.length}</b> dichiarazioni vocali ·{" "}
            <b style={{ color: "var(--ink)" }}>{scenario.damages.length}</b> foto · <b style={{ color: "var(--ink)" }}>0</b> incongruenze fatali
          </span>
          <button className="btn btn-primary btn-lg" onClick={onNext}>
            Procedi a ricostruzione IA →
          </button>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SCREEN 3 — Prove (quick pass)
// ════════════════════════════════════════════════════════════════════════════
function ScreenPhase3({ scenario, onNext, onBack, speed, autoSkip }) {
  React.useEffect(() => {
    if (autoSkip) {
      const id = setTimeout(onNext, 4500 / speed);
      return () => clearTimeout(id);
    }
  }, [onNext, speed, autoSkip]);

  const hasWitness = scenario.witness.spid !== null;
  const hasDashcam = !!scenario.drivers.find((d) => d.dashcam);

  return (
    <div className="fade-in" style={{
      position: "absolute", inset: 0,
      padding: "44px 56px",
      display: "grid", gridTemplateRows: "auto 1fr auto", gap: 28,
    }}>
      <div>
        <div className="section-label">
          <span className="num">03</span>Acquisizione prove esterne
        </div>
        <h2 className="h-display" style={{ fontSize: 36, margin: "6px 0 0" }}>
          Testimoni, <em>Forze dell'Ordine</em>, evidenze digitali
        </h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr 0.9fr", gap: 18 }}>
        {/* Witness */}
        <div className="card scale-in" style={{ padding: 22, display: "flex",
                                                  flexDirection: "column", gap: 14,
                                                  background: hasWitness ? "var(--paper-2)" : "var(--paper-3)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="section-label" style={{ margin: 0 }}>Testimone</div>
            {hasWitness ? (
              <SPIDBadge level={2} />
            ) : (
              <span className="chip">Nessuno</span>
            )}
          </div>
          {hasWitness ? (
            <>
              <div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{scenario.witness.name}</div>
                <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{scenario.witness.role}</div>
              </div>
              <div style={{
                fontSize: 13, lineHeight: 1.5, color: "var(--ink-2)",
                padding: "12px 14px", background: "var(--paper-3)",
                borderRadius: 10, fontStyle: "italic",
                borderLeft: "3px solid var(--trust)",
              }}>
                «{scenario.witness.text}»
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, color: "var(--ink-3)", lineHeight: 1.5 }}>
              {scenario.witness.text}
            </div>
          )}
        </div>

        {/* FdO */}
        <div className="card scale-in" style={{ animationDelay: "100ms", padding: 22,
                                                display: "flex", flexDirection: "column",
                                                gap: 14, background: "var(--paper-3)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="section-label" style={{ margin: 0 }}>Forze dell'Ordine</div>
            <span className="chip">Non intervenute</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }}>
            {["Polizia di Stato", "Carabinieri", "Polizia Locale Verona"].map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                                     padding: "8px 12px", background: "var(--paper-2)",
                                     borderRadius: 8, fontSize: 12 }}>
                <span style={{ color: "var(--ink-2)" }}>{f}</span>
                <span style={{ color: "var(--ink-4)", fontFamily: "var(--f-mono)", fontSize: 11 }}>—</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 4, lineHeight: 1.4 }}>
            Nessun verbale aperto nel raggio di 200m. Verifica DB INPS · ACI completata.
          </div>
        </div>

        {/* Dashcam / digital evidence */}
        <div className="card scale-in" style={{ animationDelay: "200ms", padding: 22,
                                                display: "flex", flexDirection: "column",
                                                gap: 14, background: hasDashcam ? "var(--paper-2)" : "var(--paper-3)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="section-label" style={{ margin: 0 }}>Evidenze digitali</div>
            {hasDashcam ?
              <span className="chip chip-success"><span className="dot"></span>Dashcam</span> :
              <span className="chip">Nessuna</span>}
          </div>
          {hasDashcam ? (
            <>
              <div style={{
                height: 90, borderRadius: 8,
                background: "linear-gradient(135deg, #1a1f2c, #0d1117)",
                position: "relative", overflow: "hidden",
              }}>
                <div style={{
                  position: "absolute", top: 8, left: 10,
                  fontSize: 9.5, color: "#FF4444", fontFamily: "var(--f-mono)",
                  display: "flex", alignItems: "center", gap: 4, fontWeight: 600,
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: 50,
                                 background: "#FF4444", animation: "pulse 1s infinite" }}></span>
                  REC · 14:09:43
                </div>
                <div style={{
                  position: "absolute", inset: "30% 20%",
                  border: "1px dashed rgba(232,78,27,0.6)", borderRadius: 4,
                }}></div>
                <div style={{ position: "absolute", bottom: 8, right: 10,
                              fontSize: 9, color: "#aaa", fontFamily: "var(--f-mono)" }}>
                  4K · h.264 · 12sec
                </div>
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.4 }}>
                File caricato dal veicolo A. Hash SHA-256 verificato. In attesa perizia tecnica.
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, color: "var(--ink-3)", lineHeight: 1.5 }}>
              Nessuna dashcam dichiarata. Nessun video da CCTV pubblico nell'area.
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button className="btn btn-ghost" onClick={onBack}>← Indietro</button>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {autoSkip && <span style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
            <span className="spinner" style={{ marginRight: 6 }}></span>
            Avanzamento automatico…
          </span>}
          <button className="btn btn-primary btn-lg" onClick={onNext}>
            Tutto pronto · al motore AI →
          </button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  ScreenPicker, ScreenPhase1, ScreenPhase2, ScreenPhase3,
});
