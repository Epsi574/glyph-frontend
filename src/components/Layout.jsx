// Layout principal : navbar avec onglet actif + bouton vendre à côté du marché

import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Logo } from "./Logo";
import "./Layout.css";

export function Layout() {
  const { joueur, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <Navbar joueur={joueur} onLogout={handleLogout} />
      <main className="container" style={{ paddingTop: "2rem", paddingBottom: "4rem" }}>
        <Outlet />
      </main>
    </div>
  );
}

function Navbar({ joueur, onLogout }) {
  const location = useLocation();

  const links = [
    { to: "/", label: "Accueil" },
    { to: "/pack", label: "Pack du jour" },
    { to: "/inventaire", label: "Inventaire" },
    { to: "/recherche", label: "Recherche" },
  ];

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-logo-link">
            <Logo size="sm" />
          </Link>

          <div className="navbar-links">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`navbar-link ${
                  location.pathname === link.to ? "active" : ""
                }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Marché + bouton vendre */}
            <div className="navbar-marche-group">
              <Link
                to="/marche"
                className={`navbar-link ${
                  location.pathname === "/marche" ? "active" : ""
                }`}
              >
                Marché
              </Link>
              <Link to="/vendre" className="navbar-sell-btn" title="Vendre un mot">
                +
              </Link>
            </div>
          </div>
        </div>

        <div className="navbar-right">
          <Link to="/boutique" className={`navbar-link ${location.pathname === "/boutique" ? "active" : ""}`}>
            Boutique
          </Link>
          <span className="badge badge-matcha">
            {joueur?.monnaie ?? 0} pièces
          </span>
          <span className="navbar-pseudo">{joueur?.pseudo}</span>
          <button onClick={onLogout} className="navbar-logout-btn">
            Déconnexion
          </button>
        </div>
      </div>
    </nav>
  );
}
