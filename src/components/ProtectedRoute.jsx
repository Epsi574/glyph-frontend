import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

// Enveloppe les routes qui nécessitent une connexion
export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  // Pendant la vérification initiale de session
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p className="text-soft">Chargement...</p>
      </div>
    );
  }

  // Pas connecté → login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
