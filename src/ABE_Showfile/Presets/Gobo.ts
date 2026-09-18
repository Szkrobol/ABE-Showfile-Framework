import { ABEFixture } from "../Fixtures/Types";
import {
    GetPatchContext,
    GetPatchFixtures,
    FindGroupingFixture,
    GetObjectChildren,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";
import { GetGoboPresetStart } from "./Numbers";

export const ABE_GOBO_ROTATION_SLOTS = ["STOP", "SLOW", "MID", "FAST", "SYMMETRICAL"] as const;
export type ABEGoboRotationSlot = typeof ABE_GOBO_ROTATION_SLOTS[number];

export interface ABEGoboChannelSetEntry { attribute:string; channelSetIndex:number; wheelSlotIndex:number; dmxFrom:string; dmxTo:string; physicalFrom:string; physicalTo:string; name:string; address:string; }
export interface ABEGoboLogicalEntry { attribute:string; wheelSlotIndex:number; name:string; channelSets:ABEGoboChannelSetEntry[]; valuePercent:number; channelSetIndex:number; }
export interface ABEGoboRotationEntry { attribute:string; channelSetIndex:number; name:string; dmxFrom:string; dmxTo:string; physicalFrom:string; physicalTo:string; address:string; valuePercent:number; }
export interface ABEGoboChannelSetPlan { fixtureNumber:number; fixtureName:string; presetStart:number; logicalGobos:ABEGoboLogicalEntry[]; rotations:ABEGoboRotationEntry[]; }
export interface ABEGoboBuildStep { presetNumber:number; category:"GOBO"|"GOBO_ROTATION"; attribute:string; index:number; name:string; valuePercent:number; selectionCommand:string; valueCommand:string; storeCommand:string; clearCommand:string; }

function GetStringProperty(handle:any, property:string):string { try { const value=handle.Get(handle,property); if(value!==null&&value!==undefined)return String(value); } catch(err){} return ""; }
function GetNamedAddress(handle:any):string { try { const address=handle.ToAddr(handle,true); if(address!==null&&address!==undefined)return String(address); } catch(err){} return ""; }
function GetChannelSetName(handle:any, fallbackIndex:number):string { const name=GetStringProperty(handle,"NAME"); if(name.length>0)return name; const address=GetNamedAddress(handle); if(address.length>0){ let slash=-1; for(let i=0;i<address.length;i++)if(address.substring(i,i+1)==="/")slash=i; if(slash>=0&&slash+1<address.length)return address.substring(slash+1); } return "#"+String(fallbackIndex); }
function IsGoboAttribute(attribute:string):boolean { return attribute.indexOf("Gobo")===0&&attribute.indexOf("Pos")<0; }
function IsGoboRotationAttribute(attribute:string):boolean { return attribute.indexOf("Gobo")===0&&attribute.indexOf("Pos")>=0; }
function GetFixtureLabel(fixture:ABEFixture):string { const name=String(fixture.zone.name).trim(); if(name.length>0)return name; return "Fixture"; }
function GetWheelSlotIndex(channelSet:any,fallbackIndex:number):number { const raw=GetStringProperty(channelSet,"WHEELSLOTINDEX"); if(raw.length>0){ const value=Number(raw); if(Number.isFinite(value)&&value>=0)return value; } return fallbackIndex; }

function GetDMXPercent(value:string):number {
    if(value.length===0)return 0;
    const number=Number(value);
    if(!Number.isFinite(number))return 0;
    const percent=(number/16777215)*100;
    if(percent<0)return 0;
    if(percent>100)return 100;
    return Math.round(percent*10000)/10000;
}

function GetChannelSetValuePercent(dmxFrom:string,dmxTo:string,isFirstChannelSet:boolean):number {
    const from=Number(dmxFrom);
    const to=Number(dmxTo);
    if(!Number.isFinite(from)||!Number.isFinite(to))return 0;
    if(isFirstChannelSet&&from===0)return 0;
    const midpoint=(from+to)/2;
    return Math.round(GetDMXPercent(String(midpoint))*100)/100;
}

function BuildChannelSetPlanForFixture(fixtureHandle:any,fixtureNumber:number,fixtureName:string,presetStart:number):ABEGoboChannelSetPlan {
    const logicalGobos:ABEGoboLogicalEntry[]=[]; const rotations:ABEGoboRotationEntry[]=[]; const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return{fixtureNumber,fixtureName,presetStart,logicalGobos,rotations};
    for(const key in channels){
        const channel:any=channels[key]; if(channel===null||channel===undefined)continue;
        const attribute=String(channel.SUBATTRIBUTE); if(!IsGoboAttribute(attribute)&&!IsGoboRotationAttribute(attribute))continue;
        const rawIndex:any=channel.INDEX; if(typeof rawIndex!=="number")continue; const uiIndex=rawIndex-1;
        let attributeIndex:any=null; try{attributeIndex=GetAttributeIndex(attribute);}catch(err){attributeIndex=null;} if(attributeIndex===null||attributeIndex===undefined)continue;
        let channelFunction:any=null; try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){channelFunction=null;} if(channelFunction===null||channelFunction===undefined)continue;
        let channelSets:any[]=[]; try{channelSets=GetObjectChildren(channelFunction);}catch(err){channelSets=[];}
        if(IsGoboRotationAttribute(attribute)){
            for(let s=0;s<channelSets.length;s++){ const channelSet:any=channelSets[s]; if(channelSet===null||channelSet===undefined)continue; const dmxFrom=GetStringProperty(channelSet,"DMXFROM"); const dmxTo=GetStringProperty(channelSet,"DMXTO"); rotations.push({attribute,channelSetIndex:s+1,name:GetChannelSetName(channelSet,s+1),dmxFrom,dmxTo,physicalFrom:GetStringProperty(channelSet,"PHYSICALFROM"),physicalTo:GetStringProperty(channelSet,"PHYSICALTO"),address:GetNamedAddress(channelSet),valuePercent:GetChannelSetValuePercent(dmxFrom,dmxTo,false)}); }
            continue;
        }
        for(let s=0;s<channelSets.length;s++){
            const channelSet:any=channelSets[s]; if(channelSet===null||channelSet===undefined)continue;
            const wheelSlotIndex=GetWheelSlotIndex(channelSet,s); const dmxFrom=GetStringProperty(channelSet,"DMXFROM"); const dmxTo=GetStringProperty(channelSet,"DMXTO");
            const entry:ABEGoboChannelSetEntry={attribute,channelSetIndex:s+1,wheelSlotIndex,dmxFrom,dmxTo,physicalFrom:GetStringProperty(channelSet,"PHYSICALFROM"),physicalTo:GetStringProperty(channelSet,"PHYSICALTO"),name:GetChannelSetName(channelSet,s+1),address:GetNamedAddress(channelSet)};
            let logical:ABEGoboLogicalEntry|null=null; for(let i=0;i<logicalGobos.length;i++)if(logicalGobos[i].attribute===attribute&&logicalGobos[i].wheelSlotIndex===wheelSlotIndex){logical=logicalGobos[i];break;}
            if(logical===null){ logical={attribute,wheelSlotIndex,name:entry.name,channelSets:[],valuePercent:GetChannelSetValuePercent(dmxFrom,dmxTo,s===0),channelSetIndex:entry.channelSetIndex}; logicalGobos.push(logical); }
            logical.channelSets.push(entry);
        }
    }
    return{fixtureNumber,fixtureName,presetStart,logicalGobos,rotations};
}

