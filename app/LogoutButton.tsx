"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="btn btn-secondary btn-sm"
      style={{ width: "100%", justifyContent: "center", background: "transparent", color: "#cbd5e1", borderColor: "rgba(255,255,255,0.2)" }}
    >
      {loading ? "Logging out…" : "Log out"}
    </button>
  );
}
