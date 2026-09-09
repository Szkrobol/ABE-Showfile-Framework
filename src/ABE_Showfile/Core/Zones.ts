import {
    GetPatchContext,
    FindGroupingFixture,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";


export interface ABEZone {
    id: number;
    key: string;
    name: string;
    start: number;
    end: number;
}


const DefaultZoneNames: string[] = [
    "SPOT 1",
    "SPOT 2",
    "BEAM",
    "WASH",
    "LEDBAR",
    "FX",
    "BLINDER",
];


const ZoneCountVariable =
    "ABE_ZoneCount";

const ZoneOverridePrefix =
    "ABE_ZoneNameOverride_";


const MinZoneId = 1;
const MaxZoneId = 99;


function CreateZone(
    id: number,
    name: string,
): ABEZone {

    return {
        id,

        key:
            "Z" +
            String(id).padStart(2, "0"),

        name,

        start:
            id * 1000,

        end:
            id * 1000 + 999,
    };
}


function GetFallbackZoneName(
    id: number,
): string {

    if (
        id <= DefaultZoneNames.length
    ) {

        return DefaultZoneNames[
            id - 1
        ];
    }


    return "ZONE " + id;
}


function GetPatchZoneName(
    id: number,
): string | null {

    const context =
        GetPatchContext();

    if (context === null) {
        return null;
    }


    const groupingNumber =
        id * 1000;


    const grouping =
        FindGroupingFixture(
            context.fixtures,
            groupingNumber,
        );


    if (grouping === null) {
        return null;
    }


    return GetPatchedFixtureName(
        grouping,
    );
}


function HasPatchZone(
    id: number,
): boolean {

    const context =
        GetPatchContext();

    if (context === null) {
        return false;
    }


    return FindGroupingFixture(
        context.fixtures,
        id * 1000,
    ) !== null;
}


function GetStoredZoneOverride(
    id: number,
): string | null {

    const key =
        "Z" +
        String(id).padStart(2, "0");


    const storedName =
        GetVar(
            GlobalVars(),
            ZoneOverridePrefix + key,
        );


    if (
        typeof storedName !== "string" ||
        storedName.trim().length === 0
    ) {

        return null;
    }


    return storedName.trim();
}


function GetZoneName(
    id: number,
): string {

    const override =
        GetStoredZoneOverride(
            id,
        );


    if (
        override !== null
    ) {

        return override;
    }


    const patchName =
        GetPatchZoneName(
            id,
        );


    if (
        patchName !== null
    ) {

        return patchName;
    }


    return GetFallbackZoneName(
        id,
    );
}


function GetStoredZoneCount(): number {

    const value =
        GetVar(
            GlobalVars(),
            ZoneCountVariable,
        );


    if (
        typeof value !== "number" ||
        !Number.isInteger(value)
    ) {

        return DefaultZoneNames.length;
    }


    if (
        value < MinZoneId
    ) {

        return MinZoneId;
    }


    if (
        value > MaxZoneId
    ) {

        return MaxZoneId;
    }


    return value;
}


export function LoadZones(): ABEZone[] {

    const storedZoneCount =
        GetStoredZoneCount();

    const zones: ABEZone[] = [];

    /*
     * The stored count remains the manual/configured baseline.
     * Patch groupings can extend it automatically, so adding a new
     * grouping fixture such as 7000 creates Z07 without changing ABE.
     */
    for (
        let id = MinZoneId;
        id <= MaxZoneId;
        id++
    ) {

        if (
            id > storedZoneCount &&
            !HasPatchZone(id)
        ) {
            continue;
        }

        zones.push(
            CreateZone(
                id,
                GetZoneName(id),
            ),
        );
    }

    return zones;
}


export function SetZoneName(
    zone: ABEZone,
    name: string,
): boolean {

    const cleanName =
        name.trim();


    if (
        cleanName.length === 0
    ) {

        return false;
    }


    const patchName =
        GetPatchZoneName(
            zone.id,
        );


    /*
     * If the entered name is exactly
     * the patch name, remove the
     * override and return to automatic
     * naming.
     */

    if (
        patchName !== null &&
        cleanName === patchName
    ) {

        return DelVar(
            GlobalVars(),
            ZoneOverridePrefix +
            zone.key,
        );
    }


    return SetVar(
        GlobalVars(),
        ZoneOverridePrefix +
        zone.key,
        cleanName,
    );
}


export function ResetZoneName(
    zone: ABEZone,
): boolean {

    return DelVar(
        GlobalVars(),
        ZoneOverridePrefix +
        zone.key,
    );
}


export function AddZone(): ABEZone | null {

    const currentZones =
        LoadZones();


    if (
        currentZones.length >= MaxZoneId
    ) {

        return null;
    }


    const newId =
        currentZones.length + 1;


    const newZone =
        CreateZone(
            newId,
            GetZoneName(newId),
        );


    const result =
        SetVar(
            GlobalVars(),
            ZoneCountVariable,
            newId,
        );


    if (!result) {
        return null;
    }


    return newZone;
}


export function RemoveLastZone(): boolean {

    const currentZones =
        LoadZones();


    if (
        currentZones.length <= MinZoneId
    ) {

        return false;
    }


    const removedZone =
        currentZones[
            currentZones.length - 1
        ];


    const newCount =
        removedZone.id - 1;


    const result =
        SetVar(
            GlobalVars(),
            ZoneCountVariable,
            newCount,
        );


    if (!result) {
        return false;
    }


    DelVar(
        GlobalVars(),
        ZoneOverridePrefix +
        removedZone.key,
    );


    return true;
}


export function GetDefaultZones(): ABEZone[] {

    const zones: ABEZone[] = [];


    for (
        let id = MinZoneId;
        id <= DefaultZoneNames.length;
        id++
    ) {

        zones.push(
            CreateZone(
                id,
                GetZoneName(id),
            ),
        );
    }


    return zones;
}


export function GetMaxZoneId(): number {
    return MaxZoneId;
}
