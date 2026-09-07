import { ABEZone } from "./Zones";

export function GetZoneNumber(zone: ABEZone, offset: number): number {
    if (!Number.isInteger(offset)) {
        throw new Error("[ABE] Number offset must be an integer.");
    }

    const number = zone.start + offset;

    if (number < zone.start || number > zone.end) {
        throw new Error(
            "[ABE] Number " +
            number +
            " is outside zone " +
            zone.key +
            " range " +
            zone.start +
            "-" +
            zone.end,
        );
    }

    return number;
}

export function IsZoneNumber(
    zone: ABEZone,
    number: number,
): boolean {
    return (
        Number.isInteger(number) &&
        number >= zone.start &&
        number <= zone.end
    );
}

export function GetZoneOffset(
    zone: ABEZone,
    number: number,
): number {
    if (!IsZoneNumber(zone, number)) {
        throw new Error(
            "[ABE] Number " +
            number +
            " does not belong to zone " +
            zone.key +
            ".",
        );
    }

    return number - zone.start;
}