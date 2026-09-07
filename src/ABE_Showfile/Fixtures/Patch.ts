export interface ABEPatchContext {
    patch: any;
    stage: any;
    fixtures: any;
}


export function GetPatchContext():
    ABEPatchContext | null {

    const patch: any =
        Patch();

    if (patch == null) {

        Echo(
            "[ABE] Patch() = NIL",
        );

        return null;
    }


    const stages: any =
        patch.Stages;

    if (stages == null) {

        Echo(
            "[ABE] Patch().Stages = NIL",
        );

        return null;
    }


    const stage: any =
        stages[1];

    if (stage == null) {

        Echo(
            "[ABE] Stage 1 = NIL",
        );

        return null;
    }


    const fixtures: any =
        stage.Fixtures;

    if (fixtures == null) {

        Echo(
            "[ABE] Stage 1.Fixtures = NIL",
        );

        return null;
    }


    return {
        patch,
        stage,
        fixtures,
    };
}


export function GetPatchFixtures(
    fixtures: any,
): any[] {

    const result: any[] = [];

    if (fixtures == null) {
        return result;
    }


    let index = 1;

    while (true) {

        const fixture: any =
            fixtures[index];

        if (fixture == null) {
            break;
        }

        result.push(
            fixture,
        );

        index++;
    }


    return result;
}


export function FindGroupingFixture(
    fixtures: any,
    number: number,
): any | null {

    if (
        fixtures == null
    ) {

        return null;
    }


    const patchFixtures =
        GetPatchFixtures(
            fixtures,
        );


    for (
        let i = 0;
        i < patchFixtures.length;
        i++
    ) {

        const fixture =
            patchFixtures[i];


        const fixtureNumber =
            GetPatchedFixtureNumber(
                fixture,
            );


        if (
            fixtureNumber === number
        ) {

            return fixture;
        }
    }


    return null;
}


export function GetFixtureChildren(
    grouping: any,
): any[] {

    const children: any[] = [];

    if (grouping == null) {
        return children;
    }


    let index = 1;

    while (true) {

        const child: any =
            grouping[index];

        if (child == null) {
            break;
        }

        children.push(
            child,
        );

        index++;
    }


    return children;
}


export function GetPatchedFixtureNumber(
    fixture: any,
): number | null {

    const number =
        fixture.no;

    if (
        typeof number !== "number" ||
        !Number.isInteger(number)
    ) {

        return null;
    }

    return number;
}


export function GetPatchedFixtureName(
    fixture: any,
): string | null {

    const name =
        fixture.name;

    if (
        typeof name !== "string" ||
        name.trim().length === 0
    ) {

        return null;
    }

    return name.trim();
}


export function DebugPatchFixtures(
    fixtures: any,
): void {

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] DIRECT PATCH FIXTURES",
    );

    Echo(
        "[ABE] ================================",
    );


    const patchFixtures =
        GetPatchFixtures(
            fixtures,
        );


    for (
        let i = 0;
        i < patchFixtures.length;
        i++
    ) {

        const fixture =
            patchFixtures[i];


        const number =
            GetPatchedFixtureNumber(
                fixture,
            );


        const name =
            GetPatchedFixtureName(
                fixture,
            );


        Echo(
            "[ABE] PATCH OBJECT " +
            String(i + 1) +
            ": " +
            String(number) +
            " " +
            String(name),
        );
    }


    Echo(
        "[ABE] DIRECT PATCH FIXTURES END",
    );
}