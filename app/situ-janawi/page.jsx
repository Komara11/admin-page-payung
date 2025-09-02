import WisataStats from "@/components/ui/WisataStats";
import TableTiket from "@/components/ui/TableTiket";

export default function SituJanawiPage() {
  return (
    <div className="space-y-6">
      <WisataStats wisataSlug="situ-janawi" />
      <div className="space-y-3">
        <div className="text-lg font-semibold">Tiket Situ Janawi</div>
        <TableTiket wisataSlug="situ-janawi" />
      </div>
    </div>
  );
}