function FindFixtureHandle(fixture:ABEFixture):any|null { const context=GetPatchContext(); if(context===null)return null; const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start); if(grouping===null)return null; const children=GetObjectChildren(grouping); for(let i=0;i<children.length;i++){const child=children[i];if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;} return null; }

export function BuildGoboChannelSetPlan(fixtureHandle:any,fixtureNumber:number,fixtureName:string):ABEGoboChannelSetPlan { const zoneStart=Math.floor(fixtureNumber/1000)*1000; return BuildChannelSetPlanForFixture(fixtureHandle,fixtureNumber,fixtureName,zoneStart); }

export function BuildGoboPresetPlan(fixture:ABEFixture):ABEGoboBuildStep[] {
    const handle=FindFixtureHandle(fixture); if(handle===null)return[]; const presetStart=GetGoboPresetStart(fixture.zone); const plan=BuildChannelSetPlanForFixture(handle,fixture.number,fixture.name,presetStart); const steps:ABEGoboBuildStep[]=[]; const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER); const fixtureLabel=GetFixtureLabel(fixture);
    for(let i=0;i<plan.logicalGobos.length;i++){ const logical=plan.logicalGobos[i]; const presetNumber=presetStart+i; steps.push({presetNumber,category:"GOBO",attribute:logical.attribute,index:logical.wheelSlotIndex,name:fixtureLabel+" "+logical.attribute+" "+logical.name,valuePercent:logical.valuePercent,selectionCommand:"ClearAll; Group "+String(masterGroup),valueCommand:"Attribute \""+logical.attribute+"\" At ChannelSet "+String(logical.channelSetIndex),storeCommand:"Store Preset 3."+String(presetNumber)+" \""+fixtureLabel+" "+logical.attribute+" "+logical.name+"\" /Overwrite /NoConfirmation",clearCommand:"ClearAll"}); }
    return steps;
}

