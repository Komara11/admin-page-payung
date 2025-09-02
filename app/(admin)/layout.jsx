"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { app, db } from "@/lib/firebase";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

async function checkIsAdmin(db, uid) {
  try {
    const snap = await getDoc(doc(db, "admins", uid));
    return snap.exists() && snap.data()?.active === true;
  } catch {
    return false;
  }
}

export default function AdminLayout({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  // ambil instance auth di client
  const auth = useMemo(() => {
    if (typeof window === "undefined") return null;
    try { return getAuth(app); } catch { return null; }
  }, []);

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }
      const ok = await checkIsAdmin(db, user.uid); // hapus kalau tak pakai cek admin
      if (!ok) {
        await signOut(auth);
        router.replace("/login");
        return;
      }
      setReady(true);
    });
    return () => unsub();
  }, [auth, router]);

  if (!ready) {
    // bisa skeleton loader
    return (
      <div className="min-h-[70vh] grid place-items-center">
        <div className="text-gray-500">Memuat…</div>
      </div>
    );
  }

  return <>{children}</>;
}
