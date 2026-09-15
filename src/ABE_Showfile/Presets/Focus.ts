import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber, PRESET_BEAM_EFFECT_START } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

interface ABEFocusChannelSet { index:number; name:string; }
interface ABEFocusAttributeInfo { attribute:string; channelSets:ABEFocusChannelSet[]; }
interface ABEFocusDefinition { key:string; attribute:string; name:string; channelSetIndex:number; offset:number; }

function GetStringProperty(handle:any,property:string):string {
    try { const value=handle.Get(handle,property); if(value!==null&&value!==undefined)return String(value); } catch(err){}
    return "";
}

function GetNamedAddress(handle:any):string {
    try { const address=handle.ToAddr(handle,true); if(address!==null&&address!==undefined)return String(address); } catch(err){}
    return "";
}

function GetChannelSetName(handle:any,index:number):string {
    const name=GetStringProperty(handle,"NAME");
    if(name.length>0)return name;
    const address=GetNamedAddress(handle);
    if(address.length>0){
        let slash=-1;
        for(let i=0;i<address.length;i++)if(address.substring(i,i+1)==="/")slash=i;
        if(slash>=0&&slash+1<address.length)return address.substring(slash+1);
    }
    return "#"+String(index);
}

function IsNoFeatureChannelSet(name:string):boolean {
    return name.trim().toLowerCase()==="no feature";
}

function GetUIChannelAttribute(channel:any):string {
    if(channel===null||channel===undefined)return "";
    try { const sub=channel.SUBATTRIBUTE; if(typeof sub==="string"&&sub.trim().length>0)return sub.trim(); } catch(err){}
    try {
        const rawIndex=channel.INDEX;
        if(typeof rawIndex==="number"){
            const attribute=GetAttributeByUIChannel(rawIndex-1);
            if(attribute!==null&&attribute!==undefined&&typeof attribute.name==="string"&&attribute.name.trim().length>0)return attribute.name.trim();
        }
    } catch(err){}
    return "";
}

function GetAttributeChannelSets(fixtureHandle:any,attributeName:string):ABEFocusAttributeInfo|null {
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return null;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        if(GetUIChannelAttribute(channel)!==attributeName)continue;
        const rawIndex=channel.INDEX;
        if(typeof rawIndex!=="number")continue;
        const uiIndex=rawIndex-1;
        let attributeIndex:any=null;
        try { attributeIndex=GetAttributeIndex(attributeName); } catch(err){ attributeIndex=null; }
        if(attributeIndex===null||attributeIndex===undefined)continue;
        let channelFunction:any=null;
        try { channelFunction=GetChannelFunction(uiIndex,attributeIndex); } catch(err){ channelFunction=null; }
        if(channelFunction===null||channelFunction===undefined)continue;
        let children:any[]=[];
        try { children=GetObjectChildren(channelFunction); } catch(err){ children=[]; }
        const channelSets:ABEFocusChannelSet[]=[];
        for(let i=0;i<children.length;i++){
            const cs=children[i];
            if(cs===null||cs===undefined)continue;
            const name=GetChannelSetName(cs,i+1);
            if(IsNoFeatureChannelSet(name))continue;
            channelSets.push({index:i+1,name});
        }
        if(channelSets.length>0)return{attribute:attributeName,channelSets};
    }
    return null;
}

function DiscoverFocusAttributes(fixture:ABEFixture,fixtureHandle:any):ABEFocusAttributeInfo[] {
    const result:ABEFocusAttributeInfo[]=[];
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(discovered.featureGroup!=="FOCUS")continue;
        const plan=GetAttributeChannelSets(fixtureHandle,discovered.name);
        if(plan===null)continue;
        let exists=false;
        for(let r=0;r<result.length;r++)if(result[r].attribute===plan.attribute)exists=true;
        if(!exists)result.push(plan);
    }
    return result;
}

function SanitizeKey(value:string):string {
    let result="";
    const normalized=value.trim().toLowerCase();
    for(let i=0;i<normalized.length;i++){
        const code=normalized.charCodeAt(i);
        const ok=(code>=97&&code<=122)||(code>=48&&code<=57)||code===95;
        result=result+(ok?normalized.substring(i,i+1):"_");
    }
    return result;
}

function GetDefinitions(fixture:ABEFixture,fixtureHandle:any):ABEFocusDefinition[] {
    const result:ABEFocusDefinition[]=[];
    const attributes=DiscoverFocusAttributes(fixture,fixtureHandle);
    let offset=PRESET_BEAM_EFFECT_START+100;
    for(let a=0;a<attributes.length;a++){
        const info=attributes[a];
        const safeAttribute=SanitizeKey(info.attribute);
        for(let s=0;s<info.channelSets.length;s++){
            const cs=info.channelSets[s];
            result.push({key:"FOCUS_"+safeAttribute+"_"+String(cs.index),attribute:info.attribute,name:"FOCUS "+info.attribute+" - "+cs.name,channelSetIndex:cs.index,offset});
            offset++;
        }
    }
    return result;
}

function FindFixtureHandle(fixture:ABEFixture):any|null {
    const context=GetPatchContext();
    if(context===null)return null;
    const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start);
    if(grouping===null)return null;
    const children=GetObjectChildren(grouping);
    for(let i=0;i<children.length;i++){
        const child=children[i];
        if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;
    }
    return null;
}

export function BuildFocusCapturePlan(fixture:ABEFixture):ABEPresetCaptureStep[] {
    const result:ABEPresetCaptureStep[]=[];
    const handle=FindFixtureHandle(fixture);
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
            storeCommand:"Store Preset 6."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",
            clearCommand:"ClearAll"
        });
    }
    return result;
}

export function ReportFocusCapturePlan(fixture:ABEFixture):void {
    const handle=FindFixtureHandle(fixture);
    const steps=BuildFocusCapturePlan(fixture);
    Echo("[ABE] FOCUS PRESET PLAN -> "+fixture.name+" ("+String(fixture.number)+")");
    if(handle===null){ Echo("[ABE]   FIXTURE HANDLE = NIL"); return; }
    const attrs=DiscoverFocusAttributes(fixture,handle);
    for(let i=0;i<attrs.length;i++){
        Echo("[ABE]   ATTRIBUTE="+attrs[i].attribute+" CHANNELSETS="+String(attrs[i].channelSets.length));
        for(let s=0;s<attrs[i].channelSets.length;s++)Echo("[ABE]     SET "+String(attrs[i].channelSets[s].index)+" = "+attrs[i].channelSets[s].name);
    }
    for(let i=0;i<steps.length;i++)Echo("[ABE]   "+steps[i].name+" -> "+String(steps[i].valueCommand)+" | "+String(steps[i].storeCommand));
    Echo("[ABE]   TOTAL FOCUS PRESETS="+String(steps.length));
}
