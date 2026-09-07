import { ABEUIObject } from "./Types";
import { AppendChild } from "./Append";

export function Append(
    parent: ABEUIObject,
    className: string,
): ABEUIObject {
    return AppendChild(parent, className);
}

export function SetText(
    object: ABEUIObject,
    text: string,
): void {
    object.Text = text;
}

export function SetSize(
    object: ABEUIObject,
    width: number,
    height: number,
): void {
    object.W = width;
    object.H = height;
}

export function SetGrid(
    object: ABEUIObject,
    columns: number,
    rows: number,
): void {
    object.Columns = columns;
    object.Rows = rows;
}