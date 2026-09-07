import {
    ShowConfigUI,
    SetupConfigCallbacks,
} from "./Core";

import {
    DiscoverPatch,
} from "./Fixtures/Discovery";

import {
    BuildGroups,
} from "./Groups";


// MA3 przekazuje do modułu:
// 1 = pluginName
// 2 = componentName
// 3 = signalTable
// 4 = myHandle

const pluginArgs = [...$vararg];

const pluginName =
    pluginArgs[0];

const componentName =
    pluginArgs[1];

const signalTable =
    pluginArgs[2];

const pluginComponent =
    pluginArgs[3];


function Main(
    displayHandle: number,
    args: unknown,
): void {

    Echo(
        "================================",
    );

    Echo(
        "ABE SHOWFILE",
    );

    Echo(
        "================================",
    );


    SetupConfigCallbacks(
        signalTable,
        pluginComponent,
    );


    /*
     * Read existing MA3 patch
     * and convert it into
     * the ABE fixture model.
     */

    const discovery =
        DiscoverPatch();


    if (
        discovery === null
    ) {

        Echo(
            "[ABE] Patch discovery failed.",
        );

        return;
    }


    /*
     * Build ABE Groups
     * from discovered fixtures.
     */

    const groups =
        BuildGroups(
            discovery,
        );


    /*
     * Temporary verification.
     */

    for (
        let i = 0;
        i < groups.length;
        i++
    ) {

        const group =
            groups[i];


        Echo(
            "[ABE] Group " +
            String(
                group.number,
            ) +
            " " +
            group.name +
            " -> " +
            String(
                group.fixtures.length,
            ) +
            " fixtures",
        );
    }


    ShowConfigUI();
}


export = Main;