/**
 * Rotation placeholders are deliberately per wheel / per GoboXPos attribute.
 * No ChannelSet is selected here: STOP/SLOW/MID/FAST/SYMMETRICAL are manual
 * fixture-type configuration slots and must not guess how a fixture implements
 * its rotation channel.
 *
 * Numbering starts immediately after the discovered logical gobo presets in the
 * same zone block. Five placeholders are created for every discovered GoboXPos.
 */
export function BuildGoboRotationPresetPlan(fixture:ABEFixture):ABEGoboBuildStep[]{
    const handle=FindFixtureHandle(fixture); if(handle===null)return[];
    const presetStart=GetGoboPresetStart(fixture.zone);
    const plan=BuildChannelSetPlanForFixture(handle,fixture.number,fixture.name,presetStart);
    const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER);
    const fixtureLabel=GetFixtureLabel(fixture);
    const steps:ABEGoboBuildStep[]=[];
    let presetNumber=presetStart+plan.logicalGobos.length;
    const attributes:string[]=[];
    for(let i=0;i<plan.rotations.length;i++){
        const attribute=plan.rotations[i].attribute;
        let exists=false;
        for(let a=0;a<attributes.length;a++)if(attributes[a]===attribute){exists=true;break;}
        if(!exists)attributes.push(attribute);
    }
    for(let a=0;a<attributes.length;a++){
        const attribute=attributes[a];
        for(let s=0;s<ABE_GOBO_ROTATION_SLOTS.length;s++){
            const slot=ABE_GOBO_ROTATION_SLOTS[s];
            steps.push({
                presetNumber,
                category:"GOBO_ROTATION",
                attribute,
                index:s,
                name:fixtureLabel+" "+attribute+" ROT "+slot,
                valuePercent:0,
                selectionCommand:"ClearAll; Group "+String(masterGroup),
                valueCommand:"",
                storeCommand:"Store Preset 3."+String(presetNumber)+" \""+fixtureLabel+" "+attribute+" ROT "+slot+"\" /Overwrite /NoConfirmation",
                clearCommand:"ClearAll",
            });
            presetNumber++;
        }
    }
    return steps;
}

function GetFixturePlanForReport(fixture:ABEFixture):ABEGoboChannelSetPlan { const handle=FindFixtureHandle(fixture); if(handle===null)return{fixtureNumber:fixture.number,fixtureName:fixture.name,presetStart:GetGoboPresetStart(fixture.zone),logicalGobos:[],rotations:[]}; return BuildChannelSetPlanForFixture(handle,fixture.number,fixture.name,GetGoboPresetStart(fixture.zone)); }

export function ReportGoboPresetPlan(fixture:ABEFixture):void { const goboSteps=BuildGoboPresetPlan(fixture); const rotationSteps=BuildGoboRotationPresetPlan(fixture); const plan=GetFixturePlanForReport(fixture); Echo("[ABE] GOBO PRESET PLAN -> "+fixture.name+" ("+String(fixture.number)+")"); Echo("[ABE]   GOBO START: 3."+String(GetGoboPresetStart(fixture.zone))); Echo("[ABE]   LOGICAL GOBO PRESETS="+String(goboSteps.length)); for(let i=0;i<goboSteps.length;i++){const step=goboSteps[i];Echo("[ABE]   3."+String(step.presetNumber)+" GOBO "+step.attribute+" SLOT "+String(step.index)+" -> "+step.name+" | ChannelSet "+String(plan.logicalGobos[i].channelSetIndex)+" | At ChannelSet");} Echo("[ABE]   ROTATION: MANUAL FIXTURE-TYPE CONFIG"); Echo("[ABE]   ROTATION SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL"); Echo("[ABE]   ROTATION PLACEHOLDERS="+String(rotationSteps.length)); for(let i=0;i<rotationSteps.length;i++)Echo("[ABE]   3."+String(rotationSteps[i].presetNumber)+" "+rotationSteps[i].name+" | EMPTY PLACEHOLDER"); Echo("[ABE]   DISCOVERED ROTATION CHANNELSETS="+String(plan.rotations.length)); }

