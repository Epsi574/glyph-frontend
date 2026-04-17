// =============================================================
// Page Recherche — chercher un mot et voir son propriétaire
// =============================================================

import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import "./RecherchePage.css";

const TIER_LABELS = { 1: "commun", 2: "rare", 3: "prisé" };

export function RecherchePage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSearch(e) {
    e.preventDefault();
    if (query.trim().length < 2) return;

    setLoading(true);
    setError(null);

    try {
      const data = await api.get(`/api/mots/recherche?q=${encodeURIComponent(query.trim())}`);
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="recherche-page fade-in">
      <h1>Recherche de mots</h1>
      <p className="text-soft" style={{ fontSize: 14, marginTop: 8, marginBottom: "2rem" }}>
        Trouve n'importe quel mot du jeu et découvre qui le possède.
      </p>

      <form onSubmit={handleSearch} className="recherche-form">
        <input
          type="text"
          className="input recherche-input"
          placeholder="Tape un mot..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || query.trim().length < 2}
        >
          {loading ? "..." : "Chercher"}
        </button>
      </form>

      {error && <div className="recherche-error">{error}</div>}

      {results && (
        <div className="recherche-results fade-in">
          {/* Résultat exact */}
          {results.exact ? (
            <MotResult mot={results.exact} exact />
          ) : query.trim() && (
            <div className="recherche-no-exact">
              Le mot exact "{query.trim()}" n'existe pas dans le jeu.
            </div>
          )}

          {/* Mots similaires */}
          {results.similaires.length > 0 && (
            <div className="recherche-similaires">
              <div className="section-label">Mots similaires</div>
              {results.similaires.map((mot) => (
                <MotResult key={mot.id} mot={mot} />
              ))}
            </div>
          )}

          {!results.exact && results.similaires.length === 0 && (
            <div className="recherche-empty card">
              <h3>Aucun résultat</h3>
              <p className="text-soft" style={{ marginTop: 8 }}>
                Ce mot n'existe pas dans la collection Glyph.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MotResult({ mot, exact }) {
  return (
    <div className={`mot-result card ${exact ? "mot-result-exact" : ""}`}>
      <div className="mot-result-header">
        <div className="mot-result-word-group">
          <h3 className="mot-result-word">{mot.mot}</h3>
          <span className={`mot-result-tier tier-badge-${mot.tier}`}>
            {TIER_LABELS[mot.tier]}
          </span>
        </div>
        <div className="mot-result-meta">
          <span>{mot.categorie}</span>
          <span>{mot.longueur} lettres</span>
          <span>freq. {Number(mot.frequence).toFixed(1)}/M</span>
        </div>
      </div>

      <div className="mot-result-status">
        {mot.statut === "libre" && (
          <div className="mot-status-badge mot-status-libre">
            <span className="mot-status-dot libre" />
            Libre — pas encore possédé
          </div>
        )}

        {mot.statut === "possédé" && (
          <div className="mot-status-badge mot-status-possede">
            <span className="mot-status-dot possede" />
            <span>
              Possédé par{" "}
              <Link to={`/profil/${mot.proprietaire}`} className="mot-owner-link">
                {mot.proprietaire}
              </Link>
              {mot.depuisLe && (
                <span className="mot-since">
                  {" "}depuis le {new Date(mot.depuisLe).toLocaleDateString("fr-FR", {
                    day: "numeric", month: "long", year: "numeric"
                  })}
                </span>
              )}
            </span>
          </div>
        )}

        {mot.statut === "en vente" && (
          <div className="mot-status-badge mot-status-vente">
            <span className="mot-status-dot vente" />
            <span>
              En vente par{" "}
              <Link to={`/profil/${mot.proprietaire}`} className="mot-owner-link">
                {mot.proprietaire}
              </Link>
              {" "}pour <strong>{mot.enVente?.prix} pièces</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
