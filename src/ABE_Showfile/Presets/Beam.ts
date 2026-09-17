import { ABEFixture, ABEChannelSet } from "../Fixtures/Types";
import { ResolveChannelSetsForUIChannel } from "../Fixtures/Capabilities";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber, PRESET_BEAM_EFFECT_START } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";
import { ReportStrobePlan } from "./Strobe";

interface ABEBeamAttributeInfo { attribute:string; channelSets:ABEChannelSet[]; }
interface ABEBeamDefinition { key:string; attribute:string; name:string; channelSetName:string; offset:number; }

function NormalizeName(name:string):string{return name.trim().toLowerCase();}
function IsNoFeature(name:string):boolean{return NormalizeName(name)==="no feature";}
function IsTechnicalBeamAttribute(name:string):boolean {
    const value=NormalizeName(name);
    return value.indexOf("effectmacro")>=0 ||
        value.indexOf("effectindex")>=0 ||
        value.indexOf("effectwheel")>=0 ||
        value.indexOf("rate")>=0 ||
        value.indexOf("speed")>=0 ||
        value.indexOf("index")>=0 ||
        value.indexOf("duration")>=0;
}
function IsTechnicalBeamChannelSet(name:string):boolean {
    const value=NormalizeName(name);
    if(value==="min rate"||value==="max rate")return true;
    if(value.indexOf("rate ")===0 && value.indexOf("%")>=0)return true;
    return false;
}
function IsBeamName(name:string):boolean {
    const value=NormalizeName(name);
    if(value.indexOf("dimmer")>=0||value==="pan"||value==="tilt"||value.indexOf("color")>=0||value.indexOf("cto")>=0||value.indexOf("gobo")>=0)return false;
    if(value.indexOf("zoom")>=0||value.indexOf("focus")>=0)return false;
    if(IsTechnicalBeamAttribute(name))return false;
    return value.indexOf("prism")>=0||value.indexOf("frost")>=0||value.indexOf("iris")>=0||value.indexOf("shutter")>=0||value.indexOf("strobe")>=0||value.indexOf("animation")>=0||value.indexOf("effect")>=0;
}
function GetUIChannelAttributeName(channel:any):string {
    if(channel===null||channel===undefined)return "";
    try { const sub=channel.SUBATTRIBUTE; if(typeof sub==="string"&&sub.trim().length>0)return sub.trim(); } catch(err){}
    try { const rawIndex=channel.INDEX; if(typeof rawIndex==="number"){const attribute=GetAttributeByUIChannel(rawIndex-1);if(attribute!==null&&attribute!==undefined&&typeof attribute.name==="string"&&attribute.name.trim().length>0)return attribute.name.trim();} } catch(err){}
    return "";
}
function EscapeCommandString(value:string):string { let result=""; for(let i=0;i<value.length;i++){const ch=value.substring(i,i+1);if(ch==="\"")result=result+"\\\"";else result=result+ch;} return result; }

function DiscoverBeamAttributes(fixture:ABEFixture):ABEBeamAttributeInfo[] {
    const result:ABEBeamAttributeInfo[]=[];
    const fixtureHandle=FindFixtureHandle(fixture);
    if(fixtureHandle===null)return result;

    // IMPORTANT: Beam must inspect the actual MA3 UI channels, not only the
    // normalized Discovery attribute list. Prism can be exposed as a
    // SUBATTRIBUTE (and its ChannelSets can be named things such as E), while
    // the Discovery FeatureGroup may not classify that channel as BEAM.
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return result;

    for(const key in channels){
        const channel=channels[key];
        const attribute=GetUIChannelAttributeName(channel);
        if(attribute.length===0||!IsBeamName(attribute))continue;
        const rawIndex=channel.INDEX;
        if(typeof rawIndex!=="number")continue;
        const uiIndex=rawIndex-1;

        let exists=false;
        for(let i=0;i<result.length;i++)if(result[i].attribute===attribute){exists=true;break;}
        if(exists)continue;

        // Reuse the single Discovery ChannelSet resolver. It resolves the
        // MAIN attribute behind Prism subattributes correctly.
        const resolved=ResolveChannelSetsForUIChannel(uiIndex);
        if(resolved.length===0)continue;

        const filtered:ABEChannelSet[]=[];
        for(let s=0;s<resolved.length;s++){
            const cs=resolved[s];
            if(IsNoFeature(cs.name))continue;
            if(IsTechnicalBeamChannelSet(cs.name))continue;
            let duplicate=false;
            for(let r=0;r<filtered.length;r++)if(NormalizeName(filtered[r].name)===NormalizeName(cs.name)){duplicate=true;break;}
            if(!duplicate)filtered.push(cs);
        }
        if(filtered.length>0)result.push({attribute,channelSets:filtered});
    }

    // Keep the normalized Discovery fallback for Beam attributes which MA3
    // exposes normally but does not expose through the UI-channel enumeration.
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(!IsBeamName(discovered.name)||discovered.uiChannelIndex===null)continue;
        let exists=false;
        for(let r=0;r<result.length;r++)if(result[r].attribute===discovered.name){exists=true;break;}
        if(exists)continue;
        const resolved=ResolveChannelSetsForUIChannel(discovered.uiChannelIndex);
        const filtered:ABEChannelSet[]=[];
        for(let s=0;s<resolved.length;s++){
            const cs=resolved[s];
            if(IsNoFeature(cs.name)||IsTechnicalBeamChannelSet(cs.name))continue;
            let duplicate=false;
            for(let r=0;r<filtered.length;r++)if(NormalizeName(filtered[r].name)===NormalizeName(cs.name)){duplicate=true;break;}
            if(!duplicate)filtered.push(cs);
        }
        if(filtered.length>0)result.push({attribute:discovered.name,channelSets:filtered});
    }
    return result;
}

