import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/store/logo";
import { getAdmin } from "@/lib/auth";

export default async function Login() {
  if (await getAdmin()) redirect("/admin");
  return <main className="grid min-h-dvh place-items-center p-4"><div className="w-full max-w-sm rounded-lg bg-white p-7"><Logo /><h1 className="mb-6 mt-5 text-2xl">Sign in to the dashboard</h1><LoginForm /></div></main>;
}
