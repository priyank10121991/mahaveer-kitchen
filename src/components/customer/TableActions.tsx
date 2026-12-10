import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { BellRing, Check, Copy, Droplets, HelpCircle, MessageCircle, ReceiptText, UtensilsCrossed, Wifi, BookOpen, Layers } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callWaiter, requestBill, type TableContext } from "@/lib/customer-api";
import { errorMessage } from "@/lib/format";
import { WAITER_REQUEST_LABEL, WAITER_STATUS_LABEL } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { id: "assistance", label: "Need Assistance", icon: HelpCircle },
  { id: "water", label: "Need Water", icon: Droplets },
  { id: "extra_plates", label: "Request Extra Plates", icon: Layers },
  { id: "cutlery", label: "Request Cutlery", icon: UtensilsCrossed },
  { id: "menu_help", label: "Need Menu Assistance", icon: BookOpen },
  { id: "request_bill", label: "Request Bill", icon: ReceiptText },
  { id: "other", label: "Other", icon: MessageCircle },
] as const;

export function CallWaiterDialog({ open, onOpenChange, tableToken, ctx, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; tableToken: string; ctx: TableContext; onDone: () => void }) {
  const navigate = useNavigate();
  const [type, setType] = useState<string>("assistance");
  const [note, setNote] = useState("");

  const send = useMutation({
    mutationFn: async () => {
      if (type === "request_bill") {
        const res = await requestBill(tableToken);
        return { bill: res.bill_token, duplicate: false };
      }
      const res = await callWaiter(tableToken, type, note.trim());
      return { bill: null, duplicate: res.duplicate };
    },
    onSuccess: (res) => {
      onDone();
      onOpenChange(false);
      setNote("");
      if (res.bill) {
        toast.success("Your bill is ready");
        void navigate({ to: "/bill/$billToken", params: { billToken: res.bill } });
      } else if (res.duplicate) {
        toast.info("We already have this request. Someone is on the way.");
      } else {
        toast.success("Request sent. A waiter will be with you shortly.");
      }
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-surface sm:max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle>Call a waiter</DialogTitle>
          <DialogDescription>Tell us what you need and we'll come to your table.</DialogDescription>
        </DialogHeader>
        {ctx.open_requests.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-border bg-background p-3 text-sm">
            {ctx.open_requests.map((r) => (
              <li key={r.id} className="flex justify-between gap-3">
                <span>{WAITER_REQUEST_LABEL[r.type] ?? r.type}</span>
                <span className="text-primary">{WAITER_STATUS_LABEL[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-2">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={type === o.id}
              onClick={() => setType(o.id)}
              className={cn(
                "flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                type === o.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-card",
              )}
            >
              <o.icon className="size-4 shrink-0" /> {o.label}
            </button>
          ))}
        </div>
        {type === "other" && (
          <Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="What do you need?" className="bg-background" />
        )}
        <Button className="h-11 rounded-full" disabled={send.isPending || (type === "other" && !note.trim())} onClick={() => send.mutate()}>
          <BellRing /> {send.isPending ? "Sending…" : "Send request"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function WifiDialog({ open, onOpenChange, wifi }: { open: boolean; onOpenChange: (o: boolean) => void; wifi: { ssid: string; password: string } }) {
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
    void import("qrcode").then((QR) =>
      QR.toDataURL(`WIFI:T:WPA;S:${esc(wifi.ssid)};P:${esc(wifi.password)};;`, { margin: 1, width: 360 }).then((url) => {
        if (!cancelled) setQr(url);
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [open, wifi.ssid, wifi.password]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(wifi.password);
      setCopied(true);
      toast.success("Password copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please type the password shown.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-surface sm:max-w-sm">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2"><Wifi className="size-5 text-primary" /> Free Wi-Fi</DialogTitle>
          <DialogDescription>Complimentary for our guests.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-3 rounded-xl border border-border bg-background p-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Network name</dt>
            <dd className="font-medium">{wifi.ssid}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Password</dt>
            <dd className="font-mono text-base">{wifi.password}</dd>
          </div>
        </dl>
        <Button className="h-11 rounded-full" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy Password"}
        </Button>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Open Wi-Fi settings on your phone.</li>
          <li>Choose “{wifi.ssid}”.</li>
          <li>Paste the password and connect.</li>
        </ol>
        {qr && (
          <div className="flex flex-col items-center gap-2 border-t border-border pt-4">
            <img src={qr} alt="Wi-Fi connection QR code" width={160} height={160} className="rounded-lg" />
            <p className="text-center text-xs text-muted-foreground">Or scan this with another phone's camera to connect.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
