'use client';
import { useState, useRef } from "react";

const COLORS = {
  bg: "#0D0F14",
  card: "#161A22",
  border: "#252B38",
  accent: "#00C6A7",
  accentDim: "#00C6A710",
  red: "#FF4D4D",
  yellow: "#F5C542",
  green: "#3DCD82",
  text: "#E8EBF0",
  muted: "#7A8499",
  inputBg: "#1C2130",
};

function ScoreBadge({ score }) {
  const color = score >= 70 ? COLORS.green : score >= 45 ? COLORS.yellow : COLORS.red;
  const label = score >= 70 ? "Strong Match" : score >= 45 ? "Moderate Match" : "Weak Match";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{
        width: 120, height: 120, borderRadius: "50%",
        border: `6px solid ${color}`,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: `${color}15`,
        boxShadow: `0 0 32px ${color}30`,
      }}>
        <span style={{ fontSize: 34, fontWeight: 800, color, fontFamily: "monospace" }}>{score}%</span>
      </div>
      <span style={{ color, fontWeight: 700, fontSize: 14, letterSpacing: 1 }}>{label.toUpperCase()}</span>
    </div>
  );
}

function Section({ title, items, color, icon }) {
  if (!items || items.length === 0) return null;
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ color, fontWeight: 700, fontSize: 15, letterSpacing: 0.5 }}>{title}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item, i) => (
          <div key={i} style={{
            background: `${color}10`,
            border: `1px solid ${color}30`,
            borderRadius: 8,
            padding: "10px 14px",
            color: COLORS.text,
            fontSize: 14,
            lineHeight: 1.6,
          }}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [jd, setJd] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeBase64, setResumeBase64] = useState(null);
  const [isPdf, setIsPdf] = useState(false);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("paste"); 
  const fileRef = useRef();

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type === "application/pdf") {
      const reader = new FileReader();
      reader.onload = () => {
        setResumeBase64(reader.result.split(",")[1]);
        setIsPdf(true);
        setResumeText("");
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setResumeText(reader.result);
        setIsPdf(false);
        setResumeBase64(null);
      };
      reader.readAsText(file);
    }
  };

  const analyze = async () => {
    if (!jd.trim()) return setError("Paste the job description first.");
    if (tab === "upload" && !resumeBase64 && !resumeText)
      return setError("Upload your resume first.");
    if (tab === "paste" && !resumeText.trim())
      return setError("Paste your resume text first.");

    setError("");
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jd, resumeText, resumeBase64, isPdf, tab }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong analyzing. Try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setJd("");
    setResumeText("");
    setResumeBase64(null);
    setFileName("");
    setError("");
  };

  return (
    <div style={{
      minHeight: "100vh", background: COLORS.bg, color: COLORS.text,
      fontFamily: "'Inter', 'Segoe UI', sans-serif", padding: "24px 16px",
    }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🎯</div>
          <h1 style={{
            fontSize: 26, fontWeight: 800, margin: 0,
            background: `linear-gradient(135deg, ${COLORS.accent}, #7B6FFF)`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            Job Match Analyzer
          </h1>
          <p style={{ color: COLORS.muted, fontSize: 14, marginTop: 6 }}>
            Paste any JD + your resume → get a brutally honest skill gap report
          </p>
        </div>

        {!result ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Resume Input */}
            <div style={{
              background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 12, padding: 20,
            }}>
              <label style={{ fontSize: 13, fontWeight: 700, color: COLORS.accent, letterSpacing: 1 }}>
                YOUR RESUME
              </label>

              {/* Tab Toggle */}
              <div style={{ display: "flex", gap: 8, marginTop: 12, marginBottom: 14 }}>
                {["paste", "upload"].map((t) => (
                  <button key={t} onClick={() => setTab(t)} style={{
                    padding: "6px 16px", borderRadius: 20, fontSize: 13, fontWeight: 600,
                    cursor: "pointer", border: "none",
                    background: tab === t ? COLORS.accent : COLORS.inputBg,
                    color: tab === t ? "#000" : COLORS.muted,
                    transition: "all 0.2s",
                  }}>
                    {t === "paste" ? "📋 Paste Text" : "📄 Upload PDF"}
                  </button>
                ))}
              </div>

              {tab === "paste" ? (
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume text here (name, skills, experience, education, projects...)"
                  rows={8}
                  style={{
                    width: "100%", background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
                    borderRadius: 8, padding: 12, color: COLORS.text, fontSize: 13,
                    resize: "vertical", outline: "none", lineHeight: 1.6,
                    boxSizing: "border-box",
                  }}
                />
              ) : (
                <div
                  onClick={() => fileRef.current.click()}
                  style={{
                    border: `2px dashed ${fileName ? COLORS.accent : COLORS.border}`,
                    borderRadius: 8, padding: "28px 20px", textAlign: "center",
                    cursor: "pointer", background: fileName ? COLORS.accentDim : "transparent",
                    transition: "all 0.2s",
                  }}
                >
                  <input ref={fileRef} type="file" accept=".pdf,.txt" style={{ display: "none" }} onChange={handleFile} />
                  {fileName ? (
                    <div>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>✅</div>
                      <div style={{ color: COLORS.accent, fontWeight: 600, fontSize: 14 }}>{fileName}</div>
                      <div style={{ color: COLORS.muted, fontSize: 12, marginTop: 4 }}>Click to change file</div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>📄</div>
                      <div style={{ color: COLORS.muted, fontSize: 14 }}>Click to upload your resume</div>
                      <div style={{ color: COLORS.muted, fontSize: 12, marginTop: 4 }}>PDF or TXT supported</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* JD Input */}
            <div style={{
              background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 12, padding: 20,
            }}>
              <label style={{ fontSize: 13, fontWeight: 700, color: "#7B6FFF", letterSpacing: 1 }}>
                JOB DESCRIPTION
              </label>
              <textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description from Internshala, LinkedIn, Naukri, etc..."
                rows={8}
                style={{
                  width: "100%", background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
                  borderRadius: 8, padding: 12, color: COLORS.text, fontSize: 13,
                  resize: "vertical", outline: "none", lineHeight: 1.6,
                  boxSizing: "border-box", marginTop: 12,
                }}
              />
            </div>

            {error && (
              <div style={{
                background: `${COLORS.red}15`, border: `1px solid ${COLORS.red}40`,
                borderRadius: 8, padding: "10px 14px", color: COLORS.red, fontSize: 13,
              }}>
                ⚠️ {error}
              </div>
            )}

            <button
              onClick={analyze}
              disabled={loading}
              style={{
                background: loading ? COLORS.inputBg : `linear-gradient(135deg, ${COLORS.accent}, #7B6FFF)`,
                color: loading ? COLORS.muted : "#000",
                border: "none", borderRadius: 10, padding: "14px 0",
                fontSize: 15, fontWeight: 800, cursor: loading ? "not-allowed" : "pointer",
                letterSpacing: 0.5, transition: "all 0.2s",
              }}
            >
              {loading ? "⏳ Analyzing your profile..." : "🔍 Analyze Match"}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Score */}
            <div style={{
              background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 12, padding: 28, display: "flex",
              flexDirection: "column", alignItems: "center", gap: 16,
            }}>
              <ScoreBadge score={result.score} />
              <p style={{
                color: COLORS.text, fontSize: 14, lineHeight: 1.7,
                textAlign: "center", maxWidth: 480, margin: 0,
                background: COLORS.inputBg, padding: "14px 18px",
                borderRadius: 8, borderLeft: `3px solid ${COLORS.accent}`,
              }}>
                {result.verdict}
              </p>
            </div>

            {/* Sections */}
            <div style={{
              background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 12, padding: 20,
            }}>
              <Section
                title="Skills You Already Have ✓"
                items={result.matched_skills}
                color={COLORS.green}
                icon="✅"
              />
              <Section
                title="Missing Skills (Learn These)"
                items={result.missing_skills}
                color={COLORS.red}
                icon="❌"
              />
              <Section
                title="Experience Gaps"
                items={result.missing_experience}
                color={COLORS.yellow}
                icon="⚠️"
              />
              <Section
                title="What to Add/Fix in Your Resume"
                items={result.what_to_add_to_resume}
                color="#7B6FFF"
                icon="✏️"
              />
              <Section
                title="Honest Action Plan"
                items={result.honest_advice}
                color={COLORS.accent}
                icon="🎯"
              />
            </div>

            <button
              onClick={reset}
              style={{
                background: "transparent", color: COLORS.muted,
                border: `1px solid ${COLORS.border}`, borderRadius: 10,
                padding: "12px 0", fontSize: 14, fontWeight: 600,
                cursor: "pointer", letterSpacing: 0.5,
              }}
            >
              ← Analyze Another Job
            </button>
          </div>
        )}
      </div>
    </div>
  );
}