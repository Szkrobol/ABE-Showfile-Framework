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


/*
 * ---------------------------------------------------------------------------
 * Subfixture / children helpers (defensive, MA3-version tolerant).
 * ---------------------------------------------------------------------------
 */

/*
 * Number of direct children of an object.
 * MA3 objects expose :Count(); we fall back to iterating numerically.
 */
export function GetObjectChildCount(
    obj: any,
): number {
    if (
        obj == null
    ) {
        return 0;
    }

    try {
        const fn: unknown =
            (obj as any).Count;

        if (
            typeof fn === "function"
        ) {
            const result: any =
                (obj as any).Count();

            if (
                typeof result === "number" &&
                Number.isInteger(result)
            ) {
                return result;
            }
        }
    }
    catch (err) {
        // ignore
    }

    /*
     * Fallback: scan numerically. A child present at index N implies
     * the object exposes children that way.
     * NOTE: we must not `break` inside the try/catch, because tstl compiles
     * try/catch to a pcall(function()); a `break` there is a syntax error
     * ('break outside loop') that breaks the whole compiled plugin (MA3 then
     * reports "no reference to main function found").
     */
    let count: number = 0;
    let index: number = 1;

    while (true) {
        let child: any = null;
        let ok: boolean = true;

        try {
            child = (obj as any)[index];
        }
        catch (err) {
            ok = false;
        }

        if (
            !ok ||
            child == null
        ) {
            break;
        }

        count++;
        index++;
    }

    return count;
}


/*
 * Return every direct child of an object as a flat array.
 * Iterates numerically (obj[1], obj[2], ...) which is how grandMA3
 * exposes fixture children / subfixtures.
 */
export function GetObjectChildren(
    obj: any,
): any[] {
    const result: any[] = [];

    if (
        obj == null
    ) {
        return result;
    }

    let index: number = 1;

    while (true) {
        let child: any = null;
        let ok: boolean = true;

        try {
            child = (obj as any)[index];
        }
        catch (err) {
            ok = false;
        }

        if (
            !ok ||
            child == null
        ) {
            break;
        }

        result.push(child);
        index++;
    }

    return result;
}


/*
 * True when the object exposes at least one child that is not itself.
 * Used to decide whether a fixture is multi-instance / has subfixtures.
 */
export function HasChildren(
    obj: any,
): boolean {
    return GetObjectChildCount(obj) > 0;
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