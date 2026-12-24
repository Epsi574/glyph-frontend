import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Logo } from "../components/Logo";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(e) {
    e.preventDefault();
    const champs = new FormData(e.currentTarget);
    setEnvoi(true);
    setErreur(null);
    const resultat = await register(champs.get("email"), champs.get("password"), champs.get("pseudo"));
    setEnvoi(false);
    if (!resultat.success) setErreur(resultat.detail || resultat.error);
    else if (resultat.connecte) navigate("/");
    else setSucces(resultat.message);
  }

  return (
    <main className="connexion fondu">
      <h1><Logo /></h1>
      {succes ? <p className="message" role="status">{succes}</p> : (
        <form onSubmit={envoyer}>
          <label className="etiquette">Pseudo<input className="champ" name="pseudo" required minLength={3} maxLength={20} pattern="[a-zA-Z0-9_\-]+" title="Lettres sans accent, chiffres, tiret et tiret bas" autoComplete="username" autoFocus /></label>
          <label className="etiquette">Adresse mail<input className="champ" name="email" type="email" required autoComplete="email" /></label>
          <label className="etiquette">Mot de passe, 8 caractères minimum<input className="champ" name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
          {erreur && <p className="message message-erreur" role="alert">{erreur}</p>}
          <button className="bouton" disabled={envoi}>Créer mon compte</button>
        </form>
      )}
      <p>Déjà un compte ? <Link to="/login">Se connecter</Link></p>
    </main>
  );
}
