import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, PageHeader, SampleTag, Stat } from "@/components/app/bits";
import { formatDateTime, tableLabel } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/reviews")({
  head: () => ({ meta: [
    { title: "Reviews & Feedback | Mahaveer Kitchen" },
    { name: "description", content: "Read guest feedback for Mahaveer Kitchen." },
    { property: "og:title", content: "Reviews & Feedback | Mahaveer Kitchen" },
    { property: "og:description", content: "Read guest feedback for Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ReviewsPage });

const avg = (list: (number | null)[]) => {
  const v = list.filter((n): n is number => n != null);
  return v.length ? (v.reduce((s, n) => s + n, 0) / v.length).toFixed(1) : "-";
};

function ReviewsPage() {
  const feedback = useQuery({ queryKey: ["feedback"], queryFn: async () => (await supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const list = feedback.data ?? [];
  return (
    <>
      <PageHeader title="Reviews & Feedback" description="What guests said after settling their bill. Every guest sees the same Google review button." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Overall" value={`${avg(list.map((f) => f.overall))} / 5`} hint={`${list.length} responses`} />
        <Stat label="Food quality" value={`${avg(list.map((f) => f.food))} / 5`} />
        <Stat label="Service" value={`${avg(list.map((f) => f.service))} / 5`} />
        <Stat label="Ambience" value={`${avg(list.map((f) => f.ambience))} / 5`} />
      </div>
      {list.length === 0 ? <Empty title={feedback.isLoading ? "Loading…" : "No feedback yet"} /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((f) => (
            <li key={f.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex" aria-label={`${f.overall} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= f.overall ? "size-4 fill-primary text-primary" : "size-4 text-border"} />)}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">{f.is_sample && <SampleTag />}{f.table_number ? tableLabel(f.table_number) : ""} · {formatDateTime(f.created_at)}</span>
              </div>
              <p className="mt-3 text-sm">{f.comment ?? <span className="text-muted-foreground">No written comment.</span>}</p>
              <p className="mt-3 text-xs text-muted-foreground">Food {f.food ?? "-"} · Service {f.service ?? "-"} · Ambience {f.ambience ?? "-"}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
