import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Logo } from "../components/Logo";
import { revenirALaDemo } from "../lib/mode";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(e) {
    e.preventDefault();
    const champs = new FormData(e.currentTarget);
    setEnvoi(true);
    const resultat = await login(champs.get("email"), champs.get("password"));
    setEnvoi(false);
    if (resultat.success) navigate("/");
    else setErreur(resultat.error);
  }

  return (
    <main className="connexion fondu">
      <h1><Logo /></h1>
      <form onSubmit={envoyer}>
        <label className="etiquette">Adresse mail<input className="champ" name="email" type="email" required autoComplete="email" autoFocus /></label>
        <label className="etiquette">Mot de passe<input className="champ" name="password" type="password" required autoComplete="current-password" /></label>
        {erreur && <p className="message message-erreur" role="alert">{erreur}</p>}
        <button className="bouton" disabled={envoi}>Se connecter</button>
      </form>
      <p>Pas encore de compte ? <Link to="/register">En créer un</Link></p>
      <p><button className="lien-texte" onClick={revenirALaDemo}>Jouer à la démo, sans compte</button></p>
    </main>
  );
}
