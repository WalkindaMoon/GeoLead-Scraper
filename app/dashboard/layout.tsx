import Link from "next/link";
import SessionKeepAlive from "@/app/SessionKeepAlive";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Role gating is enforced by proxy.ts (matcher: /dashboard/:path*).
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <SessionKeepAlive />
      <nav style={{ width: 200, borderRight: "1px solid #ddd", padding: 16 }}>
        <h2 style={{ fontSize: 16 }}>GeoLead</h2>
        <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <li>
            <Link href="/dashboard">Overview</Link>
          </li>
          <li>
            <Link href="/dashboard/jobs">Jobs</Link>
          </li>
          <li>
            <Link href="/dashboard/new-job">New job</Link>
          </li>
          <li>
            <Link href="/dashboard/billing">Billing</Link>
          </li>
        </ul>
      </nav>
      <main style={{ flex: 1, padding: 24 }}>{children}</main>
    </div>
  );
}
