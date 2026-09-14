import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber, PRESET_BEAM_ZOOM_NARROW, PRESET_BEAM_ZOOM_MID, PRESET_BEAM_ZOOM_WIDE, PRESET_BEAM_FROST_OPEN, PRESET_BEAM_FROST_FULL, PRESET_BEAM_PRISM_OFF, PRESET_BEAM_PRISM_ON, PRESET_BEAM_FOCUS_NEAR, PRESET_BEAM_FOCUS_MID, PRESET_BEAM_FOCUS_FAR, PRESET_BEAM_IRIS_OPEN, PRESET_BEAM_IRIS_MID, PRESET_BEAM_IRIS_CLOSED, PRESET_BEAM_SHUTTER_OPEN, PRESET_BEAM_SHUTTER_CLOSED, PRESET_BEAM_STROBE_OPEN, PRESET_BEAM_STROBE_FULL, PRESET_BEAM_EFFECT_START } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

interface ABEBeamChannelSet { index:number; name:string; dmxFrom:string; dmxTo:string; physicalFrom:string; physicalTo:string; address:string; }
interface ABEBeamAttributeInfo { attribute:string; channelSets:ABEBeamChannelSet[]; }
interface ABEBeamDefinition { key:string; attribute:string; name:string; channelSetIndex:number; offset:number; }

function GetStringProperty(handle:any,property:string):string { try { const value=handle.Get(handle,property); if(value!==null&&value!==undefined)return String(value); } catch(err){} return ""; }
function GetNamedAddress(handle:any):string { try { const address=handle.ToAddr(handle,true); if(address!==null&&address!==undefined)return String(address); } catch(err){} return ""; }
function GetChannelSetName(handle:any,index:number):string { const name=GetStringProperty(handle,"NAME"); if(name.length>0)return name; const address=GetNamedAddress(handle); if(address.length>0){let slash=-1;for(let i=0;i<address.length;i++)if(address.substring(i,i+1)==="/")slash=i;if(slash>=0&&slash+1<address.length)return address.substring(slash+1);} return "#"+String(index); }
function NormalizeName(name:string):string{return name.trim().toLowerCase();}
function Contains(text:string,part:string):boolean{return text.indexOf(part)>=0;}

function GetUIChannelAttribute(channel:any):string {
    if(channel===null||channel===undefined)return "";
    try { const sub=channel.SUBATTRIBUTE; if(typeof sub==="string"&&sub.trim().length>0)return sub.trim(); } catch(err){}
    try { const rawIndex=channel.INDEX; if(typeof rawIndex==="number"){const attribute=GetAttributeByUIChannel(rawIndex-1);if(attribute!==null&&attribute!==undefined&&typeof attribute.name==="string"&&attribute.name.trim().length>0)return attribute.name.trim();} } catch(err){}
    return "";
}

function GetAttributeChannelSets(fixtureHandle:any,attributeName:string):ABEBeamAttributeInfo|null {
    const channels:any=GetUIChannels(fixtureHandle,true); if(channels===null||channels===undefined)return null;
    for(const key in channels){
        const channel=channels[key]; if(channel===null||channel===undefined)continue;
        if(GetUIChannelAttribute(channel)!==attributeName)continue;
        const rawIndex=channel.INDEX; if(typeof rawIndex!=="number")continue;
        const uiIndex=rawIndex-1; let attributeIndex:any=null;
        try{attributeIndex=GetAttributeIndex(attributeName);}catch(err){attributeIndex=null;}
        if(attributeIndex===null||attributeIndex===undefined)continue;
        let channelFunction:any=null;
        try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){channelFunction=null;}
        if(channelFunction===null||channelFunction===undefined)continue;
        let children:any[]=[]; try{children=GetObjectChildren(channelFunction);}catch(err){children=[];}
        const channelSets:ABEBeamChannelSet[]=[];
        for(let i=0;i<children.length;i++){const cs=children[i];if(cs===null||cs===undefined)continue;channelSets.push({index:i+1,name:GetChannelSetName(cs,i+1),dmxFrom:GetStringProperty(cs,"DMXFROM"),dmxTo:GetStringProperty(cs,"DMXTO"),physicalFrom:GetStringProperty(cs,"PHYSICALFROM"),physicalTo:GetStringProperty(cs,"PHYSICALTO"),address:GetNamedAddress(cs)});}
        if(channelSets.length>0)return{attribute:attributeName,channelSets};
    }
    return null;
}

function IsExcludedAttribute(attribute:string):boolean { const name=NormalizeName(attribute); return name.indexOf("dimmer")>=0||name==="pan"||name==="tilt"||name.indexOf("color")>=0||name.indexOf("cto")>=0||name.indexOf("gobo")>=0; }
function IsBeamAttribute(attribute:string):boolean { if(IsExcludedAttribute(attribute))return false; const name=NormalizeName(attribute); return Contains(name,"zoom")||Contains(name,"focus")||Contains(name,"iris")||Contains(name,"frost")||Contains(name,"prism")||Contains(name,"shutter")||Contains(name,"strobe")||Contains(name,"animation")||Contains(name,"effect"); }

