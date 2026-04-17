import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Logo } from "../components/Logo";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [pseudo, setPseudo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const result = await register(email, password, pseudo);

    setLoading(false);
    if (result.success) {
      // Si confirmation email désactivée, on est déjà connecté → redirection
      // Sinon on affiche le message pour confirmer
      if (result.message?.includes("emails")) {
        setSuccess(result.message);
      } else {
        navigate("/");
      }
    } else {
      setError(result.error);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
      }}
    >
      <div className="container-narrow fade-in" style={{ width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <Logo size="lg" showTagline />
        </div>

        <div className="card">
          <h2 style={{ textAlign: "center", marginBottom: "2rem" }}>
            Créer un compte
          </h2>

          {success ? (
            <div style={{ textAlign: "center", padding: "1rem 0" }}>
              <p style={{ color: "var(--color-matcha-text)", marginBottom: "1rem" }}>
                ✓ {success}
              </p>
              <Link to="/login" className="btn btn-secondary">
                Retour à la connexion
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="label" htmlFor="pseudo">
                  Pseudo
                </label>
                <input
                  id="pseudo"
                  type="text"
                  className="input"
                  value={pseudo}
                  onChange={(e) => setPseudo(e.target.value)}
                  required
                  autoFocus
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_\-]+"
                  title="Lettres, chiffres, - et _ uniquement"
                />
                <p className="form-hint">3 à 20 caractères. Lettres, chiffres, - et _</p>
              </div>

              <div className="form-group">
                <label className="label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label className="label" htmlFor="password">
                  Mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <p className="form-hint">8 caractères minimum</p>
              </div>

              {error && (
                <div
                  style={{
                    background: "var(--color-danger-soft)",
                    color: "var(--color-danger)",
                    padding: "10px 14px",
                    borderRadius: "var(--radius-md)",
                    fontSize: 13,
                    marginBottom: "1.25rem",
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-large btn-full"
                disabled={loading}
              >
                {loading ? "Création..." : "Créer le compte"}
              </button>
            </form>
          )}
        </div>

        <p
          style={{
            textAlign: "center",
            marginTop: "1.5rem",
            fontSize: 13,
            color: "var(--color-ink-soft)",
          }}
        >
          Déjà un compte ?{" "}
          <Link to="/login" style={{ color: "var(--color-seal)", borderBottom: "none", fontWeight: 500 }}>
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
