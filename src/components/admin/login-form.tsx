"use client";
import { useActionState } from "react";
import { login } from "@/actions/admin";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block font-medium">Email<input name="email" type="email" autoComplete="username" required className="field mt-1" /></label>
      <label className="block font-medium">Password<input name="password" type="password" autoComplete="current-password" required className="field mt-1" /></label>
      {error && <p role="alert" className="font-medium text-sale">{error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
