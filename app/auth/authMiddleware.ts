import { redirect } from "react-router";
import { ensureSession } from "./session";

export default async function authMiddleware() {
  const accessToken = await ensureSession();
  if (!accessToken) throw redirect("/login");
}