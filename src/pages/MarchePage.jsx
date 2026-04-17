// =============================================================
// Page Marché — parcourir et gérer ses ventes
// =============================================================

import { useState, useEffect, useCallback } from "react";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { WordCard } from "../components/WordCard";
import "./MarchePage.css";

const TABS = [
  { id: "parcourir", label: "Parcourir" },
  { id: "mes-ventes", label: "Mes ventes" },
];

export function MarchePage() {
  const [tab, setTab] = useState("parcourir");

  return (
    <div className="marche-page fade-in">
      <h1>Marché</h1>

      <div className="marche-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`marche-tab ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "parcourir" && <ParcourirTab />}
      {tab === "mes-ventes" && <MesVentesTab />}
    </div>
  );
}

// =============================================================
// Onglet Parcourir
// =============================================================

function ParcourirTab() {
  const { joueur, refreshJoueur } = useAuth();

  const [ventes, setVentes] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [achatEnCours, setAchatEnCours] = useState(null);
  const [achatMessage, setAchatMessage] = useState(null);

  const [tier, setTier] = useState("");
  const [tri, setTri] = useState("recent");
  const [recherche, setRecherche] = useState("");
  const [rechercheInput, setRechercheInput] = useState("");
  const [page, setPage] = useState(1);

  const charger = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tier) params.set("tier", tier);
      params.set("tri", tri);
      if (recherche) params.set("recherche", recherche);
      params.set("page", page);
      params.set("limite", 18);

      const data = await api.get(`/api/marche?${params}`);
      setVentes(data.ventes);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tier, tri, recherche, page]);

  useEffect(() => { charger(); }, [charger]);

  useEffect(() => {
    const timer = setTimeout(() => { setRecherche(rechercheInput); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [rechercheInput]);

  async function handleAcheter(venteId, prix) {
    if (joueur.monnaie < prix) {
      setAchatMessage({ type: "error", text: "Monnaie insuffisante" });
      return;
    }
    setAchatEnCours(venteId);
    setAchatMessage(null);
    try {
      const result = await api.post(`/api/marche/acheter/${venteId}`);
      setAchatMessage({ type: "success", text: `"${result.mot.mot}" ajouté à ta collection !` });
      await refreshJoueur();
      await charger();
    } catch (err) {
      setAchatMessage({ type: "error", text: err.message });
    } finally {
      setAchatEnCours(null);
    }
  }

  return (
    <div>
      <div className="marche-filters">
        <input type="text" className="input" placeholder="Rechercher..." value={rechercheInput} onChange={(e) => setRechercheInput(e.target.value)} style={{ maxWidth: 220 }} />
        <select className="input marche-select" value={tier} onChange={(e) => { setTier(e.target.value); setPage(1); }}>
          <option value="">Tous les tiers</option>
          <option value="1">Commun</option>
          <option value="2">Rare</option>
          <option value="3">Prisé</option>
        </select>
        <select className="input marche-select" value={tri} onChange={(e) => { setTri(e.target.value); setPage(1); }}>
          <option value="recent">Plus récents</option>
          <option value="prix_asc">Prix croissant</option>
          <option value="prix_desc">Prix décroissant</option>
          <option value="frequence">Fréquence</option>
        </select>
      </div>

      {achatMessage && <div className={`marche-message marche-message-${achatMessage.type}`}>{achatMessage.text}</div>}
      {error && <div className="marche-message marche-message-error">{error}</div>}

      {loading ? (
        <p className="text-soft text-center mt-2">Chargement...</p>
      ) : ventes.length === 0 ? (
        <div className="marche-empty card"><h3>Aucune annonce</h3><p className="text-soft" style={{ marginTop: 8 }}>Le marché est vide pour l'instant.</p></div>
      ) : (
        <>
          <div className="marche-grid">
            {ventes.map((vente) => (
              <WordCard key={vente.id} mot={vente.mot} size="sm">
                <div className="marche-card-footer">
                  <div className="marche-card-price">
                    <span className="marche-price-value">{vente.prix}</span>
                    <span className="marche-price-label">pièces</span>
                  </div>
                  <div className="marche-card-seller">par {vente.vendeur.pseudo}</div>
                  {vente.vendeur.id !== joueur?.id && (
                    <button className="btn btn-primary marche-buy-btn" disabled={achatEnCours === vente.id} onClick={() => handleAcheter(vente.id, vente.prix)}>
                      {achatEnCours === vente.id ? "..." : "Acheter"}
                    </button>
                  )}
                </div>
              </WordCard>
            ))}
          </div>
          {pagination && pagination.totalPages > 1 && (
            <div className="marche-pagination">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
              <span className="marche-page-info">{page} / {pagination.totalPages}</span>
              <button className="btn btn-secondary" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Suivant</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// =============================================================
// Onglet Mes ventes
// =============================================================

function MesVentesTab() {
  const [ventes, setVentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  async function charger() {
    setLoading(true);
    try {
      const data = await api.get("/api/marche/mes-ventes");
      setVentes(data.ventes);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { charger(); }, []);

  async function handleAnnuler(venteId) {
    try {
      await api.delete(`/api/marche/annuler/${venteId}`);
      setMessage({ type: "success", text: "Annonce annulée, mot remis en inventaire" });
      await charger();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  if (loading) return <p className="text-soft text-center mt-2">Chargement...</p>;

  return (
    <div>
      {message && <div className={`marche-message marche-message-${message.type}`}>{message.text}</div>}
      {ventes.length === 0 ? (
        <div className="marche-empty card"><h3>Aucune vente en cours</h3><p className="text-soft" style={{ marginTop: 8 }}>Utilise le bouton + dans la barre de navigation pour vendre un mot.</p></div>
      ) : (
        <div className="marche-grid">
          {ventes.map((vente) => (
            <WordCard key={vente.id} mot={vente.mot} size="sm">
              <div className="marche-card-footer">
                <div className="marche-card-price">
                  <span className="marche-price-value">{vente.prix}</span>
                  <span className="marche-price-label">pièces</span>
                </div>
                <button className="btn btn-secondary" style={{ fontSize: 12, padding: "6px 12px" }} onClick={() => handleAnnuler(vente.id)}>Annuler</button>
              </div>
            </WordCard>
          ))}
        </div>
      )}
    </div>
  );
}