function DiscoverBeamAttributes(fixtureHandle:any):ABEBeamAttributeInfo[] {
    const result:ABEBeamAttributeInfo[]=[]; const channels:any=GetUIChannels(fixtureHandle,true); if(channels===null||channels===undefined)return result;
    for(const key in channels){const channel=channels[key];const attribute=GetUIChannelAttribute(channel);if(attribute.length===0||!IsBeamAttribute(attribute))continue;let exists=false;for(let i=0;i<result.length;i++)if(result[i].attribute===attribute)exists=true;if(exists)continue;const plan=GetAttributeChannelSets(fixtureHandle,attribute);if(plan!==null)result.push(plan);}
    return result;
}

function FindChannelSetByKeywords(sets:ABEBeamChannelSet[],keywords:string[],excluded:number[]):number { for(let i=0;i<sets.length;i++){let used=false;for(let e=0;e<excluded.length;e++)if(excluded[e]===sets[i].index)used=true;if(used)continue;const name=NormalizeName(sets[i].name);for(let k=0;k<keywords.length;k++)if(Contains(name,keywords[k]))return sets[i].index;}return 0; }
function FindFirstUnused(sets:ABEBeamChannelSet[],excluded:number[]):number { for(let i=0;i<sets.length;i++){let used=false;for(let e=0;e<excluded.length;e++)if(excluded[e]===sets[i].index)used=true;if(!used)return sets[i].index;}return 0; }
function FindLastUnused(sets:ABEBeamChannelSet[],excluded:number[]):number { for(let i=sets.length-1;i>=0;i--){let used=false;for(let e=0;e<excluded.length;e++)if(excluded[e]===sets[i].index)used=true;if(!used)return sets[i].index;}return 0; }
function FindMiddleUnused(sets:ABEBeamChannelSet[],excluded:number[]):number { if(sets.length===0)return 0;const target=Math.floor((sets.length-1)/2);for(let d=0;d<sets.length;d++){const left=target-d;const right=target+d;if(left>=0){let used=false;for(let e=0;e<excluded.length;e++)if(excluded[e]===sets[left].index)used=true;if(!used)return sets[left].index;}if(right<sets.length&&right!==left){let used=false;for(let e=0;e<excluded.length;e++)if(excluded[e]===sets[right].index)used=true;if(!used)return sets[right].index;}}return 0; }
function AddDefinition(result:ABEBeamDefinition[],key:string,attribute:string,name:string,index:number,offset:number):void {if(index>0)result.push({key,attribute,name,channelSetIndex:index,offset});}

function ResolveThreePoint(result:ABEBeamDefinition[],attribute:string,sets:ABEBeamChannelSet[],prefix:string,namePrefix:string,offsets:number[],firstKeywords:string[],lastKeywords:string[]):void { const used:number[]=[];let first=FindChannelSetByKeywords(sets,firstKeywords,used);if(first===0)first=FindFirstUnused(sets,used);if(first>0)used.push(first);let last=FindChannelSetByKeywords(sets,lastKeywords,used);if(last===0)last=FindLastUnused(sets,used);if(last>0)used.push(last);let middle=FindChannelSetByKeywords(sets,["medium","mid","med","normal","middle"],used);if(middle===0)middle=FindMiddleUnused(sets,used);AddDefinition(result,prefix+"_A",attribute,namePrefix+" A",first,offsets[0]);AddDefinition(result,prefix+"_MID",attribute,namePrefix+" MID",middle,offsets[1]);AddDefinition(result,prefix+"_B",attribute,namePrefix+" B",last,offsets[2]); }
function ResolveBinary(result:ABEBeamDefinition[],attribute:string,sets:ABEBeamChannelSet[],prefix:string,openName:string,fullName:string,offsets:number[],openKeywords:string[],fullKeywords:string[]):void { const used:number[]=[];let open=FindChannelSetByKeywords(sets,openKeywords,used);if(open===0)open=FindFirstUnused(sets,used);if(open>0)used.push(open);let full=FindChannelSetByKeywords(sets,fullKeywords,used);if(full===0)full=FindLastUnused(sets,used);AddDefinition(result,prefix+"_OPEN",attribute,openName,open,offsets[0]);AddDefinition(result,prefix+"_FULL",attribute,fullName,full,offsets[1]); }

