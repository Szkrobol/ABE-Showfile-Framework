import { ABEFixture, ABEChannelSet } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber, PRESET_BEAM_EFFECT_START } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";
import { ReportStrobePlan } from "./Strobe";

interface ABEBeamAttributeInfo { attribute:string; channelSets:ABEChannelSet[]; }
interface ABEBeamDefinition { key:string; attribute:string; name:string; channelSetIndex:number; offset:number; }

function GetStringProperty(handle:any,property:string):string { try { const value=handle.Get(handle,property); if(value!==null&&value!==undefined)return String(value); } catch(err){} return ""; }
function GetNamedAddress(handle:any):string { try { const address=handle.ToAddr(handle,true); if(address!==null&&address!==undefined)return String(address); } catch(err){} return ""; }
function GetChannelSetName(handle:any,index:number):string {
    const name=GetStringProperty(handle,"NAME");
    if(name.length>0)return name;
    const address=GetNamedAddress(handle);
    if(address.length>0){let slash=-1;for(let i=0;i<address.length;i++)if(address.substring(i,i+1)==="/")slash=i;if(slash>=0&&slash+1<address.length)return address.substring(slash+1);}
    return "#"+String(index);
}
function NormalizeName(name:string):string{return name.trim().toLowerCase();}
function IsNoFeature(name:string):boolean{return NormalizeName(name)==="no feature";}
function IsTechnicalBeamAttribute(name:string):boolean {
    const value=NormalizeName(name);
    return value.indexOf("effectmacro")>=0||value.indexOf("effectindex")>=0||value.indexOf("effectwheel")>=0||value.indexOf("rate")>=0||value.indexOf("speed")>=0||value.indexOf("index")>=0||value.indexOf("duration")>=0;
}
function IsTechnicalBeamChannelSet(name:string):boolean {
    const value=NormalizeName(name);
    if(value==="min rate"||value==="max rate")return true;
    if(value.indexOf("rate ")===0&&value.indexOf("%")>=0)return true;
    return false;
}
function IsBeamName(name:string):boolean {
    const value=NormalizeName(name);
    if(value.indexOf("dimmer")>=0||value==="pan"||value==="tilt"||value.indexOf("color")>=0||value.indexOf("cto")>=0||value.indexOf("gobo")>=0)return false;
    if(value.indexOf("zoom")>=0||value.indexOf("focus")>=0)return false;
    if(IsTechnicalBeamAttribute(name))return false;
    return value.indexOf("prism")>=0||value.indexOf("frost")>=0||value.indexOf("iris")>=0||value.indexOf("shutter")>=0||value.indexOf("strobe")>=0||value.indexOf("animation")>=0||value.indexOf("effect")>=0;
}
function GetUIChannelAttribute(channel:any):string {
    if(channel===null||channel===undefined)return "";
    try { const sub=channel.SUBATTRIBUTE; if(typeof sub==="string"&&sub.trim().length>0)return sub.trim(); } catch(err){}
    try { const rawIndex=channel.INDEX; if(typeof rawIndex==="number"){const attribute=GetAttributeByUIChannel(rawIndex-1);if(attribute!==null&&attribute!==undefined&&typeof attribute.name==="string"&&attribute.name.trim().length>0)return attribute.name.trim();} } catch(err){}
    return "";
}
function GetMainAttributeName(uiChannelIndex:number):string {
    try {
        const attribute=GetAttributeByUIChannel(uiChannelIndex);
        if(attribute!==null&&attribute!==undefined){
            try { const name=attribute.name; if(typeof name==="string"&&name.trim().length>0)return name.trim(); } catch(err){}
            const name=GetStringProperty(attribute,"NAME");
            if(name.length>0)return name;
        }
    } catch(err){}
    return "";
}

/*
 * IMPORTANT:
 * Do not use the generic Discovery ChannelSet resolver here for Beam.
 * Prism may be exposed by MA3 as a UI-channel SUBATTRIBUTE. The working
 * Prism implementation resolves the MAIN attribute behind that subattribute,
 * then asks that exact UI channel's ChannelFunction for its ChannelSets.
 * This is intentionally kept local to Beam until the Discovery resolver is
 * proven against all Beam subattribute types.
 */
