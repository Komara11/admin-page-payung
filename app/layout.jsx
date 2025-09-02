// app/layout.js
import "./globals.css";
import Sidebar from "@/components/ui/Sidebar";
import Header from "@/components/ui/Header";

export const metadata = {
  title: "Admin Tiket",
  description: "Panel admin tiket wisata",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[260px_1fr]">
          <Sidebar />
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="p-4 md:p-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