function IsGoboRelatedAttribute(attribute:string):boolean{return IsGoboAttribute(attribute)||IsGoboRotationAttribute(attribute);}
function DebugGoboUIChannelsForFixture(fixtureHandle:any,fixtureNumber:number,fixtureName:string):number {
    const plan=BuildGoboChannelSetPlan(fixtureHandle,fixtureNumber,fixtureName); const channels:any=GetUIChannels(fixtureHandle,true); if(channels===null||channels===undefined)return 0; let relatedCount=0;
    Echo("[ABE] ========================================"); Echo("[ABE] FIXTURE "+String(fixtureNumber)+" "+fixtureName); Echo("[ABE] GOBO / ROTATION CHANNELS"); Echo("[ABE] ========================================");
    for(const key in channels){const channel:any=channels[key];if(channel===null||channel===undefined)continue;const attribute=String(channel.SUBATTRIBUTE);if(!IsGoboRelatedAttribute(attribute))continue;relatedCount++;Echo("[ABE] UI CHANNEL #"+String(relatedCount));Echo("[ABE]   KEY="+String(key));Echo("[ABE]   INDEX(raw)="+String(channel.INDEX));Echo("[ABE]   SUBATTRIBUTE="+attribute);Echo("[ABE]   NAME="+String(channel.NAME));}

    Echo("[ABE] ========================================");
    Echo("[ABE] LOGICAL GOBO CALIBRATION DETAILS");
    Echo("[ABE] Each logical slot below lists ALL ChannelSets that were collapsed into it.");
    Echo("[ABE] This is read-only diagnostic output; no values are written.");
    for(let i=0;i<plan.logicalGobos.length;i++){
        const logical=plan.logicalGobos[i];
        Echo("[ABE] SLOT "+String(logical.wheelSlotIndex)+" -> "+logical.name+" | LOGICAL VALUE="+String(logical.valuePercent)+"% | CHANNELSET="+String(logical.channelSetIndex));
        Echo("[ABE]   ATTRIBUTE="+logical.attribute+" | CHANNELSETS="+String(logical.channelSets.length));
        for(let s=0;s<logical.channelSets.length;s++){
            const entry=logical.channelSets[s];
            const fromNumber=Number(entry.dmxFrom);
            const toNumber=Number(entry.dmxTo);
            let midpointText="n/a";
            let midpointPercentText="n/a";
            if(Number.isFinite(fromNumber)&&Number.isFinite(toNumber)){
                const midpoint=(fromNumber+toNumber)/2;
                midpointText=String(midpoint);
                midpointPercentText=String(GetDMXPercent(String(midpoint)))+"%";
            }
            Echo("[ABE]   SET #"+String(entry.channelSetIndex)+" NAME="+entry.name+" WHEELSLOTINDEX="+String(entry.wheelSlotIndex));
            Echo("[ABE]     DMX="+entry.dmxFrom+" - "+entry.dmxTo+" | MIDPOINT="+midpointText+" | MIDPOINT%="+midpointPercentText);
            Echo("[ABE]     PHYSICAL="+entry.physicalFrom+" - "+entry.physicalTo+" | ADDR="+entry.address);
        }
    }

    Echo("[ABE] GOBO ROTATION CHANNEL SETS (DISCOVERY ONLY)"); for(let i=0;i<plan.rotations.length;i++){const rotation=plan.rotations[i];Echo("[ABE]   "+rotation.attribute+" SET "+String(rotation.channelSetIndex)+" -> "+rotation.name+" DMX="+rotation.dmxFrom+"-"+rotation.dmxTo+" VALUE="+String(rotation.valuePercent)+"%");}
    const goboSteps=BuildGoboPresetPlan({number:fixtureNumber,name:fixtureName,zone:{id:Math.floor(fixtureNumber/1000),key:"Z"+String(Math.floor(fixtureNumber/1000)),name:"",start:Math.floor(fixtureNumber/1000)*1000,end:Math.floor(fixtureNumber/1000)*1000+999},capabilities:{gobo1:true,gobo2:true} as any} as ABEFixture);
    Echo("[ABE] GOBO PRESET COMMANDS"); for(let i=0;i<goboSteps.length;i++)Echo("[ABE]   "+goboSteps[i].storeCommand+" | Attribute \""+goboSteps[i].attribute+"\" At ChannelSet "+String(goboSteps[i].index)); Echo("[ABE] ROTATION PLACEHOLDER COMMANDS"); const rotationSteps=BuildGoboRotationPresetPlan({number:fixtureNumber,name:fixtureName,zone:{id:Math.floor(fixtureNumber/1000),key:"Z"+String(Math.floor(fixtureNumber/1000)),name:"",start:Math.floor(fixtureNumber/1000)*1000,end:Math.floor(fixtureNumber/1000)*1000+999},capabilities:{gobo1:true,gobo2:true} as any} as ABEFixture); for(let i=0;i<rotationSteps.length;i++)Echo("[ABE]   "+rotationSteps[i].storeCommand+" | EMPTY"); Echo("[ABE] GOBO UI CHANNELS FOUND="+String(relatedCount)); return relatedCount;
}

