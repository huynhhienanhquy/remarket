import { getSessionUser } from "../stores/sessionStore";
import { http } from "./http";

function expiresSoon(token: string | null) {
  if (!token) return true;
  try {
    const payload = token.split(".")[1] ?? "";
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof exp === "number" && exp * 1_000 <= Date.now() + 20_000;
  } catch {
    return false;
  }
}

export async function assistantHeaders(userId: string): Promise<Record<string, string>> {
  if (getSessionUser()?.id !== userId) throw new Error("Phiên đăng nhập đã thay đổi.");
  if (expiresSoon(http.getAccessToken())) await http.restoreSession("refresh");
  const token = http.getAccessToken();
  if (!token || getSessionUser()?.id !== userId) throw new Error("Vui lòng đăng nhập lại.");
  return { Authorization: `Bearer ${token}` };
}