function GetDefinitions(fixture:AbeFixture,fixtureHandle:any):ABEBeamDefinition[] {
    const result:ABEBeamDefinition[]=[]; const attributes=DiscoverBeamAttributes(fixtureHandle); let effectOffset=PRESET_BEAM_EFFECT_START;
    for(let i=0;i<attributes.length;i++){
        const info=attributes[i]; const name=NormalizeName(info.attribute);
        if(Contains(name,"zoom"))ResolveThreePoint(result,info.attribute,info.channelSets,"ZOOM","BEAM ZOOM",[PRESET_BEAM_ZOOM_NARROW,PRESET_BEAM_ZOOM_MID,PRESET_BEAM_ZOOM_WIDE],["narrow","tight","spot"],["wide","flood","wash","max"]);
        else if(Contains(name,"focus"))ResolveThreePoint(result,info.attribute,info.channelSets,"FOCUS","BEAM FOCUS",[PRESET_BEAM_FOCUS_NEAR,PRESET_BEAM_FOCUS_MID,PRESET_BEAM_FOCUS_FAR],["near","short","close"],["far","long","infinity","inf"]);
        else if(Contains(name,"iris"))ResolveThreePoint(result,info.attribute,info.channelSets,"IRIS","BEAM IRIS",[PRESET_BEAM_IRIS_OPEN,PRESET_BEAM_IRIS_MID,PRESET_BEAM_IRIS_CLOSED],["open","wide"],["close","closed","tight","small"]);
        else if(Contains(name,"frost"))ResolveBinary(result,info.attribute,info.channelSets,"FROST","BEAM FROST OPEN","BEAM FROST FULL",[PRESET_BEAM_FROST_OPEN,PRESET_BEAM_FROST_FULL],["open","off","none","clear","0%"],["full","on","100%","maximum","max"]);
        else if(Contains(name,"prism"))ResolveBinary(result,info.attribute,info.channelSets,"PRISM","BEAM PRISM OFF","BEAM PRISM ON",[PRESET_BEAM_PRISM_OFF,PRESET_BEAM_PRISM_ON],["off","none","open","out"],["on","in","insert","full"]);
        else if(Contains(name,"shutter"))ResolveBinary(result,info.attribute,info.channelSets,"SHUTTER","BEAM SHUTTER OPEN","BEAM SHUTTER CLOSED",[PRESET_BEAM_SHUTTER_OPEN,PRESET_BEAM_SHUTTER_CLOSED],["open","clear","off"],["closed","close","blackout"]);
        else if(Contains(name,"strobe"))ResolveBinary(result,info.attribute,info.channelSets,"STROBE","BEAM STROBE OPEN","BEAM STROBE FULL",[PRESET_BEAM_STROBE_OPEN,PRESET_BEAM_STROBE_FULL],["open","off","none","no strobe"],["full","max","fast","strobe"]);
        else if(Contains(name,"animation")||Contains(name,"effect")){for(let s=0;s<info.channelSets.length;s++){const cs=info.channelSets[s];AddDefinition(result,"EFFECT_"+String(effectOffset),info.attribute,"BEAM "+info.attribute+" - "+cs.name,cs.index,effectOffset);effectOffset++;}}
    }
    return result;
}

function FindFixtureHandle(fixture:ABEFixture):any|null { const context=GetPatchContext();if(context===null)return null;const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start);if(grouping===null)return null;const children=GetObjectChildren(grouping);for(let i=0;i<children.length;i++){const child=children[i];if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;}return null; }

export function BuildBeamCapturePlan(fixture:ABEFixture):ABEPresetCaptureStep[] { const result:ABEPresetCaptureStep[]=[];const handle=FindFixtureHandle(fixture);if(handle===null)return result;const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER);const definitions=GetDefinitions(fixture,handle);for(let i=0;i<definitions.length;i++){const d=definitions[i];result.push({key:d.key,name:d.name,selectionCommand:"ClearAll; Group "+String(masterGroup),valueCommand:"Attribute \""+d.attribute+"\" At ChannelSet "+String(d.channelSetIndex),storeCommand:"Store Preset 3."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",clearCommand:"ClearAll"});}return result; }

export function ReportBeamCapturePlan(fixture:ABEFixture):void { const handle=FindFixtureHandle(fixture);const steps=BuildBeamCapturePlan(fixture);Echo("[ABE] BEAM PRESET PLAN -> "+fixture.name+" ("+String(fixture.number)+")");if(handle===null){Echo("[ABE]   FIXTURE HANDLE = NIL");return;}const attrs=DiscoverBeamAttributes(handle);for(let i=0;i<attrs.length;i++){Echo("[ABE]   ATTRIBUTE="+attrs[i].attribute+" CHANNELSETS="+String(attrs[i].channelSets.length));for(let s=0;s<attrs[i].channelSets.length;s++){const cs=attrs[i].channelSets[s];Echo("[ABE]     SET "+String(cs.index)+" = "+cs.name+" | DMX="+cs.dmxFrom+"-"+cs.dmxTo);}}const definitions=GetDefinitions(fixture,handle);for(let i=0;i<definitions.length;i++){const d=definitions[i];Echo("[ABE]   "+d.name+" -> "+d.attribute+" ChannelSet "+String(d.channelSetIndex)+" | STORE 3."+String(GetZonePresetNumber(fixture.zone,d.offset)));}Echo("[ABE]   TOTAL BEAM PRESETS="+String(steps.length)); }
