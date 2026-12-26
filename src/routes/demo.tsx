import { createFileRoute } from "@tanstack/react-router";
import { DemoDashboard } from "@/components/app/DemoDashboard";

export const Route = createFileRoute("/demo")({
  validateSearch: (search: Record<string, unknown>): { view?: string } => {
    const view = search["view"];
    return typeof view === "string" ? { view } : {};
  },
  head: () => ({
    meta: [
      { title: "Portfolio demo | Mahaveer Kitchen" },
      {
        name: "description",
        content:
          "Explore every Mahaveer Kitchen dashboard module with read-only, clearly labelled sample data.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Portfolio demo | Mahaveer Kitchen" },
      {
        property: "og:description",
        content:
          "Explore every Mahaveer Kitchen dashboard module with read-only, clearly labelled sample data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const search = Route.useSearch();
  return <DemoDashboard requestedView={search.view} />;
}
