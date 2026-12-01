import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import Sidebar, { type PageName } from "./components/Sidebar";
import DataKerupuk from "./pages/DataKerupuk";
import DataSales from "./pages/DataSales";
import Pengambilan from "./pages/Pengambilan";
import Pengembalian from "./pages/Pengembalian";
import Laporan from "./pages/Laporan";
import Dashboard from "./pages/Dashboard";

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [activePage, setActivePage] =
    useState<PageName>("Dashboard");

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setError(error.message);
      }

      setSession(data.session);
      setChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setChecking(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (loginError) {
      setError("Login gagal. Periksa email dan password.");
    }

    setLoading(false);
  }

  async function handleLogout() {
    setError("");

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError("Gagal logout. Silakan coba lagi.");
      return;
    }

    setActivePage("Dashboard");
    setEmail("");
    setPassword("");
  }

  if (checking) {
    return (
      <div style={styles.centerScreen}>
        <p>Memeriksa sesi login...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div style={styles.loginPage}>
        <div style={styles.loginCard}>
          <div style={styles.logo}>KR</div>

          <h1 style={styles.loginTitle}>Kerupuk Raden</h1>

          <p style={styles.loginSubtitle}>
            Sistem Informasi Pengelolaan Kerupuk
          </p>

          <form onSubmit={handleLogin} style={styles.form}>
            <div>
              <label htmlFor="email" style={styles.label}>
                Email
              </label>

              <input
                id="email"
                type="email"
                placeholder="Masukkan email admin"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div>
              <label htmlFor="password" style={styles.label}>
                Password
              </label>

              <div style={styles.passwordWrapper}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    ...styles.input,
                    paddingRight: 90,
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={styles.showPasswordButton}
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </div>

            {error && <p style={styles.errorText}>{error}</p>}

            <button
              type="submit"
              disabled={loading}
              style={{
                ...styles.loginButton,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Sedang login..." : "Masuk"}
            </button>
          </form>

          <p style={styles.loginFooter}>
            © 2026 Kerupuk Raden
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.appLayout}>
      <Sidebar
        onLogout={handleLogout}
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main style={styles.mainContent}>
        <div style={styles.pageHeader}>
          <div>
            <p style={styles.headerLabel}>
              SISTEM INFORMASI KERUPUK RADEN
            </p>

            <h1 style={styles.pageTitle}>{activePage}</h1>
          </div>

          <div style={styles.adminBadge}>Admin</div>
        </div>

        {activePage === "Dashboard" ? (
          <Dashboard />
        ) : activePage === "Data Kerupuk" ? (
          <div style={styles.welcomeCard}>
            <DataKerupuk />
          </div>
        ) : activePage === "Data Sales" ? (
          <div style={styles.welcomeCard}>
            <DataSales />
          </div>
        ) : activePage === "Pengambilan" ? (
          <div style={styles.welcomeCard}>
            <Pengambilan />
          </div>
        ) : activePage === "Pengembalian" ? (
          <div style={styles.welcomeCard}>
            <Pengembalian />
          </div>
        ) : activePage === "Laporan" ? (
          <div style={styles.welcomeCard}>
            <Laporan />
          </div>
        ) : (
          <div style={styles.welcomeCard}>
            <h2>Halaman {activePage}</h2>

            <p>
              Halaman {activePage} siap dikembangkan.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  centerScreen: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f7f5",
    color: "#173f35",
  },

  loginPage: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(135deg, #e7f2e9 0%, #f5f7f5 100%)",
    padding: 20,
  },

  loginCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 36,
    boxShadow: "0 12px 40px rgba(0,0,0,0.08)",
  },

  logo: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: "#176b4d",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    fontWeight: 800,
    marginBottom: 20,
  },

  loginTitle: {
    margin: "0 0 8px",
    fontSize: 28,
    color: "#173f35",
  },

  loginSubtitle: {
    margin: "0 0 28px",
    color: "#6b7d75",
    fontSize: 14,
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },

  label: {
    display: "block",
    marginBottom: 8,
    fontWeight: 600,
    fontSize: 14,
    color: "#173f35",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    borderRadius: 10,
    border: "1px solid #d7e2da",
    outline: "none",
    fontSize: 14,
    backgroundColor: "#ffffff",
    color: "#173f35",
  },

  passwordWrapper: {
    position: "relative",
  },

  showPasswordButton: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    border: "none",
    background: "transparent",
    color: "#176b4d",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 12,
  },

  errorText: {
    margin: 0,
    padding: 12,
    backgroundColor: "#fff0f0",
    borderRadius: 8,
    color: "#b42318",
    fontSize: 13,
  },

  loginButton: {
    padding: "14px",
    border: "none",
    borderRadius: 10,
    backgroundColor: "#176b4d",
    color: "#ffffff",
    fontWeight: 700,
    fontSize: 15,
    cursor: "pointer",
  },

  loginFooter: {
    textAlign: "center",
    marginTop: 28,
    color: "#9aa9a1",
    fontSize: 12,
  },

  appLayout: {
    display: "flex",
    minHeight: "100vh",
    backgroundColor: "#f5f7f5",
  },

  mainContent: {
    flex: 1,
    minWidth: 0,
    padding: "32px",
  },

  pageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 28,
  },

  headerLabel: {
    margin: "0 0 8px",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1,
    color: "#6b8a7a",
  },

  pageTitle: {
    margin: 0,
    fontSize: 28,
    fontWeight: 800,
    color: "#173f35",
  },

  adminBadge: {
    padding: "10px 16px",
    backgroundColor: "#e4f1e9",
    color: "#176b4d",
    borderRadius: 20,
    fontSize: 13,
    fontWeight: 700,
  },

  welcomeCard: {
    backgroundColor: "#ffffff",
    padding: 28,
    borderRadius: 16,
    boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
    color: "#173f35",
  },

  emailText: {
    marginTop: 24,
    color: "#6b7d75",
    fontSize: 13,
  },
};

export default App;