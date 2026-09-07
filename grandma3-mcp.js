#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

// Konfiguracja
const MA3_IPC_DIR = "C:\\ProgramData\\MA3";
const MA3_PLUGIN_DIR = "C:\\ProgramData\\MALightingTechnology\\gma3_2.4.2\\shared\\resource\\lib_plugins\\mcp_server";
const SHOWFILE_DIR = "D:\\Desktop\\template_showfile";

// Inicjalizacja serwera
const server = new Server(
  {
    name: "grandma3-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// ============= NARZĘDZIA (Tools) =============

const tools = [
  {
    name: "execute_ma3_command",
    description: "Wykonaj komendę w GrandMA3 command line (np: 'Fixture 1', 'Store Cue 1')",
    inputSchema: {
      type: "object",
      properties: {
        command: {
          type: "string",
          description: "Komenda MA3 do wykonania",
        },
      },
      required: ["command"],
    },
  },
  {
    name: "create_lua_plugin",
    description: "Utwórz nowy plugin LUA dla GrandMA3",
    inputSchema: {
      type: "object",
      properties: {
        plugin_name: {
          type: "string",
          description: "Nazwa pluginu (np: ColorPicker, CustomMacro)",
        },
        lua_code: {
          type: "string",
          description: "Kod LUA pluginu",
        },
        description: {
          type: "string",
          description: "Opis pluginu",
        },
      },
      required: ["plugin_name", "lua_code"],
    },
  },
  {
    name: "list_plugins",
    description: "Wylistuj wszystkie pluginy w folderze lib_plugins",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "read_plugin",
    description: "Przeczytaj kod LUA istniejącego pluginu",
    inputSchema: {
      type: "object",
      properties: {
        plugin_name: {
          type: "string",
          description: "Nazwa pluginu (bez .lua)",
        },
      },
      required: ["plugin_name"],
    },
  },
  {
    name: "modify_plugin",
    description: "Zmodyfikuj istniejący plugin LUA",
    inputSchema: {
      type: "object",
      properties: {
        plugin_name: {
          type: "string",
          description: "Nazwa pluginu (bez .lua)",
        },
        lua_code: {
          type: "string",
          description: "Nowy kod LUA",
        },
      },
      required: ["plugin_name", "lua_code"],
    },
  },
  {
    name: "delete_plugin",
    description: "Usuń plugin z folderu lib_plugins",
    inputSchema: {
      type: "object",
      properties: {
        plugin_name: {
          type: "string",
          description: "Nazwa pluginu (bez .lua)",
        },
      },
      required: ["plugin_name"],
    },
  },
  {
    name: "list_showfile_files",
    description: "Wylistuj wszystkie pliki w folderze showfile",
    inputSchema: {
      type: "object",
      properties: {
        folder: {
          type: "string",
          description: "Podfolder do przeszukania (domyślnie root)",
        },
      },
      required: [],
    },
  },
  {
    name: "read_showfile_file",
    description: "Przeczytaj plik z folderu showfile",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Relatywna ścieżka do pliku",
        },
      },
      required: ["filepath"],
    },
  },
  {
    name: "create_showfile_file",
    description: "Utwórz nowy plik w folderze showfile",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Relatywna ścieżka do pliku",
        },
        content: {
          type: "string",
          description: "Zawartość pliku",
        },
      },
      required: ["filepath", "content"],
    },
  },
  {
    name: "modify_showfile_file",
    description: "Zmodyfikuj plik w folderze showfile",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Relatywna ścieżka do pliku",
        },
        content: {
          type: "string",
          description: "Nowa zawartość pliku",
        },
      },
      required: ["filepath", "content"],
    },
  },
  {
    name: "get_ma3_status",
    description: "Sprawdź status połączenia z GrandMA3",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "get_gma3_version",
    description: "Pobierz wersję zainstalowanej GrandMA3",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
];

// ============= IMPLEMENTACJA NARZĘDZI =============

function sendCommandToMA3(command) {
  try {
    const commandFile = path.join(MA3_IPC_DIR, "mcp_command.txt");
    const responseFile = path.join(MA3_IPC_DIR, "mcp_response.txt");

    fs.writeFileSync(commandFile, command, "utf-8");

    let attempts = 0;
    while (attempts < 50) {
      try {
        const response = fs.readFileSync(responseFile, "utf-8");
        if (response && response.trim() !== "") {
          fs.writeFileSync(responseFile, "", "utf-8");
          return response;
        }
      } catch {
        // Plik jeszcze nie istnieje
      }
      attempts++;
      execSync("timeout /t 1 /nobreak >nul", { shell: true });
    }

    return "Timeout: Brak odpowiedzi od GrandMA3";
  } catch (error) {
    return `Błąd wysyłania komendy: ${error}`;
  }
}

