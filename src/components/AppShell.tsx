import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="top-bar">
        <Link to="/" className="brand">
          Poker club weekly accounting
        </Link>
        <div className="top-bar-right">
          {user?.email && <span className="user-email muted">{user.email}</span>}
          <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </header>
      <main className="main-content">{children}</main>
    </div>
  );
}
