"use client";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

export default function ChartCard({ title, data, type = "line", dataKey = "value", xKey = "name" }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border p-4">
      <div className="font-semibold mb-3">{title}</div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {type === "bar" ? (
            <BarChart data={data}>
              <XAxis dataKey={xKey} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey={dataKey} />
            </BarChart>
          ) : (
            <LineChart data={data}>
              <XAxis dataKey={xKey} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey={dataKey} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
