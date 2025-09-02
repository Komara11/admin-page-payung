"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from "recharts";

const COLORS = ["#2563eb", "#16a34a", "#f59e0b"];

export default function WisataDashboard({ wisataSlug }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const q = wisataSlug === "all"
        ? query(collection(db, "tiket"))
        : query(collection(db, "tiket"), where("wisata", "==", wisataSlug));

      const snapshot = await getDocs(q);
      let rows = [];
      snapshot.forEach(doc => rows.push(doc.data()));
      setData(rows);
    };
    fetchData();
  }, [wisataSlug]);

  // --- Olah data ---
  const salesByDate = data.reduce((acc, t) => {
    const d = t.tanggal;
    if (!acc[d]) acc[d] = { date: d, tiket: 0, pendapatan: 0 };
    acc[d].tiket += t.jumlah;
    acc[d].pendapatan += t.total;
    return acc;
  }, {});
  const salesData = Object.values(salesByDate);

  const wisataGroup = data.reduce((acc, t) => {
    if (!acc[t.wisata]) acc[t.wisata] = { name: t.wisata, value: 0 };
    acc[t.wisata].value += t.total;
    return acc;
  }, {});
  const wisataData = Object.values(wisataGroup);

  return (
    <div className="space-y-6">
      {/* Grafik Penjualan */}
      <div className="bg-white p-4 rounded-xl shadow">
        <h2 className="font-semibold mb-3">Tiket Terjual per Hari</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={salesData}>
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="tiket" stroke="#2563eb" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Grafik Pendapatan */}
      <div className="bg-white p-4 rounded-xl shadow">
        <h2 className="font-semibold mb-3">Pendapatan per Hari</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={salesData}>
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="pendapatan" fill="#16a34a" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Perbandingan Wisata */}
      {wisataSlug === "all" && (
        <div className="bg-white p-4 rounded-xl shadow">
          <h2 className="font-semibold mb-3">Pendapatan per Wisata</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={wisataData} dataKey="value" nameKey="name" outerRadius={120}>
                {wisataData.map((entry, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
