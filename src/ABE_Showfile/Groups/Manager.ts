import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";

import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "../Fixtures/Discovery";

import {
    GetGroupingFixtureNumber,
} from "../Fixtures/Numbers";

import {
    ABEGroup,
    ABEGroupRole,
} from "./Types";

import {
    GROUP_ROLE_ALL,
    GROUP_ROLE_OUTER,
    GROUP_ROLE_INNER,
    GROUP_ROLE_CENTER,
    GROUP_ROLE_ODD,
    GROUP_ROLE_EVEN,
    GetZoneGroupNumber,
    GetPixelGroupNumber,
} from "./Numbers";


function EscapeCommandString(
    value: string,
): string {
    let result: string = "";

    for (
        let i = 0;
        i < value.length;
        i++
    ) {
        const character: string =
            value.charAt(i);

        if (
            character === "\\"
        ) {
            result += "\\\\";
        }
        else if (
            character === '"'
        ) {
            result += '\\"';
        }
        else {
            result += character;
        }
    }

    return result;
}


/*
 * Selection of whole fixtures. Selecting a fixture by its number on the
 * MA3 command line automatically covers every subfixture / cell of it,
 * so multi-instance fixtures land completely in the ALL group.
 */
function GetFixtureSelection(
    fixtures: ABEFixture[],
): string {
    if (
        fixtures.length === 0
    ) {
        return "";
    }

    const parts: string[] = [];

    for (
        let i = 0;
        i < fixtures.length;
        i++
    ) {
        parts.push(
            String(
                fixtures[i].number,
            ),
        );
    }

    return parts.join(
        " + ",
    );
}


/*
 * Selection of a single cell of a multi-instance fixture.
 */
function GetCellSelection(
    fixture: ABEFixture,
    cell: number,
): string {
    for (
        let i = 0;
        i < fixture.subfixtures.length;
        i++
    ) {
        const sub: any =
            fixture.subfixtures[i];

        if (
            sub.cell === cell
        ) {
            return sub.address;
        }
    }

    return String(
        fixture.number,
    );
}


function StoreGroup(
    group: ABEGroup,
    selection: string,
): boolean {
    if (
        selection.length === 0
    ) {
        Echo(
            "[ABE] " +
            group.zone.key +
            " group " +
            group.name +
            " skipped: empty selection.",
        );

        return false;
    }

    const escapedName =
        EscapeCommandString(
            group.name,
        );

    Echo(
        "[ABE] Building Group " +
        String(group.number) +
        " " +
        group.name +
        " -> selection: " +
        selection,
    );

    Cmd(
        "ClearAll",
    );

    Cmd(
        "Fixture " +
        selection,
    );

    Cmd(
        "Store Group " +
        String(group.number) +
        ' "' +
        escapedName +
        '" /Overwrite',
    );

    Cmd(
        "ClearAll",
    );

    Echo(
        "[ABE] Group " +
        String(group.number) +
        " stored.",
    );

    return true;
}


/*
 * ---------------------------------------------------------------------------
 * Structural selections (by position in the zone fixture list)
 * ---------------------------------------------------------------------------
 */

function SelectAll(
    fixtures: ABEFixture[],
): ABEFixture[] {
    return fixtures;
}


function SelectOuter(
    fixtures: ABEFixture[],
): ABEFixture[] {
    if (
        fixtures.length <= 1
    ) {
        return fixtures;
    }

    return [
        fixtures[0],
        fixtures[fixtures.length - 1],
    ];
}


function SelectInner(
    fixtures: ABEFixture[],
): ABEFixture[] {
    if (
        fixtures.length <= 2
    ) {
        return [];
    }

    const result: ABEFixture[] = [];

    for (
        let i = 1;
        i < fixtures.length - 1;
        i++
    ) {
        result.push(fixtures[i]);
    }

    return result;
}


function SelectCenter(
    fixtures: ABEFixture[],
): ABEFixture[] {
    if (
        fixtures.length === 0
    ) {
        return [];
    }

    const mid: number =
        Math.floor(
            fixtures.length / 2,
        );

    if (
        fixtures.length % 2 === 1
    ) {
        return [
            fixtures[mid],
        ];
    }

    return [
        fixtures[mid - 1],
        fixtures[mid],
    ];
}


function SelectOdd(
    fixtures: ABEFixture[],
): ABEFixture[] {
    const result: ABEFixture[] = [];

    for (
        let i = 0;
        i < fixtures.length;
        i++
    ) {
        if (
            i % 2 === 0
        ) {
            result.push(fixtures[i]);
        }
    }

    return result;
}


function SelectEven(
    fixtures: ABEFixture[],
): ABEFixture[] {
    const result: ABEFixture[] = [];

    for (
        let i = 0;
        i < fixtures.length;
        i++
    ) {
        if (
            i % 2 === 1
        ) {
            result.push(fixtures[i]);
        }
    }

    return result;
}


