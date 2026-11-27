-- ABE MA3 bridge: probe (experiment 1). Harmless: writes one file and one Echo line.
-- Does NOT touch the showfile, patch, presets or variables.
local IPC = "C:/ProgramData/ABE_MA3_Bridge"
local lines = {}
local function add(k, v) lines[#lines + 1] = k .. "=" .. tostring(v) end

add("probe", "ok")
add("os_time", os.time())
add("lua_version", _VERSION)
add("has_Echo", type(Echo))
add("has_Printf", type(Printf))
add("has_Cmd", type(Cmd))
add("has_dofile", type(dofile))
add("has_load", type(load))
add("has_os_rename", type(os.rename))
add("has_os_remove", type(os.remove))
add("has_SendOSC", type(SendOSC))
add("has_GetVar", type(GetVar))
add("has_GlobalVars", type(GlobalVars))
add("has_Version", type(Version))
add("has_BuildDetails", type(BuildDetails))
if type(BuildDetails) == "function" then
    local ok, d = pcall(BuildDetails)
    add("BuildDetails_ok", ok)
    if ok and type(d) == "table" then
        for k, v in pairs(d) do add("BuildDetails." .. tostring(k), v) end
    end
end

local f, err = io.open(IPC .. "/probe.txt", "w")
if f then
    f:write(table.concat(lines, "\n"), "\n--END--\n")
    f:close()
    if type(Echo) == "function" then Echo("[BRIDGE] probe written " .. os.time()) end
else
    if type(Echo) == "function" then Echo("[BRIDGE] probe FAILED to open file: " .. tostring(err)) end
end
