import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Empty, Field, PageHeader, Pill, SelectBox, VegMark } from "@/components/app/bits";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inventoryQuery, useAction } from "@/lib/staff-data";
import { errorMessage, inr } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/menu")({
  head: () => ({ meta: [
    { title: "Menu & Categories | Mahaveer Kitchen" },
    { name: "description", content: "Manage vegetarian dishes and menu categories at Mahaveer Kitchen." },
    { property: "og:title", content: "Menu & Categories | Mahaveer Kitchen" },
    { property: "og:description", content: "Manage vegetarian dishes and menu categories at Mahaveer Kitchen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: MenuPage });

type Item = Tables<"menu_items"> & {
  menu_item_variants: Tables<"menu_item_variants">[];
  menu_addons: Tables<"menu_addons">[];
  recipe_ingredients: Tables<"recipe_ingredients">[];
};
type Category = Tables<"menu_categories">;

const adminMenuQuery = {
  queryKey: ["admin-menu"],
  queryFn: async () => {
    const [cats, items] = await Promise.all([
      supabase.from("menu_categories").select("*").order("sort_order"),
      supabase.from("menu_items").select("*, menu_item_variants(*), menu_addons(*), recipe_ingredients(*)").order("sort_order"),
    ]);
    if (cats.error ?? items.error) throw new Error((cats.error ?? items.error)?.message);
    return { categories: cats.data ?? [], items: (items.data ?? []) as Item[] };
  },
} as const;
const KEYS = [["admin-menu"], ["public-menu"]];

function MenuPage() {
  const menu = useQuery(adminMenuQuery);
  const [cat, setCat] = useState("all");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);
  const toggle = useAction((a: { id: string; patch: Partial<Pick<Item, "is_available" | "is_bestseller" | "is_special">> }) => supabase.from("menu_items").update(a.patch).eq("id", a.id), { invalidate: KEYS });

  const categories = menu.data?.categories ?? [];
  const items = (menu.data?.items ?? []).filter((i) => cat === "all" || i.category_id === cat);
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "";

  return (
    <>
      <PageHeader
        title="Menu & Categories"
        description="Everything customers see on the menu. Changes go live straight away."
        actions={
          <>
            <Button variant="outline" className="rounded-full" onClick={() => setCatsOpen(true)}>Manage categories</Button>
            <Button className="rounded-full" disabled={categories.length === 0} onClick={() => setEditing("new")}><Plus /> Add dish</Button>
          </>
        }
      />
      <div className="mb-4 max-w-xs">
        <SelectBox value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category" className="bg-card">
          <option value="all">All categories ({menu.data?.items.length ?? 0})</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectBox>
      </div>
      {items.length === 0 ? <Empty title={menu.isLoading ? "Loading menu…" : "No dishes here yet"} /> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3 font-normal">Dish</th><th className="px-4 py-3 font-normal">Category</th><th className="px-4 py-3 text-right font-normal">Price</th>
                <th className="px-4 py-3 font-normal">Prep</th><th className="px-4 py-3 font-normal">Available</th><th className="px-4 py-3 font-normal">Bestseller</th><th className="px-4 py-3 font-normal">Special</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 font-medium"><VegMark /> {i.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {!i.in_stock && <Pill tone="red">Out of stock</Pill>}
                      {i.menu_item_variants.length > 0 && <Pill>{i.menu_item_variants.length} options</Pill>}
                      {i.menu_addons.length > 0 && <Pill>{i.menu_addons.length} extras</Pill>}
                      {i.recipe_ingredients.length > 0 && <Pill tone="blue">Stock linked</Pill>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{catName(i.category_id)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{inr(i.price)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{i.prep_minutes} min</td>
                  <td className="px-4 py-3"><Switch aria-label={`${i.name} available`} checked={i.is_available} onCheckedChange={(v) => toggle.mutate({ id: i.id, patch: { is_available: v } })} /></td>
                  <td className="px-4 py-3"><Switch aria-label={`${i.name} bestseller`} checked={i.is_bestseller} onCheckedChange={(v) => toggle.mutate({ id: i.id, patch: { is_bestseller: v } })} /></td>
                  <td className="px-4 py-3"><Switch aria-label={`${i.name} today's special`} checked={i.is_special} onCheckedChange={(v) => toggle.mutate({ id: i.id, patch: { is_special: v } })} /></td>
                  <td className="px-4 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => setEditing(i)}><Pencil /> Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <DishDialog item={editing === "new" ? null : editing} categories={categories} defaultCategory={cat === "all" ? categories[0]?.id ?? "" : cat} onClose={() => setEditing(null)} />}
      {catsOpen && <CategoriesDialog categories={categories} onClose={() => setCatsOpen(false)} />}
    </>
  );
}

type Row = { name: string; price: string };
type RecipeRow = { inventory_item_id: string; quantity: string };

function DishDialog({ item, categories, defaultCategory, onClose }: { item: Item | null; categories: Category[]; defaultCategory: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const inventory = useQuery(inventoryQuery);
  const [f, setF] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
    price: String(item?.price ?? ""),
    category_id: item?.category_id ?? defaultCategory,
    prep_minutes: String(item?.prep_minutes ?? 15),
    image_url: item?.image_url ?? "",
    is_available: item?.is_available ?? true,
    is_bestseller: item?.is_bestseller ?? false,
    is_special: item?.is_special ?? false,
  });
  const [variants, setVariants] = useState<Row[]>((item?.menu_item_variants ?? []).sort((a, b) => a.sort_order - b.sort_order).map((v) => ({ name: v.name, price: String(v.price) })));
  const [addons, setAddons] = useState<Row[]>((item?.menu_addons ?? []).sort((a, b) => a.sort_order - b.sort_order).map((v) => ({ name: v.name, price: String(v.price) })));
  const [recipe, setRecipe] = useState<RecipeRow[]>((item?.recipe_ingredients ?? []).map((r) => ({ inventory_item_id: r.inventory_item_id, quantity: String(r.quantity) })));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const path = `dishes/${crypto.randomUUID()}.${file.name.split(".").pop() ?? "jpg"}`;
      const up = await supabase.storage.from("menu-images").upload(path, file, { cacheControl: "31536000" });
      if (up.error) throw up.error;
      const signed = await supabase.storage.from("menu-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (signed.error) throw signed.error;
      setF((p) => ({ ...p, image_url: signed.data.signedUrl }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const price = Number(f.price);
    if (!f.name.trim() || !f.category_id || !(price >= 0) || f.price === "") { toast.error("Please enter a name, category and price."); return; }
    setBusy(true);
    try {
      const payload = {
        name: f.name.trim(), description: f.description.trim(), price, category_id: f.category_id,
        prep_minutes: Math.max(0, Math.round(Number(f.prep_minutes) || 0)), image_url: f.image_url || null,
        is_available: f.is_available, is_bestseller: f.is_bestseller, is_special: f.is_special,
      };
      const res = item ? await supabase.from("menu_items").update(payload).eq("id", item.id).select("id").single() : await supabase.from("menu_items").insert(payload).select("id").single();
      if (res.error) throw res.error;
      const id = res.data.id;
      const v = variants.filter((r) => r.name.trim() && r.price !== "").map((r, i) => ({ menu_item_id: id, name: r.name.trim(), price: Number(r.price), sort_order: i }));
      const a = addons.filter((r) => r.name.trim()).map((r, i) => ({ menu_item_id: id, name: r.name.trim(), price: Number(r.price) || 0, sort_order: i }));
      const rc = recipe.filter((r) => r.inventory_item_id && Number(r.quantity) > 0).map((r) => ({ menu_item_id: id, inventory_item_id: r.inventory_item_id, quantity: Number(r.quantity) }));
      for (const step of [
        supabase.from("menu_item_variants").delete().eq("menu_item_id", id),
        supabase.from("menu_addons").delete().eq("menu_item_id", id),
        supabase.from("recipe_ingredients").delete().eq("menu_item_id", id),
      ]) { const r = await step; if (r.error) throw r.error; }
      if (v.length) { const r = await supabase.from("menu_item_variants").insert(v); if (r.error) throw r.error; }
      if (a.length) { const r = await supabase.from("menu_addons").insert(a); if (r.error) throw r.error; }
      if (rc.length) { const r = await supabase.from("recipe_ingredients").insert(rc); if (r.error) throw r.error; }
      toast.success(item ? "Dish updated" : "Dish added");
      for (const k of KEYS) void queryClient.invalidateQueries({ queryKey: k });
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = useAction(() => supabase.from("menu_items").delete().eq("id", item?.id ?? ""), { success: "Dish deleted", invalidate: KEYS });
  const rows = (list: Row[], set: (r: Row[]) => void, placeholder: string) => (
    <div className="space-y-2">
      {list.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2">
          <Input value={r.name} placeholder={placeholder} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="bg-background" />
          <Input type="number" min={0} value={r.price} placeholder="₹" onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} className="bg-background" />
          <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => set(list.filter((_, j) => j !== i))}><Trash2 /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" className="rounded-full" onClick={() => set([...list, { name: "", price: "" }])}><Plus /> Add</Button>
    </div>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-surface sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${item.name}` : "Add a dish"}</DialogTitle>
          <DialogDescription>All dishes are vegetarian. Prices are in rupees.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dish name"><Input value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} className="bg-background" /></Field>
          <Field label="Category">
            <SelectBox value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectBox>
          </Field>
          <Field label="Price (₹)"><Input type="number" min={0} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="bg-background" /></Field>
          <Field label="Preparation time (minutes)"><Input type="number" min={0} value={f.prep_minutes} onChange={(e) => setF({ ...f, prep_minutes: e.target.value })} className="bg-background" /></Field>
          <Field label="Description" className="sm:col-span-2"><Textarea value={f.description} maxLength={300} onChange={(e) => setF({ ...f, description: e.target.value })} className="bg-background" /></Field>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-medium">Photo</p>
            <div className="flex flex-wrap items-center gap-3">
              {f.image_url ? <img src={f.image_url} alt="" width={96} height={72} className="h-18 w-24 rounded-xl object-cover" /> : <div className="flex h-18 w-24 items-center justify-center rounded-xl bg-secondary text-xs text-muted-foreground">Category photo</div>}
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <label className="cursor-pointer"><ImagePlus /> {uploading ? "Uploading…" : "Upload photo"}<input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); }} /></label>
              </Button>
              {f.image_url && <Button variant="ghost" size="sm" onClick={() => setF({ ...f, image_url: "" })}>Remove</Button>}
            </div>
          </div>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            {([["is_available", "Available"], ["is_bestseller", "Bestseller"], ["is_special", "Today's special"]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><Switch checked={f[k]} onCheckedChange={(v) => setF({ ...f, [k]: v })} /> {label}</label>
            ))}
          </div>
          <div className="space-y-2"><p className="text-sm font-medium">Variations <span className="font-normal text-muted-foreground">(each with its own price)</span></p>{rows(variants, setVariants, "Half, Full…")}</div>
          <div className="space-y-2"><p className="text-sm font-medium">Optional extras <span className="font-normal text-muted-foreground">(added to the price)</span></p>{rows(addons, setAddons, "Extra cheese…")}</div>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-medium">Ingredients used per portion <span className="font-normal text-muted-foreground">(optional, deducts stock and marks the dish out of stock automatically)</span></p>
            {recipe.map((r, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] gap-2">
                <SelectBox value={r.inventory_item_id} onChange={(e) => setRecipe(recipe.map((x, j) => (j === i ? { ...x, inventory_item_id: e.target.value } : x)))}>
                  <option value="">Choose ingredient</option>
                  {(inventory.data ?? []).map((inv) => <option key={inv.id} value={inv.id}>{inv.name} ({inv.unit})</option>)}
                </SelectBox>
                <Input type="number" min={0} step="0.01" value={r.quantity} placeholder="Qty" onChange={(e) => setRecipe(recipe.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} className="bg-background" />
                <Button variant="ghost" size="icon" aria-label="Remove ingredient" onClick={() => setRecipe(recipe.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => setRecipe([...recipe, { inventory_item_id: "", quantity: "" }])}><Plus /> Add ingredient</Button>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {item ? <ConfirmButton size="default" onConfirm={() => { remove.mutate(undefined); onClose(); }} confirmLabel="Delete this dish for good"><Trash2 /> Delete</ConfirmButton> : <span />}
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={busy || uploading} onClick={save}>{busy ? "Saving…" : "Save dish"}</Button></div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoriesDialog({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState("");
  const add = useAction(() => supabase.from("menu_categories").insert({ name: name.trim(), sort_order: Math.max(0, ...categories.map((c) => c.sort_order)) + 1 }), { success: "Category added", invalidate: KEYS });
  const update = useAction((a: { id: string; patch: Partial<Pick<Category, "name" | "sort_order" | "is_active">> }) => supabase.from("menu_categories").update(a.patch).eq("id", a.id), { invalidate: KEYS });
  const remove = useAction((id: string) => supabase.from("menu_categories").delete().eq("id", id), { success: "Category deleted", invalidate: KEYS });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-surface sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>Rename, reorder or hide categories. Deleting a category also deletes its dishes.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {categories.map((c) => (
            <li key={c.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto_auto] items-center gap-2">
              <Input type="number" aria-label={`${c.name} position`} defaultValue={c.sort_order} onBlur={(e) => Number(e.target.value) !== c.sort_order && update.mutate({ id: c.id, patch: { sort_order: Number(e.target.value) || 0 } })} className="bg-background" />
              <Input aria-label="Category name" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== c.name && update.mutate({ id: c.id, patch: { name: e.target.value.trim() } })} className="bg-background" />
              <Switch aria-label={`${c.name} visible`} checked={c.is_active} onCheckedChange={(v) => update.mutate({ id: c.id, patch: { is_active: v } })} />
              <ConfirmButton size="icon" onConfirm={() => remove.mutate(c.id)} confirmLabel="Delete?"><Trash2 /></ConfirmButton>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 border-t border-border pt-4">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="bg-background" />
          <Button disabled={!name.trim() || add.isPending} onClick={() => { add.mutate(undefined); setName(""); }}><Plus /> Add</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
