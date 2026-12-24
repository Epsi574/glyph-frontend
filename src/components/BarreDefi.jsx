import { Link } from "react-router-dom";
import { EN_LIGNE } from "../lib/mode";
import { Logo } from "./Logo";

// L'en-tête des pages ouvertes sans compte : le défi du jour et le classement entre amis.
export function BarreDefi() {
  return (
    <header className="barre">
      <div className="barre-dedans barre-defi">
        <Link to="/" className="logo" aria-label="Glyph, accueil"><Logo /></Link>
        <nav className="rangee" aria-label="Le défi">
          <Link to="/defi">Défi du jour</Link>
          {EN_LIGNE && <Link to="/amis">Entre amis</Link>}
        </nav>
      </div>
    </header>
  );
}
