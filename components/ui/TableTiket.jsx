"use client";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

/** ===== Helper: tanggal ===== */
function toDateString(v) {
  if (!v) return "";
  try {
    if (typeof v?.toDate === "function") {
      const d = v.toDate();
      return d.toISOString().split("T")[0];
    }
    const d = new Date(v);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  } catch {
    return "";
  }
}

/** ===== Helper: CSV ===== */
function downloadCSV(rows) {
  if (!rows?.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tiket-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** ===== Helper: ClientOnly ===== */
function ClientOnly({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null; // atau skeleton
  return children;
}

export default function TableTiket({ wisataSlug = "all" }) {
  const [raw, setRaw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({}); // { [id]: true }

  // filters
  const [qText, setQText] = useState("");
  const [status, setStatus] = useState("all");
  const [d1, setD1] = useState("");
  const [d2, setD2] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const base = collection(db, "tiket");
        let qq;
        if (wisataSlug === "all") {
          qq = query(base, orderBy("tanggalKunjungan", "desc"));
        } else {
          // dukung slug/nama, filter di client bila perlu
          qq = query(base, orderBy("tanggalKunjungan", "desc"));
        }
        const snap = await getDocs(qq);
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        if (!mounted) return;

        const cleaned = list.map((t) => ({
          id: t.id,
          userId: t.userId || t.uid || "",
          wisata: (t.wisata || t.namaWisata || "")
            .toString()
            .toLowerCase()
            .replaceAll(" ", "-"),
          namaWisata: t.namaWisata || t.wisata || "",
          nama: t.namaPengunjung || t.nama || t.customerName || "-",
          email: t.email || t.userEmail || "-",
          jumlah: Number(t.jumlahTiket ?? t.jumlah ?? 1),
          total: Number(t.totalHarga ?? t.total ?? 0),
          status: (t.status || "Pending").toString(),
          tanggal: toDateString(t.tanggalKunjungan || t.tanggal || t.createdAt),
          raw: t,
        }));

        const filteredByWisata =
          wisataSlug === "all"
            ? cleaned
            : cleaned.filter((r) => r.wisata === wisataSlug);

        setRaw(filteredByWisata);
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [wisataSlug]);

  const filtered = useMemo(() => {
    const q = qText.trim().toLowerCase();
    return raw.filter((r) => {
      const matchesStatus =
        status === "all" ? true : r.status.toLowerCase() === status.toLowerCase();
      const matchesText =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.nama.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.namaWisata.toLowerCase().includes(q);
      const matchesDate = (!d1 || r.tanggal >= d1) && (!d2 || r.tanggal <= d2);
      return matchesStatus && matchesText && matchesDate;
    });
  }, [raw, qText, status, d1, d2]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageData = filtered.slice((page - 1) * perPage, page * perPage);

  // ringkasan
  const summary = useMemo(() => {
    const terjual = filtered.reduce((a, b) => a + (b.jumlah || 0), 0);
    const pendapatan = filtered.reduce((a, b) => a + (b.total || 0), 0);
    const lunas = filtered.filter((r) => r.status.toLowerCase() === "lunas").length;
    return { terjual, pendapatan, lunas, total: filtered.length };
  }, [filtered]);

  // copy ID
  async function copyId(id) {
    try {
      await navigator.clipboard.writeText(id);
      alert("ID tiket disalin: " + id);
    } catch {
      alert("Gagal menyalin ID tiket.");
    }
  }

  // toggle umum (opsional)
  async function toggleStatus(row) {
    if (!row?.id) return;
    try {
      setSaving((s) => ({ ...s, [row.id]: true }));
      const ref = doc(db, "tiket", row.id);
      const next = row.status.toLowerCase() === "lunas" ? "Pending" : "Lunas";
      await updateDoc(ref, {
        status: next,
        ...(next === "Lunas" ? { paidAt: serverTimestamp() } : {}),
      });
      setRaw((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                status: next,
                raw:
                  next === "Lunas"
                    ? { ...r.raw, paidAt: new Date() }
                    : { ...r.raw, paidAt: undefined },
              }
            : r
        )
      );
    } catch (e) {
      console.error(e);
      alert("Gagal mengubah status");
    } finally {
      setSaving((s) => {
        const n = { ...s };
        delete n[row.id];
        return n;
      });
    }
  }

  // khusus: Pending/Batal ➜ Lunas
  async function setLunas(row) {
    if (!row?.id) return;
    if (row.status?.toLowerCase() === "lunas") return;
    try {
      setSaving((s) => ({ ...s, [row.id]: true }));
      const ref = doc(db, "tiket", row.id);
      await updateDoc(ref, { status: "Lunas", paidAt: serverTimestamp() });
      setRaw((prev) =>
        prev.map((r) =>
          r.id === row.id ? { ...r, status: "Lunas", raw: { ...r.raw, paidAt: new Date() } } : r
        )
      );
    } catch (e) {
      console.error(e);
      alert("Gagal mengubah status menjadi Lunas");
    } finally {
      setSaving((s) => {
        const n = { ...s };
        delete n[row.id];
        return n;
      });
    }
  }

  function exportCSV() {
    const rows = filtered.map((r) => ({
      id: r.id,
      wisata: r.namaWisata,
      nama: r.nama,
      email: r.email,
      jumlah: r.jumlah,
      total: r.total,
      status: r.status,
      tanggal: r.tanggal,
      paidAt:
        r.raw?.paidAt && typeof r.raw.paidAt.toDate === "function"
          ? r.raw.paidAt.toDate().toISOString()
          : "",
    }));
    downloadCSV(rows);
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
      {/* ===== toolbar: dijadikan client-only agar aman dari ekstensi ===== */}
      <ClientOnly>
        <div
          className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
          suppressHydrationWarning
        >
          <div className="flex items-center gap-3">
            <input
              placeholder="Cari nama/email/wisata/ID tiket..."
              className="border rounded-lg px-3 py-2 w-64"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              autoComplete="off"
            />
            <select
              className="border rounded-lg px-3 py-2"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">Semua Status</option>
              <option value="Lunas">Lunas</option>
              <option value="Pending">Pending</option>
              <option value="Batal">Batal</option>
            </select>
            <input
              type="date"
              className="border rounded-lg px-3 py-2"
              value={d1}
              onChange={(e) => setD1(e.target.value)}
            />
            <span className="text-gray-400">s/d</span>
            <input
              type="date"
              className="border rounded-lg px-3 py-2"
              value={d2}
              onChange={(e) => setD2(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportCSV}
              className="px-3 py-2 rounded-lg bg-gray-800 text-white hover:bg-black"
            >
              Export CSV
            </button>
          </div>
        </div>
      </ClientOnly>

      {/* ===== summary ===== */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 pb-3">
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="text-xs text-gray-500">Total Transaksi</div>
          <div className="text-lg font-bold">{summary.total}</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="text-xs text-gray-500">Tiket Terjual</div>
          <div className="text-lg font-bold">{summary.terjual}</div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="text-xs text-gray-500">Pendapatan</div>
          <div className="text-lg font-bold">
            Rp {summary.pendapatan.toLocaleString("id-ID")}
          </div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="text-xs text-gray-500">Lunas</div>
          <div className="text-lg font-bold">{summary.lunas}</div>
        </div>
      </div>

      {/* ===== table ===== */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-y">
            <tr>
              <th className="text-left p-3">Tanggal</th>
              <th className="text-left p-3">ID</th>
              <th className="text-left p-3">Wisata</th>
              <th className="text-left p-3">Nama</th>
              <th className="text-left p-3">Email</th>
              <th className="text-right p-3">Jumlah</th>
              <th className="text-right p-3">Total</th>
              <th className="text-center p-3">Status</th>
              <th className="text-center p-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="p-6 text-center text-gray-500" colSpan={9}>
                  Memuat data…
                </td>
              </tr>
            ) : pageData.length ? (
              pageData.map((r) => (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">{r.tanggal || "-"}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-xs">{r.id.slice(0, 8)}…</code>
                      <button
                        onClick={() => copyId(r.id)}
                        className="px-2 py-0.5 rounded border text-xs hover:bg-gray-100"
                        title="Salin ID tiket"
                      >
                        Copy
                      </button>
                    </div>
                  </td>
                  <td className="p-3">{r.namaWisata}</td>
                  <td className="p-3">{r.nama}</td>
                  <td className="p-3">{r.email}</td>
                  <td className="p-3 text-right">{r.jumlah}</td>
                  <td className="p-3 text-right">
                    Rp {r.total.toLocaleString("id-ID")}
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`px-2 py-1 rounded text-xs
                        ${
                          r.status.toLowerCase() === "lunas"
                            ? "bg-green-100 text-green-700"
                            : r.status.toLowerCase() === "batal"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    {r.status.toLowerCase() === "lunas" ? (
                      <button
                        onClick={() => toggleStatus(r)}
                        className="px-2 py-1 rounded border hover:bg-gray-100 disabled:opacity-50"
                        disabled={!!saving[r.id]}
                      >
                        {saving[r.id] ? "Menyimpan..." : "Set Pending"}
                      </button>
                    ) : (
                      <button
                        onClick={() => setLunas(r)}
                        className="px-2 py-1 rounded border bg-green-600 text-white hover:bg-green-700 disabled:opacity-60"
                        disabled={!!saving[r.id]}
                        title="Tandai transaksi ini sebagai Lunas"
                      >
                        {saving[r.id] ? "Menyimpan..." : "Konfirmasi Lunas"}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="p-6 text-center text-gray-500" colSpan={9}>
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ===== pagination ===== */}
      <div className="p-4 flex items-center justify-between">
        <div className="text-xs text-gray-500">
          {filtered.length
            ? `Menampilkan ${(page - 1) * perPage + 1} - ${Math.min(
                page * perPage,
                filtered.length
              )} dari ${filtered.length}`
            : "—"}
        </div>
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-1 rounded border disabled:opacity-50"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <div className="text-sm">
            {page} / {totalPages}
          </div>
          <button
            className="px-3 py-1 rounded border disabled:opacity-50"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
