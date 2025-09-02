import WisataStats from "@/components/ui/WisataStats";
import TableTiket from "@/components/ui/TableTiket";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <WisataStats wisataSlug="all" />
      <div className="space-y-3">
        <div className="text-lg font-semibold">Semua Tiket</div>
        <TableTiket wisataSlug="all" />
      </div>
    </div>
  );
}
