import { ABEDiscoveredPatch } from "../Fixtures/Discovery";

export function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY REPORT");
    Echo("[ABE] =======================================");
    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i].zone;
        let cells = 0;
        for (let f = 0; f < discovery.zones[i].fixtures.length; f++) cells += discovery.zones[i].fixtures[f].subfixtureCount;
        Echo("[ABE] " + zone.key + " " + zone.name + " -> " + String(discovery.zones[i].fixtures.length) + " fixtures / " + String(cells) + " cells");
    }
    Echo("[ABE] TOTAL CELLS -> " + String(discovery.totalSubfixtures));
}
