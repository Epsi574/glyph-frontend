import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";

import { useAuth } from "./contexts/AuthContext";
import { DEMO, EN_LIGNE } from "./lib/mode";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AccueilPage } from "./pages/AccueilPage";
import { PackPage } from "./pages/PackPage";
import { AmisPage } from "./pages/AmisPage";
import { DefiPage } from "./pages/DefiPage";
import { DuelPage } from "./pages/DuelPage";
import { InventairePage } from "./pages/InventairePage";
import { CollectionsPage } from "./pages/CollectionsPage";
import { CollectionPage } from "./pages/CollectionPage";
import { MarchePage } from "./pages/MarchePage";
import { VendrePage } from "./pages/VendrePage";
import { BoutiquePage } from "./pages/BoutiquePage";
import { RecherchePage } from "./pages/RecherchePage";
import { ProfilPage } from "./pages/ProfilPage";

// VITE_ROUTES=memoire sert quand le jeu est intégré dans une autre page, sans barre d'adresse à lui.
const Routeur = import.meta.env.VITE_ROUTES === "memoire" ? MemoryRouter : BrowserRouter;
const surVercel = location.hostname.endsWith(".vercel.app");

function Prive() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <p className="page doux">Chargement…</p>;
  return isAuthenticated ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App({ AuthProvider }) {
  return (
    <Routeur>
      <AuthProvider>
        <Routes>
          {!DEMO && <Route path="/login" element={<LoginPage />} />}
          {!DEMO && <Route path="/register" element={<RegisterPage />} />}
          <Route path="/defi" element={<DefiPage />} />
          {EN_LIGNE && <Route path="/amis/:code?" element={<AmisPage />} />}
          <Route element={<Prive />}>
            <Route path="/" element={<AccueilPage />} />
            <Route path="/pack" element={<PackPage />} />
            <Route path="/duel" element={<DuelPage />} />
            <Route path="/inventaire" element={<InventairePage />} />
            <Route path="/inventaire/collections" element={<CollectionsPage />} />
            <Route path="/inventaire/collections/:id" element={<CollectionPage />} />
            <Route path="/marche" element={<MarchePage />} />
            <Route path="/vendre" element={<VendrePage />} />
            <Route path="/boutique" element={<BoutiquePage />} />
            <Route path="/recherche" element={<RecherchePage />} />
            <Route path="/profil/:pseudo" element={<ProfilPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
      {surVercel && <Analytics />}
    </Routeur>
  );
}
