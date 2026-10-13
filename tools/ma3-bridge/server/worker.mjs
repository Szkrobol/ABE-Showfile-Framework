// One-shot executor for the MCP front (server.mjs). Reads {action, name, arguments} on stdin, loads the
// CURRENT tools.mjs, runs one list/call through an in-memory MCP pair and prints the result as JSON.
// stdout is reserved for that JSON; anything else must go to stderr.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

const chunks = [];
for await (const c of process.stdin) chunks.push(c);
const req = JSON.parse(Buffer.concat(chunks).toString("utf8"));

const { server } = await import("./tools.mjs");
const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
await server.connect(serverSide);
const client = new Client({ name: "abe-worker", version: "1.0.0" });
await client.connect(clientSide);

const result =
    req.action === "list"
        ? await client.listTools()
        : await client.callTool({ name: req.name, arguments: req.arguments ?? {} }, undefined, {
              timeout: 9 * 60 * 1000, // SDK default is 60 s; ma3_deploy / long tests need more
          });
process.stdout.write(JSON.stringify(result));
process.exit(0);
