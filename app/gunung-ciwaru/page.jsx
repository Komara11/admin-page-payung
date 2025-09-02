import WisataStats from "@/components/ui/WisataStats";
import TableTiket from "@/components/ui/TableTiket";

export default function GunungCiwaruPage() {
  return (
    <div className="space-y-6">
      <WisataStats wisataSlug="gunung-ciwaru" />
      <div className="space-y-3">
        <div className="text-lg font-semibold">Tiket Gunung Ciwaru</div>
        <TableTiket wisataSlug="gunung-ciwaru" />
      </div>
    </div>
  );
}
