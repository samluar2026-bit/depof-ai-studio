import { createFileRoute } from "@tanstack/react-router";
import { ChatApp } from "@/components/ChatApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Depof AI — tu agente de depof" },
      {
        name: "description",
        content: "Chatea con Depof AI: lista tus proyectos, crea webs en depof y publícalas.",
      },
      { property: "og:title", content: "Depof AI — tu agente de depof" },
      {
        property: "og:description",
        content: "Chatea con Depof AI: lista tus proyectos, crea webs en depof y publícalas.",
      },
    ],
  }),
  component: ChatApp,
});
