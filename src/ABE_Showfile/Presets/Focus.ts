import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

interface ABEFocusChannelSet { index:number; name:string; }
interface ABEFocusAttributeInfo { attribute:string; channelSets:ABEFocusChannelSet[]; }
interface ABEFocusDefinition {
    key:string;
    category:"ZOOM"|"FOCUS";
    goboAttribute:string;
    zoomAttribute:string;
    name:string;
    channelSetIndex:number;
    channelSetName:string;
    offset:number;
}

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

function DiscoverZoomAttribute(fixture:ABEFixture,fixtureHandle:any):ABEFocusAttributeInfo|null {
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(discovered.featureGroup!=="FOCUS")continue;
        const normalized=discovered.name.trim().toLowerCase();
        if(normalized!=="zoom"&&normalized.indexOf("zoom")!==0)continue;
        const plan=GetAttributeChannelSets(fixtureHandle,discovered.name);
        if(plan!==null)return plan;
    }
    return null;
}

function DiscoverGoboAttributes(fixture:ABEFixture):string[] {
    const result:string[]=[];
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(discovered.featureGroup!=="GOBO")continue;
        const normalized=discovered.name.trim().toLowerCase();
        if(normalized.indexOf("gobo")!==0)continue;
        if(normalized.indexOf("pos")>=0)continue;
        let exists=false;
        for(let r=0;r<result.length;r++)if(result[r]===discovered.name)exists=true;
        if(!exists)result.push(discovered.name);
    }
    return result;
}

function NormalizeName(value:string):string {
    return value.trim().toLowerCase();
}

function IsNarrow(name:string):boolean {
    return NormalizeName(name).indexOf("narrow")>=0;
}

function IsWide(name:string):boolean {
    return NormalizeName(name).indexOf("wide")>=0;
}

function IsMid(name:string):boolean {
    const value=NormalizeName(name);
    return value.indexOf("normal")>=0||value.indexOf("mid")>=0||value.indexOf("medium")>=0;
}

function GetUsefulZoomSets(info:ABEFocusAttributeInfo):ABEFocusChannelSet[] {
    const result:ABEFocusChannelSet[]=[];
    let narrow:ABEFocusChannelSet|null=null;
    let mid:ABEFocusChannelSet|null=null;
    let wide:ABEFocusChannelSet|null=null;
    for(let i=0;i<info.channelSets.length;i++){
        const cs=info.channelSets[i];
        if(narrow===null&&IsNarrow(cs.name))narrow=cs;
        if(mid===null&&IsMid(cs.name))mid=cs;
        if(wide===null&&IsWide(cs.name))wide=cs;
    }
    if(narrow!==null)result.push(narrow);
    if(mid!==null)result.push(mid);
    if(wide!==null)result.push(wide);
    return result;
}

function SanitizeKey(value:string):string {
    let result="";
    const normalized=NormalizeName(value);
    for(let i=0;i<normalized.length;i++){
        const code=normalized.charCodeAt(i);
        const ok=(code>=97&&code<=122)||(code>=48&&code<=57)||code===95;
        result=result+(ok?normalized.substring(i,i+1):"_");
    }
    return result;
}

