import WisataStats from "@/components/ui/WisataStats";
import TableTiket from "@/components/ui/TableTiket";

export default function SadarehePage() {
  return (
    <div className="space-y-6">
      <WisataStats wisataSlug="sadarehe" />
      <div className="space-y-3">
        <div className="text-lg font-semibold">Tiket Sadarehe</div>
        <TableTiket wisataSlug="sadarehe" />
      </div>
    </div>
  );
}