function createLuaPlugin(pluginName, luaCode, description = "") {
  try {
    const luaFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.lua`);
    fs.writeFileSync(luaFile, luaCode, "utf-8");

    const xmlFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.xml`);
    const xmlContent = `<?xml version="1.0" encoding="utf-8"?>
<MA xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://schemas.malighting.de/grandma3/xml/MA" xsi:schemaLocation="http://schemas.malighting.de/grandma3/xml/MA http://schemas.malighting.de/grandma3/xml/MA.xsd" major_vers="1" minor_vers="0" stream_vers="1">
  <Info datetime="$(date)" showfile="lua" />
  <Plugin index="1" name="${pluginName}" description="${description}">
    <ComponentLua index="1">
      <Installed>Yes</Installed>
      <FileName>${pluginName}.lua</FileName>
    </ComponentLua>
  </Plugin>
</MA>`;

    fs.writeFileSync(xmlFile, xmlContent, "utf-8");
    return `✅ Plugin '${pluginName}' created:\n- ${luaFile}\n- ${xmlFile}`;
  } catch (error) {
    return `❌ Błąd tworzenia pluginu: ${error}`;
  }
}

function listPlugins() {
  try {
    if (!fs.existsSync(MA3_PLUGIN_DIR)) {
      return `❌ Folder pluginów nie istnieje: ${MA3_PLUGIN_DIR}`;
    }

    const files = fs.readdirSync(MA3_PLUGIN_DIR);
    const luaFiles = files.filter((f) => f.endsWith(".lua"));

    if (luaFiles.length === 0) {
      return "Brak pluginów w folderze";
    }

    return `Pluginy w folderze:\n${luaFiles.map((f) => `- ${f}`).join("\n")}`;
  } catch (error) {
    return `❌ Błąd listowania pluginów: ${error}`;
  }
}

function readPlugin(pluginName) {
  try {
    const luaFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.lua`);

    if (!fs.existsSync(luaFile)) {
      return `❌ Plugin nie znaleziony: ${luaFile}`;
    }

    const content = fs.readFileSync(luaFile, "utf-8");
    return `=== ${pluginName}.lua ===\n${content}`;
  } catch (error) {
    return `❌ Błąd czytania pluginu: ${error}`;
  }
}

function modifyPlugin(pluginName, luaCode) {
  try {
    const luaFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.lua`);

    if (!fs.existsSync(luaFile)) {
      return `❌ Plugin nie znaleziony: ${luaFile}`;
    }

    fs.writeFileSync(luaFile, luaCode, "utf-8");
    return `✅ Plugin '${pluginName}' zaktualizowany`;
  } catch (error) {
    return `❌ Błąd modyfikacji pluginu: ${error}`;
  }
}

