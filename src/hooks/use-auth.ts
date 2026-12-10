import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Enums } from "@/integrations/supabase/types";

export type AppRole = Enums<"app_role">;

/** Who is signed in, their roles and their staff record. Roles only decide what is shown; the backend enforces access. */
export function useStaffSession() {
  const query = useQuery({
    queryKey: ["staff-session"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return { userId: null, email: null, roles: [] as AppRole[], staffId: null, name: "" };
      const [roles, staff] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id),
        supabase.from("staff_members").select("id, name").eq("user_id", user.id).maybeSingle(),
      ]);
      return {
        userId: user.id,
        email: user.email ?? null,
        roles: (roles.data ?? []).map((r) => r.role),
        staffId: staff.data?.id ?? null,
        name: staff.data?.name ?? user.email ?? "",
      };
    },
    staleTime: 60_000,
  });
  const roles = query.data?.roles ?? [];
  const has = (...wanted: AppRole[]) => roles.some((r) => wanted.includes(r));
  return { ...query, session: query.data, roles, has, isAdmin: has("owner", "manager"), isOwner: has("owner") };
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };
}
