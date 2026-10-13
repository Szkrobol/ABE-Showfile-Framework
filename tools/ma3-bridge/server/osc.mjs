// Minimal OSC 1.0 encoder/decoder (strings, int32, float32) + UDP sender.
// No dependencies. Only talks to a loopback address by default.
import dgram from "node:dgram";

function pad4(buf) {
    const n = (4 - (buf.length % 4)) % 4;
    return n === 0 ? buf : Buffer.concat([buf, Buffer.alloc(n)]);
}

function oscString(s) {
    return pad4(Buffer.concat([Buffer.from(String(s), "utf8"), Buffer.from([0])]));
}

export function encodeOsc(address, args = []) {
    let tags = ",";
    const parts = [];
    for (const a of args) {
        if (typeof a === "string") {
            tags += "s";
            parts.push(oscString(a));
        } else if (Number.isInteger(a)) {
            tags += "i";
            const b = Buffer.alloc(4);
            b.writeInt32BE(a);
            parts.push(b);
        } else if (typeof a === "number") {
            tags += "f";
            const b = Buffer.alloc(4);
            b.writeFloatBE(a);
            parts.push(b);
        } else {
            throw new Error("unsupported OSC argument type: " + typeof a);
        }
    }
    return Buffer.concat([oscString(address), oscString(tags), ...parts]);
}

function readString(buf, off) {
    let end = off;
    while (end < buf.length && buf[end] !== 0) end++;
    const s = buf.toString("utf8", off, end);
    return [s, off + Math.ceil((end - off + 1) / 4) * 4];
}

export function decodeOsc(buf) {
    let [address, off] = readString(buf, 0);
    if (off >= buf.length) return { address, args: [] };
    let tags;
    [tags, off] = readString(buf, off);
    const args = [];
    for (const t of tags.slice(1)) {
        if (t === "s") {
            let s;
            [s, off] = readString(buf, off);
            args.push(s);
        } else if (t === "i") {
            args.push(buf.readInt32BE(off));
            off += 4;
        } else if (t === "f") {
            args.push(buf.readFloatBE(off));
            off += 4;
        } else {
            break;
        }
    }
    return { address, args };
}

export function sendOsc({ host = "127.0.0.1", port, address, args = [] }) {
    return new Promise((resolve, reject) => {
        const sock = dgram.createSocket("udp4");
        const msg = encodeOsc(address, args);
        sock.send(msg, port, host, (err) => {
            sock.close();
            if (err) reject(err);
            else resolve({ bytes: msg.length, host, port, address });
        });
    });
}
