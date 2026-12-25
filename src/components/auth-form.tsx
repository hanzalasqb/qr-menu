"use client";
import Link from "next/link";
import { useState } from "react";
import { call } from "./client";

export function AuthForm({ signup = false, canSignup = true }: { signup?: boolean; canSignup?: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="font-display text-4xl font-bold">{signup ? "Set up your hotel" : "Staff login"}</h1>
      <p className="mt-2 text-muted">{signup ? "Create the owner account. You add the menu and tables next." : "For hotel owners and kitchen staff."}</p>
      <form
        className="mt-8 grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const data = Object.fromEntries(new FormData(e.currentTarget));
            const { redirect } = await call<{ redirect: string }>(`/api/auth/${signup ? "signup" : "login"}`, "POST", data);
            window.location.assign(redirect);
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        {signup && (
          <>
            <div><label className="label" htmlFor="hotel">Hotel or restaurant name</label><input className="field" id="hotel" name="hotel" required maxLength={60} /></div>
            <div><label className="label" htmlFor="name">Your name</label><input className="field" id="name" name="name" autoComplete="name" required maxLength={60} /></div>
          </>
        )}
        <div><label className="label" htmlFor="email">Email</label><input className="field" id="email" name="email" type="email" autoComplete="username" required /></div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="field" id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required />
          {signup && <p className="mt-1.5 text-sm text-muted">At least 8 characters.</p>}
        </div>
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 font-medium text-danger">{error}</p>}
        <button className="btn-brand h-12" disabled={busy}>{signup ? "Create account" : "Log in"}</button>
      </form>
      {canSignup && (
        <p className="mt-6 text-muted">
          {signup ? "Already set up? " : "New hotel? "}
          <Link className="font-semibold text-brand underline" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
        </p>
      )}
    </main>
  );
}