function GetAttributeChannelSets(fixtureHandle:any,attributeName:string,uiChannelIndex:number):ABEBeamAttributeInfo|null {
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return null;

    let matchedChannel:any=null;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        const rawIndex=channel.INDEX;
        if(typeof rawIndex!=="number")continue;
        const channelUiIndex=rawIndex-1;
        if(channelUiIndex===uiChannelIndex){matchedChannel=channel;break;}
    }
    if(matchedChannel===null)return null;

    const mainAttributeName=GetMainAttributeName(uiChannelIndex);
    if(mainAttributeName.length===0)return null;

    let attributeIndex:any=null;
    try { attributeIndex=GetAttributeIndex(mainAttributeName); } catch(err){attributeIndex=null;}
    if(attributeIndex===null||attributeIndex===undefined)return null;

    let channelFunction:any=null;
    try { channelFunction=GetChannelFunction(uiChannelIndex,attributeIndex); } catch(err){channelFunction=null;}
    if(channelFunction===null||channelFunction===undefined)return null;

    let children:any[]=[];
    try { children=GetObjectChildren(channelFunction); } catch(err){children=[];}

    const channelSets:ABEChannelSet[]=[];
    for(let i=0;i<children.length;i++){
        const cs=children[i];
        if(cs===null||cs===undefined)continue;
        const name=GetChannelSetName(cs,i+1);
        if(IsNoFeature(name))continue;
        if(IsTechnicalBeamChannelSet(name))continue;
        channelSets.push({index:i+1,name});
    }
    if(channelSets.length>0)return {attribute:attributeName,channelSets};
    return null;
}

function DebugPrismResolution(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG PRISM RESOLUTION -> "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");

    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined){Echo("[ABE] GetUIChannels = NIL");return;}

    let matches=0;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;

        let rawIndex:any=null;
        let subAttribute="";
        try { rawIndex=channel.INDEX; } catch(err){rawIndex=null;}
        try { const value=channel.SUBATTRIBUTE; if(typeof value==="string")subAttribute=value.trim(); } catch(err){}

        let resolvedAttribute="";
        if(typeof rawIndex==="number"){
            try {
                const attribute=GetAttributeByUIChannel(rawIndex-1);
                if(attribute!==null&&attribute!==undefined){
                    try { if(typeof attribute.name==="string")resolvedAttribute=attribute.name.trim(); } catch(err){}
                    if(resolvedAttribute.length===0)resolvedAttribute=GetStringProperty(attribute,"NAME");
                }
            } catch(err){}
        }

        const combined=(subAttribute+" "+resolvedAttribute).toLowerCase();
        if(combined.indexOf("prism")<0)continue;

        matches++;
        Echo("[ABE] PRISM MATCH #"+String(matches)+" KEY="+String(key));
        Echo("[ABE]   RAW INDEX="+String(rawIndex));
        Echo("[ABE]   SUBATTRIBUTE="+(subAttribute.length>0?subAttribute:"<nil>"));
        Echo("[ABE]   MAIN ATTRIBUTE="+(resolvedAttribute.length>0?resolvedAttribute:"<nil>"));

        let attributeIndex:any=null;
        if(resolvedAttribute.length>0){
            try { attributeIndex=GetAttributeIndex(resolvedAttribute); } catch(err){attributeIndex=null;}
        }
        Echo("[ABE]   ATTRIBUTE INDEX="+(attributeIndex===null||attributeIndex===undefined?"<nil>":String(attributeIndex)));

        let channelFunction:any=null;
        if(typeof rawIndex==="number"&&attributeIndex!==null&&attributeIndex!==undefined){
            try { channelFunction=GetChannelFunction(rawIndex-1,attributeIndex); } catch(err){channelFunction=null;}
        }
        Echo("[ABE]   CHANNEL FUNCTION="+(channelFunction===null||channelFunction===undefined?"<nil>":GetNamedAddress(channelFunction)));

        if(channelFunction!==null&&channelFunction!==undefined){
            let children:any[]=[];
            try { children=GetObjectChildren(channelFunction); } catch(err){children=[];}
            Echo("[ABE]   CHILDREN="+String(children.length));
            for(let c=0;c<children.length;c++){
                const child=children[c];
                if(child===null||child===undefined)continue;
                Echo("[ABE]     SET "+String(c+1)+" = "+GetChannelSetName(child,c+1));
            }
        }
    }

    Echo("[ABE] PRISM MATCHES="+String(matches));
    Echo("[ABE] =======================================");
}

