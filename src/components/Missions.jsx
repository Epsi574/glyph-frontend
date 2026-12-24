import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { pieces } from "./WordCard";

export function Missions() {
  const { refreshJoueur } = useAuth();
  const [missions, setMissions] = useState(null);
  const [erreur, setErreur] = useState(null);
  const charger = () => api.get("/api/missions").then((r) => setMissions(r.missions)).catch(() => {});
  useEffect(() => { charger(); }, []);

  async function toucher({ id }) {
    setErreur(null);
    await api.post(`/api/missions/${id}`).catch((e) => setErreur(e.message));
    await Promise.all([refreshJoueur(), charger()]);
  }

  if (!missions) return null;
  return (
    <section className="missions">
      <h2>Tes missions du jour</h2>
      {erreur && <p role="status" className="message message-erreur">{erreur}</p>}
      <ul>
        {missions.map((m) => (
          <li key={m.id}>
            <span>{m.texte} <span className="doux">({m.avancee} sur {m.objectif})</span></span>
            {m.etat === "prete" && <button className="bouton bouton-petit" onClick={() => toucher(m)} aria-label={`Toucher ${pieces(m.gain)} : ${m.texte}`}>Toucher {pieces(m.gain)}</button>}
            {m.etat === "touchee" && <strong className="affaire">{pieces(m.gain)} touchées</strong>}
            {m.etat === "en-cours" && <span className="doux">{pieces(m.gain)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
