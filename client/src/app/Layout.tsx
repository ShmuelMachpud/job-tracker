import { NavLink, Outlet } from "react-router";
import { logout } from "../features/auth/api/auth.api";
import { useUser } from "../features/auth/components/RequireLogin";

/** המסגרת של כל עמוד: סרגל עליון ותוכן. */
export function Layout() {
  const user = useUser();

  async function handleLogout() {
    await logout();
    window.location.href = "/auth/login";
  }

  return (
    <>
      <header className="top-bar">
        <strong>JobTracker</strong>
        <nav>
          <NavLink to="/">ראשי</NavLink>
        </nav>
        <span className="spacer" />
        <span>{user.email}</span>
        <button onClick={handleLogout}>יציאה</button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
