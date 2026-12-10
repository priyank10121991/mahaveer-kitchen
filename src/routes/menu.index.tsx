import { createFileRoute } from "@tanstack/react-router";
import { MenuExperience } from "@/components/customer/MenuExperience";

export const Route = createFileRoute("/menu/")({
  head: () => ({
    meta: [
      { title: "Menu | Mahaveer Kitchen" },
      { name: "description", content: "Starters, North Indian, South Indian, Chinese, breads, rice, drinks and desserts. The full pure vegetarian menu at Mahaveer Kitchen." },
      { property: "og:title", content: "Menu | Mahaveer Kitchen" },
      { property: "og:description", content: "The full pure vegetarian menu at Mahaveer Kitchen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <MenuExperience tableToken={null} ctx={null} refreshCtx={() => {}} />,
});
