import { http } from "../../../common/api/http";

export type CurrentUser = { email: string };

export const getCurrentUser = () => http<CurrentUser>("/auth/me");

export const logout = () => http<void>("/auth/logout", { method: "POST" });
