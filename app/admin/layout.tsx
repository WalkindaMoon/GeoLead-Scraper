import Link from "next/link";
import SessionKeepAlive from "@/app/SessionKeepAlive";
import LogoutButton from "@/app/LogoutButton";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Role gating is enforced by proxy.ts (matcher: /admin/:path*).
  return (
    <div className="app-shell">
      <SessionKeepAlive />
      <aside className="sidebar" style={{ display: "flex", flexDirection: "column" }}>
        <div className="sidebar-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no benefit from next/image */}
          <img src="/logo-mark.svg" alt="" />
          <span>GeoLead</span>
        </div>
        <nav style={{ flex: 1 }}>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
            <li>
              <Link href="/admin">Overview</Link>
            </li>
            <li>
              <Link href="/admin/users">Users</Link>
            </li>
            <li>
              <Link href="/admin/leads">Scraped Leads</Link>
            </li>
            <li>
              <Link href="/admin/pricing">Pricing</Link>
            </li>
            <li>
              <Link href="/admin/activity">Activity</Link>
            </li>
            <li>
              <Link href="/admin/security">Security</Link>
            </li>
            <li>
              <Link href="/admin/settings">Settings</Link>
            </li>
            <li className="sidebar-divider sidebar-cross-link">
              <Link href="/dashboard">Customer view →</Link>
            </li>
          </ul>
        </nav>
        <div style={{ paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.12)" }}>
          <LogoutButton />
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
