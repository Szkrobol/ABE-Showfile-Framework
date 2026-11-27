// Keeps ma3_run_test output small: full capture goes to a file, the tool returns a bounded view.
import fs from "node:fs";
import path from "node:path";
import { CONFIG } from "./bridge.mjs";

const RUNS_DIR = path.join(CONFIG.ipcDir, "runs");
const KEEP_RUNS = 30;
const PROBLEM = /\b(error|fail(ed|ure)?|nil value|attempt to|not allowed|illegal|traceback|warn(ing)?)\b/i;

// full=false (default): only problem lines and the last few lines; full=true: head/tail view as before.
export function summarize(result, { maxLines = 80, headLines = 15, filter, full = false } = {}) {
    if (result.stage !== "done") return result;
    const all = (result.capture ?? []).map((c) => c.text ?? String(c));
    fs.mkdirSync(RUNS_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
    const file = path.join(RUNS_DIR, `run-${stamp}-mode${result.mode}.txt`);
    fs.writeFileSync(file, all.join("\n") + "\n", "utf8");
    const old = fs.readdirSync(RUNS_DIR).filter((n) => n.startsWith("run-")).sort();
    for (const n of old.slice(0, Math.max(0, old.length - KEEP_RUNS))) fs.rmSync(path.join(RUNS_DIR, n), { force: true });

    const problems = all.filter((l) => PROBLEM.test(l));
    let shown;
    let view;
    if (filter) {
        const f = filter.toLowerCase();
        const m = all.filter((l) => l.toLowerCase().includes(f));
        shown = m.slice(0, maxLines);
        view = { filter, matched: m.length, lines: shown };
    } else if (!full) {
        view = {
            view: "problems+tail (pass full=true for head/tail of the whole capture)",
            problems: problems.slice(0, maxLines),
            last_lines: all.slice(-5),
        };
    } else if (all.length <= maxLines) {
        view = { lines: all };
    } else {
        const tail = Math.max(1, maxLines - headLines);
        view = {
            head: all.slice(0, headLines),
            omitted: all.length - headLines - tail,
            tail: all.slice(-tail),
        };
    }
    return {
        stage: result.stage,
        mode: result.mode,
        plugin: result.plugin,
        polls: result.polls,
        captured_lines: all.length,
        full_output_file: file,
        problem_lines: problems.length,
        ...(full || filter ? { problem_samples: problems.slice(0, 10) } : {}),
        start: result.start,
        stop: result.stop,
        ...view,
    };
}
