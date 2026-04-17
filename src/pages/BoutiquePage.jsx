// =============================================================
// Page Boutique — acheter des packs premium
// =============================================================

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { WordCard } from "../components/WordCard";
import "./BoutiquePage.css";

const SLOT_NAMES = {
  quotidien: "Le quotidien",
  decouverte: "La découverte",
  privilege: "Le privilège",
};

export function BoutiquePage() {
  const { joueur, refreshJoueur } = useAuth();
  const navigate = useNavigate();

  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Achat en cours
  const [buying, setBuying] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get("/api/pack/boutique")
      .then((data) => setPacks(data.packs))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleBuy(type) {
    setBuying(type);
    setError(null);
    setResult(null);

    try {
      const data = await api.post(`/api/pack/acheter/${type}`);
      setResult(data);
      await refreshJoueur();
    } catch (err) {
      setError(err.message);
    } finally {
      setBuying(null);
    }
  }

  // Affichage du résultat après achat
  if (result) {
    return (
      <div className="boutique-page fade-in">
        <div className="boutique-result">
          <h1>Pack ouvert !</h1>
          <p className="text-soft" style={{ fontSize: 14, margin: "8px 0 2rem" }}>
            {result.prixPaye} pièces dépensées — solde : {result.monnaie} pièces
          </p>

          <div className="boutique-result-cards">
            {result.pack.map((carte) => (
              <div key={carte.id} className="boutique-result-card-wrapper">
                <p className="boutique-slot-label">{SLOT_NAMES[carte.slotNom]}</p>
                <WordCard mot={carte} size="md" />
              </div>
            ))}
          </div>

          <div className="zen-divider">
            <div className="zen-divider-line"></div>
            <div className="zen-divider-dot"></div>
            <div className="zen-divider-line"></div>
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn btn-primary" onClick={() => setResult(null)}>
              Acheter un autre pack
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/inventaire")}>
              Voir mon inventaire
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/")}>
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="boutique-page fade-in">
      <h1>Boutique de packs</h1>
      <p className="text-soft" style={{ fontSize: 14, margin: "8px 0 2rem" }}>
        Dépense tes pièces pour obtenir des mots avec de meilleures probabilités.
      </p>

      {error && <div className="boutique-error">{error}</div>}

      {loading ? (
        <p className="text-soft text-center">Chargement...</p>
      ) : (
        <div className="boutique-grid">
          {packs.map((pack) => (
            <PackShopCard
              key={pack.type}
              pack={pack}
              monnaie={joueur?.monnaie || 0}
              buying={buying === pack.type}
              onBuy={() => handleBuy(pack.type)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PackShopCard({ pack, monnaie, buying, onBuy }) {
  const canAfford = monnaie >= pack.prix;
  const isPremium = pack.type === "premium";

  return (
    <div className={`boutique-card card ${isPremium ? "boutique-card-premium" : ""}`}>
      {isPremium && <div className="boutique-card-premium-bar" />}

      <div className="boutique-card-header">
        <h2 className="boutique-card-name">{pack.nom}</h2>
        <p className="text-soft" style={{ fontSize: 13, marginTop: 4 }}>
          {pack.description}
        </p>
      </div>

      <div className="boutique-card-rates">
        <div className="section-label" style={{ marginTop: 0 }}>Chances par emplacement</div>
        {pack.slots.map((slot) => (
          <div key={slot.slot} className="boutique-slot-row">
            <span className="boutique-slot-name">
              Carte {slot.slot}
            </span>
            <div className="boutique-slot-bars">
              <span
                className="boutique-bar boutique-bar-t2"
                style={{ width: `${slot.chanceTier2}%` }}
                title={`${slot.chanceTier2}% rare+prisé`}
              />
              <span
                className="boutique-bar boutique-bar-t3"
                style={{ width: `${slot.chanceTier3}%` }}
                title={`${slot.chanceTier3}% prisé`}
              />
            </div>
            <span className="boutique-slot-pct">
              {slot.chanceTier3}% prisé
            </span>
          </div>
        ))}
      </div>

      <div className="boutique-card-footer">
        <div className="boutique-card-price">
          <span className="boutique-price-value">{pack.prix}</span>
          <span className="boutique-price-label">pièces</span>
        </div>
        <button
          className={`btn ${isPremium ? "btn-primary" : "btn-secondary"} boutique-buy-btn`}
          disabled={buying || !canAfford}
          onClick={onBuy}
        >
          {buying
            ? "Ouverture..."
            : !canAfford
            ? `Il manque ${pack.prix - monnaie}`
            : "Acheter"}
        </button>
      </div>
    </div>
  );
}
