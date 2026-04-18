import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Layout } from "./components/Layout";

import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { HomePage } from "./pages/HomePage";
import { PackPage } from "./pages/PackPage";
import { InventairePage } from "./pages/InventairePage";
import { ProfilPage } from "./pages/ProfilPage";
import { MarchePage } from "./pages/MarchePage";
import { RecherchePage } from "./pages/RecherchePage";
import { BoutiquePage } from "./pages/BoutiquePage";
import { VendrePage } from "./pages/VendrePage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profil/:pseudo" element={<ProfilPage />} />

          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/" element={<HomePage />} />
            <Route path="/pack" element={<PackPage />} />
            <Route path="/inventaire" element={<InventairePage />} />
            <Route path="/marche" element={<MarchePage />} />
            <Route path="/recherche" element={<RecherchePage />} />
            <Route path="/boutique" element={<BoutiquePage />} />
            <Route path="/vendre" element={<VendrePage />} />
          </Route>
        </Routes>
      </AuthProvider>
      <Analytics />
    </BrowserRouter>
  );
}
