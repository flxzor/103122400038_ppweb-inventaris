import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import { saveSession } from "./auth";

interface Props {
  notice?: string;
  onAuthenticated: (token: string, email: string) => void;
}

type Mode = "login" | "register";

function AuthPage({ notice, onAuthenticated }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";
  const shownMessage = error || notice;

  function switchMode() {
    setMode(isRegister ? "login" : "register");
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = isRegister
        ? await api.register(email, password)
        : await api.login(email, password);
      saveSession(res.accessToken, res.user.email);
      onAuthenticated(res.accessToken, res.user.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <h1>Inventaris Toko</h1>

      {shownMessage && (
        <div className="error" role="alert">
          <span>{shownMessage}</span>
        </div>
      )}

      <section className="card">
        <h2>{isRegister ? "Daftar Akun" : "Masuk"}</h2>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Memproses..." : isRegister ? "Daftar" : "Masuk"}
          </button>
        </form>
        <p>
          {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
          <button type="button" className="link-button" onClick={switchMode}>
            {isRegister ? "Masuk" : "Daftar"}
          </button>
        </p>
      </section>
    </div>
  );
}

export default AuthPage;
