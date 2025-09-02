// components/ui/WisataStats.js
"use client";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import SummaryCard from "./SummaryCard";
import ChartCard from "./ChartCard";

function toDateString(v) {
  if (!v) return "";
  try {
    if (typeof v?.toDate === "function") return v.toDate().toISOString().split("T")[0];
    const d = new Date(v);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  } catch { return ""; }
}

export default function WisataStats({ wisataSlug = "all" }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(query(collection(db, "tiket"), orderBy("tanggalKunjungan", "desc")));
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        if (!mounted) return;

        const normalized = list.map((t) => ({
          wisata: (t.wisata || t.namaWisata || "").toString().toLowerCase().replaceAll(" ", "-"),
          jumlah: Number(t.jumlahTiket ?? t.jumlah ?? 1),
          total: Number(t.totalHarga ?? t.total ?? 0),
          tanggal: toDateString(t.tanggalKunjungan || t.tanggal || t.createdAt),
        }));

        const filtered = wisataSlug === "all" ? normalized : normalized.filter((r) => r.wisata === wisataSlug);
        setRows(filtered);
      } finally { setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [wisataSlug]);

  const summary = useMemo(() => {
    const terjual = rows.reduce((a, b) => a + (b.jumlah || 0), 0);
    const pendapatan = rows.reduce((a, b) => a + (b.total || 0), 0);
    return { terjual, pendapatan, transaksi: rows.length };
  }, [rows]);

  const byDate = useMemo(() => {
    const m = {};
    rows.forEach((r) => {
      if (!m[r.tanggal]) m[r.tanggal] = { name: r.tanggal, tiket: 0, pendapatan: 0 };
      m[r.tanggal].tiket += r.jumlah;
      m[r.tanggal].pendapatan += r.total;
    });
    return Object.values(m).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  if (loading) {
    return <div className="bg-white rounded-2xl shadow-sm border p-6">Memuat statistik…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <SummaryCard label="Total Transaksi" value={summary.transaksi} />
        <SummaryCard label="Tiket Terjual" value={summary.terjual} />
        <SummaryCard label="Total Pendapatan" value={`Rp ${summary.pendapatan.toLocaleString("id-ID")}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Penjualan Harian (Tiket)" data={byDate} type="line" dataKey="tiket" xKey="name" />
        <ChartCard title="Pendapatan Harian (Rp)" data={byDate} type="bar" dataKey="pendapatan" xKey="name" />
      </div>
    </div>
  );
}