export function DebugGoboChannelSetPlan():void {
    const context=GetPatchContext(); if(context===null){Echo("[ABE] GOBO UI CHANNEL DEBUG: patch unavailable");return;} const patchFixtures=GetPatchFixtures(context.fixtures); Echo("[ABE] ========================================"); Echo("[ABE] GOBO LOGICAL SLOT / ROTATION PLAN"); Echo("[ABE] NUMBERING: GOBO START = 3.<ZONE START>"); Echo("[ABE] ROTATION: MANUAL FIXTURE-TYPE CONFIG"); Echo("[ABE] ROTATION SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL"); Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN"); Echo("[ABE] ========================================"); let fixtureCount=0;let uiChannelCount=0;
    for(let g=0;g<patchFixtures.length;g++){const grouping=patchFixtures[g];if(grouping===null||grouping===undefined)continue;const zoneStart=GetPatchedFixtureNumber(grouping);if(zoneStart===null||zoneStart<1000||zoneStart%1000!==0)continue;const children=GetObjectChildren(grouping);for(let i=0;i<children.length;i++){const fixtureHandle=children[i];if(fixtureHandle===null||fixtureHandle===undefined)continue;const fixtureNumber=GetPatchedFixtureNumber(fixtureHandle);if(fixtureNumber===null||fixtureNumber<zoneStart+1)continue;const fixtureNameValue=GetPatchedFixtureName(fixtureHandle);const fixtureName=fixtureNameValue===null?"Fixture "+String(fixtureNumber):fixtureNameValue;const count=DebugGoboUIChannelsForFixture(fixtureHandle,fixtureNumber,fixtureName);if(count>0){fixtureCount++;uiChannelCount+=count;}}}
    Echo("[ABE] ========================================");Echo("[ABE] GOBO LOGICAL PLAN COMPLETE");Echo("[ABE] FIXTURES WITH GOBO CHANNELS="+String(fixtureCount));Echo("[ABE] GOBO / ROTATION UI CHANNELS="+String(uiChannelCount));Echo("[ABE] ROTATION PRESETS ARE PLACEHOLDERS ONLY");Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");Echo("[ABE] ========================================");
}

export function ExecuteGoboPresetBuild(fixture:ABEFixture):number { const steps=BuildGoboPresetPlan(fixture);if(steps.length===0)return 0;let created=0;for(let i=0;i<steps.length;i++){const step=steps[i];Echo("[ABE] GOBO BUILD -> 3."+String(step.presetNumber)+" "+step.category+" "+step.attribute+" #"+String(step.index)+" -> "+step.name+" | ChannelSet "+String(step.index));try{Cmd(step.selectionCommand);Cmd(step.valueCommand);Cmd(step.storeCommand);created++;Echo("[ABE]   STORED 3."+String(step.presetNumber));}catch(err){Echo("[ABE]   FAILED 3."+String(step.presetNumber));}Cmd(step.clearCommand);}return created;}

export function ExecuteGoboRotationPresetBuild(fixture:ABEFixture):number { const steps=BuildGoboRotationPresetPlan(fixture);if(steps.length===0)return 0;let created=0;for(let i=0;i<steps.length;i++){const step=steps[i];Echo("[ABE] GOBO ROTATION PLACEHOLDER -> 3."+String(step.presetNumber)+" "+step.name);try{Cmd(step.selectionCommand);Cmd(step.storeCommand);created++;Echo("[ABE]   STORED EMPTY PLACEHOLDER 3."+String(step.presetNumber));}catch(err){Echo("[ABE]   FAILED 3."+String(step.presetNumber));}Cmd(step.clearCommand);}return created;}
