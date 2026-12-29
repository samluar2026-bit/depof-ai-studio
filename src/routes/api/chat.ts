// POST /api/chat → eventos del agente en NDJSON (una línea JSON por evento).
import { createFileRoute } from "@tanstack/react-router";
import { runDepofAgent, type AgentEvent, type ChatTurn } from "@/lib/agent.server";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { name?: unknown; messages?: unknown };
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return Response.json({ error: "JSON no válido" }, { status: 400 });
        }
        const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
        const incoming = Array.isArray(body.messages) ? body.messages : [];
        const hasInvalidImage = incoming.some((m) => {
          if (!m || typeof m !== "object" || !Array.isArray((m as ChatTurn).images)) return false;
          const images = (m as ChatTurn).images!;
          return images.length > 3 || images.some((image) =>
            typeof image !== "string" ||
            !/^data:image\/(jpeg|png|webp);base64,/.test(image) ||
            image.length > 1_000_000,
          );
        });
        if (hasInvalidImage) {
          return Response.json(
            { error: "Una imagen no se pudo adjuntar correctamente o supera el límite. Vuelve a seleccionarla." },
            { status: 413 },
          );
        }
        const history = incoming
          .filter(
            (m): m is ChatTurn =>
              !!m &&
              typeof m === "object" &&
              ((m as ChatTurn).role === "user" || (m as ChatTurn).role === "assistant") &&
              typeof (m as ChatTurn).text === "string" &&
              (!((m as ChatTurn).images) || Array.isArray((m as ChatTurn).images)),
          )
          .slice(-30);
        if (!name || !history.length || history[history.length - 1]!.role !== "user")
          return Response.json({ error: "Falta tu nombre o tu mensaje." }, { status: 400 });

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const emit = (event: AgentEvent) =>
              controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
            try {
              await runDepofAgent(history, name, emit, request.signal);
            } catch (error) {
              console.error("Depof AI", error);
              const msg = (error as Error).message ?? "";
              emit({
                type: "error",
                text: /402|payment|credit/i.test(msg)
                  ? "Se acabaron los créditos de IA por ahora. Inténtalo más tarde."
                  : /429|rate/i.test(msg)
                    ? "Hay muchas peticiones ahora mismo. Espera unos segundos e inténtalo otra vez."
                    : "Tuve un problema al responder. Inténtalo otra vez.",
              });
            } finally {
              controller.close();
            }
          },
        });
        return new Response(stream, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
