import { describe, expect, it } from "vitest";

import { getMcpEventJson } from "../lib/depof-mcp.server";

describe("Depof MCP response parsing", () => {
  it("reads JSON-RPC responses from a Streamable HTTP SSE event", () => {
    const result = getMcpEventJson(
      'event: message\ndata: {"jsonrpc":"2.0","id":7,"result":{"tools":[]}}\n\n',
      "text/event-stream",
      7,
    );

    expect(result.result).toEqual({ tools: [] });
  });

  it("accepts a direct JSON response and rejects unrelated request ids", () => {
    expect(getMcpEventJson('{"jsonrpc":"2.0","id":"abc","result":{"ok":true}}', "application/json", "abc").result)
      .toEqual({ ok: true });
    expect(() => getMcpEventJson('{"jsonrpc":"2.0","id":1,"result":{}}', "application/json", 2))
      .toThrow("Depof no devolvió una respuesta MCP válida.");
  });

  it("surfaces MCP JSON-RPC errors without treating them as successful tool output", () => {
    expect(() => getMcpEventJson(
      'data: {"jsonrpc":"2.0","id":3,"error":{"code":-32601,"message":"Method not found"}}\n\n',
      "text/event-stream",
      3,
    )).toThrow("Method not found");
  });
});