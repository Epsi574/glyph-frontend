// =============================================================
// Page Profil Public — accessible sans authentification
// =============================================================

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import { WordCard } from "../components/WordCard";
import "./ProfilPage.css";

export function ProfilPage() {
  const { pseudo } = useParams();

  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    api.get(`/api/profil/${pseudo}`)
      .then(setProfil)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [pseudo]);

  if (loading) {
    return (
      <div className="profil-page fade-in">
        <p className="text-soft text-center">Chargement...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profil-page fade-in">
        <div className="profil-not-found card">
          <h2>Joueur introuvable</h2>
          <p className="text-soft" style={{ marginTop: 8 }}>
            Le pseudo "{pseudo}" n'existe pas.
          </p>
        </div>
      </div>
    );
  }

  const { joueur, stats, vitrine, acquisitionsRecentes } = profil;

  return (
    <div className="profil-page fade-in">
      {/* En-tête du profil */}
      <div className="profil-header">
        <div className="profil-avatar">
          {joueur.pseudo.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="profil-pseudo">{joueur.pseudo}</h1>
          <p className="text-soft" style={{ fontSize: 13 }}>
            Membre depuis le{" "}
            {new Date(joueur.dateInscription).toLocaleDateString("fr-FR", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="profil-stats-grid">
        <div className="profil-stat-card">
          <span className="profil-stat-value">{stats.totalMots}</span>
          <span className="profil-stat-label">mots</span>
        </div>
        <div className="profil-stat-card">
          <span className="profil-stat-value profil-stat-tier1">
            {stats.parTier.tier1}
          </span>
          <span className="profil-stat-label">communs</span>
        </div>
        <div className="profil-stat-card">
          <span className="profil-stat-value profil-stat-tier2">
            {stats.parTier.tier2}
          </span>
          <span className="profil-stat-label">rares</span>
        </div>
        <div className="profil-stat-card">
          <span className="profil-stat-value profil-stat-tier3">
            {stats.parTier.tier3}
          </span>
          <span className="profil-stat-label">prisés</span>
        </div>
        <div className="profil-stat-card">
          <span className="profil-stat-value">{stats.enVente}</span>
          <span className="profil-stat-label">en vente</span>
        </div>
      </div>

      <div className="zen-divider">
        <div className="zen-divider-line"></div>
        <div className="zen-divider-dot"></div>
        <div className="zen-divider-line"></div>
      </div>

      {/* Vitrine — les 10 mots les plus prestigieux */}
      {vitrine.length > 0 && (
        <section className="profil-section">
          <div className="section-label">Vitrine</div>
          <div className="profil-vitrine-grid">
            {vitrine.map((mot) => (
              <WordCard key={mot.id} mot={mot} size="sm" />
            ))}
          </div>
        </section>
      )}

      {/* Acquisitions récentes */}
      {acquisitionsRecentes.length > 0 && (
        <section className="profil-section">
          <div className="section-label">Acquisitions récentes</div>
          <div className="profil-recents">
            {acquisitionsRecentes.map((item, i) => (
              <div key={i} className="profil-recent-item">
                <span className={`profil-recent-tier tier-dot-${item.tier}`} />
                <span className="profil-recent-mot">{item.mot}</span>
                <span className="profil-recent-date">
                  {formatDateRelative(item.obtenuLe)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function formatDateRelative(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const heures = Math.floor(diff / 3600000);
  const jours = Math.floor(diff / 86400000);

  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes}min`;
  if (heures < 24) return `il y a ${heures}h`;
  if (jours < 7) return `il y a ${jours}j`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
