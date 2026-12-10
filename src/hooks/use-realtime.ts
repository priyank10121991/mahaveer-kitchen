import { useEffect, useRef } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Staff screens: refetch the given queries when any of the tables change (one debounced refetch per burst). */
export function useLiveTables(tables: string[], keys: QueryKey[], onEvent?: (table: string, type: "INSERT" | "UPDATE" | "DELETE", row: Record<string, unknown>) => void) {
  const queryClient = useQueryClient();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const tablesKey = tables.join(",");
  const keysKey = JSON.stringify(keys);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refetch = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        for (const key of JSON.parse(keysKey) as QueryKey[]) void queryClient.invalidateQueries({ queryKey: key });
      }, 250);
    };
    let channel = supabase.channel(`live-${tablesKey}-${Math.random().toString(36).slice(2)}`);
    if (!tablesKey) return;
    for (const table of tablesKey.split(",")) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        if (payload.eventType !== "DELETE") onEventRef.current?.(table, payload.eventType, payload.new as Record<string, unknown>);
        refetch();
      });
    }
    channel.subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, tablesKey, keysKey]);
}

/** Customer screens: listen on the secret topic for one order or bill and call back when it changes. */
export function useBroadcast(topic: string | null, onEvent: () => void) {
  const ref = useRef(onEvent);
  ref.current = onEvent;
  useEffect(() => {
    if (!topic) return;
    let subscribedOnce = false;
    const channel = supabase
      .channel(topic)
      .on("broadcast", { event: "*" }, () => ref.current())
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        if (subscribedOnce) ref.current();
        subscribedOnce = true;
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [topic]);
}

/** Short two-tone chime for new orders and requests. Browsers allow it after the first tap on the page. */
export function playChime() {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.start(start);
      osc.stop(start + 0.4);
    });
    setTimeout(() => void ctx.close(), 1200);
  } catch {
    // sound is optional
  }
}
