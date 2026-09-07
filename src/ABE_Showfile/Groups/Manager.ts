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
    GROUP_ROLE_GRID,
    GROUP_ROLE_LINEAR,
    GROUP_ROLE_SYM,
    GROUP_ROLE_ODD,
    GROUP_ROLE_EVEN,
    GROUP_ROLE_SPECIAL_1,
    GROUP_ROLE_SPECIAL_2,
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
 * so multi-instance fixtures land completely in the base groups.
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
 * Store an EMPTY group (placeholder). MA3 allows storing an empty group
 * by name so the user can fill it manually.
 */
function StoreEmptyGroup(
    group: ABEGroup,
): boolean {
    const escapedName =
        EscapeCommandString(
            group.name,
        );

    Echo(
        "[ABE] Creating empty Group " +
        String(group.number) +
        " " +
        group.name +
        " (placeholder)",
    );

    Cmd(
        "ClearAll",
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
        "[ABE] Empty Group " +
        String(group.number) +
        " stored.",
    );

    return true;
}


function CreateGroupModel(
    zone: ABEZone,
    number: number,
    name: string,
    fixtures: ABEFixture[],
    role: ABEGroupRole,
    cell?: number,
    ring?: number,
): ABEGroup {
    return {
        number,
        name,
        zone,
        fixtures,
        role,
        cell,
        ring,
    };
}


/*
 * Base group factories. GRID / LINEAR / SYM all select the whole zone so
 * they start (the user refines the grid / symmetry / layout manually in
 * MA3). SPECIAL_1 / 2 are empty placeholders.
 */
function MakeBaseGroup(
    zone: ABEZone,
    role: ABEGroupRole,
    roleOffset: number,
    fixtures: ABEFixture[],
    suffix: string,
): ABEGroup {
    return CreateGroupModel(
        zone,
        GetZoneGroupNumber(
            zone,
            roleOffset,
        ),
        zone.name + " " + suffix,
        fixtures,
        role,
    );
}


function BuildZoneBaseGroups(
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

    /*
     * GRID / LINEAR / SYM point at the whole zone selection.
     */
    const allSelection: string =
        GetFixtureSelection(fixtures);

    const gridGroup =
        MakeBaseGroup(
            zone,
            "GRID",
            GROUP_ROLE_GRID,
            fixtures,
            "GRID",
        );

    groups.push(gridGroup);
    StoreGroup(gridGroup, allSelection);

    const linearGroup =
        MakeBaseGroup(
            zone,
            "LINEAR",
            GROUP_ROLE_LINEAR,
            fixtures,
            "LINEAR",
        );

    groups.push(linearGroup);
    StoreGroup(linearGroup, allSelection);

    const symGroup =
        MakeBaseGroup(
            zone,
            "SYM",
            GROUP_ROLE_SYM,
            fixtures,
            "SYM",
        );

    groups.push(symGroup);
        StoreGroup(symGroup, allSelection);

        /*
         * ODD / EVEN: select fixtures at odd/even positions (1-based).
         */
        const odd: ABEFixture[] = [];
        const even: ABEFixture[] = [];

        for (
            let i = 0;
            i < fixtures.length;
            i++
        ) {
            if (
                (i % 2) === 0
            ) {
                odd.push(fixtures[i]);
            }
            else {
                even.push(fixtures[i]);
            }
        }

        const oddGroup =
            MakeBaseGroup(
                zone,
                "ODD",
                GROUP_ROLE_ODD,
                odd,
                "ODD",
            );

        groups.push(oddGroup);

        if (odd.length > 0) {
            StoreGroup(
                oddGroup,
                GetFixtureSelection(odd),
            );
        }

        const evenGroup =
            MakeBaseGroup(
                zone,
                "EVEN",
                GROUP_ROLE_EVEN,
                even,
                "EVEN",
            );

        groups.push(evenGroup);

        if (even.length > 0) {
            StoreGroup(
                evenGroup,
                GetFixtureSelection(even),
            );
        }

        /*
         * Empty placeholders (SPECIAL 1 / 2) — user fills them.
         */
    const special1 =
        MakeBaseGroup(
            zone,
            "SPECIAL_1",
            GROUP_ROLE_SPECIAL_1,
            [],
            "SPECJALNE 1",
        );

    groups.push(special1);
    StoreEmptyGroup(special1);

    const special2 =
        MakeBaseGroup(
            zone,
            "SPECIAL_2",
            GROUP_ROLE_SPECIAL_2,
            [],
            "SPECJALNE 2",
        );

    groups.push(special2);
    StoreEmptyGroup(special2);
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

        BuildZoneBaseGroups(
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