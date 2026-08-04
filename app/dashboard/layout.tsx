import Link from "next/link";
import SessionKeepAlive from "@/app/SessionKeepAlive";
import AdminCrossLink from "@/app/AdminCrossLink";
import LogoutButton from "@/app/LogoutButton";
import JobCompletionNotifier from "@/app/JobCompletionNotifier";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Role gating is enforced by proxy.ts (matcher: /dashboard/:path*).
  return (
    <div className="app-shell">
      <SessionKeepAlive />
      <JobCompletionNotifier />
      <aside className="sidebar" style={{ display: "flex", flexDirection: "column" }}>
        <div className="sidebar-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no benefit from next/image */}
          <img src="/logo-mark.svg" alt="" />
          <span>GeoLead</span>
        </div>
        <nav style={{ flex: 1 }}>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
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
            <li>
              <Link href="/dashboard/settings">Settings</Link>
            </li>
            <AdminCrossLink />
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
