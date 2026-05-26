// app.jsx — CAI Digitale main controller

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "animSpeed": 1,
  "autoSkipPhase3": true,
  "forcedOutcome": "auto",
  "presenterMode": false,
  "accent": "#E84E1B"
}/*EDITMODE-END*/;

const PHASES = ["picker", "phase1", "phase2", "phase3", "phase4", "phase5", "end"];

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [phase, setPhase] = React.useState("picker");
  const [scenario, setScenario] = React.useState(null);
  const [result, setResult] = React.useState(null);
  const [startedAt, setStartedAt] = React.useState(null);
  const [endedAt, setEndedAt] = React.useState(null);
  const [scale, setScale] = React.useState(1);

  // Scale stage to viewport
  React.useEffect(() => {
    const compute = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const sx = w / 1440, sy = h / 900;
      setScale(Math.min(sx, sy));
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  // Apply CSS speed var
  React.useEffect(() => {
    document.documentElement.style.setProperty("--speed", t.animSpeed);
  }, [t.animSpeed]);

  // Apply accent
  React.useEffect(() => {
    document.documentElement.style.setProperty("--accent", t.accent);
    // Derive accent-deep
    document.documentElement.style.setProperty("--accent-deep",
      t.accent === "#E84E1B" ? "#BC3A0E" :
      t.accent === "#1F4FD1" ? "#163AAA" :
      t.accent === "#0E8C5A" ? "#0A6D45" :
      t.accent === "#7A4FE5" ? "#5A3CB8" : "#000000");
  }, [t.accent]);

  // Start the timer when leaving the picker
  React.useEffect(() => {
    if (phase === "phase1" && !startedAt) setStartedAt(Date.now());
    if (phase === "end" && !endedAt) setEndedAt(Date.now());
  }, [phase, startedAt, endedAt]);

  // Keyboard: ESC = back to picker (helpful for demo)
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && phase !== "picker") {
        if (confirm("Annullare e tornare al picker?")) goPicker();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const goPicker = () => {
    setPhase("picker"); setScenario(null); setResult(null);
    setStartedAt(null); setEndedAt(null);
  };

  const onPick = (s) => { setScenario(s); setPhase("phase1"); };
  const next = (extra) => {
    const i = PHASES.indexOf(phase);
    if (phase === "phase4" && extra) setResult(extra);
    if (i < PHASES.length - 1) setPhase(PHASES[i + 1]);
  };
  const back = () => {
    const i = PHASES.indexOf(phase);
    if (i > 0) setPhase(PHASES[i - 1]);
  };

  const stepIdx = ({ picker: 0, phase1: 1, phase2: 2, phase3: 3, phase4: 4, phase5: 5, end: 6 })[phase];
  const stepLabels = ["Scelta", "Apertura", "Dati", "Prove", "Ricostr. AI", "Firma"];

  return (
    <>
      <div className="app-stage">
        <div className="app-frame" style={{ transform: `scale(${scale})` }}>
          {/* Top operator bar */}
          <div className="op-bar">
            <div className="brand">
              <div className="mark">C</div>
              <div className="name">CAI <em>Digitale</em></div>
            </div>
            {!t.presenterMode && (
              <div className="powered">
                <div>Powered by</div>
                <b>Assist Digital</b>
              </div>
            )}

            {phase !== "picker" && phase !== "end" && (
              <div className="crumbs">
                {stepLabels.map((label, i) => (
                  <React.Fragment key={i}>
                    <div className={`step ${stepIdx === i + 1 ? "active" : stepIdx > i + 1 ? "done" : ""}`}>
                      <div className="dot">{stepIdx > i + 1 ? "✓" : i + 1}</div>
                      <span className="label">{label}</span>
                    </div>
                    {i < stepLabels.length - 1 && <div className="sep"></div>}
                  </React.Fragment>
                ))}
              </div>
            )}

            {(phase === "picker" || phase === "end") && (
              <div className="clock">
                <Clock />
                CET · operativa
              </div>
            )}
          </div>

          {/* Viewport */}
          <div className="viewport">
            {phase === "picker" && (
              <ScreenPicker scenarios={window.SCENARIOS} onPick={onPick} />
            )}
            {phase === "phase1" && (
              <ScreenPhase1 scenario={scenario} onNext={next} speed={t.animSpeed} />
            )}
            {phase === "phase2" && (
              <ScreenPhase2 scenario={scenario} onNext={next} onBack={back} />
            )}
            {phase === "phase3" && (
              <ScreenPhase3 scenario={scenario} onNext={next} onBack={back}
                            speed={t.animSpeed} autoSkip={t.autoSkipPhase3} />
            )}
            {phase === "phase4" && (
              <ScreenPhase4 scenario={scenario} onNext={next} onBack={back}
                            speed={t.animSpeed} forcedOutcome={t.forcedOutcome} />
            )}
            {phase === "phase5" && (
              <ScreenPhase5 scenario={scenario} result={result}
                            onNext={next} onBack={back} speed={t.animSpeed} />
            )}
            {phase === "end" && (
              <ScreenEnd scenario={scenario}
                         totalSeconds={(endedAt - startedAt) / 1000}
                         onReplay={() => { const s = scenario; goPicker(); setTimeout(() => onPick(s), 100); }}
                         onAnother={goPicker} />
            )}
          </div>

          {/* Status bar */}
          {!t.presenterMode && (
            <div className="status-bar">
              <span className="stat">
                <span style={{ width: 6, height: 6, borderRadius: 50, background: "var(--success)",
                                boxShadow: "0 0 0 3px var(--success-soft)" }}></span>
                Sandbox <b>v0.4.2</b>
              </span>
              <span className="stat">env: <b>staging · eu-west-1</b></span>
              <span className="stat">ANIA Hub: <b>connected</b></span>
              <span className="stat">SPID: <b>idp.poste.it (mock)</b></span>
              <span className="spacer"></span>
              {scenario && <span className="stat">fascicolo: <b>{scenario.id.toUpperCase()}</b></span>}
              <span className="stat">latency: <b>32 ms</b></span>
            </div>
          )}
        </div>
      </div>

      {/* Tweaks panel */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Demo flow" />
        <TweakSlider label="Velocità animazioni" value={t.animSpeed}
                     min={0.5} max={3} step={0.25} unit="×"
                     onChange={(v) => setTweak("animSpeed", v)} />
        <TweakToggle label="Auto-skip Fase 3 (prove)"
                     value={t.autoSkipPhase3}
                     onChange={(v) => setTweak("autoSkipPhase3", v)} />
        <TweakToggle label="Modalità presentazione (chrome ridotta)"
                     value={t.presenterMode}
                     onChange={(v) => setTweak("presenterMode", v)} />

        <TweakSection label="Esito AI · Fase 4" />
        <TweakSelect label="Esito ricostruzione" value={t.forcedOutcome}
                     options={[
                       { value: "auto", label: "Auto (live + fallback)" },
                       { value: "100-0", label: "Torto esclusivo (100/0)" },
                       { value: "70-30", label: "Concorso prevalente (70/30)" },
                       { value: "50-50", label: "Concorso paritario (50/50)" },
                     ]}
                     onChange={(v) => setTweak("forcedOutcome", v)} />

        <TweakSection label="Tema" />
        <TweakColor label="Accent" value={t.accent}
                    options={["#E84E1B", "#1F4FD1", "#0E8C5A", "#7A4FE5"]}
                    onChange={(v) => setTweak("accent", v)} />

        <TweakSection label="Vai a" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {["picker", "phase1", "phase2", "phase3", "phase4", "phase5", "end"].map((p) => (
            <button key={p} type="button"
                    onClick={() => {
                      if (p === "picker") { goPicker(); }
                      else {
                        if (!scenario) { setScenario(window.SCENARIOS[0]); }
                        if (p === "phase5" && !result) {
                          setResult(window.SCENARIOS[0].aiFallback);
                        }
                        setPhase(p);
                        if (p !== "picker" && !startedAt) setStartedAt(Date.now());
                        if (p === "end" && !endedAt) setEndedAt(Date.now());
                      }
                    }}
                    className="twk-btn secondary"
                    style={{ padding: "5px 8px", fontSize: 11 }}>
              {p}
            </button>
          ))}
        </div>
      </TweaksPanel>
    </>
  );
}

function Clock() {
  const [now, setNow] = React.useState(new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{now.toLocaleTimeString("it-IT")}</span>;
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
