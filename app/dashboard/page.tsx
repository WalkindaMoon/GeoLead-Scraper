import Link from "next/link";

export default function DashboardPage() {
  return (
    <div>
      <h1>Welcome</h1>
      <p>
        <Link href="/dashboard/new-job">Start a new scrape job</Link> or view your{" "}
        <Link href="/dashboard/jobs">existing jobs</Link>. Credit balance and billing land here in a later
        phase.
      </p>
    </div>
  );
}
