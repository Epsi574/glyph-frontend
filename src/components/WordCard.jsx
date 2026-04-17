// =============================================================
// Composant WordCard — carte-mot réutilisable
// =============================================================
// Utilisé dans : pack, inventaire, marché, profil
// Props :
//   mot       : { mot, tier, categorie, frequence, longueur, collection }
//   size      : "sm" | "md" | "lg" (défaut "md")
//   onClick   : callback optionnel
//   children  : contenu additionnel en bas de carte (bouton vente, prix...)
// =============================================================

import "./WordCard.css";

const TIER_LABELS = {
  1: "commun",
  2: "rare",
  3: "prisé",
};

export function WordCard({ mot, size = "md", onClick, children }) {
  if (!mot) return null;

  const tierClass = `tier-${mot.tier}`;
  const sizeClass = `card-${size}`;

  return (
    <div
      className={`word-card ${tierClass} ${sizeClass}`}
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : undefined}
    >
      {/* Trait coloré en haut */}
      <div className={`word-card-bar ${tierClass}`} />

      {/* Sceau pour les tier 3 */}
      {mot.tier === 3 && <div className="word-card-seal">印</div>}

      {/* Contenu */}
      <div className="word-card-content">
        <span className={`word-card-pill ${tierClass}`}>
          {TIER_LABELS[mot.tier] || "commun"}
        </span>

        {mot.categorie && (
          <p className="word-card-category">
            {mot.categorie}
          </p>
        )}

        <h3 className="word-card-text">{mot.mot}</h3>

        <div className="word-card-meta">
          <span>
            freq. <strong>{Number(mot.frequence || 0).toFixed(1)}</strong>/M
          </span>
          <span>
            <strong>{mot.longueur || mot.mot?.length}</strong> lettres
          </span>
        </div>

        {children && <div className="word-card-extra">{children}</div>}
      </div>
    </div>
  );
}
