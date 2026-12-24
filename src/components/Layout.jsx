import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { DEMO, EN_LIGNE } from "../lib/mode";
import { Logo } from "./Logo";
import { pieces } from "./WordCard";

const icone = (trace) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{trace}</svg>
);

const LIENS = [
  ["/pack", "Pack", icone(<><rect x="4" y="6" width="11" height="15" rx="2" /><path d="M9 3h9a2 2 0 0 1 2 2v12" /></>)],
  ["/duel", "Duel", icone(<><path d="M4 20 18 6M14 4h6v6M20 20 6 6M10 4H4v6" /></>)],
  ["/inventaire", "Collection", icone(<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>)],
  ["/marche", "Marché", icone(<><path d="M4 9h16l-1.5 11h-13zM8 9V7a4 4 0 0 1 8 0v2" /></>)],
  ["/recherche", "Chercher", icone(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>)],
];

export function Layout() {
  const { joueur, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [annonces, setAnnonces] = useState([]);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      {DEMO && <BarreDemo annoncer={(textes) => setAnnonces((a) => [...a, ...textes.map((texte) => ({ texte, cle: Math.random() }))].slice(-3))} />}
      <header className="barre">
        <div className="barre-dedans">
          <Link to="/" className="logo" aria-label="Glyph, accueil"><Logo /></Link>
          <nav className="liens" aria-label="Le jeu">
            {LIENS.map(([vers, nom, dessin]) => (
              <NavLink key={vers} to={vers} className="lien">{dessin}{nom}</NavLink>
            ))}
          </nav>
          <Link to="/boutique" className="bourse" title="Aller à la boutique"><i />{pieces(joueur.monnaie)}</Link>
          {!DEMO && <button className="bouton bouton-clair bouton-petit" onClick={async () => { await logout(); navigate("/login"); }}>Quitter</button>}
        </div>
      </header>
      <Outlet />
      <div className="annonces" role="status">
        {annonces.map(({ cle, texte }) => (
          <p key={cle} className="annonce" onAnimationEnd={() => setTimeout(() => setAnnonces((a) => a.filter((x) => x.cle !== cle)), 6000)}>{texte}</p>
        ))}
      </div>
    </>
  );
}

function BarreDemo({ annoncer }) {
  const { refreshJoueur } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const minuteur = setInterval(async () => {
      const { nouvelles } = await api.get("/api/demo/nouvelles");
      if (nouvelles.length === 0) return;
      annoncer(nouvelles);
      refreshJoueur();
    }, 5000);
    return () => clearInterval(minuteur);
  });

  async function agir(action, message) {
    await api.post(`/api/demo/${action}`);
    await refreshJoueur();
    navigate("/", { state: { cle: Date.now() } });
    annoncer([message]);
  }

  return (
    <div className={EN_LIGNE ? "demo demo-enligne" : "demo"}>
      <div className="demo-dedans">
        <p>Démo<span> sans compte. Les autres joueurs sont simulés, ta partie reste dans ce navigateur.</span></p>
        <button onClick={() => agir("lendemain", "Un jour a passé. Un nouveau pack t'attend.")}>Passer au lendemain</button>
        <button onClick={() => agir("recommencer", "Nouvelle partie.")}>Recommencer</button>
        {EN_LIGNE && <a href="/register">Jouer en ligne</a>}
      </div>
    </div>
  );
}
