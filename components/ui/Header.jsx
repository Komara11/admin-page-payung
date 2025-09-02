"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const titleMap = {
  "/": "Dashboard",
  "/settings": "Pengaturan",
};

export default function Header() {
  const pathname = usePathname();
  const [today, setToday] = useState("");

  useEffect(() => {
    // hindari mismatch: set di client
    setToday(new Date().toLocaleDateString("id-ID"));
  }, []);

  const dynamic =
    pathname?.startsWith("/situ-janawi")
      ? "Situ Janawi"
      : pathname?.startsWith("/sadarehe")
      ? "Sadarehe"
      : pathname?.startsWith("/gunung-ciwaru")
      ? "Gunung Ciwaru"
      : null;

  const title = dynamic ?? titleMap[pathname] ?? "Dashboard";

  return (
    <header className="bg-white border-b">
      <div className="max-w-screen-2xl mx-auto px-4 md:px-6">
        <div className="h-16 flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">{title}</h1>
            <p className="text-xs text-gray-500">Kelola tiket wisata</p>
          </div>
          <div className="text-sm text-gray-500">{today}</div>
        </div>
      </div>
    </header>
  );
}
