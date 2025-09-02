"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { app, db } from "@/lib/firebase";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export default function LoginPage() {
  const router = useRouter();

  // Hindari hydration mismatch untuk input
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Ambil instance auth dari app — aman & pasti ada di client
  const auth = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      return getAuth(app);
    } catch {
      return null;
    }
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // (Opsional) cek admin via Firestore
  async function checkIsAdmin(uid) {
    try {
      const snap = await getDoc(doc(db, "admins", uid));
      return snap.exists() && snap.data()?.active === true;
    } catch {
      return false;
    }
  }

  // Auto-redirect jika sudah login & authorized
  useEffect(() => {
    if (!auth) return; // auth belum siap (SSR)
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const ok = await checkIsAdmin(user.uid); // hapus jika tak perlu validasi admin
      if (ok) {
        router.replace("/");
      } else {
        await signOut(auth);
        setError("Akses ditolak. Akun Anda bukan admin.");
      }
    });
    return () => unsub();
  }, [auth, router]);

  function mapFirebaseError(err) {
    const code = err?.code || "";
    if (code.includes("invalid-credential")) return "Email atau password salah.";
    if (code.includes("user-not-found")) return "Akun tidak ditemukan.";
    if (code.includes("wrong-password")) return "Password salah.";
    if (code.includes("too-many-requests")) return "Terlalu banyak percobaan. Coba lagi nanti.";
    return "Login gagal. Periksa email/password Anda.";
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!auth) throw new Error("Auth belum siap. Coba muat ulang halaman.");
      const em = email.trim();
      if (!em || !password) throw new Error("Mohon isi email dan password.");

      await setPersistence(auth, browserLocalPersistence);
      const res = await signInWithEmailAndPassword(auth, em, password);

      const ok = await checkIsAdmin(res.user.uid); // hapus jika tak perlu validasi admin
      if (ok) {
        router.replace("/");
      } else {
        await signOut(auth);
        setError("Akses ditolak. Akun Anda bukan admin.");
      }
    } catch (err) {
      console.error(err);
      setError(mapFirebaseError(err));
    } finally {
      setBusy(false);
    }
  }

  // Skeleton saat SSR/belum mounted — cegah mismatch
  if (!mounted) {
    return (
      <div className="min-h-[70vh] grid place-items-center">
        <div className="bg-white border rounded-2xl p-6 w-full max-w-sm space-y-4">
          <div className="h-6 w-32 bg-gray-200 rounded" />
          <div className="h-10 w-full bg-gray-200 rounded" />
          <div className="h-10 w-full bg-gray-200 rounded" />
          <div className="h-10 w-full bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] grid place-items-center">
      <form
        onSubmit={handleLogin}
        className="bg-white border rounded-2xl p-6 w-full max-w-sm space-y-4"
        suppressHydrationWarning
      >
        <div className="text-xl font-bold text-center">Login Admin</div>

        {error ? (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
            {error}
          </div>
        ) : null}

        <input
          type="email"
          placeholder="Email"
          className="w-full border rounded-lg px-3 py-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username email"
          required
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full border rounded-lg px-3 py-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <button
          type="submit"
          disabled={busy}
          className={`w-full rounded-lg py-2 text-white ${
            busy ? "bg-gray-400" : "bg-gray-900 hover:bg-black"
          }`}
        >
          {busy ? "Memproses…" : "Masuk"}
        </button>
      </form>
    </div>
  );
}
