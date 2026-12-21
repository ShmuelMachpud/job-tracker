import { useEffect, useState } from "react";
import { type CurrentUser, getCurrentUser } from "../api/auth.api";

/** המשתמש המחובר. null = עוד בודקים. */
export function useCurrentUser(): CurrentUser | null {
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  return user;
}
