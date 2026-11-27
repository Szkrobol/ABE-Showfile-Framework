function Safe(label: string, fn: () => string): void {
    try { Echo("[ABE] EXECPROBE " + label + " -> " + fn()); } catch (err) { Echo("[ABE] EXECPROBE " + label + " failed: " + String(err)); }
}

function Props(obj: any, limit: number): string {
    const parts: string[] = [];
    const count = Number(obj.PropertyCount(obj));
    for (let i = 0; i < count && i < limit; i++) {
        const name = String(obj.PropertyName(obj, i));
        let value = "?";
        try { value = String(obj.Get(obj, name)); } catch (err) { value = "ERR"; }
        parts.push(name + "=" + value);
    }
    return "class=" + String(obj.GetClass(obj)) + " count=" + String(obj.Count(obj)) + " props[" + String(count) + "]: " + parts.join(" | ");
}

/*
 * ABE_Debug=47 (T27a/b): read-only probe. a) page 1 and its first children (executors?), b) fader read candidates,
 * c) sequence object properties (is there a running/active flag), d) global executor lookup candidates.
 */
function Short(obj: any, filterWords: string[]): string {
    const parts: string[] = [];
    const count = Number(obj.PropertyCount(obj));
    for (let i = 0; i < count; i++) {
        const name = String(obj.PropertyName(obj, i));
        let hit = filterWords.length === 0;
        for (const w of filterWords) if (name.toUpperCase().indexOf(w) >= 0) hit = true;
        if (!hit) continue;
        let value = "?";
        try { value = String(obj.Get(obj, name)); } catch (err) { value = "ERR"; }
        parts.push(name + "=" + value);
    }
    return "class=" + String(obj.GetClass(obj)) + " [" + parts.join(" | ") + "]";
}

export function ProbeExecutors2(): void {
    Safe("d page children via Children()", () => {
        const page: any = (DataPool().Pages as any)[1];
        const list: any = page.Children(page);
        const out: string[] = [];
        let shown = 0;
        for (let i = 1; i <= 390 && shown < 5; i++) {
            const child: any = list[i];
            if (child === null || child === undefined) continue;
            out.push(String(i) + ":" + Short(child, ["NO", "NAME", "OBJECT", "TYPE", "FADER", "KEY"]));
            shown++;
        }
        return out.join(" ;; ");
    });
    Safe("e GetExecutor scan 1..300 nonnil", () => {
        const g: any = (_G as any).GetExecutor;
        const out: string[] = [];
        for (let i = 1; i <= 300 && out.length < 8; i++) {
            const e: any = g(i);
            if (e !== null && e !== undefined) out.push(String(i) + "=" + Short(e, ["NAME", "OBJECT", "FADER", "KEY"]));
        }
        return out.length === 0 ? "none in 1..300" : out.join(" ;; ");
    });
    Safe("f sequence props filtered", () => {
        const pool: any = (DataPool() as any).Sequences;
        let seq: any = null;
        for (let i = 1; i <= 800 && seq === null; i++) { const s: any = pool[i]; if (s !== null && s !== undefined) seq = s; }
        return seq === null ? "no sequence" : Short(seq, ["ACTIVE", "RUN", "STATE", "ON", "MASTER", "PLAY"]);
    });
}

function Chunked(label: string, obj: any): void {
    const count = Number(obj.PropertyCount(obj));
    let line = "";
    for (let i = 0; i < count; i++) {
        const name = String(obj.PropertyName(obj, i));
        let value = "?";
        try { value = String(obj.Get(obj, name)); } catch (err) { value = "ERR"; }
        line += name + "=" + value + " | ";
        if (line.length > 140) { Echo("[ABE] EXECPROBE " + label + " " + line); line = ""; }
    }
    if (line !== "") Echo("[ABE] EXECPROBE " + label + " " + line);
}

export function ProbeExecutors3(): void {
    const g: any = (_G as any).GetExecutor;
    const e: any = g(201);
    if (e === null || e === undefined) { Echo("[ABE] EXECPROBE g exec 201 nil"); return; }
    Chunked("g exec201", e);
    Safe("h GetFader", () => {
        const f: any = e.GetFader;
        if (f === undefined || f === null) return "no GetFader";
        return "{} -> " + String(f(e, {})) + " ; FaderMaster -> " + String(f(e, { token: "FaderMaster" })) + " ; Master -> " + String(f(e, { token: "Master" }));
    });
    Safe("i object", () => {
        const o: any = e.Object;
        return o === null || o === undefined ? "Object nil" : "Object class=" + String(o.GetClass(o)) + " name=" + String(o.name);
    });
    const pool: any = (DataPool() as any).Sequences;
    let seq: any = null;
    for (let i = 1; i <= 800 && seq === null; i++) { const s: any = pool[i]; if (s !== null && s !== undefined && i > 1) seq = s; }
    if (seq !== null) Chunked("j seq", seq);
}

