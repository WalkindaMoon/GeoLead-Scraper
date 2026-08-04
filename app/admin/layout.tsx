import Link from "next/link";
import SessionKeepAlive from "@/app/SessionKeepAlive";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Role gating is enforced by proxy.ts (matcher: /admin/:path*).
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <SessionKeepAlive />
      <nav style={{ width: 200, borderRight: "1px solid #ddd", padding: 16 }}>
        <h2 style={{ fontSize: 16 }}>Admin</h2>
        <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <li>
            <Link href="/admin">Overview</Link>
          </li>
          <li>
            <Link href="/admin/users">Users</Link>
          </li>
          <li>
            <Link href="/admin/pricing">Pricing</Link>
          </li>
          <li>
            <Link href="/admin/activity">Activity</Link>
          </li>
          <li style={{ marginTop: 8, borderTop: "1px solid #ddd", paddingTop: 8 }}>
            <Link href="/dashboard">Customer view →</Link>
          </li>
        </ul>
      </nav>
      <main style={{ flex: 1, padding: 24 }}>{children}</main>
    </div>
  );
}
