import Link from "next/link";

export default function DashboardPage() {
  return (
    <div>
      <h1>Welcome</h1>
      <p>
        <Link href="/dashboard/new-job">Start a new scrape job</Link>, view your{" "}
        <Link href="/dashboard/jobs">existing jobs</Link>, or check your{" "}
        <Link href="/dashboard/billing">credit history</Link>.
      </p>
    </div>
  );
}
