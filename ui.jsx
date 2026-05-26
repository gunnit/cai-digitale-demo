// ui.jsx — shared visual components for the CAI Digitale prototype

// ─── Animated gauge (0 → N) ─────────────────────────────────────────────────
function ScoreGauge({ value, max = 100, label = "Score di coerenza", color = "var(--accent)" }) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    const start = performance.now();
    const dur = 1800 / (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--speed')) || 1);
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(eased * value));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const R = 64;
  const C = 2 * Math.PI * R;
  const pct = v / max;
  const dash = C * pct;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ position: "relative", width: 160, height: 160 }}>
        <svg width="160" height="160" viewBox="0 0 160 160" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="80" cy="80" r={R} fill="none" stroke="var(--paper-3)" strokeWidth="10" />
          <circle cx="80" cy="80" r={R} fill="none" stroke={color} strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${C - dash}`} />
        </svg>
        <div style={{
          position: "absolute", inset: 0, display: "grid", placeItems: "center",
          textAlign: "center", flexDirection: "column",
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{
              fontFamily: "var(--f-display)", fontSize: 48, lineHeight: 1, fontWeight: 400,
              fontVariantNumeric: "tabular-nums", color: "var(--ink)",
            }}>{v}</div>
            <div style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 2,
                          fontFamily: "var(--f-mono)", letterSpacing: 0.5 }}>/ {max}</div>
          </div>
        </div>
      </div>
      <div style={{
        fontSize: 11, color: "var(--ink-3)", textTransform: "uppercase",
        letterSpacing: "0.1em", fontWeight: 600,
      }}>{label}</div>
    </div>
  );
}

// ─── Chat bubble (voice transcript) ─────────────────────────────────────────
function ChatBubble({ side, speaker, text, time, accent }) {
  const isA = side === "A";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4,
                  alignItems: isA ? "flex-start" : "flex-end" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center",
                    flexDirection: isA ? "row" : "row-reverse",
                    fontSize: 11, color: "var(--ink-3)" }}>
        <span style={{
          width: 22, height: 22, borderRadius: 6,
          background: isA ? "var(--ink)" : (accent || "var(--accent)"),
          color: "var(--paper)", display: "grid", placeItems: "center",
          fontWeight: 600, fontSize: 11,
        }}>{side}</span>
        <span style={{ fontWeight: 500, color: "var(--ink)" }}>{speaker}</span>
        <span style={{ fontFamily: "var(--f-mono)", fontSize: 10 }}>{time}</span>
      </div>
      <div style={{
        maxWidth: "85%",
        padding: "10px 14px",
        borderRadius: isA ? "4px 14px 14px 14px" : "14px 4px 14px 14px",
        background: isA ? "var(--paper-2)" : "var(--ink)",
        color: isA ? "var(--ink)" : "var(--paper)",
        border: isA ? "1px solid var(--hairline)" : "0",
        fontSize: 13.5,
        lineHeight: 1.5,
      }}>{text}</div>
    </div>
  );
}

// ─── OCR-extracted data card (driver) ───────────────────────────────────────
function DataField({ label, value, mono, warn }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <div style={{
        fontSize: 9.5, color: "var(--ink-4)", textTransform: "uppercase",
        letterSpacing: "0.1em", fontWeight: 600,
      }}>{label}</div>
      <div style={{
        fontSize: 12.5,
        fontFamily: mono ? "var(--f-mono)" : "inherit",
        fontWeight: mono ? 500 : 400,
        color: warn ? "var(--warning)" : "var(--ink)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
      }}>{value}</div>
    </div>
  );
}

function DriverDataCard({ driver, ocrConfidence = 98 }) {
  return (
    <div className="card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{
        padding: "14px 18px",
        borderBottom: "1px solid var(--hairline)",
        display: "flex", alignItems: "center", gap: 12,
        background: "var(--paper-3)",
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: "var(--ink)", color: "var(--paper)",
          display: "grid", placeItems: "center",
          fontFamily: "var(--f-display)", fontStyle: "italic",
          fontSize: 22, lineHeight: 1,
        }}>{driver.side}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{driver.name}</div>
          <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Conducente {driver.side} · {driver.born}</div>
        </div>
        <span className="chip chip-trust">
          <span className="dot"></span>OCR {ocrConfidence}%
        </span>
      </div>

      {/* Body */}
      <div style={{
        padding: 18, display: "grid",
        gridTemplateColumns: "1fr 1fr", gap: "14px 18px",
      }}>
        <DataField label="Codice fiscale" value={driver.cf} mono />
        <DataField label="Patente" value={`${driver.license} · cat. ${driver.licenseClass}`} mono />
        <DataField label="Indirizzo" value={driver.address} />
        <DataField label="Recapito" value={driver.phone} mono />

        <div style={{
          gridColumn: "1 / -1",
          height: 1, background: "var(--hairline)", margin: "2px 0",
        }} />

        <DataField label="Targa" value={driver.plate} mono />
        <DataField label="VIN" value={driver.vin} mono />
        <div style={{ gridColumn: "1 / -1" }}>
          <DataField label="Veicolo" value={driver.vehicle} />
        </div>

        <div style={{
          gridColumn: "1 / -1",
          height: 1, background: "var(--hairline)", margin: "2px 0",
        }} />

        <DataField label="Compagnia" value={driver.insurance} />
        <DataField label="N. polizza" value={driver.policy} mono />
        <div style={{ gridColumn: "1 / -1" }}>
          <DataField label="Validità polizza" value={driver.policyValid}
                     warn={!!driver.policyWarn} mono />
          {driver.policyWarn && (
            <div style={{
              marginTop: 6, fontSize: 11, color: "var(--warning)",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M6 1L1 11h10L6 1z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M6 5v3M6 9.5v.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {driver.policyWarn}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Damage photo placeholder card ──────────────────────────────────────────
function DamagePhotoCard({ label, side, idx }) {
  // Simulated photo: subtle gradient + crop markers, AI-detection rectangle overlay
  const colors = [
    ["#3A3F4B", "#1F2330"],
    ["#4A4540", "#2A2622"],
    ["#36404A", "#1E2530"],
    ["#3F3A36", "#26221F"],
    ["#2C3744", "#16202B"],
    ["#403640", "#252025"],
  ];
  const [c1, c2] = colors[idx % colors.length];

  return (
    <div className="card" style={{ overflow: "hidden", flexShrink: 0 }}>
      <div style={{
        height: 168, position: "relative", overflow: "hidden",
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}>
        {/* AI bounding box */}
        <div style={{
          position: "absolute",
          left: `${15 + (idx * 8) % 30}%`, top: `${22 + (idx * 11) % 20}%`,
          width: "44%", height: "38%",
          border: "1.5px dashed var(--accent)",
          borderRadius: 4,
        }}>
          <div style={{
            position: "absolute", top: -22, left: -1,
            background: "var(--accent)", color: "white",
            padding: "2px 7px", fontSize: 9.5,
            fontFamily: "var(--f-mono)", fontWeight: 500,
            borderRadius: "3px 3px 3px 0",
            letterSpacing: 0.3,
          }}>danno · 94%</div>
        </div>
        {/* Corners */}
        {[[8,8],[null,8],[null,null],[8,null]].map((pos,i) => {
          const [l, t] = pos;
          return (
            <div key={i} style={{
              position: "absolute",
              left: l !== null ? l : "auto", top: t !== null ? t : "auto",
              right: l === null ? 8 : "auto", bottom: t === null ? 8 : "auto",
              width: 8, height: 8,
              borderColor: "rgba(255,255,255,0.4)",
              borderStyle: "solid",
              borderWidth: i === 0 ? "1.5px 0 0 1.5px" :
                           i === 1 ? "1.5px 1.5px 0 0" :
                           i === 2 ? "0 1.5px 1.5px 0" : "0 0 1.5px 1.5px",
            }} />
          );
        })}
        {/* Side badge */}
        <div style={{
          position: "absolute", top: 8, right: 8,
          background: "rgba(0,0,0,0.6)", color: "white",
          padding: "3px 8px", fontSize: 10,
          fontFamily: "var(--f-mono)", fontWeight: 500,
          borderRadius: 4,
          backdropFilter: "blur(4px)",
        }}>VEIC. {side}</div>
        {/* Filename */}
        <div style={{
          position: "absolute", bottom: 8, left: 8,
          color: "rgba(255,255,255,0.55)", fontSize: 9.5,
          fontFamily: "var(--f-mono)",
        }}>IMG_{String(2400 + idx * 13).padStart(4, "0")}.heic</div>
      </div>
      <div style={{ padding: 12 }}>
        <div style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.4 }}>{label}</div>
      </div>
    </div>
  );
}

// ─── CID Circumstance Grid ──────────────────────────────────────────────────
function CIDGrid({ marksA, marksB, animate = true }) {
  const labels = window.CID_CIRCUMSTANCES;
  const counts = { A: marksA.length, B: marksB.length };
  // 17 row with two checkbox columns
  return (
    <div style={{
      border: "1px solid var(--hairline)", borderRadius: 10,
      overflow: "hidden", background: "var(--paper-2)",
    }}>
      {/* header */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "28px 1fr 36px 36px",
        background: "var(--paper-3)",
        fontSize: 9.5, fontWeight: 600,
        color: "var(--ink-3)",
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        padding: "8px 12px",
        borderBottom: "1px solid var(--hairline)",
      }}>
        <div>N°</div>
        <div>Circostanza</div>
        <div style={{ textAlign: "center" }}>A</div>
        <div style={{ textAlign: "center" }}>B</div>
      </div>
      {/* rows */}
      <div style={{ maxHeight: 312, overflowY: "auto" }}>
        {labels.map((label, i) => {
          const n = i + 1;
          const isSummary = n === 17;
          const aMark = isSummary ? null : marksA.includes(n);
          const bMark = isSummary ? null : marksB.includes(n);
          const delay = animate ? `${i * 60}ms` : "0ms";
          return (
            <div key={i} style={{
              display: "grid",
              gridTemplateColumns: "28px 1fr 36px 36px",
              padding: "6px 12px",
              borderBottom: i < 16 ? "1px solid var(--hairline)" : "0",
              fontSize: 11.5,
              alignItems: "center",
              opacity: 0,
              animation: `fadeIn calc(0.3s / var(--speed)) ease-out forwards`,
              animationDelay: delay,
              background: isSummary ? "var(--paper-3)" : "transparent",
            }}>
              <div style={{
                fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--ink-3)",
              }}>{n}</div>
              <div style={{ color: isSummary ? "var(--ink)" : "var(--ink-2)",
                            fontWeight: isSummary ? 600 : 400, lineHeight: 1.3,
                            paddingRight: 6 }}>
                {isSummary ? `Caselle marcate · A=${counts.A}, B=${counts.B}` : label}
              </div>
              <CIDCheck marked={aMark} side="A" />
              <CIDCheck marked={bMark} side="B" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CIDCheck({ marked, side }) {
  if (marked === null) return <div></div>;
  return (
    <div style={{
      width: 18, height: 18,
      borderRadius: 4,
      border: marked ? "0" : "1px solid var(--hairline-strong)",
      background: marked ? "var(--accent)" : "var(--paper-2)",
      display: "grid", placeItems: "center", justifySelf: "center",
      transition: "all 0.2s ease",
    }}>
      {marked && (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6.2L4.8 8.5L9.5 3.5" stroke="white" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

// ─── Schema SVG (top-down accident reconstruction) ──────────────────────────
function AccidentSchema({ schema }) {
  if (!schema) return null;
  return (
    <svg viewBox="0 0 400 240" style={{ width: "100%", height: "auto",
                                         background: "var(--paper-3)", borderRadius: 10 }}>
      {/* Grid */}
      <defs>
        <pattern id="grid-pat" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="var(--hairline)" strokeWidth="0.5" />
        </pattern>
        <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--ink-2)" />
        </marker>
        <marker id="arrow-accent" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
        </marker>
      </defs>
      <rect width="400" height="240" fill="url(#grid-pat)" />

      {/* Road indication */}
      {schema.roadDir === "horizontal" && (
        <>
          <line x1="0" y1="92" x2="400" y2="92" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="0" y1="166" x2="400" y2="166" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
        </>
      )}
      {schema.roadDir === "cross" && (
        <>
          <line x1="0" y1="98" x2="400" y2="98" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="0" y1="172" x2="400" y2="172" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="222" y1="0" x2="222" y2="240" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="306" y1="0" x2="306" y2="240" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
        </>
      )}
      {schema.roadDir === "highway" && (
        <>
          <line x1="0" y1="80" x2="400" y2="80" stroke="var(--hairline-strong)" strokeWidth="1" />
          <line x1="0" y1="120" x2="400" y2="120" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="0" y1="160" x2="400" y2="160" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="6 4" />
          <line x1="0" y1="200" x2="400" y2="200" stroke="var(--hairline-strong)" strokeWidth="1" />
        </>
      )}
      {schema.roadDir === "parking" && (
        <>
          {[80, 140, 200, 260, 320].map((x) => (
            <line key={x} x1={x} y1="100" x2={x} y2="180" stroke="var(--hairline-strong)" strokeWidth="0.7" />
          ))}
          <line x1="50" y1="100" x2="370" y2="100" stroke="var(--hairline-strong)" strokeWidth="0.7" />
          <line x1="50" y1="180" x2="370" y2="180" stroke="var(--hairline-strong)" strokeWidth="0.7" />
        </>
      )}
      {schema.roadDir === "parking-side" && (
        <>
          <line x1="0" y1="155" x2="400" y2="155" stroke="var(--hairline-strong)" strokeWidth="1" />
          <line x1="0" y1="65" x2="400" y2="65" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="4 4" />
          <text x="380" y="58" fontSize="8" fill="var(--ink-3)" textAnchor="end"
                fontFamily="var(--f-ui)">Pista ciclabile</text>
        </>
      )}

      {/* Traffic light */}
      {schema.lights && (
        <g transform={`translate(${schema.lights.x}, ${schema.lights.y})`}>
          <rect width="14" height="36" fill="var(--ink)" rx="2" />
          <circle cx="7" cy="9" r="3" fill={schema.lights.state === "red" ? "#E84E1B" : "#3A4050"} />
          <circle cx="7" cy="18" r="3" fill="#3A4050" />
          <circle cx="7" cy="27" r="3" fill="#3A4050" />
        </g>
      )}

      {/* Cars */}
      {schema.cars.map((c) => (
        <CarShape key={c.id} {...c} />
      ))}

      {/* Door (for the dooring scenario) */}
      {schema.door && (
        <line
          x1={schema.door.x + 8}
          y1={schema.door.y - 2}
          x2={schema.door.x + 8 + Math.sin(schema.door.swing * Math.PI / 180) * 36}
          y2={schema.door.y - 2 - Math.cos(schema.door.swing * Math.PI / 180) * 36}
          stroke="var(--ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}

      {/* Arrows */}
      {schema.arrows.map((a, i) => (
        <g key={i}>
          <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2}
                stroke="var(--ink-2)" strokeWidth="1.5"
                markerEnd="url(#arrow)" />
          <text x={(a.x1 + a.x2) / 2}
                y={a.y1 < 50 ? a.y2 + 24 : a.y1 - 8}
                fontSize="10"
                fill="var(--ink-2)"
                textAnchor="middle"
                fontFamily="var(--f-ui)">{a.label}</text>
        </g>
      ))}

      {/* Impact star */}
      {schema.impact && (
        <g transform={`translate(${schema.impact.x}, ${schema.impact.y})`}>
          <ImpactBurst />
        </g>
      )}

      {/* Legend */}
      <g transform="translate(10, 220)">
        <text fontSize="9" fill="var(--ink-3)" fontFamily="var(--f-mono)">
          Schema generato da AI · vista dall'alto · non in scala
        </text>
      </g>
    </svg>
  );
}

function CarShape({ x, y, w, h, rot, fill, stroke, label }) {
  const cx = x + w / 2, cy = y + h / 2;
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      {/* shadow */}
      <rect x={x + 1} y={y + 2} width={w} height={h} rx="6" fill="rgba(0,0,0,0.1)" />
      {/* body */}
      <rect x={x} y={y} width={w} height={h} rx="6" fill={fill} stroke={stroke} strokeWidth="1.2" />
      {/* windshield */}
      <rect x={x + w * 0.62} y={y + 4} width={w * 0.22} height={h - 8} rx="2" fill="rgba(0,0,0,0.2)" />
      <rect x={x + w * 0.18} y={y + 4} width={w * 0.18} height={h - 8} rx="2" fill="rgba(0,0,0,0.2)" />
      {/* label */}
      <circle cx={cx} cy={cy} r="9" fill="white" stroke="var(--ink)" strokeWidth="1" />
      <text x={cx} y={cy + 3.5} fontSize="11" fontWeight="600" textAnchor="middle"
            fill="var(--ink)" fontFamily="var(--f-ui)">{label}</text>
    </g>
  );
}

function ImpactBurst() {
  return (
    <g>
      {[0, 45, 90, 135].map((d, i) => (
        <line key={i}
              x1={Math.cos(d * Math.PI / 180) * -8}
              y1={Math.sin(d * Math.PI / 180) * -8}
              x2={Math.cos(d * Math.PI / 180) * 8}
              y2={Math.sin(d * Math.PI / 180) * 8}
              stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <circle r="3" fill="var(--accent)" />
    </g>
  );
}

// ─── SPID badge ─────────────────────────────────────────────────────────────
function SPIDBadge({ level = 2 }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 8px", borderRadius: 4,
      background: "var(--trust)", color: "white",
      fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
      fontFamily: "var(--f-ui)",
    }}>
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
        <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      SPID Liv. {level}
    </span>
  );
}

// ─── Signature pad (mock SPID flow) ─────────────────────────────────────────
function SignaturePad({ driver, signed, onSign, signing }) {
  return (
    <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9,
          background: "var(--ink)", color: "var(--paper)",
          display: "grid", placeItems: "center",
          fontFamily: "var(--f-display)", fontStyle: "italic", fontSize: 19,
        }}>{driver.side}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{driver.name}</div>
          <div style={{ fontSize: 11, color: "var(--ink-3)" }}>Conducente {driver.side} · {driver.cf}</div>
        </div>
        {signed && <span className="chip chip-success"><span className="dot"></span>Firmato</span>}
      </div>

      <div style={{
        height: 110, borderRadius: 10,
        border: signed ? "1px solid var(--success)" : "1.5px dashed var(--hairline-strong)",
        background: signed ? "var(--success-soft)" : "var(--paper-3)",
        display: "grid", placeItems: "center",
        position: "relative", overflow: "hidden",
      }}>
        {!signed && !signing && (
          <div style={{ textAlign: "center", color: "var(--ink-3)" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 6px" }}>
              <path d="M3 17h18M5 14l3-9 4 13 3-9 4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ fontSize: 12 }}>Firma elettronica avanzata via SPID</div>
          </div>
        )}
        {signing && (
          <div style={{ textAlign: "center", color: "var(--trust)" }}>
            <div className="spinner" style={{ borderTopColor: "var(--trust)", marginBottom: 8 }}></div>
            <div style={{ fontSize: 12, fontWeight: 500 }}>Autenticazione SPID in corso…</div>
            <div style={{ fontSize: 10, color: "var(--ink-3)", marginTop: 4, fontFamily: "var(--f-mono)" }}>
              redirect → idp.poste.it
            </div>
          </div>
        )}
        {signed && (
          <div style={{ textAlign: "center", color: "var(--success)" }} className="scale-in">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 6px" }}>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
              <path d="M7 12l3.5 3.5L17 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{
              fontFamily: "var(--f-display)", fontStyle: "italic",
              fontSize: 22, color: "var(--ink)",
            }}>{driver.name}</div>
            <div style={{ fontSize: 10, color: "var(--ink-3)",
                          fontFamily: "var(--f-mono)", marginTop: 4 }}>
              SHA-256 firma · {Math.random().toString(36).slice(2, 10)}…{Math.random().toString(36).slice(2, 6)}
            </div>
          </div>
        )}
      </div>

      {!signed && (
        <button className="btn btn-dark" disabled={signing}
                onClick={onSign} style={{ alignSelf: "stretch", justifyContent: "center" }}>
          {signing ? <>Autenticazione in corso<span className="spinner" style={{ borderTopColor: "white" }}></span></> : <>Firma con SPID</>}
        </button>
      )}
      {signed && (
        <div style={{
          fontSize: 11, color: "var(--ink-3)",
          fontFamily: "var(--f-mono)", textAlign: "center",
        }}>
          Firmato {new Date().toLocaleString("it-IT")}
        </div>
      )}
    </div>
  );
}

// ─── Loading step (Phase 4 cascade) ─────────────────────────────────────────
function LoadingStep({ label, state, duration }) {
  // state: 'pending' | 'running' | 'done'
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 14,
      padding: "10px 16px",
      borderRadius: 10,
      border: "1px solid var(--hairline)",
      background: state === "running" ? "var(--paper-2)" :
                  state === "done" ? "var(--success-soft)" : "var(--paper-2)",
      transition: "all 0.3s ease",
      opacity: state === "pending" ? 0.5 : 1,
    }}>
      <div style={{ width: 18, display: "grid", placeItems: "center" }}>
        {state === "pending" && (
          <div style={{
            width: 14, height: 14, borderRadius: 50,
            border: "1.5px solid var(--hairline-strong)",
          }} />
        )}
        {state === "running" && <div className="spinner"></div>}
        {state === "done" && (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="8" fill="var(--success)" />
            <path d="M4.5 8L7 10.5L11.5 5.5" stroke="white" strokeWidth="1.8"
                  strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <div style={{ flex: 1, fontSize: 13.5, color: "var(--ink)" }}>{label}</div>
      <div style={{
        fontSize: 10.5, fontFamily: "var(--f-mono)", color: "var(--ink-3)",
      }}>
        {state === "running" ? "in corso…" :
         state === "done" ? `${duration} ms ✓` : "in coda"}
      </div>
    </div>
  );
}

Object.assign(window, {
  ScoreGauge, ChatBubble, DataField, DriverDataCard,
  DamagePhotoCard, CIDGrid, CIDCheck, AccidentSchema,
  CarShape, SPIDBadge, SignaturePad, LoadingStep,
});
