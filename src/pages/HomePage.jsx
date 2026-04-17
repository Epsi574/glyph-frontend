import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";

export function HomePage() {
  const { joueur } = useAuth();
  const [packStatus, setPackStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/pack/status")
      .then(setPackStatus)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fade-in">
      <section style={{ marginBottom: "3rem" }}>
        <p className="text-soft" style={{ fontSize: 13, marginBottom: 8 }}>
          Bonjour,
        </p>
        <h1 style={{ fontSize: 36, marginBottom: 4 }}>{joueur?.pseudo}</h1>
        <p className="text-soft" style={{ fontSize: 14 }}>
          Bienvenue dans ta collection
        </p>
      </section>

      <div className="section-label">Ton activité</div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "12px",
          marginBottom: "3rem",
        }}
      >
        <StatCard label="Collection" value="—" accent="matcha" />
        <StatCard label="Mots prisés" value="—" accent="seal" />
        <StatCard label="Pièces" value={joueur?.monnaie ?? 0} accent="matcha" />
      </div>

      <div className="section-label">Pack du jour</div>

      <div className="card" style={{ padding: "2rem" }}>
        {loading ? (
          <p className="text-soft">Chargement...</p>
        ) : packStatus?.disponible ? (
          <div>
            <h3 style={{ marginBottom: "0.5rem" }}>
              Ton pack du jour t'attend
            </h3>
            <p className="text-soft" style={{ fontSize: 14, marginBottom: "1.5rem" }}>
              Trois mots t'ont été préparés. La tension monte à chaque carte retournée.
            </p>
            <Link to="/pack" className="btn btn-primary btn-large">
              Ouvrir le pack
            </Link>
          </div>
        ) : (
          <div>
            <h3 style={{ marginBottom: "0.5rem" }}>Pack déjà ouvert aujourd'hui</h3>
            <p className="text-soft" style={{ fontSize: 14 }}>
              Prochain pack dans {packStatus?.prochainPack}
            </p>
          </div>
        )}
      </div>

      <div className="zen-divider">
        <div className="zen-divider-line"></div>
        <div className="zen-divider-dot"></div>
        <div className="zen-divider-line"></div>
      </div>

      <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
        <Link to="/inventaire" className="btn btn-secondary">
          Voir mon inventaire
        </Link>
        <Link to="/marche" className="btn btn-secondary">
          Parcourir le marché
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="card" style={{ padding: "1.25rem 1.5rem" }}>
      <p
        style={{
          fontSize: 10,
          color: "var(--color-ink-soft)",
          textTransform: "uppercase",
          letterSpacing: "1.5px",
          margin: "0 0 8px",
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: 30,
          fontWeight: 500,
          color: "var(--color-ink)",
          margin: 0,
          fontFamily: "var(--font-serif)",
          lineHeight: 1,
        }}
      >
        {value}
      </p>
      <span
        style={{
          display: "inline-block",
          width: 20,
          height: 2,
          background: accent === "seal" ? "var(--color-seal)" : "var(--color-matcha)",
          marginTop: 10,
        }}
      />
    </div>
  );
}
