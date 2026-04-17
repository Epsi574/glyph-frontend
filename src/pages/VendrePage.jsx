// =============================================================
// Page Vendre — accès rapide via le bouton + dans la navbar
// =============================================================

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { WordCard } from "../components/WordCard";
import "./VendrePage.css";

export function VendrePage() {
  const { refreshJoueur } = useAuth();
  const navigate = useNavigate();

  const [mots, setMots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMot, setSelectedMot] = useState(null);
  const [prix, setPrix] = useState("");
  const [selling, setSelling] = useState(false);
  const [message, setMessage] = useState(null);
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    api.get("/api/inventaire?limite=200&tri=frequence")
      .then((data) => setMots(data.mots))
      .catch((err) => setMessage({ type: "error", text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  const motsFiltres = recherche
    ? mots.filter((m) => m.mot.toLowerCase().includes(recherche.toLowerCase()))
    : mots;

  async function handleVendre() {
    if (!selectedMot || !prix) return;
    const prixInt = parseInt(prix);
    if (isNaN(prixInt) || prixInt < 1) {
      setMessage({ type: "error", text: "Le prix doit être supérieur à 0" });
      return;
    }

    setSelling(true);
    setMessage(null);

    try {
      await api.post("/api/marche/vendre", { motId: selectedMot.id, prix: prixInt });
      setMessage({ type: "success", text: `"${selectedMot.mot}" mis en vente pour ${prixInt} pièces !` });
      setSelectedMot(null);
      setPrix("");
      await refreshJoueur();
      const data = await api.get("/api/inventaire?limite=200&tri=frequence");
      setMots(data.mots);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSelling(false);
    }
  }

  return (
    <div className="vendre-page fade-in">
      <h1>Vendre un mot</h1>
      <p className="text-soft" style={{ fontSize: 14, margin: "8px 0 2rem" }}>
        Le mot quittera ton inventaire et sera visible sur le marché.
      </p>

      {message && (
        <div className={`vendre-message vendre-message-${message.type}`}>
          {message.text}
          {message.type === "success" && (
            <button
              className="btn btn-secondary"
              style={{ marginLeft: 12, padding: "4px 12px", fontSize: 12 }}
              onClick={() => navigate("/marche")}
            >
              Voir sur le marché
            </button>
          )}
        </div>
      )}

      {/* Formulaire de vente quand un mot est sélectionné */}
      {selectedMot && (
        <div className="vendre-form card">
          <div className="vendre-form-inner">
            <div className="vendre-preview">
              <WordCard mot={selectedMot} size="sm" />
            </div>
            <div className="vendre-controls">
              <h3>Fixer le prix</h3>
              <div className="form-group" style={{ marginTop: 12 }}>
                <label className="label" htmlFor="prix">Prix (pièces)</label>
                <input
                  id="prix"
                  type="number"
                  className="input"
                  min="1"
                  max="1000000"
                  value={prix}
                  onChange={(e) => setPrix(e.target.value)}
                  placeholder="50"
                  autoFocus
                />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-primary"
                  disabled={selling || !prix}
                  onClick={handleVendre}
                >
                  {selling ? "..." : "Mettre en vente"}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => { setSelectedMot(null); setPrix(""); }}
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recherche dans l'inventaire */}
      <input
        type="text"
        className="input"
        placeholder="Filtrer tes mots..."
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        style={{ maxWidth: 300, marginBottom: "1.5rem" }}
      />

      {loading ? (
        <p className="text-soft">Chargement...</p>
      ) : motsFiltres.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
          <h3>{mots.length === 0 ? "Inventaire vide" : "Aucun mot trouvé"}</h3>
        </div>
      ) : (
        <div className="vendre-grid">
          {motsFiltres.map((mot) => (
            <WordCard
              key={mot.id}
              mot={mot}
              size="sm"
              onClick={() => { setSelectedMot(mot); setPrix(""); setMessage(null); }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
