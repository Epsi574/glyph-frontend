// Logo Glyph réutilisable avec 3 tailles

export function Logo({ size = "md", showTagline = false }) {
  const sizes = {
    sm: { font: "24px", tagline: "9px", gap: "8px" },
    md: { font: "40px", tagline: "10px", gap: "10px" },
    lg: { font: "64px", tagline: "11px", gap: "12px" },
  };
  const s = sizes[size];

  return (
    <div style={{ textAlign: "center" }}>
      <h1
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: s.font,
          fontWeight: 400,
          letterSpacing: "-1.5px",
          margin: 0,
          color: "var(--color-ink)",
          lineHeight: 1,
        }}
      >
        Glyph<span style={{ color: "var(--color-seal)" }}>.</span>
      </h1>
      {showTagline && (
        <p
          style={{
            fontSize: s.tagline,
            color: "var(--color-ink-soft)",
            letterSpacing: "6px",
            margin: `${s.gap} 0 0`,
            textTransform: "uppercase",
            fontWeight: 400,
          }}
        >
          Une collection de mots français
        </p>
      )}
    </div>
  );
}
