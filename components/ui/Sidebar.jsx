"use client";
import { usePathname } from "next/navigation";
import { useState, useMemo } from "react";

const menuGlobal = [
  { name: "Dashboard", href: "/" },
  { name: "Pengaturan", href: "/settings" },
];

const wisataList = [
  { label: "Situ Janawi", slug: "situ-janawi" },
  { label: "Sadarehe", slug: "sadarehe" },
  { label: "Gunung Ciwaru", slug: "gunung-ciwaru" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);

  const isActive = (href) =>
    pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <>
      {/* overlay mobile */}
      {!open && null}
      <aside className="bg-white border-r border-gray-200 h-screen sticky top-0 hidden lg:block">
        <div className="p-4 border-b">
          <div className="text-xl font-extrabold tracking-tight">Admin Tiket</div>
          <div className="text-xs text-gray-500">Management System</div>
        </div>

        <nav className="p-3 space-y-2">
          <div className="text-[11px] uppercase tracking-wider text-gray-400 px-2">
            Global
          </div>
          {menuGlobal.map((m) => (
            <a
              key={m.href}
              href={m.href}
              className={`block px-3 py-2 rounded-lg text-sm transition
                ${isActive(m.href) ? "bg-gray-900 text-white" : "hover:bg-gray-100 text-gray-700"}`}
            >
              {m.name}
            </a>
          ))}
        </nav>

        <nav className="p-3 space-y-2">
          <div className="text-[11px] uppercase tracking-wider text-gray-400 px-2">
            Wisata
          </div>
          {wisataList.map((w) => (
            <a
              key={w.slug}
              href={`/${w.slug}`}
              className={`block px-3 py-2 rounded-lg text-sm transition
                ${isActive(`/${w.slug}`) ? "bg-gray-900 text-white" : "hover:bg-gray-100 text-gray-700"}`}
            >
              {w.label}
            </a>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t">
          <div className="text-sm font-medium">Admin User</div>
          <div className="text-xs text-gray-500">Administrator</div>
        </div>
      </aside>

      {/* mobile floating button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 lg:hidden bg-gray-900 text-white rounded-full w-12 h-12 shadow-lg"
        aria-label="Open sidebar"
      >
        ☰
      </button>
    </>
  );
}
