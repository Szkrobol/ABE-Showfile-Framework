import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "./Discovery";

import {
    ABEFixture,
} from "./Types";


export type ABEValidationSeverity =
    "WARNING" |
    "ERROR";


export interface ABEValidationIssue {

    severity:
        ABEValidationSeverity;

    zoneId:
        number;

    zoneKey:
        string;

    message:
        string;
}


export interface ABEValidationResult {

    valid:
        boolean;

    issues:
        ABEValidationIssue[];
}


function AddIssue(
    issues: ABEValidationIssue[],
    severity: ABEValidationSeverity,
    zone: ABEDiscoveredZone,
    message: string,
): void {

    issues.push({

        severity,

        zoneId:
            zone.zone.id,

        zoneKey:
            zone.zone.key,

        message,
    });
}


function ValidateGrouping(
    zone: ABEDiscoveredZone,
    issues: ABEValidationIssue[],
): void {

    const expectedNumber =
        zone.zone.start;


    if (
        zone.grouping === null
    ) {

        AddIssue(
            issues,
            "ERROR",
            zone,
            "Grouping " +
            String(expectedNumber) +
            " not found.",
        );

        return;
    }


    if (
        zone.grouping.number !==
        expectedNumber
    ) {

        AddIssue(
            issues,
            "ERROR",
            zone,
            "Grouping has number " +
            String(
                zone.grouping.number,
            ) +
            ", expected " +
            String(expectedNumber) +
            ".",
        );
    }
}


function ValidateFixture(
    zone: ABEDiscoveredZone,
    fixture: ABEFixture,
    issues: ABEValidationIssue[],
): void {

    const number =
        fixture.number;


    if (
        number <= zone.zone.start
    ) {

        AddIssue(
            issues,
            "ERROR",
            zone,
            "Fixture " +
            String(number) +
            " is inside the reserved grouping slot.",
        );

        return;
    }


    if (
        number > zone.zone.end
    ) {

        AddIssue(
            issues,
            "ERROR",
            zone,
            "Fixture " +
            String(number) +
            " is outside zone range " +
            String(zone.zone.start) +
            "-" +
            String(zone.zone.end) +
            ".",
        );

        return;
    }


    if (
        fixture.parentNumber !==
        zone.zone.start
    ) {

        AddIssue(
            issues,
            "WARNING",
            zone,
            "Fixture " +
            String(number) +
            " has parent " +
            String(fixture.parentNumber) +
            ", expected " +
            String(zone.zone.start) +
            ".",
        );
    }


    if (
        fixture.name.trim().length === 0
    ) {

        AddIssue(
            issues,
            "WARNING",
            zone,
            "Fixture " +
            String(number) +
            " has an empty name.",
        );
    }
}


function ValidateDuplicateNumbers(
    zone: ABEDiscoveredZone,
    issues: ABEValidationIssue[],
): void {

    const numbers:
        number[] = [];


    for (
        let i = 0;
        i < zone.fixtures.length;
        i++
    ) {

        const fixture =
            zone.fixtures[i];


        const number =
            fixture.number;


        for (
            let j = 0;
            j < numbers.length;
            j++
        ) {

            if (
                numbers[j] === number
            ) {

                AddIssue(
                    issues,
                    "ERROR",
                    zone,
                    "Duplicate fixture number " +
                    String(number) +
                    ".",
                );

                break;
            }
        }


        numbers.push(
            number,
        );
    }
}


function ValidateZone(
    zone: ABEDiscoveredZone,
    issues: ABEValidationIssue[],
): void {

    ValidateGrouping(
        zone,
        issues,
    );


    for (
        let i = 0;
        i < zone.fixtures.length;
        i++
    ) {

        ValidateFixture(
            zone,
            zone.fixtures[i],
            issues,
        );
    }


    ValidateDuplicateNumbers(
            zone,
            issues,
        );

        ValidateZoneCapabilities(
            zone,
            issues,
        );
    }


    /*
     * Capability-driven validation (plan chapter 29).
     *
     * A zone that is expected to do a job should contain fixtures with the
     * relevant capabilities. We warn (never error) so a missing capability
     * does not block the build, but the operator is informed.
     */
    function ValidateZoneCapabilities(
        zone: ABEDiscoveredZone,
        issues: ABEValidationIssue[],
    ): void {
        if (
            zone.fixtures.length === 0
        ) {
            AddIssue(
                issues,
                "WARNING",
                zone,
                "Zone has no fixtures.",
            );

            return;
        }

        let hasDimmer: boolean = false;
        let hasColor: boolean = false;
        let hasPanTilt: boolean = false;

        for (
            let i = 0;
            i < zone.fixtures.length;
            i++
        ) {
            const fixture =
                zone.fixtures[i];

            if (
                fixture.capabilities.dimmer
            ) {
                hasDimmer = true;
            }

            if (
                fixture.capabilities.color
            ) {
                hasColor = true;
            }

            if (
                fixture.capabilities.pan ||
                fixture.capabilities.tilt
            ) {
                hasPanTilt = true;
            }
        }

        if (
            !hasDimmer
        ) {
            AddIssue(
                issues,
                "WARNING",
                zone,
                "No fixture with DIMMER capability.",
            );
        }

        if (
            !hasColor
        ) {
            AddIssue(
                issues,
                "WARNING",
                zone,
                "No fixture with COLOR capability.",
            );
        }

        if (
            !hasPanTilt
        ) {
            AddIssue(
                issues,
                "WARNING",
                zone,
                "No fixture with PAN/TILT capability.",
            );
        }
    }


export function ValidateDiscovery(
    discovery: ABEDiscoveredPatch,
): ABEValidationResult {

    const issues:
        ABEValidationIssue[] = [];


    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {

        ValidateZone(
            discovery.zones[i],
            issues,
        );
    }


    return {

        valid:
            issues.length === 0,

        issues,
    };
}


export function DebugValidation(
    result: ABEValidationResult,
): void {

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] VALIDATION",
    );

    Echo(
        "[ABE] ================================",
    );


    if (
        result.issues.length === 0
    ) {

        Echo(
            "[ABE] PATCH VALIDATION: OK",
        );

        Echo(
            "[ABE] No validation issues found.",
        );

        Echo(
            "[ABE] ================================",
        );

        Echo(
            "[ABE] VALIDATION COMPLETE",
        );

        Echo(
            "[ABE] ================================",
        );

        return;
    }


    for (
        let i = 0;
        i < result.issues.length;
        i++
    ) {

        const issue =
            result.issues[i];


        Echo(
            "[ABE] " +
            issue.severity +
            " " +
            issue.zoneKey +
            ": " +
            issue.message,
        );
    }


    Echo(
        "[ABE] Validation issues: " +
        String(
            result.issues.length,
        ),
    );


    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] VALIDATION COMPLETE",
    );

    Echo(
        "[ABE] ================================",
    );
}