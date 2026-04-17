// =============================================================
// Page Inventaire — collection du joueur connecté
// =============================================================

import { useState, useEffect, useCallback } from "react";
import { api } from "../lib/api";
import { WordCard } from "../components/WordCard";
import "./InventairePage.css";

const TRI_OPTIONS = [
  { value: "recent", label: "Plus récents" },
  { value: "alphabetique", label: "Alphabétique" },
  { value: "frequence", label: "Fréquence" },
  { value: "tier", label: "Tier" },
];

export function InventairePage() {
  const [mots, setMots] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtres
  const [tier, setTier] = useState(null);
  const [tri, setTri] = useState("recent");
  const [recherche, setRecherche] = useState("");
  const [rechercheInput, setRechercheInput] = useState("");
  const [page, setPage] = useState(1);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (tier) params.set("tier", tier);
      params.set("tri", tri);
      if (recherche) params.set("recherche", recherche);
      params.set("page", page);
      params.set("limite", 24);

      const data = await api.get(`/api/inventaire?${params}`);
      setMots(data.mots);
      setStats(data.stats);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tier, tri, recherche, page]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Recherche avec délai
  useEffect(() => {
    const timer = setTimeout(() => {
      setRecherche(rechercheInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [rechercheInput]);

  function handleTierFilter(t) {
    setTier(tier === t ? null : t);
    setPage(1);
  }

  function handleTriChange(t) {
    setTri(t);
    setPage(1);
  }

  return (
    <div className="inventaire-page fade-in">
      <div className="inventaire-header">
        <h1>Ma collection</h1>

        {stats && (
          <div className="inventaire-stats">
            <StatPill
              label="Total"
              value={stats.totalInventaire}
            />
            <StatPill
              label="Commun"
              value={stats.parTier.tier1}
              color="matcha"
              active={tier === 1}
              onClick={() => handleTierFilter(1)}
            />
            <StatPill
              label="Rare"
              value={stats.parTier.tier2}
              color="seal"
              active={tier === 2}
              onClick={() => handleTierFilter(2)}
            />
            <StatPill
              label="Prisé"
              value={stats.parTier.tier3}
              color="ink"
              active={tier === 3}
              onClick={() => handleTierFilter(3)}
            />
          </div>
        )}
      </div>

      {/* Barre de filtres */}
      <div className="inventaire-filters">
        <input
          type="text"
          className="input inventaire-search"
          placeholder="Rechercher un mot..."
          value={rechercheInput}
          onChange={(e) => setRechercheInput(e.target.value)}
        />
        <div className="inventaire-tri">
          {TRI_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`inventaire-tri-btn ${tri === opt.value ? "active" : ""}`}
              onClick={() => handleTriChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenu */}
      {error && <div className="inventaire-error">{error}</div>}

      {loading ? (
        <p className="text-soft text-center mt-2">Chargement...</p>
      ) : mots.length === 0 ? (
        <div className="inventaire-empty card">
          <h3>Aucun mot trouvé</h3>
          <p className="text-soft" style={{ marginTop: 8 }}>
            {recherche || tier
              ? "Essaie de modifier tes filtres."
              : "Ouvre ton pack du jour pour commencer ta collection !"}
          </p>
        </div>
      ) : (
        <>
          <div className="inventaire-grid">
            {mots.map((mot) => (
              <WordCard key={mot.id} mot={mot} size="md" />
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="inventaire-pagination">
              <button
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Précédent
              </button>
              <span className="inventaire-page-info">
                {page} / {pagination.totalPages}
              </span>
              <button
                className="btn btn-secondary"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatPill({ label, value, color, active, onClick }) {
  return (
    <button
      className={`stat-pill ${color ? `stat-pill-${color}` : ""} ${active ? "active" : ""}`}
      onClick={onClick}
      type="button"
    >
      <span className="stat-pill-value">{value}</span>
      <span className="stat-pill-label">{label}</span>
    </button>
  );
}