function SanitizeKey(value:string):string { let result="";const normalized=NormalizeName(value);for(let i=0;i<normalized.length;i++){const code=normalized.charCodeAt(i);const ok=(code>=97&&code<=122)||(code>=48&&code<=57)||code===95;if(ok)result=result+normalized.substring(i,i+1);else result=result+"_";}return result; }
function GetDefinitions(fixture:ABEFixture):ABEBeamDefinition[]{const result:ABEBeamDefinition[]=[];const attributes=DiscoverBeamAttributes(fixture);let offset=PRESET_BEAM_EFFECT_START;for(let a=0;a<attributes.length;a++){const info=attributes[a];const safeAttribute=SanitizeKey(info.attribute);for(let s=0;s<info.channelSets.length;s++){const cs=info.channelSets[s];result.push({key:"BEAM_"+safeAttribute+"_"+String(cs.index),attribute:info.attribute,name:"BEAM "+info.attribute+" - "+cs.name,channelSetName:cs.name,offset});offset++;}}return result;}
function FindFixtureHandle(fixture:ABEFixture):any|null { const context=GetPatchContext();if(context===null)return null;const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start);if(grouping===null)return null;const children=GetObjectChildren(grouping);for(let i=0;i<children.length;i++){const child=children[i];if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;}return null; }
export function BuildBeamCapturePlan(fixture:ABEFixture):ABEPresetCaptureStep[] { const result:ABEPresetCaptureStep[]=[];const handle=FindFixtureHandle(fixture);if(handle===null)return result;const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER);const definitions=GetDefinitions(fixture);for(let i=0;i<definitions.length;i++){const d=definitions[i];result.push({key:d.key,name:d.name,selectionCommand:"ClearAll; Group "+String(masterGroup),valueCommand:"Attribute \""+d.attribute+"\" At ChannelSet \""+EscapeCommandString(d.channelSetName)+"\"",storeCommand:"Store Preset 5."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",clearCommand:"ClearAll"});}if(GetVar(GlobalVars(),"ABE_Debug")==="12") ReportStrobePlan(fixture);return result; }
export function ReportBeamCapturePlan(fixture:ABEFixture):void { const handle=FindFixtureHandle(fixture);const steps=BuildBeamCapturePlan(fixture);Echo("[ABE] BEAM PRESET PLAN -> "+fixture.name+" ("+String(fixture.number)+")");if(handle===null){Echo("[ABE]   FIXTURE HANDLE = NIL");return;}const attrs=DiscoverBeamAttributes(fixture);for(let i=0;i<attrs.length;i++){Echo("[ABE]   ATTRIBUTE="+attrs[i].attribute+" CHANNELSETS="+String(attrs[i].channelSets.length));for(let s=0;s<attrs[i].channelSets.length;s++){const cs=attrs[i].channelSets[s];Echo("[ABE]     SET "+String(cs.index)+" = "+cs.name);}}const definitions=GetDefinitions(fixture);for(let i=0;i<definitions.length;i++){const d=definitions[i];Echo("[ABE]   "+d.name+" -> "+d.attribute+" ChannelSet \""+d.channelSetName+"\" | STORE 5."+String(GetZonePresetNumber(fixture.zone,d.offset)));}Echo("[ABE]   TOTAL BEAM PRESETS="+String(steps.length));ReportStrobePlan(fixture); }
