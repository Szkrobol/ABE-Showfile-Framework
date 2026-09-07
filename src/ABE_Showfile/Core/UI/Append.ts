import { ABEUIObject } from "./Types";

export function AppendChild(
    parent: ABEUIObject,
    className: string,
): ABEUIObject {
    return parent.Append(className);
}