// =============================================================
// Page Pack — ouverture du pack quotidien
// =============================================================
// Flow :
//   1. Bouton "Ouvrir le pack" (ou message "déjà ouvert")
//   2. Clic → appel API → les 3 cartes apparaissent FACE CACHÉE
//   3. Le joueur clique sur chaque carte pour la retourner (gauche → droite)
//   4. Animation flip 3D avec suspense croissant
//   5. Résumé final avec total des mots obtenus
// =============================================================

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { WordCard } from "../components/WordCard";
import "./PackPage.css";

const SLOT_NAMES = {
  quotidien: "Le quotidien",
  decouverte: "La découverte",
  privilege: "Le privilège",
};

export function PackPage() {
  const { joueur, refreshJoueur } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);

  // Pack data
  const [pack, setPack] = useState(null);           // les 3 cartes reçues de l'API
  const [revealedCards, setRevealedCards] = useState([false, false, false]);
  const [currentCard, setCurrentCard] = useState(0); // prochaine carte à révéler
  const [allRevealed, setAllRevealed] = useState(false);
  const [suspenseActive, setSuspenseActive] = useState(false);

  const [error, setError] = useState(null);
  const [monnaieGagnee, setMonnaieGagnee] = useState(0);

  // Charger le statut au montage
  useEffect(() => {
    checkStatus();
  }, []);

  async function checkStatus() {
    try {
      const data = await api.get("/api/pack/status");
      setStatus(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Ouvrir le pack
  async function handleOpen() {
    setOpening(true);
    setError(null);

    try {
      const data = await api.post("/api/pack/ouvrir");
      setPack(data.pack);
      setMonnaieGagnee(data.bonusMonnaie);
      setRevealedCards([false, false, false]);
      setCurrentCard(0);
      setAllRevealed(false);
      setSuspenseActive(false);

      // Rafraîchir le joueur (monnaie mise à jour)
      await refreshJoueur();
    } catch (err) {
      setError(err.message);
    } finally {
      setOpening(false);
    }
  }

  // Révéler une carte
  function revealCard(index) {
    // On ne peut révéler que la carte courante (de gauche à droite)
    if (index !== currentCard) return;
    if (revealedCards[index]) return;
    if (suspenseActive) return;

    // Slot 3 (index 2) : suspense plus long si tier élevé
    if (index === 2 && pack[2]?.tier >= 2) {
      setSuspenseActive(true);

      // Durée du suspense selon le tier
      const suspenseDuration = pack[2].tier === 3 ? 1800 : 900;

      setTimeout(() => {
        doReveal(index);
        setSuspenseActive(false);
      }, suspenseDuration);
    } else {
      doReveal(index);
    }
  }

  function doReveal(index) {
    const newRevealed = [...revealedCards];
    newRevealed[index] = true;
    setRevealedCards(newRevealed);
    setCurrentCard(index + 1);

    // Toutes les cartes sont révélées ?
    if (newRevealed.every(Boolean)) {
      setTimeout(() => setAllRevealed(true), 600);
    }
  }

  // ── RENDU ──

  if (loading) {
    return (
      <div className="pack-page fade-in">
        <p className="text-soft">Chargement...</p>
      </div>
    );
  }

  // Le pack n'a pas encore été ouvert → bouton d'ouverture
  if (!pack) {
    return (
      <div className="pack-page fade-in">
        <div className="pack-header">
          <h1>Pack du jour</h1>
          <p className="text-soft" style={{ fontSize: 14, marginTop: 8 }}>
            Trois mots t'attendent. Retourne-les un par un.
          </p>
        </div>

        <div className="pack-cta">
          {error && (
            <div className="pack-error">{error}</div>
          )}

          {status?.disponible ? (
            <button
              className="btn btn-primary btn-large pack-open-btn"
              onClick={handleOpen}
              disabled={opening}
            >
              {opening ? "Ouverture..." : "Ouvrir le pack"}
            </button>
          ) : (
            <div className="pack-wait card">
              <h3>Pack déjà ouvert aujourd'hui</h3>
              <p className="text-soft" style={{ marginTop: 8 }}>
                Prochain pack dans <strong>{status?.prochainPack}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Le pack est ouvert → afficher les cartes
  return (
    <div className="pack-page fade-in">
      <div className="pack-header">
        <h1>Ton pack du jour</h1>
        <p className="text-soft" style={{ fontSize: 14, marginTop: 8 }}>
          {allRevealed
            ? "Tes mots ont rejoint ta collection !"
            : `Clique sur la carte ${currentCard + 1} pour la retourner`}
        </p>
      </div>

      {/* Les 3 cartes */}
      <div className="pack-cards-grid">
        {pack.map((carte, index) => (
          <PackCard
            key={carte.id}
            carte={carte}
            index={index}
            revealed={revealedCards[index]}
            isNext={index === currentCard && !revealedCards[index]}
            suspenseActive={suspenseActive && index === 2}
            onReveal={() => revealCard(index)}
          />
        ))}
      </div>

      {/* Résumé après toutes les cartes révélées */}
      {allRevealed && (
        <div className="pack-summary fade-in">
          <div className="zen-divider">
            <div className="zen-divider-line"></div>
            <div className="zen-divider-dot"></div>
            <div className="zen-divider-line"></div>
          </div>

          <div className="pack-summary-content">
            <div className="pack-summary-stats">
              <div className="pack-summary-stat">
                <span className="pack-summary-label">Mots obtenus</span>
                <span className="pack-summary-value">{pack.length}</span>
              </div>
              <div className="pack-summary-stat">
                <span className="pack-summary-label">Pièces gagnées</span>
                <span className="pack-summary-value pack-summary-green">
                  +{monnaieGagnee}
                </span>
              </div>
              <div className="pack-summary-stat">
                <span className="pack-summary-label">Solde total</span>
                <span className="pack-summary-value">
                  {joueur?.monnaie}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: "1.5rem", flexWrap: "wrap" }}>
              <button className="btn btn-primary" onClick={() => navigate("/")}>
                Retour à l'accueil
              </button>
              <button className="btn btn-secondary" onClick={() => navigate("/inventaire")}>
                Voir mon inventaire
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================
// Composant PackCard — carte individuelle avec flip 3D
// =============================================================

function PackCard({ carte, index, revealed, isNext, suspenseActive, onReveal }) {
  const slotLabel = SLOT_NAMES[carte.slotNom] || `Carte ${index + 1}`;

  return (
    <div className="pack-card-wrapper">
      {/* Label du slot au-dessus */}
      <p className="pack-card-slot-label">{slotLabel}</p>

      {/* Conteneur du flip */}
      <div
        className={`pack-card-flip ${revealed ? "flipped" : ""} ${
          isNext ? "is-next" : ""
        } ${suspenseActive ? "suspense" : ""}`}
        onClick={isNext && !suspenseActive ? onReveal : undefined}
      >
        {/* Face cachée (dos) */}
        <div className="pack-card-face pack-card-back">
          <div className="pack-card-back-inner">
            <div className="pack-card-back-pattern">
              <span className="pack-card-back-logo">G</span>
            </div>
            {isNext && !suspenseActive && (
              <p className="pack-card-back-hint">Cliquer pour révéler</p>
            )}
            {suspenseActive && (
              <div className="pack-card-suspense-dots">
                <span className="suspense-dot"></span>
                <span className="suspense-dot"></span>
                <span className="suspense-dot"></span>
              </div>
            )}
          </div>
        </div>

        {/* Face visible (le mot) */}
        <div className="pack-card-face pack-card-front">
          <WordCard mot={carte} size="lg" />
        </div>
      </div>
    </div>
  );
}