function DiscoverBeamAttributes(fixture:ABEFixture,fixtureHandle:any):ABEBeamAttributeInfo[] {
    const result:ABEBeamAttributeInfo[]=[];
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return result;

    for(const key in channels){
        const channel=channels[key];
        const attribute=GetUIChannelAttribute(channel);
        if(attribute.length===0||!IsBeamName(attribute))continue;
        const rawIndex=channel.INDEX;
        if(typeof rawIndex!=="number")continue;
        const uiIndex=rawIndex-1;

        let exists=false;
        for(let i=0;i<result.length;i++)if(result[i].attribute===attribute){exists=true;break;}
        if(exists)continue;

        const info=GetAttributeChannelSets(fixtureHandle,attribute,uiIndex);
        if(info!==null)result.push(info);
    }

    // Discovery fallback for Beam attributes that are visible in the normalized
    // fixture model but were not returned by the direct UI-channel scan.
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(!IsBeamName(discovered.name)||discovered.uiChannelIndex===null)continue;
        let exists=false;
        for(let r=0;r<result.length;r++)if(result[r].attribute===discovered.name){exists=true;break;}
        if(exists)continue;
        const info=GetAttributeChannelSets(fixtureHandle,discovered.name,discovered.uiChannelIndex);
        if(info!==null)result.push(info);
    }
    return result;
}

function SanitizeKey(value:string):string { let result="";const normalized=NormalizeName(value);for(let i=0;i<normalized.length;i++){const code=normalized.charCodeAt(i);const ok=(code>=97&&code<=122)||(code>=48&&code<=57)||code===95;if(ok)result=result+normalized.substring(i,i+1);else result=result+"_";}return result; }
function GetDefinitions(fixture:ABEFixture,fixtureHandle:any):ABEBeamDefinition[]{
    const result:ABEBeamDefinition[]=[];
    const attributes=DiscoverBeamAttributes(fixture,fixtureHandle);
    let offset=PRESET_BEAM_EFFECT_START;
    for(let a=0;a<attributes.length;a++){
        const info=attributes[a];
        const safeAttribute=SanitizeKey(info.attribute);
        for(let s=0;s<info.channelSets.length;s++){
            const cs=info.channelSets[s];
            result.push({key:"BEAM_"+safeAttribute+"_"+String(cs.index),attribute:info.attribute,name:"BEAM "+info.attribute+" - "+cs.name,channelSetIndex:cs.index,offset});
            offset++;
        }
    }
    return result;
}
function FindFixtureHandle(fixture:ABEFixture):any|null { const context=GetPatchContext();if(context===null)return null;const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start);if(grouping===null)return null;const children=GetObjectChildren(grouping);for(let i=0;i<children.length;i++){const child=children[i];if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;}return null; }

export function BuildBeamCapturePlan(fixture:ABEFixture):ABEPresetCaptureStep[] {
    const result:ABEPresetCaptureStep[]=[];
    const handle=FindFixtureHandle(fixture);\n    if(fixture.number===1001)DebugPrismResolution(fixture,handle);
    if(handle===null)return result;
    const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER);
    const definitions=GetDefinitions(fixture,handle);
    for(let i=0;i<definitions.length;i++){
        const d=definitions[i];
        result.push({
            key:d.key,
            name:d.name,
            selectionCommand:"ClearAll; Group "+String(masterGroup),
            valueCommand:"Attribute \""+d.attribute+"\" At ChannelSet "+String(d.channelSetIndex),
            storeCommand:"Store Preset 5."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",
            clearCommand:"ClearAll"
        });
    }
    if(GetVar(GlobalVars(),"ABE_Debug")==="12")ReportStrobePlan(fixture);
    return result;
}

export function ReportBeamCapturePlan(fixture:ABEFixture):void {
    const handle=FindFixtureHandle(fixture);
    const steps=BuildBeamCapturePlan(fixture);
    Echo("[ABE] BEAM PRESET PLAN -> "+fixture.name+" ("+String(fixture.number)+")");
    if(handle===null){Echo("[ABE]   FIXTURE HANDLE = NIL");return;}
    const attrs=DiscoverBeamAttributes(fixture,handle);
    for(let i=0;i<attrs.length;i++){
        Echo("[ABE]   ATTRIBUTE="+attrs[i].attribute+" CHANNELSETS="+String(attrs[i].channelSets.length));
        for(let s=0;s<attrs[i].channelSets.length;s++){
            const cs=attrs[i].channelSets[s];
            Echo("[ABE]     SET "+String(cs.index)+" = "+cs.name);
        }
    }
    const definitions=GetDefinitions(fixture,handle);
    for(let i=0;i<definitions.length;i++){
        const d=definitions[i];
        Echo("[ABE]   "+d.name+" -> "+d.attribute+" ChannelSet "+String(d.channelSetIndex)+" | STORE 5."+String(GetZonePresetNumber(fixture.zone,d.offset)));
    }
    Echo("[ABE]   TOTAL BEAM PRESETS="+String(steps.length));
    ReportStrobePlan(fixture);
}
