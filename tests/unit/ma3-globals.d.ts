/*
 * Test-only ambient declarations for grandMA3 globals that are referenced (but never called) by the
 * pure modules under test. The real types come from grandma3-types in the TSTL build; they are not
 * loaded here because they clash with @types/node.
 */
declare function Echo(...args: any[]): void;
declare function Cmd(command: string): void;
declare function GetVar(container: any, name: string): any;
declare function SetVar(container: any, name: string, value: any): any;
declare function DelVar(container: any, name: string): any;
declare function GlobalVars(): any;
declare function GetFocusDisplay(): any;
declare function GetDisplayByIndex(index: number): any;
declare function GetAttributeIndex(name: string): any;
declare function SelectionFirst(...args: any[]): any;
declare function SelectionNext(...args: any[]): any;
declare function GetUIChannelIndex(...args: any[]): any;
declare function GetProgPhaser(...args: any[]): any;
declare function GetChannelFunction(...args: any[]): any;
declare function SetProgPhaser(...args: any[]): any;
declare const DataPool: any;
declare const Patch: any;
declare function GetPath(...args: any[]): any;
declare const Enums: any;