function GetStructuralSelection(
    fixtures: ABEFixture[],
    role: ABEGroupRole,
): ABEFixture[] {
    switch (
        role
    ) {
        case "OUTER":
            return SelectOuter(fixtures);
        case "INNER":
            return SelectInner(fixtures);
        case "CENTER":
            return SelectCenter(fixtures);
        case "ODD":
            return SelectOdd(fixtures);
        case "EVEN":
            return SelectEven(fixtures);
        case "ALL":
        default:
            return SelectAll(fixtures);
    }
}


function GetRoleOffset(
    role: ABEGroupRole,
): number {
    switch (
        role
    ) {
        case "OUTER":
            return GROUP_ROLE_OUTER;
        case "INNER":
            return GROUP_ROLE_INNER;
        case "CENTER":
            return GROUP_ROLE_CENTER;
        case "ODD":
            return GROUP_ROLE_ODD;
        case "EVEN":
            return GROUP_ROLE_EVEN;
        case "ALL":
        default:
            return GROUP_ROLE_ALL;
    }
}


function CreateGroupModel(
    zone: ABEZone,
    number: number,
    name: string,
    fixtures: ABEFixture[],
    role: ABEGroupRole,
    cell?: number,
): ABEGroup {
    return {
        number,
        name,
        zone,
        fixtures,
        role,
        cell,
    };
}


/*
 * Build and store the base groups of one zone: ALL plus the structural
 * selections OUTER / INNER / CENTER / ODD / EVEN.
 */
function BuildZoneStructuralGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone: ABEZone =
        discoveredZone.zone;

    const fixtures: ABEFixture[] =
        discoveredZone.fixtures;

    if (
        fixtures.length === 0
    ) {
        return;
    }

    const roles: ABEGroupRole[] = [
        "ALL",
        "OUTER",
        "INNER",
        "CENTER",
        "ODD",
        "EVEN",
    ];

    for (
        let r = 0;
        r < roles.length;
        r++
    ) {
        const role: ABEGroupRole =
            roles[r];

        const selected: ABEFixture[] =
            GetStructuralSelection(
                fixtures,
                role,
            );

        /*
         * ONLY the "ALL" group is allowed to be empty-skipped; for
         * structural roles an empty selection simply means nothing to
         * store (e.g. INNER on a 2-fixture zone).
         */
        if (
            role === "ALL" &&
            selected.length === 0
        ) {
            continue;
        }

        const number: number =
            GetZoneGroupNumber(
                zone,
                GetRoleOffset(role),
            );

        const name: string =
            role === "ALL"
                ? zone.name
                : zone.name + " " + role;

        const group: ABEGroup =
            CreateGroupModel(
                zone,
                number,
                name,
                selected,
                role,
            );

        groups.push(group);

        if (
            selected.length > 0
        ) {
            StoreGroup(
                group,
                GetFixtureSelection(
                    selected,
                ),
            );
        }
    }
}


/*
 * Build and store per-cell (pixel) groups for every multi-instance
 * fixture in the zone.
 */
function BuildZonePixelGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone: ABEZone =
        discoveredZone.zone;

    const fixtures: ABEFixture[] =
        discoveredZone.fixtures;

    let pixelIndex: number = 0;

    for (
        let i = 0;
        i < fixtures.length;
        i++
    ) {
        const fixture: ABEFixture =
            fixtures[i];

        if (
            fixture.subfixtureCount <= 1
        ) {
            continue;
        }

        for (
            let cell = 1;
            cell <= fixture.subfixtureCount;
            cell++
        ) {
            const number: number =
                GetPixelGroupNumber(
                    zone,
                    pixelIndex,
                );

            const name: string =
                fixture.name +
                " PIX " +
                String(cell);

            const selection: string =
                GetCellSelection(
                    fixture,
                    cell,
                );

            if (
                selection.length === 0
            ) {
                pixelIndex++;
                continue;
            }

            const group: ABEGroup =
                CreateGroupModel(
                    zone,
                    number,
                    name,
                    [fixture],
                    "PIXEL",
                    cell,
                );

            groups.push(group);

            StoreGroup(
                group,
                selection,
            );

            pixelIndex++;
        }
    }
}


export function BuildGroups(
    discovery: ABEDiscoveredPatch,
): ABEGroup[] {
    const groups: ABEGroup[] = [];

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] GROUP BUILD",
    );

    Echo(
        "[ABE] ================================",
    );

    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {
        const discoveredZone =
            discovery.zones[i];

        BuildZoneStructuralGroups(
            discoveredZone,
            groups,
        );

        BuildZonePixelGroups(
            discoveredZone,
            groups,
        );
    }

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] GROUP BUILD COMPLETE (" +
        String(groups.length) +
        " groups)",
    );

    Echo(
        "[ABE] ================================",
    );

    return groups;
}