import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { QrCode } from "lucide-react";
import { MenuExperience } from "@/components/customer/MenuExperience";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { getTableContext, rememberTableToken } from "@/lib/customer-api";

export const Route = createFileRoute("/menu/$tableToken")({
  head: () => ({
    meta: [
      { title: "Order from your table | Mahaveer Kitchen" },
      { name: "description", content: "Browse the menu and order from your table at Mahaveer Kitchen." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Order from your table | Mahaveer Kitchen" },
      { property: "og:description", content: "Browse the menu and order from your table." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TableMenu,
});

function TableMenu() {
  const { tableToken } = Route.useParams();
  const ctx = useQuery({
    queryKey: ["table-context", tableToken],
    queryFn: () => getTableContext(tableToken),
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (ctx.data) rememberTableToken(tableToken);
  }, [ctx.data, tableToken]);

  if (ctx.isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><Logo className="animate-pulse" /></div>;
  }
  if (!ctx.data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <Logo />
        <QrCode className="size-10 text-muted-foreground" />
        <div>
          <h1 className="text-xl font-semibold">This QR code isn't active</h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {ctx.isError ? "We couldn't reach the restaurant. Please check your connection and try again." : "Please scan the code on your table again, or ask our staff for help."}
          </p>
        </div>
        <Button asChild variant="outline" className="rounded-full"><Link to="/menu">Browse the menu</Link></Button>
      </div>
    );
  }
  return <MenuExperience tableToken={tableToken} ctx={ctx.data} refreshCtx={() => void ctx.refetch()} />;
}
