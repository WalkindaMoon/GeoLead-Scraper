"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ensureDeviceId } from "@/lib/security/deviceCookie";
import TurnstileWidget from "../TurnstileWidget";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Step-up only: the widget stays hidden until the server tells us a
  // solved CAPTCHA is required (3+ recent failed attempts from this
  // IP/device) — see lib/security/rateLimit.ts's loginCaptchaRequired.
  const [captchaRequired, setCaptchaRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    ensureDeviceId();

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, captchaToken }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.captchaRequired) setCaptchaRequired(true);
        setError(data.error ?? "Login failed");
        return;
      }

      const next = searchParams.get("next");
      const fallback = data.user.role === "admin" ? "/admin" : "/dashboard";
      router.push(next ?? fallback);
      router.refresh();
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no benefit from next/image */}
          <img src="/logo-mark.svg" alt="" />
          <span>GeoLead</span>
        </div>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label className="field">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {captchaRequired && <TurnstileWidget onToken={setCaptchaToken} />}
          {error && <p style={{ color: "var(--danger)", margin: 0, fontSize: "0.875rem" }}>{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p style={{ textAlign: "center", fontSize: "0.8125rem", marginTop: 18, color: "var(--text-muted)" }}>
          New here? <Link href="/register" style={{ fontWeight: 700 }}>Sign up</Link> and get 50 free leads
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
