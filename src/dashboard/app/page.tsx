import { redirect } from "next/navigation";

// Root entry → home. proxy.ts sends unauthenticated visitors to /login;
// the dashboard layout sends accounts with no role chosen to /select-role.
export default function Home() {
  redirect("/home");
}
