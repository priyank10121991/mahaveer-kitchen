import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { tablesQuery } from "@/lib/staff-data";
import { qrDataUrl, tableUrl } from "@/lib/qr";
import { tableLabel } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/qr-print")({
  validateSearch: (s: Record<string, unknown>): { table?: number } => {
    const n = Number(s["table"]);
    return Number.isInteger(n) && n > 0 ? { table: n } : {};
  },
  head: () => ({ meta: [
    { title: "QR Table Stands | Mahaveer Kitchen" },
    { name: "description", content: "Print secure table ordering QR stands for Mahaveer Kitchen." },
    { property: "og:title", content: "QR Table Stands | Mahaveer Kitchen" },
    { property: "og:description", content: "Print secure table ordering QR stands for Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: QrPrint,
});

function QrPrint() {
  const { table } = Route.useSearch();
  const tables = useQuery(tablesQuery);
  const tokens = useQuery({ queryKey: ["qr-tokens", "active"], queryFn: async () => (await supabase.from("table_qr_tokens").select("table_id, token").eq("is_active", true)).data ?? [] });
  const [codes, setCodes] = useState<{ number: number; src: string }[]>([]);

  useEffect(() => {
    if (!tables.data || !tokens.data) return;
    let off = false;
    void Promise.all(
      tables.data
        .filter((t) => table === undefined || t.number === table)
        .flatMap((t) => {
          const token = tokens.data.find((k) => k.table_id === t.id)?.token;
          return token ? [qrDataUrl(tableUrl(token), 500).then((src) => ({ number: t.number, src }))] : [];
        }),
    ).then((list) => { if (!off) setCodes(list); });
    return () => { off = true; };
  }, [tables.data, tokens.data, table]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="no-print mx-auto mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">QR table stands</h1>
          <p className="text-sm text-muted-foreground">Preview below. {codes.length} stand{codes.length === 1 ? "" : "s"} ready. Only tables with an active QR code are included.</p>
        </div>
        <Button className="rounded-full" disabled={codes.length === 0} onClick={() => window.print()}><Printer /> Print</Button>
      </div>
      <div className="print-area mx-auto grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3">
        {codes.map((c) => (
          <div key={c.number} className="flex break-inside-avoid flex-col items-center gap-2 rounded-2xl border border-border bg-paper p-6 text-center text-ink">
            <p className="text-lg font-semibold tracking-tight">Mahaveer Kitchen</p>
            <p className="text-[10px] uppercase tracking-[0.2em]">Pure Veg · Pure Taste · Pure Happiness</p>
            <img src={c.src} alt={`QR code for ${tableLabel(c.number)}`} width={200} height={200} />
            <p className="text-2xl font-semibold">{tableLabel(c.number)}</p>
            <p className="text-xs">Scan to view the menu and order</p>
          </div>
        ))}
      </div>
    </div>
  );
}
