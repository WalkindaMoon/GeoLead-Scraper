import Link from "next/link";

export default function DashboardPage() {
  return (
    <div>
      <h1>Welcome</h1>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p>Ready to find new business leads?</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/dashboard/new-job" className="btn btn-primary">
            + New scrape job
          </Link>
          <Link href="/dashboard/jobs" className="btn btn-secondary">
            View jobs
          </Link>
          <Link href="/dashboard/billing" className="btn btn-secondary">
            Credit history
          </Link>
        </div>
      </div>
    </div>
  );
}
