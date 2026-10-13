import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { BuildDimmerCapturePlan } from "../Presets/Dimmer";
import { BuildBeamCapturePlan, DebugPrismWheelMapping } from "../Presets/Beam";
import { BuildFocusCapturePlan, ReportFocusCapturePlan } from "../Presets/Focus";
import { BuildGoboPresetPlan, ReportGoboPresetPlan } from "../Presets/Gobo";
import { BuildStrobePlan, ReportStrobePlan } from "../Presets/Strobe";

export function TestDimmerPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] DIMMER PRESET BUILD TEST");
    Echo("[ABE] ================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        if (fixtures.length === 0) continue;
        const steps = BuildDimmerCapturePlan(fixtures[0]);
        for (let i = 0; i < steps.length; i++) {
            Echo("[ABE] " + discovery.zones[z].zone.key + " -> " + steps[i].name);
            Echo("[ABE]   STORE: " + steps[i].storeCommand);
        }
    }
}

export function TestPrismWheelMapping(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] PRISM DEBUG - VIPER + POINTE");
    Echo("[ABE] =======================================");

    const targets = ["Z01", "Z03"];

    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];

        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target) continue;

            if (zone.fixtures.length === 0) {
                Echo("[ABE] " + target + " HAS NO FIXTURES");
                continue;
            }

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + target + " " + fixture.name + " (" + String(fixture.number) + ")");
            DebugPrismWheelMapping(fixture);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] PRISM DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function TestBeamPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] VALUES: ZOOM 0/50/100, FROST 0/100, PRISM 0/100");
    Echo("[ABE] ATTRIBUTE NAMES COME FROM DISCOVERY");
    Echo("[ABE] =======================================");
    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        Echo("[ABE] " + zone.zone.key + " " + fixture.name + " -> " + String(steps.length) + " beam presets");
        for (let i = 0; i < steps.length; i++) {
            Echo("[ABE]   " + steps[i].name);
            Echo("[ABE]     VALUE: " + String(steps[i].valueCommand));
            Echo("[ABE]     STORE: " + String(steps[i].storeCommand));
        }
        planned += steps.length;
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

export function TestFocusPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] ATTRIBUTE NAMES AND CHANNELSETS COME FROM DISCOVERY / MA3");
    Echo("[ABE] =======================================");
    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        ReportFocusCapturePlan(fixture);
        const steps = BuildFocusCapturePlan(fixture);
        planned += steps.length;
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

export function TestGoboPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);
        ReportGoboPresetPlan(fixture);
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PLAN COMPLETE");
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

export function TestStrobePlan(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        ReportStrobePlan(fixture);
        planned += BuildStrobePlan(fixture).length;
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE PLAN COMPLETE -> steps=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

export function TestStrobeCommand(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE CHANNEL-FUNCTION TEST");
    Echo("[ABE] TARGET=Z05 FIRST FIXTURE / B-EYE");
    Echo("[ABE] TESTS DIRECT CHANNEL-FUNCTION ATTRIBUTES");
    Echo("[ABE] NOTHING IS STORED");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z05") continue;
        if (zone.fixtures.length === 0) {
            Echo("[ABE] Z05 HAS NO FIXTURES");
            return;
        }

        const fixture = zone.fixtures[0];

        Echo("[ABE] TEST 1 -> NORMAL STROBE CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1Strobe\" At ChannelSet \"max Strobe\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1Strobe" At ChannelSet "max Strobe"');

        Echo("[ABE] TEST 2 -> RANDOM STROBE CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1StrobeRandom\" At ChannelSet \"max Rnd\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1StrobeRandom" At ChannelSet "max Rnd"');

        Echo("[ABE] TEST 3 -> SHUTTER OPEN CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1\" At ChannelSet \"open\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1" At ChannelSet "open"');

        Cmd("ClearAll");

        Echo("[ABE] =======================================");
        Echo("[ABE] CHANNEL-FUNCTION TEST COMPLETE");
        Echo("[ABE] NOTHING WAS STORED");
        Echo("[ABE] =======================================");
        return;
    }

    Echo("[ABE] Z05 NOT FOUND");
}
