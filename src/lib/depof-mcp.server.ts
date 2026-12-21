const DEPOF_MCP_URL = "https://depofmcp.lovable.app/mcp";

export interface DepofMcpTool {
  name: string;
  title?: string;
  description?: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, unknown>;
}

interface JsonRpcEnvelope {
  id?: number | string;
  result?: Record<string, unknown>;
  error?: { code?: number; message?: string; data?: unknown };
}

export interface DepofMcpConnection {
  instructions: string;
  tools: DepofMcpTool[];
  callTool: (name: string, args: Record<string, unknown>, signal?: AbortSignal) => Promise<string>;
}

function parseJsonRpcBody(body: string, contentType: string, requestId: number | string): JsonRpcEnvelope {
  const jsonValues: unknown[] = [];

  if (contentType.includes("text/event-stream")) {
    for (const block of body.split(/\r?\n\r?\n/)) {
      const data = block
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (data && data !== "[DONE]") jsonValues.push(JSON.parse(data) as unknown);
    }
  } else if (body.trim()) {
    jsonValues.push(JSON.parse(body) as unknown);
  }

  const matching = jsonValues.find(
    (value): value is JsonRpcEnvelope =>
      typeof value === "object" &&
      value !== null &&
      "id" in value &&
      (value.id === requestId || String(value.id) === String(requestId)),
  );

  if (!matching) throw new Error("Depof no devolvió una respuesta MCP válida.");
  if (matching.error) throw new Error(matching.error.message ?? "Depof rechazó la llamada MCP.");
  return matching;
}

function getToolList(result: Record<string, unknown> | undefined): DepofMcpTool[] {
  const tools = result?.["tools"];
  if (!Array.isArray(tools)) throw new Error("Depof no devolvió una lista de herramientas válida.");

  return tools.flatMap((tool): DepofMcpTool[] => {
    if (typeof tool !== "object" || tool === null) return [];
    const record = tool as Record<string, unknown>;
    const name = record["name"];
    const inputSchema = record["inputSchema"];
    if (typeof name !== "string" || typeof inputSchema !== "object" || inputSchema === null) return [];
    const title = record["title"];
    const description = record["description"];
    const annotations = record["annotations"];
    return [{
      name,
      ...(typeof title === "string" ? { title } : {}),
      ...(typeof description === "string" ? { description } : {}),
      inputSchema: inputSchema as Record<string, unknown>,
      ...(typeof annotations === "object" && annotations !== null
        ? { annotations: annotations as Record<string, unknown> }
        : {}),
    }];
  });
}

function stringifyToolResult(result: Record<string, unknown> | undefined): string {
  const serialized = JSON.stringify(result ?? { isError: true, content: [{ type: "text", text: "Respuesta vacía de Depof." }] });
  const maxLength = 36_000;
  return serialized.length > maxLength
    ? `${serialized.slice(0, maxLength)}\n[Respuesta recortada para mantener manejable la conversación.]`
    : serialized;
}

export async function connectDepofMcp(signal?: AbortSignal): Promise<DepofMcpConnection> {
  let nextId = 1;
  let sessionId: string | null = null;

  const request = async (message: Record<string, unknown>, id?: number): Promise<JsonRpcEnvelope | null> => {
    const headers = new Headers({
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    });
    if (sessionId) headers.set("Mcp-Session-Id", sessionId);

    const response = await fetch(DEPOF_MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(message),
      ...(signal ? { signal } : {}),
    });
    const responseSessionId = response.headers.get("Mcp-Session-Id");
    if (responseSessionId) sessionId = responseSessionId;
    if (!response.ok) {
      throw new Error(`Depof respondió con el estado ${response.status}.`);
    }

    const body = await response.text();
    if (id === undefined) return null;
    return parseJsonRpcBody(body, response.headers.get("Content-Type") ?? "", id);
  };

  const initializeId = nextId++;
  const initialized = await request({
    jsonrpc: "2.0",
    id: initializeId,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "Depof AI Studio", version: "0.1.0" },
    },
  }, initializeId);

  await request({ jsonrpc: "2.0", method: "notifications/initialized" });

  const listId = nextId++;
  const listResponse = await request({
    jsonrpc: "2.0",
    id: listId,
    method: "tools/list",
    params: {},
  }, listId);
  const instructions = initialized?.result?.["instructions"];
  const tools = getToolList(listResponse?.result);
  const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));

  return {
    instructions: typeof instructions === "string" ? instructions : "",
    tools,
    callTool: async (name, args, toolSignal) => {
      if (!toolsByName.has(name)) throw new Error("La herramienta solicitada no aparece en el catálogo actual de Depof.");
      const callId = nextId++;
      const result = await request({
        jsonrpc: "2.0",
        id: callId,
        method: "tools/call",
        params: { name, arguments: args },
      }, callId);
      return stringifyToolResult(result?.result);
    },
  };
}

export function getMcpEventJson(body: string, contentType: string, requestId: number | string): JsonRpcEnvelope {
  return parseJsonRpcBody(body, contentType, requestId);
}