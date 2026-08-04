"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/** Only shown to admins viewing the customer dashboard — customers never see it. */
export default function AdminCrossLink() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((res) => res.json())
      .then((data) => setIsAdmin(data.user?.role === "admin"))
      .catch(() => {});
  }, []);

  if (!isAdmin) return null;

  return (
    <li className="sidebar-divider sidebar-cross-link">
      <Link href="/admin">← Admin panel</Link>
    </li>
  );
}