function deletePlugin(pluginName) {
  try {
    const luaFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.lua`);
    const xmlFile = path.join(MA3_PLUGIN_DIR, `${pluginName}.xml`);

    let deleted = "";

    if (fs.existsSync(luaFile)) {
      fs.unlinkSync(luaFile);
      deleted += `- ${luaFile}\n`;
    }

    if (fs.existsSync(xmlFile)) {
      fs.unlinkSync(xmlFile);
      deleted += `- ${xmlFile}`;
    }

    if (!deleted) {
      return `❌ Plugin nie znaleziony`;
    }

    return `✅ Plugin '${pluginName}' usunięty:\n${deleted}`;
  } catch (error) {
    return `❌ Błąd usuwania pluginu: ${error}`;
  }
}

function listShowfileFiles(folder = "") {
  try {
    const targetDir = folder ? path.join(SHOWFILE_DIR, folder) : SHOWFILE_DIR;

    if (!fs.existsSync(targetDir)) {
      return `❌ Folder nie istnieje: ${targetDir}`;
    }

    const files = fs.readdirSync(targetDir);
    const dirs = files.filter((f) => fs.statSync(path.join(targetDir, f)).isDirectory());
    const regularFiles = files.filter((f) => !fs.statSync(path.join(targetDir, f)).isDirectory());

    let result = `📁 Zawartość: ${targetDir}\n\n`;

    if (dirs.length > 0) {
      result += `📂 Foldery:\n${dirs.map((d) => `  - ${d}`).join("\n")}\n\n`;
    }

    if (regularFiles.length > 0) {
      result += `📄 Pliki:\n${regularFiles.map((f) => `  - ${f}`).join("\n")}`;
    }

    return result;
  } catch (error) {
    return `❌ Błąd listowania plików: ${error}`;
  }
}

function readShowfileFile(filepath) {
  try {
    const fullPath = path.join(SHOWFILE_DIR, filepath);

    if (!fs.existsSync(fullPath)) {
      return `❌ Plik nie znaleziony: ${fullPath}`;
    }

    const content = fs.readFileSync(fullPath, "utf-8");
    return `=== ${filepath} ===\n${content}`;
  } catch (error) {
    return `❌ Błąd czytania pliku: ${error}`;
  }
}

function createShowfileFile(filepath, content) {
  try {
    const fullPath = path.join(SHOWFILE_DIR, filepath);
    const dir = path.dirname(fullPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(fullPath, content, "utf-8");
    return `✅ Plik utworzony: ${fullPath}`;
  } catch (error) {
    return `❌ Błąd tworzenia pliku: ${error}`;
  }
}

function modifyShowfileFile(filepath, content) {
  try {
    const fullPath = path.join(SHOWFILE_DIR, filepath);

    if (!fs.existsSync(fullPath)) {
      return `❌ Plik nie znaleziony: ${fullPath}`;
    }

    fs.writeFileSync(fullPath, content, "utf-8");
    return `✅ Plik zaktualizowany: ${filepath}`;
  } catch (error) {
    return `❌ Błąd modyfikacji pliku: ${error}`;
  }
}

function getMA3Status() {
  try {
    const commandFile = path.join(MA3_IPC_DIR, "mcp_command.txt");
    const responseFile = path.join(MA3_IPC_DIR, "mcp_response.txt");

    const commandExists = fs.existsSync(commandFile);
    const responseExists = fs.existsSync(responseFile);

    if (commandExists && responseExists) {
      return `✅ GrandMA3 Status:\n- IPC folder: ${MA3_IPC_DIR}\n- Plugin folder: ${MA3_PLUGIN_DIR}\n- Komunikacja: AKTYWNA`;
    } else {
      return `⚠️ GrandMA3 Status:\n- Brakuje plików IPC\n- Uruchom plugin w GrandMA3!`;
    }
  } catch (error) {
    return `❌ Błąd sprawdzania statusu: ${error}`;
  }
}

function getGMA3Version() {
  try {
    const versionDir = "C:\\Program Files\\MALightingTechnology";
    const dirs = fs.readdirSync(versionDir).filter((d) => d.startsWith("gma3_"));

    const versions = dirs.sort().reverse();

    if (versions.length === 0) {
      return "❌ GrandMA3 nie znaleziona";
    }

    const latestVersion = versions[0].replace("gma3_", "");
    return `✅ GrandMA3 zainstalowana:\n- Najnowsza wersja: ${latestVersion}\n- Zainstalowane wersje:\n${versions.map((v) => `  - ${v.replace("gma3_", "")}`).join("\n")}`;
  } catch (error) {
    return `❌ Błąd pobierania wersji: ${error}`;
  }
}

// ============= OBSŁUGA NARZĘDZI =============

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { params } = request;
  const name = params.name;
  const args = params.arguments || {};
  let result;

  try {
    switch (name) {
      case "execute_ma3_command":
        result = sendCommandToMA3(args.command);
        break;
      case "create_lua_plugin":
        result = createLuaPlugin(args.plugin_name, args.lua_code, args.description);
        break;
      case "list_plugins":
        result = listPlugins();
        break;
      case "read_plugin":
        result = readPlugin(args.plugin_name);
        break;
      case "modify_plugin":
        result = modifyPlugin(args.plugin_name, args.lua_code);
        break;
      case "delete_plugin":
        result = deletePlugin(args.plugin_name);
        break;
      case "list_showfile_files":
        result = listShowfileFiles(args.folder);
        break;
      case "read_showfile_file":
        result = readShowfileFile(args.filepath);
        break;
      case "create_showfile_file":
        result = createShowfileFile(args.filepath, args.content);
        break;
      case "modify_showfile_file":
        result = modifyShowfileFile(args.filepath, args.content);
        break;
      case "get_ma3_status":
        result = getMA3Status();
        break;
      case "get_gma3_version":
        result = getGMA3Version();
        break;
      default:
        result = `❌ Nieznane narzędzie: ${name}`;
    }
  } catch (error) {
    result = `❌ Błąd wykonywania narzędzia: ${error}`;
  }

  return {
    content: [
      {
        type: "text",
        text: result,
      },
    ],
  };
});

// ============= URUCHOMIENIE SERWERA =============

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[grandMA3 MCP Server] Uruchomiony i gotowy do pracy");
}

main().catch(console.error);