export function ProbeExecutors4(): void {
    const g: any = (_G as any).GetExecutor;
    Safe("k SetFader roundtrip exec201", () => {
        const e: any = g(201);
        const before = Number(e.GetFader(e, {}));
        e.SetFader(e, { value: 40, token: "FaderMaster" });
        const mid = Number(e.GetFader(e, {}));
        e.SetFader(e, { value: before, token: "FaderMaster" });
        const after = Number(e.GetFader(e, {}));
        return "before=" + String(before) + " mid=" + String(mid) + " after=" + String(after);
    });
    Safe("l exec numbers with fader on page1 (first 20)", () => {
        const out: string[] = [];
        for (let i = 1; i <= 400 && out.length < 20; i++) {
            const e: any = g(i);
            if (e !== null && e !== undefined) out.push(String(i) + ":" + String(e.Object !== undefined && e.Object !== null ? e.Object.name : "-") + "=" + String(Math.round(Number(e.GetFader(e, {})) * 10) / 10));
        }
        return out.join(" ");
    });
    Safe("m running sequences (CurrentCue non-nil)", () => {
        const pool: any = (DataPool() as any).Sequences;
        const out: string[] = [];
        for (let i = 1; i <= 4000 && out.length < 12; i++) {
            const s: any = pool[i];
            if (s === null || s === undefined) continue;
            const cc: any = s.CurrentCue;
            if (cc !== null && cc !== undefined) out.push(String(i) + ":" + String(cc.name) + "/" + String(cc.no));
        }
        return out.length === 0 ? "none running" : out.join(" ");
    });
}

/* mode 47, step 2: toggle exec 201 between 40 and 50 via SetFader; the value read here is the result of the PREVIOUS call */
export function ProbeExecutors5(): void {
    const g: any = (_G as any).GetExecutor;
    const e: any = g(201);
    const now = Number(e.GetFader(e, {}));
    Echo("[ABE] EXECPROBE n fader201 read=" + String(now));
    const target = Math.abs(now - 40) < 0.5 ? 50 : 40;
    const forms: string[] = [];
    try { e.SetFader(e, { value: target }); forms.push("{value}"); } catch (err) { forms.push("{value} ERR " + String(err)); }
    Echo("[ABE] EXECPROBE n set target=" + String(target) + " immediate=" + String(e.GetFader(e, {})) + " forms=" + forms.join(","));
    try { e.SetFader(e, { value: target, token: "FaderMaster", faderDisabled: false }); } catch (err) { Echo("[ABE] EXECPROBE n form2 ERR " + String(err)); }
    Echo("[ABE] EXECPROBE n after form2=" + String(e.GetFader(e, {})));
    const cmd = "Fader 201 At " + String(target);
    Cmd(cmd);
    Echo("[ABE] EXECPROBE n after cmd '" + cmd + "'=" + String(e.GetFader(e, {})));
}

export function ProbeExecutors(): void {
    /* read-only; ProbeExecutors4/5 write the fader of executor 201 (SetFader / `Fader 201 At x`) - call them by hand only */
    ProbeExecutors3();
    ProbeExecutors2();
    Safe("a pages[1]", () => {
        const page: any = (DataPool().Pages as any)[1];
        if (page === null || page === undefined) return "page 1 nil";
        return Props(page, 40);
    });
    Safe("a2 page children", () => {
        const page: any = (DataPool().Pages as any)[1];
        const n = Number(page.Count(page));
        const out: string[] = [];
        for (let i = 1; i <= n && i <= 6; i++) {
            const child: any = page[i];
            out.push(String(i) + ":" + (child === null || child === undefined ? "nil" : String(child.GetClass(child)) + "/" + String(child.name)));
        }
        return "n=" + String(n) + " " + out.join(" ");
    });
    Safe("b GetExecutor(1)", () => {
        const g: any = (_G as any).GetExecutor;
        if (g === undefined || g === null) return "GetExecutor not a global";
        const e: any = g(1);
        return e === null || e === undefined ? "nil" : Props(e, 40);
    });
    Safe("b2 page1 exec 1", () => {
        const page: any = (DataPool().Pages as any)[1];
        const e: any = page[1] !== undefined && page[1] !== null ? page[1] : null;
        if (e === null) return "child 1 nil";
        const sub: any = e[1];
        return sub === null || sub === undefined ? "child1[1] nil; " + Props(e, 25) : Props(sub, 40);
    });
    Safe("b3 GetFader", () => {
        const g: any = (_G as any).GetExecutor;
        if (g === undefined || g === null) return "no GetExecutor";
        const e: any = g(1);
        if (e === null || e === undefined) return "exec nil";
        const f: any = e.GetFader;
        if (f === undefined || f === null) return "no GetFader method";
        return "GetFader({}) = " + String(f(e, {})) + "; Master = " + String(f(e, { token: "FaderMaster" }));
    });
    Safe("c sequence", () => {
        const pool: any = (DataPool() as any).Sequences;
        let seq: any = null;
        for (let i = 1; i <= 800 && seq === null; i++) { const s: any = pool[i]; if (s !== null && s !== undefined) seq = s; }
        if (seq === null) return "no sequence";
        return "seq " + String(seq.name) + " " + Props(seq, 60);
    });
}
