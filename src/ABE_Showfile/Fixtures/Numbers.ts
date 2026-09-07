import {
    ABEZone,
} from "../Core/Zones";


export function GetGroupingFixtureNumber(
    zone: ABEZone,
): number {

    return zone.start;
}


export function GetFixtureNumber(
    zone: ABEZone,
    offset: number,
): number {

    if (!Number.isInteger(offset)) {
        throw new Error(
            "[ABE] Fixture offset must be an integer.",
        );
    }

    if (
        offset < 1 ||
        offset > 999
    ) {
        throw new Error(
            "[ABE] Fixture offset must be between 1 and 999.",
        );
    }

    return zone.start + offset;
}


export function IsGroupingFixture(
    zone: ABEZone,
    number: number,
): boolean {

    return number === zone.start;
}


export function IsFixture(
    zone: ABEZone,
    number: number,
): boolean {

    return (
        Number.isInteger(number) &&
        number > zone.start &&
        number <= zone.end
    );
}


export function GetFixtureOffset(
    zone: ABEZone,
    number: number,
): number {

    if (!IsFixture(zone, number)) {
        throw new Error(
            "[ABE] Number " +
            number +
            " is not a fixture in " +
            zone.key +
            ".",
        );
    }

    return number - zone.start;
}