import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Empty, Field, PageHeader, Panel, Pill, SampleTag, SelectBox, Stat } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { attendanceOpenQuery, staffQuery, tablesQuery, useAction } from "@/lib/staff-data";
import { useLiveTables } from "@/hooks/use-realtime";
import { errorMessage, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/staff")({
  head: () => ({ meta: [
    { title: "Staff Management | Mahaveer Kitchen" },
    { name: "description", content: "Manage Mahaveer Kitchen staff, shifts and attendance." },
    { property: "og:title", content: "Staff Management | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage Mahaveer Kitchen staff, shifts and attendance." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: StaffPage });

type Staff = Tables<"staff_members">;
const ROLES = [["manager", "Manager"], ["chef", "Chef"], ["kitchen_assistant", "Kitchen Assistant"], ["waiter", "Waiter"], ["cashier", "Cashier"]] as const;
const ROLE_LABEL: Record<string, string> = Object.fromEntries(ROLES);
const PERMISSIONS = [
  ["Owner", "Everything, including settings, reports and staff."],
  ["Manager", "Orders, tables, menu, inventory, staff, payments and reports. No restaurant settings."],
  ["Chef / Kitchen Assistant", "Kitchen display only: start cooking, mark ready and served. No bills or reports."],
  ["Waiter", "Waiter view: assigned tables, requests, serving and collecting cash."],
  ["Cashier", "Waiter view: bills and confirming cash payments."],
];
const KEYS = [["staff"], ["attendance"], ["tables"]];

function StaffPage() {
  const staff = useQuery(staffQuery);
  const open = useQuery(attendanceOpenQuery);
  const tables = useQuery(tablesQuery);
  const log = useQuery({
    queryKey: ["attendance", "log"],
    queryFn: async () => (await supabase.from("staff_attendance").select("*, staff_members(name)").order("clock_in", { ascending: false }).limit(30)).data ?? [],
  });
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  useLiveTables(["staff_attendance"], [["attendance"]]);

  const clock = useAction((a: { id: string; action: "in" | "out" }) => supabase.rpc("staff_clock", { _staff_id: a.id, _action: a.action }), { success: (a) => (a.action === "in" ? "Clocked in" : "Clocked out"), invalidate: KEYS });
  const setActive = useAction((a: { id: string; active: boolean }) => supabase.from("staff_members").update({ is_active: a.active }).eq("id", a.id), { success: (a) => (a.active ? "Staff member enabled" : "Staff member disabled"), invalidate: KEYS });

  const list = staff.data ?? [];
  const onShift = new Set((open.data ?? []).map((a) => a.staff_id));
  const shiftList = list.filter((s) => onShift.has(s.id));

  return (
    <>
      <PageHeader title="Staff Management" description="Your team, their shifts and who can access what." actions={<Button className="rounded-full" onClick={() => setEditing("new")}><Plus /> Add staff</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="On shift now" value={shiftList.length} hint={shiftList.map((s) => s.name).join(", ") || "Nobody clocked in"} />
        <Stat label="Active kitchen staff" value={shiftList.filter((s) => ["chef", "kitchen_assistant"].includes(s.role)).length} />
        <Stat label="Waiters on shift" value={shiftList.filter((s) => s.role === "waiter").length} />
        <Stat label="Team size" value={list.filter((s) => s.is_active).length} hint={`${list.filter((s) => !s.is_active).length} inactive`} />
      </div>

      {list.length === 0 ? <Empty title={staff.isLoading ? "Loading…" : "No staff yet"} hint="Add your team so they can sign in with their own email." /> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-border">
              <th className="px-4 py-3 font-normal">Name</th><th className="px-4 py-3 font-normal">Role</th><th className="px-4 py-3 font-normal">Contact</th><th className="px-4 py-3 font-normal">Shift</th><th className="px-4 py-3 font-normal">Tables</th><th className="px-4 py-3 font-normal">Active</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3"><span className="flex flex-wrap items-center gap-2 font-medium">{s.name}{onShift.has(s.id) && <Pill tone="green">On shift</Pill>}{s.is_sample && <SampleTag />}</span><span className="text-xs text-muted-foreground">{s.user_id ? "Has a sign-in" : "Has not signed up yet"}</span></td>
                  <td className="px-4 py-3">{ROLE_LABEL[s.role]}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.phone}<span className="block text-xs">{s.email}</span></td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{s.shift_start && s.shift_end ? `${s.shift_start.slice(0, 5)} to ${s.shift_end.slice(0, 5)}` : "-"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{(tables.data ?? []).filter((t) => t.waiter_id === s.id).map((t) => t.number).join(", ") || "-"}</td>
                  <td className="px-4 py-3"><Switch aria-label={`${s.name} active`} checked={s.is_active} onCheckedChange={(v) => setActive.mutate({ id: s.id, active: v })} /></td>
                  <td className="px-4 py-3"><span className="flex justify-end gap-1">
                    <Button size="sm" variant="outline" className="rounded-full" disabled={!s.is_active || clock.isPending} onClick={() => clock.mutate({ id: s.id, action: onShift.has(s.id) ? "out" : "in" })}>{onShift.has(s.id) ? "Clock out" : "Clock in"}</Button>
                    <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Attendance and activity">
          <ul className="space-y-2 text-sm">
            {(log.data ?? []).map((a) => <li key={a.id} className="flex justify-between gap-3"><span className="font-medium">{a.staff_members?.name}</span><span className="text-xs text-muted-foreground">{formatDateTime(a.clock_in)} to {a.clock_out ? formatDateTime(a.clock_out) : "still on shift"}</span></li>)}
            {log.data?.length === 0 && <li className="text-muted-foreground">No attendance recorded.</li>}
          </ul>
        </Panel>
        <Panel title="What each role can do">
          <dl className="space-y-3 text-sm">{PERMISSIONS.map(([r, d]) => <div key={r}><dt className="font-medium">{r}</dt><dd className="text-muted-foreground">{d}</dd></div>)}</dl>
          <p className="mt-4 text-xs text-muted-foreground">Staff get their access automatically when they create an account with the email you saved here.</p>
        </Panel>
      </div>
      {editing && <StaffDialog staff={editing === "new" ? null : editing} tables={tables.data ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}

function StaffDialog({ staff, tables, onClose }: { staff: Staff | null; tables: Tables<"tables">[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [f, setF] = useState({ name: staff?.name ?? "", phone: staff?.phone ?? "", email: staff?.email ?? "", role: staff?.role ?? "waiter", shift_start: staff?.shift_start?.slice(0, 5) ?? "11:00", shift_end: staff?.shift_end?.slice(0, 5) ?? "23:00", is_active: staff?.is_active ?? true });
  const [assigned, setAssigned] = useState<string[]>(tables.filter((t) => staff && t.waiter_id === staff.id).map((t) => t.id));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const payload = { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim().toLowerCase() || null, role: f.role, shift_start: f.shift_start || null, shift_end: f.shift_end || null, is_active: f.is_active };
      const res = staff ? await supabase.from("staff_members").update(payload).eq("id", staff.id).select("id").single() : await supabase.from("staff_members").insert(payload).select("id").single();
      if (res.error) throw res.error;
      const id = res.data.id;
      const before = tables.filter((t) => t.waiter_id === id).map((t) => t.id);
      const wanted = f.role === "waiter" ? assigned : [];
      const drop = before.filter((t) => !wanted.includes(t));
      const add = wanted.filter((t) => !before.includes(t));
      if (drop.length) { const r = await supabase.from("tables").update({ waiter_id: null }).in("id", drop); if (r.error) throw r.error; }
      if (add.length) { const r = await supabase.from("tables").update({ waiter_id: id }).in("id", add); if (r.error) throw r.error; }
      toast.success(staff ? "Staff member updated" : "Staff member added");
      for (const k of KEYS) void queryClient.invalidateQueries({ queryKey: k });
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-surface sm:max-w-lg">
        <DialogHeader><DialogTitle>{staff ? `Edit ${staff.name}` : "Add a staff member"}</DialogTitle><DialogDescription>They sign in by creating an account with this email.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name" className="col-span-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="bg-background" /></Field>
          <Field label="Phone"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="bg-background" /></Field>
          <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="bg-background" /></Field>
          <Field label="Role"><SelectBox value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{ROLES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</SelectBox></Field>
          <label className="flex items-end gap-2 pb-2 text-sm"><Switch checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v })} /> Active</label>
          <Field label="Shift starts"><Input type="time" value={f.shift_start} onChange={(e) => setF({ ...f, shift_start: e.target.value })} className="bg-background" /></Field>
          <Field label="Shift ends"><Input type="time" value={f.shift_end} onChange={(e) => setF({ ...f, shift_end: e.target.value })} className="bg-background" /></Field>
          {f.role === "waiter" && (
            <div className="col-span-2 space-y-2">
              <p className="text-sm font-medium">Assigned tables</p>
              <div className="flex flex-wrap gap-2">
                {tables.map((t) => (
                  <button key={t.id} type="button" aria-pressed={assigned.includes(t.id)} onClick={() => setAssigned((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))} className={`size-10 rounded-xl border text-sm tabular-nums ${assigned.includes(t.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{t.number}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={!f.name.trim() || busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
