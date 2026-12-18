"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/offers", label: "Angebote" },
  { href: "/customers", label: "Kunden" },
  { href: "/catalog", label: "Katalog" },
  { href: "/settings", label: "Einstellungen" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="sidebar">
      <div className="brand">⏱ Zeitfresser</div>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={`nav-link${pathname === l.href ? " active" : ""}`}>
          {l.label}
        </Link>
      ))}
      <Link href="/offers/new" className="nav-link nav-cta">
        + Neues Angebot
      </Link>
    </nav>
  );
}