function GetFixtureLabel(fixture:ABEFixture):string {
    const name=String(fixture.zone.name).trim();
    if(name.length>0)return name;
    return "Fixture";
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

function GetDefinitions(fixture:ABEFixture,fixtureHandle:any):ABEFocusDefinition[] {
    const result:ABEFocusDefinition[]=[];
    const zoom=DiscoverZoomAttribute(fixture,fixtureHandle);
    if(zoom===null)return result;

    const zoomSets=GetUsefulZoomSets(zoom);
    if(zoomSets.length===0)return result;

    let offset=0;

    // Automatic Zoom presets: exactly Narrow / Mid / Wide when those
    // semantic channel sets exist in the fixture type.
    for(let z=0;z<zoomSets.length;z++){
        const zoomSet=zoomSets[z];
        result.push({
            key:"ZOOM_"+SanitizeKey(zoomSet.name),
            category:"ZOOM",
            goboAttribute:"",
            zoomAttribute:zoom.attribute,
            name:GetFixtureLabel(fixture)+" Zoom "+(
                IsNarrow(zoomSet.name)?"Narrow":
                IsMid(zoomSet.name)?"Mid":"Wide"
            ),
            channelSetIndex:zoomSet.index,
            channelSetName:zoomSet.name,
            offset,
        });
        offset++;
    }

    // Generic ambient/backlight Focus placeholder. This is independent
    // of gobo wheel and zoom and is intended as the general Focus reference.
    result.push({
        key:"FOCUS_AMBIENT",
        category:"FOCUS",
        goboAttribute:"",
        zoomAttribute:zoom.attribute,
        name:GetFixtureLabel(fixture)+" Focus Ambient",
        channelSetIndex:0,
        channelSetName:"",
        offset,
    });
    offset++;

    // Empty Focus placeholders: one for every discovered gobo wheel /
    // Zoom combination. They deliberately do NOT write a Focus value.
    const gobos=DiscoverGoboAttributes(fixture);
    for(let g=0;g<gobos.length;g++){
        const goboAttribute=gobos[g];
        const safeGobo=SanitizeKey(goboAttribute);
        for(let z=0;z<zoomSets.length;z++){
            const zoomSet=zoomSets[z];
            const zoomLabel=IsNarrow(zoomSet.name)?"Narrow":IsMid(zoomSet.name)?"Mid":"Wide";
            result.push({
                key:"FOCUS_"+safeGobo+"_ZOOM_"+SanitizeKey(zoomLabel),
                category:"FOCUS",
                goboAttribute,
                zoomAttribute:zoom.attribute,
                name:GetFixtureLabel(fixture)+" Focus "+goboAttribute+" + Zoom "+zoomLabel,
                channelSetIndex:zoomSet.index,
                channelSetName:zoomSet.name,
                offset,
            });
            offset++;
        }
    }

    return result;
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
            valueCommand:d.category==="ZOOM"
                ? "Attribute \""+d.zoomAttribute+"\" At ChannelSet \""+d.channelSetName+"\""
                : "",
            storeCommand:"Store Preset 6."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",
            clearCommand:"ClearAll"
        });
    }

    return result;
}

export function ReportFocusCapturePlan(fixture:ABEFixture):void {
    const handle=FindFixtureHandle(fixture);
    const steps=BuildFocusCapturePlan(fixture);

    Echo("[ABE] FOCUS / ZOOM PRESET PLAN -> "+GetFixtureLabel(fixture)+" ("+String(fixture.number)+")");

    if(handle===null){
        Echo("[ABE]   FIXTURE HANDLE = NIL");
        return;
    }

    const zoom=DiscoverZoomAttribute(fixture,handle);
    if(zoom!==null){
        Echo("[ABE]   ZOOM ATTRIBUTE="+zoom.attribute+" CHANNELSETS="+String(zoom.channelSets.length));
        for(let i=0;i<zoom.channelSets.length;i++){
            Echo("[ABE]     SET "+String(zoom.channelSets[i].index)+" = "+zoom.channelSets[i].name);
        }
    }

    const gobos=DiscoverGoboAttributes(fixture);
    for(let i=0;i<gobos.length;i++)Echo("[ABE]   GOBO WHEEL="+gobos[i]);

    let zoomCount=0;
    let focusCount=0;
    for(let i=0;i<steps.length;i++){
        const step=steps[i];
        if(step.key.indexOf("ZOOM_")===0)zoomCount++;
        else focusCount++;
        const valueCommand=step.valueCommand===undefined?"":String(step.valueCommand);
        Echo("[ABE]   "+step.name+" -> "+(valueCommand.length>0?valueCommand:"EMPTY FOCUS PLACEHOLDER")+" | "+step.storeCommand);
    }

    Echo("[ABE]   TOTAL ZOOM PRESETS="+String(zoomCount));
    Echo("[ABE]   TOTAL FOCUS PLACEHOLDERS="+String(focusCount));
}
