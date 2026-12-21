import { createContext, type ReactNode, useContext } from "react";
import type { CurrentUser } from "../api/auth.api";
import { useCurrentUser } from "../hooks/useCurrentUser";

const CurrentUserContext = createContext<CurrentUser | null>(null);

/** מציג את האתר רק אחרי שהשרת אישר שאתה מחובר. */
export function RequireLogin({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  if (!user) return <p className="loading">טוען…</p>;

  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

export function useUser(): CurrentUser {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error("useUser חייב להיות בתוך RequireLogin");
  return user;
}
