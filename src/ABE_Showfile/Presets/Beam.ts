import { ABEFixture, ABEChannelSet } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZonePresetNumber, PRESET_BEAM_EFFECT_START } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";
import { ReportStrobePlan } from "./Strobe";

interface ABEBeamAttributeInfo { attribute:string; channelSets:ABEChannelSet[]; }
interface ABEBeamDefinition { key:string; attribute:string; name:string; channelSetIndex:number; channelSetName:string; offset:number; }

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
    if(value.indexOf("dimmer")>=0||value==="pan"||value==="tilt"||value.indexOf("color")>=0||value.indexOf("cto")>=0||value.indexOf("gobo")>=0||value==="strobemode"||value==="strobe mode")return false;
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

function GetAttributeChannelSets(fixtureHandle:any,attributeName:string,uiChannelIndex:number):ABEBeamAttributeInfo|null {
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined)return null;
    let matchedChannel:any=null;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        const rawIndex=channel.INDEX;
        if(typeof rawIndex!=="number")continue;
        if(rawIndex-1===uiChannelIndex){matchedChannel=channel;break;}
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

function DebugPropertyCandidates(handle:any,label:string):void {
    const properties=["NAME","FROM","TO","DMXFROM","DMXTO","PHYSICALFROM","PHYSICALTO","WHEELSLOTINDEX","CHANNELSETINDEX","VALUE","VALUEFROM","VALUETO","REALFROM","REALTO","MIN","MAX","START","END","LOW","HIGH","RANGE","DEFAULT","INVERT"];
    Echo("[ABE]   "+label+" PROPERTY PROBE");
    for(let i=0;i<properties.length;i++){
        const property=properties[i];
        const value=GetStringProperty(handle,property);
        if(value.length>0)Echo("[ABE]     "+property+"="+value);
    }
}
function DebugEffectWheelObject(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG EFFECTWHEEL OBJECT");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");

    const uiIndex=4;
    let attribute:any=null;
    try { attribute=GetAttributeByUIChannel(uiIndex); } catch(err) { attribute=null; }
    Echo("[ABE] ATTRIBUTE OBJECT="+(attribute===null||attribute===undefined?"<nil>":GetNamedAddress(attribute)));
    if(attribute!==null&&attribute!==undefined){
        DebugPropertyCandidates(attribute,"ATTRIBUTE");
        const children=GetObjectChildren(attribute);
        Echo("[ABE] ATTRIBUTE CHILDREN="+String(children.length));
        for(let i=0;i<children.length;i++){
            const child=children[i];
            if(child===null||child===undefined)continue;
            Echo("[ABE] ATTRIBUTE CHILD #"+String(i+1)+" ADDR="+GetNamedAddress(child));
            DebugPropertyCandidates(child,"ATTRIBUTE CHILD #"+String(i+1));
            const grandchildren=GetObjectChildren(child);
            Echo("[ABE]   CHILDREN="+String(grandchildren.length));
            for(let j=0;j<grandchildren.length;j++){
                const gc=grandchildren[j];
                if(gc===null||gc===undefined)continue;
                Echo("[ABE]   CHILD #"+String(j+1)+" ADDR="+GetNamedAddress(gc));
                DebugPropertyCandidates(gc,"ATTRIBUTE GRANDCHILD #"+String(j+1));
            }
        }
    }

    let fixtureType:any=null;
    try { fixtureType=fixtureHandle.FixtureType; } catch(err) { fixtureType=null; }
    if(fixtureType!==null&&fixtureType!==undefined){
        Echo("[ABE] FIXTURETYPE="+GetNamedAddress(fixtureType));
        const defs:any=fixtureType.Get(fixtureType,"AttributeDefinitions");
        if(defs!==null&&defs!==undefined){
            Echo("[ABE] ATTRIBUTE DEFINITIONS="+GetNamedAddress(defs));
            const defChildren=GetObjectChildren(defs);
            Echo("[ABE] ATTRIBUTE DEFINITIONS CHILDREN="+String(defChildren.length));
            for(let i=0;i<defChildren.length;i++){
                const child=defChildren[i];
                if(child===null||child===undefined)continue;
                const name=GetStringProperty(child,"NAME");
                Echo("[ABE] ATTRIBUTE DEF #"+String(i+1)+" NAME="+(name.length>0?name:"<nil>")+" ADDR="+GetNamedAddress(child));
                DebugPropertyCandidates(child,"ATTRIBUTE DEF #"+String(i+1));
                const children=GetObjectChildren(child);
                Echo("[ABE]   DEF CHILDREN="+String(children.length));
                for(let j=0;j<children.length;j++){
                    const c=children[j];
                    if(c===null||c===undefined)continue;
                    const childName=GetStringProperty(c,"NAME");
                    Echo("[ABE]   DEF CHILD #"+String(j+1)+" NAME="+(childName.length>0?childName:"<nil>")+" ADDR="+GetNamedAddress(c));
                    DebugPropertyCandidates(c,"DEF CHILD #"+String(j+1));
                }
            }
        }
    }
    Echo("[ABE] =======================================");
}

function DebugEffectWheelDMXModes(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE]   EFFECTWHEEL DMXMODE SEARCH");
    let fixtureType:any=null;
    try{fixtureType=fixtureHandle.FixtureType;}catch(err){fixtureType=null;}
    if(fixtureType===null||fixtureType===undefined){Echo("[ABE]   FIXTURETYPE = NIL");return;}
    let dmxModes:any=null;
    try{dmxModes=fixtureType.DMXModes;}catch(err){dmxModes=null;}
    if(dmxModes===null||dmxModes===undefined){
        try{dmxModes=fixtureType.Get(fixtureType,"DMXModes");}catch(err){dmxModes=null;}
    }
    if(dmxModes===null||dmxModes===undefined){Echo("[ABE]   DMXMODES = NIL");return;}
    Echo("[ABE]   DMXMODES ADDR="+GetNamedAddress(dmxModes));
    const modes=GetObjectChildren(dmxModes);
    Echo("[ABE]   DMXMODES CHILDREN="+String(modes.length));
    for(let i=0;i<modes.length;i++){
        const mode=modes[i];
        if(mode===null||mode===undefined)continue;
        const modeName=GetStringProperty(mode,"NAME");
        Echo("[ABE]   MODE #"+String(i+1)+" NAME="+(modeName.length>0?modeName:"<nil>")+" ADDR="+GetNamedAddress(mode));
        const modeChildren=GetObjectChildren(mode);
        Echo("[ABE]     MODE CHILDREN="+String(modeChildren.length));
        for(let j=0;j<modeChildren.length;j++){
            const child=modeChildren[j];
            if(child===null||child===undefined)continue;
            const name=GetStringProperty(child,"NAME");
            const addr=GetNamedAddress(child);
            Echo("[ABE]     MODE CHILD #"+String(j+1)+" NAME="+(name.length>0?name:"<nil>")+" ADDR="+addr);
            DebugPropertyCandidates(child,"DMX MODE CHILD");
            const grandchildren=GetObjectChildren(child);
            Echo("[ABE]       CHILDREN="+String(grandchildren.length));
            for(let k=0;k<grandchildren.length;k++){
                const gc=grandchildren[k];
                if(gc===null||gc===undefined)continue;
                const gcName=GetStringProperty(gc,"NAME");
                const gcAddr=GetNamedAddress(gc);
                const lower=NormalizeName(gcName+" "+gcAddr);
                if(lower.indexOf("effectwheel")<0&&lower.indexOf("prism")<0&&lower.indexOf("gobo")<0&&lower.indexOf("main module")<0)continue;
                Echo("[ABE]       MATCH #"+String(k+1)+" NAME="+(gcName.length>0?gcName:"<nil>")+" ADDR="+gcAddr);
                DebugPropertyCandidates(gc,"DMX MATCH GRANDCHILD");
                const effectWheelChildren=GetObjectChildren(gc);
                if(effectWheelChildren.length===0){
                    DebugPropertyCandidates(gc,"DMX MATCH GRANDCHILD EMPTY");
                }
                for(let ew=0;ew<effectWheelChildren.length;ew++){
                    const effectWheelChild=effectWheelChildren[ew];
                    if(effectWheelChild===null||effectWheelChild===undefined)continue;
                    const effectWheelChildName=GetStringProperty(effectWheelChild,"NAME");
                    const effectWheelChildAddr=GetNamedAddress(effectWheelChild);
                    Echo("[ABE]         EFFECTWHEEL CHILD #"+String(ew+1)+" NAME="+(effectWheelChildName.length>0?effectWheelChildName:"<nil>")+" ADDR="+effectWheelChildAddr);
                    DebugPropertyCandidates(effectWheelChild,"EFFECTWHEEL DMX CHILD");
                    const nested=GetObjectChildren(effectWheelChild);
                    Echo("[ABE]           CHILDREN="+String(nested.length));
                    for(let ez=0;ez<nested.length;ez++){
                        const nestedChild=nested[ez];
                        if(nestedChild===null||nestedChild===undefined)continue;
                        Echo("[ABE]           CHILD #"+String(ez+1)+" NAME="+GetStringProperty(nestedChild,"NAME")+" ADDR="+GetNamedAddress(nestedChild));
                        DebugPropertyCandidates(nestedChild,"EFFECTWHEEL NESTED CHILD");
                    }
                }
                const ggc=GetObjectChildren(gc);
                Echo("[ABE]         CHILDREN="+String(ggc.length));
                for(let m=0;m<ggc.length;m++){
                    const x=ggc[m];
                    if(x===null||x===undefined)continue;
                    Echo("[ABE]         CHILD #"+String(m+1)+" NAME="+GetStringProperty(x,"NAME")+" ADDR="+GetNamedAddress(x));
                    DebugPropertyCandidates(x,"DMX MATCH CHILD");
                }
            }
        }
    }
}

function DebugEffectWheelWheelTree(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE]   EFFECTWHEEL WHEEL TREE");
    let fixtureType:any=null;
    try{fixtureType=fixtureHandle.FixtureType;}catch(err){fixtureType=null;}
    if(fixtureType===null||fixtureType===undefined){Echo("[ABE]   FIXTURETYPE = NIL");return;}
    let wheels:any=null;
    try{wheels=fixtureType.Wheels;}catch(err){wheels=null;}
    if(wheels===null||wheels===undefined){Echo("[ABE]   WHEELS = NIL");return;}
    const wheelChildren=GetObjectChildren(wheels);
    for(let i=0;i<wheelChildren.length;i++){
        const wheel=wheelChildren[i];
        if(wheel===null||wheel===undefined)continue;
        const wheelName=GetChannelSetName(wheel,i+1);
        if(NormalizeName(wheelName)!=="e")continue;
        Echo("[ABE]   WHEEL E ADDR="+GetNamedAddress(wheel));
        DebugPropertyCandidates(wheel,"WHEEL E");
        const slots=GetObjectChildren(wheel);
        Echo("[ABE]   WHEEL E CHILDREN="+String(slots.length));
        for(let j=0;j<slots.length;j++){
            const slot=slots[j];
            if(slot===null||slot===undefined)continue;
            const slotName=GetChannelSetName(slot,j+1);
            Echo("[ABE]   SLOT #"+String(j+1)+" NAME="+slotName+" ADDR="+GetNamedAddress(slot));
            DebugPropertyCandidates(slot,"WHEEL E SLOT #"+String(j+1));
            const children=GetObjectChildren(slot);
            Echo("[ABE]     SLOT CHILDREN="+String(children.length));
            for(let k=0;k<children.length;k++){
                const child=children[k];
                if(child===null||child===undefined)continue;
                Echo("[ABE]     CHILD #"+String(k+1)+" ADDR="+GetNamedAddress(child));
                DebugPropertyCandidates(child,"SLOT CHILD #"+String(k+1));
                const grandchildren=GetObjectChildren(child);
                Echo("[ABE]       CHILD CHILDREN="+String(grandchildren.length));
                for(let m=0;m<grandchildren.length;m++){
                    const gc=grandchildren[m];
                    if(gc===null||gc===undefined)continue;
                    Echo("[ABE]       GRANDCHILD #"+String(m+1)+" ADDR="+GetNamedAddress(gc));
                    DebugPropertyCandidates(gc,"SLOT GRANDCHILD #"+String(m+1));
                }
            }
        }
        break;
    }
}

function DebugEffectWheelUIChannel(channel:any):void {
    Echo("[ABE]   EFFECTWHEEL UI CHANNEL OBJECT");
    DebugPropertyCandidates(channel,"UI CHANNEL");
    const properties=["ATTRIBUTE","SUBATTRIBUTE","INDEX","WHEEL","WHEELINDEX","WHEELNAME","LINK","CHANNEL","CHANNELINDEX","FUNCTION","FUNCTIONINDEX","FEATURE","FEATUREGROUP"];
    for(let i=0;i<properties.length;i++){
        const property=properties[i];
        const value=GetStringProperty(channel,property);
        if(value.length>0)Echo("[ABE]     "+property+"="+value);
    }
    const children=GetObjectChildren(channel);
    Echo("[ABE]   UI CHANNEL CHILDREN="+String(children.length));
    for(let i=0;i<children.length;i++){
        const child=children[i];
        if(child===null||child===undefined)continue;
        Echo("[ABE]   UI CHILD #"+String(i+1)+" ADDR="+GetNamedAddress(child));
        DebugPropertyCandidates(child,"UI CHILD #"+String(i+1));
    }
}

function DebugEffectWheelDefinition(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG EFFECTWHEEL DEFINITION");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");
    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined){Echo("[ABE] GetUIChannels = NIL");return;}
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        let rawIndex:any=null;
        let subAttribute="";
        try{rawIndex=channel.INDEX;}catch(err){}
        try{const v=channel.SUBATTRIBUTE;if(typeof v==="string")subAttribute=v.trim();}catch(err){}
        if(subAttribute.length===0)subAttribute=""+GetUIChannelAttribute(channel);
        if(NormalizeName(subAttribute)!=="effectwheel")continue;
        const uiIndex=typeof rawIndex==="number"?rawIndex-1:-1;
        Echo("[ABE] EFFECTWHEEL RAW INDEX="+String(rawIndex)+" NORMALIZED="+String(uiIndex));
        DebugEffectWheelUIChannel(channel);
        DebugEffectWheelWheelTree(fixture,fixtureHandle);
        DebugEffectWheelDMXModes(fixture,fixtureHandle);
        const mainAttribute=GetMainAttributeName(uiIndex);
        Echo("[ABE] MAIN ATTRIBUTE="+mainAttribute);
        let attributeIndex:any=null;
        try{attributeIndex=GetAttributeIndex(mainAttribute);}catch(err){}
        Echo("[ABE] ATTRIBUTE INDEX="+String(attributeIndex));
        let channelFunction:any=null;
        try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){}
        if(channelFunction===null||channelFunction===undefined){Echo("[ABE] CHANNEL FUNCTION = NIL");continue;}
        Echo("[ABE] CHANNEL FUNCTION ADDR="+GetNamedAddress(channelFunction));
        DebugPropertyCandidates(channelFunction,"CHANNEL FUNCTION");
        const children=GetObjectChildren(channelFunction);
        Echo("[ABE] CHANNEL FUNCTION CHILDREN="+String(children.length));
        for(let i=0;i<children.length;i++){
            const child=children[i];
            if(child===null||child===undefined)continue;
            const name=GetChannelSetName(child,i+1);
            Echo("[ABE] SET #"+String(i+1)+" NAME="+name+" ADDR="+GetNamedAddress(child));
            DebugPropertyCandidates(child,"SET #"+String(i+1));
            const grandchildren=GetObjectChildren(child);
            Echo("[ABE]   SET CHILDREN="+String(grandchildren.length));
            for(let j=0;j<grandchildren.length;j++){
                const gc=grandchildren[j];
                if(gc===null||gc===undefined)continue;
                Echo("[ABE]     CHILD #"+String(j+1)+" ADDR="+GetNamedAddress(gc));
                DebugPropertyCandidates(gc,"SET CHILD #"+String(j+1));
            }
        }
    }
    Echo("[ABE] =======================================");
}

function DebugGobo3ChannelSets(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG GOBO3 CHANNELSETS");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");

    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined){Echo("[ABE] GetUIChannels = NIL");return;}

    let found=0;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        let subAttribute="";
        let rawIndex:any=null;
        try { rawIndex=channel.INDEX; } catch(err){}
        try { const value=channel.SUBATTRIBUTE; if(typeof value==="string")subAttribute=value.trim(); } catch(err){}
        if(subAttribute!=="Gobo3")continue;
        found++;
        Echo("[ABE] Gobo3 UI CHANNEL #"+String(found));
        Echo("[ABE]   KEY="+String(key));
        Echo("[ABE]   RAW INDEX="+String(rawIndex));
        const uiIndex=typeof rawIndex==="number"?rawIndex-1:-1;
        Echo("[ABE]   NORMALIZED UI INDEX="+String(uiIndex));

        let mainAttributeName="";
        if(uiIndex>=0)mainAttributeName=GetMainAttributeName(uiIndex);
        Echo("[ABE]   MAIN ATTRIBUTE="+(mainAttributeName.length>0?mainAttributeName:"<nil>"));

        let attributeIndex:any=null;
        if(mainAttributeName.length>0){try{attributeIndex=GetAttributeIndex(mainAttributeName);}catch(err){attributeIndex=null;}}
        Echo("[ABE]   ATTRIBUTE INDEX="+(attributeIndex===null||attributeIndex===undefined?"<nil>":String(attributeIndex)));

        let channelFunction:any=null;
        if(uiIndex>=0&&attributeIndex!==null&&attributeIndex!==undefined){try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){channelFunction=null;}}
        Echo("[ABE]   CHANNEL FUNCTION="+(channelFunction===null||channelFunction===undefined?"<nil>":GetNamedAddress(channelFunction)));

        let children:any[]=[];
        if(channelFunction!==null&&channelFunction!==undefined){try{children=GetObjectChildren(channelFunction);}catch(err){children=[];}}
        Echo("[ABE]   CHANNEL SET COUNT="+String(children.length));
        for(let i=0;i<children.length;i++){
            const child=children[i];
            if(child===null||child===undefined)continue;
            const name=GetChannelSetName(child,i+1);
            Echo("[ABE]   SET #"+String(i+1)+" NAME="+name);
            Echo("[ABE]     ADDR="+GetNamedAddress(child));
            Echo("[ABE]     DMXFROM="+GetStringProperty(child,"DMXFROM"));
            Echo("[ABE]     DMXTO="+GetStringProperty(child,"DMXTO"));
            Echo("[ABE]     WHEELSLOTINDEX="+GetStringProperty(child,"WHEELSLOTINDEX"));
            Echo("[ABE]     PHYSICALFROM="+GetStringProperty(child,"PHYSICALFROM"));
            Echo("[ABE]     PHYSICALTO="+GetStringProperty(child,"PHYSICALTO"));
        }
    }
    Echo("[ABE] Gobo3 UI CHANNELS FOUND="+String(found));
    Echo("[ABE] =======================================");
}

function DebugFixtureTypeLinks(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG FIXTURE TYPE LINKS");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");

    const properties=["FixtureType","FIXTURETYPE","fixturetype","FType","FTYPE","Type","TYPE"];
    for(let i=0;i<properties.length;i++){
        const property=properties[i];
        let value:any=null;
        try{value=fixtureHandle[property];}catch(err){value=null;}
        if(value===null||value===undefined){
            try{value=fixtureHandle.Get(fixtureHandle,property);}catch(err){value=null;}
        }
        if(value===null||value===undefined)continue;
        let address="";
        let name="";
        try{const v=value.ToAddr(value,true);if(v!==null&&v!==undefined)address=String(v);}catch(err){}
        try{const v=value.name;if(typeof v==="string")name=v;}catch(err){}
        if(name.length===0){try{const v=value.Get(value,"NAME");if(v!==null&&v!==undefined)name=String(v);}catch(err){}}
        Echo("[ABE] PROP "+property+" -> NAME="+(name.length>0?name:"<nil>")+" ADDR="+(address.length>0?address:"<nil>"));
        let children:any[]=[];
        try{children=GetObjectChildren(value);}catch(err){children=[];}
        Echo("[ABE]   CHILDREN="+String(children.length));
        for(let ch=0;ch<children.length&&ch<10;ch++){
            const child=children[ch];
            let childName="";
            let childAddr="";
            try{const v=child.name;if(typeof v==="string")childName=v;}catch(err){}
            if(childName.length===0){try{const v=child.Get(child,"NAME");if(v!==null&&v!==undefined)childName=String(v);}catch(err){}}
            try{const v=child.ToAddr(child,true);if(v!==null&&v!==undefined)childAddr=String(v);}catch(err){}
            Echo("[ABE]   CHILD #"+String(ch+1)+" NAME="+(childName.length>0?childName:"<nil>")+" ADDR="+(childAddr.length>0?childAddr:"<nil>"));
        }
    }
    Echo("[ABE] =======================================");
}

function DebugFixtureTypeWheels(fixture:ABEFixture,fixtureHandle:any):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG FIXTURE TYPE WHEELS");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");
    let fixtureType:any=null;
    try{fixtureType=fixtureHandle.FixtureType;}catch(err){fixtureType=null;}
    if(fixtureType===null||fixtureType===undefined){Echo("[ABE] FixtureType = NIL");return;}
    let wheels:any=null;
    try{wheels=fixtureType.Wheels;}catch(err){wheels=null;}
    if(wheels===null||wheels===undefined){
        try{wheels=fixtureType.Get(fixtureType,"Wheels");}catch(err){wheels=null;}
    }
    if(wheels===null||wheels===undefined){Echo("[ABE] Wheels = NIL");return;}
    const wheelChildren=GetObjectChildren(wheels);
    Echo("[ABE] WHEELS CHILDREN="+String(wheelChildren.length));
    for(let i=0;i<wheelChildren.length;i++){
        const wheel=wheelChildren[i];
        let name="";
        try{const v=wheel.name;if(typeof v==="string")name=v;}catch(err){}
        if(name.length===0){try{const v=wheel.Get(wheel,"NAME");if(v!==null&&v!==undefined)name=String(v);}catch(err){}}
        let addr="";
        try{const v=wheel.ToAddr(wheel,true);if(v!==null&&v!==undefined)addr=String(v);}catch(err){}
        Echo("[ABE] WHEEL #"+String(i+1)+" NAME="+(name.length>0?name:"<nil>")+" ADDR="+(addr.length>0?addr:"<nil>"));
        const slots=GetObjectChildren(wheel);
        Echo("[ABE]   CHILDREN="+String(slots.length));
        for(let j=0;j<slots.length;j++){
            const slot=slots[j];
            let slotName="";
            try{const v=slot.name;if(typeof v==="string")slotName=v;}catch(err){}
            if(slotName.length===0){try{const v=slot.Get(slot,"NAME");if(v!==null&&v!==undefined)slotName=String(v);}catch(err){}}
            let slotAddr="";
            try{const v=slot.ToAddr(slot,true);if(v!==null&&v!==undefined)slotAddr=String(v);}catch(err){}
            Echo("[ABE]   SLOT #"+String(j+1)+" NAME="+(slotName.length>0?slotName:"<nil>")+" ADDR="+(slotAddr.length>0?slotAddr:"<nil>"));
        }
    }
    Echo("[ABE] =======================================");
}

export function DebugPrismWheelMapping(fixture:ABEFixture):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DEBUG PRISM WHEEL E MAPPING");
    Echo("[ABE] FIXTURE "+fixture.name+" ("+String(fixture.number)+")");
    Echo("[ABE] =======================================");

    const fixtureHandle=FindFixtureHandle(fixture);
    if(fixtureHandle===null||fixtureHandle===undefined){Echo("[ABE] FIXTURE HANDLE = NIL");return;}

    // Deep definition probe: inspect the EFFECTWHEEL ChannelFunction and its ChannelSets.
    DebugEffectWheelDefinition(fixture,fixtureHandle);
    DebugEffectWheelObject(fixture,fixtureHandle);

    const channels:any=GetUIChannels(fixtureHandle,true);
    if(channels===null||channels===undefined){Echo("[ABE] GetUIChannels = NIL");return;}

    let count=0;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;

        let rawIndex:any=null;
        let subAttribute="";
        try{rawIndex=channel.INDEX;}catch(err){}
        try{const v=channel.SUBATTRIBUTE;if(typeof v==="string")subAttribute=v.trim();}catch(err){}
        if(typeof rawIndex!=="number")continue;

        const uiIndex=rawIndex-1;
        const mainAttribute=GetMainAttributeName(uiIndex);
        let attributeIndex:any=null;
        if(mainAttribute.length>0){try{attributeIndex=GetAttributeIndex(mainAttribute);}catch(err){attributeIndex=null;}}

        let channelFunction:any=null;
        if(attributeIndex!==null&&attributeIndex!==undefined){
            try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){channelFunction=null;}
        }

        const channelFunctionAddr=channelFunction===null||channelFunction===undefined?"<nil>":GetNamedAddress(channelFunction);

        Echo("[ABE] UI #"+String(count+1)+" RAW INDEX="+String(rawIndex)+" SUBATTRIBUTE="+(subAttribute.length>0?subAttribute:"<nil>"));
        Echo("[ABE]   NORMALIZED INDEX="+String(uiIndex));
        Echo("[ABE]   MAIN ATTRIBUTE="+(mainAttribute.length>0?mainAttribute:"<nil>"));
        Echo("[ABE]   ATTRIBUTE INDEX="+(attributeIndex===null||attributeIndex===undefined?"<nil>":String(attributeIndex)));
        Echo("[ABE]   CHANNEL FUNCTION="+channelFunctionAddr);

        if(channelFunction!==null&&channelFunction!==undefined){
            const children=GetObjectChildren(channelFunction);
            Echo("[ABE]   CHANNEL SETS="+String(children.length));
            for(let i=0;i<children.length&&i<30;i++){
                const cs=children[i];
                if(cs===null||cs===undefined)continue;
                const name=GetChannelSetName(cs,i+1);
                Echo("[ABE]     SET #"+String(i+1)+" NAME="+name+" ADDR="+GetNamedAddress(cs));
                const wheelSlot=GetStringProperty(cs,"WHEELSLOTINDEX");
                if(wheelSlot.length>0)Echo("[ABE]       WHEELSLOTINDEX="+wheelSlot);
                const dmxFrom=GetStringProperty(cs,"DMXFROM");
                if(dmxFrom.length>0)Echo("[ABE]       DMXFROM="+dmxFrom);
                const dmxTo=GetStringProperty(cs,"DMXTO");
                if(dmxTo.length>0)Echo("[ABE]       DMXTO="+dmxTo);
            }
        }
        count++;
    }

    Echo("[ABE] UI CHANNEL COUNT="+String(count));

    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE TYPE WHEEL E SLOT MAPPING");
    let fixtureType:any=null;
    try{fixtureType=fixtureHandle.FixtureType;}catch(err){fixtureType=null;}
    let wheels:any=null;
    if(fixtureType!==null&&fixtureType!==undefined){
        try{wheels=fixtureType.Wheels;}catch(err){wheels=null;}
        if(wheels===null||wheels===undefined){try{wheels=fixtureType.Get(fixtureType,"Wheels");}catch(err){wheels=null;}}
    }
    if(wheels!==null&&wheels!==undefined){
        const wheelChildren=GetObjectChildren(wheels);
        for(let w=0;w<wheelChildren.length;w++){
            const wheel=wheelChildren[w];
            if(wheel===null||wheel===undefined)continue;
            let wheelName="";
            try{const v=wheel.name;if(typeof v==="string")wheelName=v.trim();}catch(err){}
            if(wheelName.length===0)wheelName=GetStringProperty(wheel,"NAME");
            if(NormalizeName(wheelName)!=="e")continue;
            const slots=GetObjectChildren(wheel);
            Echo("[ABE] WHEEL E SLOTS="+String(slots.length));
            for(let s=0;s<slots.length;s++){
                const slot=slots[s];
                if(slot===null||slot===undefined)continue;
                const slotName=GetChannelSetName(slot,s+1);
                Echo("[ABE]   SLOT #"+String(s+1)+" NAME="+slotName);
                Echo("[ABE]     ADDR="+GetNamedAddress(slot));
                Echo("[ABE]     DMXFROM="+GetStringProperty(slot,"DMXFROM"));
                Echo("[ABE]     DMXTO="+GetStringProperty(slot,"DMXTO"));
                Echo("[ABE]     WHEELSLOTINDEX="+GetStringProperty(slot,"WHEELSLOTINDEX"));
                Echo("[ABE]     PHYSICALFROM="+GetStringProperty(slot,"PHYSICALFROM"));
                Echo("[ABE]     PHYSICALTO="+GetStringProperty(slot,"PHYSICALTO"));
            }
            break;
        }
    }else{
        Echo("[ABE] WHEELS = NIL");
    }
    Echo("[ABE] =======================================");

    // Optional runtime probe for the Viper Effect Wheel (Wheel E).
    // Set GlobalVars ABE_PrismTestValue to a numeric value before running ABE_Debug=14.
    const prismTestValue=GetVar(GlobalVars(),"ABE_PrismTestValue");
    if(prismTestValue!==undefined&&prismTestValue!==null&&String(prismTestValue).trim().length>0){
        Echo("[ABE] =======================================");
        Echo("[ABE] EFFECTWHEEL RUNTIME TEST");
        Echo("[ABE] FIXTURE="+String(fixture.number));
        Echo("[ABE] ATTRIBUTE INDEX=376");
        Echo("[ABE] TEST VALUE="+String(prismTestValue));
        Echo("[ABE] COMMAND: Fixture "+String(fixture.number)+" Attribute \"EFFECTWHEEL\" At "+String(prismTestValue));
        Cmd("ClearAll");
        Cmd("Fixture "+String(fixture.number));
        Cmd("Attribute \"EFFECTWHEEL\" At "+String(prismTestValue));
        Echo("[ABE] EFFECTWHEEL COMMAND SENT");
        Echo("[ABE] Programmer left active for manual inspection");
        Echo("[ABE] =======================================");
    }

    Echo("[ABE] =======================================");
}

function DiscoverPrismChannelSets(fixtureHandle:any):ABEChannelSet[] {
    const result:ABEChannelSet[]=[];
    const debug=GetVar(GlobalVars(),"ABE_Debug")==="12";
    let channels:any=null;
    try { channels=GetUIChannels(fixtureHandle,true); } catch(err) { channels=null; }
    if(channels===null||channels===undefined){
        if(debug)Echo("[ABE] PRISM: UI=NIL");
        return result;
    }

    let effectWheelUIIndex=-1;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        let rawIndex:any=null;
        let subAttribute="";
        try { rawIndex=channel.INDEX; } catch(err){}
        try { const value=channel.SUBATTRIBUTE; if(typeof value==="string")subAttribute=value.trim(); } catch(err){}
        if(typeof rawIndex==="number"&&NormalizeName(subAttribute)==="effectwheel"){
            effectWheelUIIndex=rawIndex-1;
            break;
        }
    }
    if(debug)Echo("[ABE] PRISM: UI=OK EFFECTWHEEL="+String(effectWheelUIIndex+1));
    if(effectWheelUIIndex<0)return result;

    const mainAttributeName=GetMainAttributeName(effectWheelUIIndex);
    let attributeIndex:any=null;
    try { attributeIndex=GetAttributeIndex(mainAttributeName); } catch(err) { attributeIndex=null; }
    if(debug)Echo("[ABE] PRISM: ATTRIBUTE="+(mainAttributeName.length>0?mainAttributeName:"<nil>")+" / "+String(attributeIndex));
    if(attributeIndex===null||attributeIndex===undefined)return result;

    let channelFunction:any=null;
    try { channelFunction=GetChannelFunction(effectWheelUIIndex,attributeIndex); } catch(err) { channelFunction=null; }
    if(debug)Echo("[ABE] PRISM: CHANNEL FUNCTION="+(channelFunction===null||channelFunction===undefined?"NIL":"OK"));
    if(channelFunction===null||channelFunction===undefined)return result;

    const children=GetObjectChildren(channelFunction);
    for(let i=0;i<children.length;i++){
        const child=children[i];
        if(child===null||child===undefined)continue;
        const name=GetChannelSetName(child,i+1);
        if(NormalizeName(name).indexOf("prism")<0)continue;
        result.push({index:i+1,name});
    }

    if(debug){
        let found="";
        for(let i=0;i<result.length;i++) found+=(i>0?",":"")+String(result[i].index);
        Echo("[ABE] PRISM: SETS="+String(children.length)+" FOUND="+(found.length>0?found:"NONE"));
    }
    return result;
}
export function DebugPrismTrace(fixture:ABEFixture):void {
    Echo("[ABE] PRISM TRACE");
    const handle=FindFixtureHandle(fixture);
    if(handle===null||handle===undefined){Echo("[ABE] HANDLE=NIL");return;}
    let channels:any=null;
    try{channels=GetUIChannels(handle,true);}catch(err){channels=null;}
    Echo("[ABE] UI CHANNELS="+(channels===null||channels===undefined?"NIL":"OK"));
    if(channels===null||channels===undefined)return;

    let rawIndex:any=null;
    for(const key in channels){
        const channel=channels[key];
        if(channel===null||channel===undefined)continue;
        let sub="";
        try{const v=channel.SUBATTRIBUTE;if(typeof v==="string")sub=v.trim();}catch(err){}
        if(NormalizeName(sub)==="effectwheel"){try{rawIndex=channel.INDEX;}catch(err){}break;}
    }
    Echo("[ABE] EFFECTWHEEL RAW="+String(rawIndex));
    if(typeof rawIndex!=="number")return;

    const uiIndex=rawIndex-1;
    const attribute=GetMainAttributeName(uiIndex);
    Echo("[ABE] ATTRIBUTE="+attribute);
    let attributeIndex:any=null;
    try{attributeIndex=GetAttributeIndex(attribute);}catch(err){attributeIndex=null;}
    Echo("[ABE] ATTRIBUTE INDEX="+String(attributeIndex));

    let channelFunction:any=null;
    try{channelFunction=GetChannelFunction(uiIndex,attributeIndex);}catch(err){channelFunction=null;}
    Echo("[ABE] CHANNEL FUNCTION="+(channelFunction===null||channelFunction===undefined?"NIL":"OK"));
    if(channelFunction!==null&&channelFunction!==undefined){
        Echo("[ABE] CHANNELSETS="+String(GetObjectChildren(channelFunction).length));
        return;
    }

    let fixtureType:any=null;
    try{fixtureType=handle.FixtureType;}catch(err){fixtureType=null;}
    let defs:any=null;
    if(fixtureType!==null&&fixtureType!==undefined){
        try{defs=fixtureType.AttributeDefinitions;}catch(err){defs=null;}
        if(defs===null||defs===undefined){try{defs=fixtureType.Get(fixtureType,"AttributeDefinitions");}catch(err){defs=null;}}
    }
    Echo("[ABE] ATTRIBUTE DEFINITIONS="+(defs===null||defs===undefined?"NIL":"OK"));
    if(defs===null||defs===undefined)return;

    const children=GetObjectChildren(defs);
    let found:any=null;
    for(let i=0;i<children.length;i++){
        const child=children[i];
        if(child===null||child===undefined)continue;
        const name=GetStringProperty(child,"NAME");
        if(NormalizeName(name)==="effectwheel"){found=child;break;}
    }
    Echo("[ABE] EFFECTWHEEL DEFINITION="+(found===null?"NIL":"FOUND"));
    if(found===null){
        const defChildren=GetObjectChildren(defs);
        Echo("[ABE] ATTRIBUTE DEF COUNT="+String(defChildren.length));
        for(let i=0;i<defChildren.length;i++){
            const child=defChildren[i];
            if(child===null||child===undefined)continue;
            const name=GetStringProperty(child,"NAME");
            Echo("[ABE] DEF #"+String(i+1)+" NAME="+(name.length>0?name:"<nil>")+" ADDR="+GetNamedAddress(child));
        }
        return;
    }
    Echo("[ABE] EFFECTWHEEL DEF ADDR="+GetNamedAddress(found));
    Echo("[ABE] EFFECTWHEEL DEF CHILDREN="+String(GetObjectChildren(found).length));
}

export function DebugPrismDiscovery(fixture:ABEFixture):void {
    Echo("[ABE] =======================================");
    Echo("[ABE] PRISM DISCOVERY TEST -> "+fixture.name+" ("+String(fixture.number)+")");
    const handle=FindFixtureHandle(fixture);
    if(handle===null||handle===undefined){Echo("[ABE] PRISM: FIXTURE HANDLE=NIL");return;}
    const sets=DiscoverPrismChannelSets(handle);
    Echo("[ABE] PRISM RESULT="+String(sets.length));
    for(let i=0;i<sets.length;i++)Echo("[ABE] PRISM #"+String(sets[i].index)+"="+sets[i].name);
    Echo("[ABE] =======================================");
}

function AddPrismWheelDefinition(fixture:ABEFixture,fixtureHandle:any,result:ABEBeamDefinition[],offsetStart:number):number {
    const prismSets=DiscoverPrismChannelSets(fixtureHandle);
    if(prismSets.length===0)return offsetStart;

    let offset=offsetStart;
    for(let i=0;i<prismSets.length;i++){
        const set=prismSets[i];
        let exists=false;
        for(let x=0;x<result.length;x++){
            const existing=result[x];
            if(NormalizeName(existing.attribute)==="effectwheel" &&
               existing.channelSetIndex===set.index){
                exists=true;
                break;
            }
        }
        if(exists)continue;

        result.push({
            key:"BEAM_PRISM_EFFECTWHEEL_"+String(set.index),
            attribute:"EFFECTWHEEL",
            name:"BEAM Prism - "+set.name,
            channelSetIndex:set.index,
            channelSetName:set.name,
            offset
        });
        offset++;
    }
    return offset;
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
        let exists=false;for(let i=0;i<result.length;i++)if(result[i].attribute===attribute){exists=true;break;}
        if(exists)continue;
        const info=GetAttributeChannelSets(fixtureHandle,attribute,uiIndex);
        if(info!==null)result.push(info);
    }
    for(let i=0;i<fixture.attributes.length;i++){
        const discovered=fixture.attributes[i];
        if(!IsBeamName(discovered.name)||discovered.uiChannelIndex===null)continue;
        let exists=false;for(let r=0;r<result.length;r++)if(result[r].attribute===discovered.name){exists=true;break;}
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
            result.push({key:"BEAM_"+safeAttribute+"_"+String(cs.index),attribute:info.attribute,name:"BEAM "+info.attribute+" - "+cs.name,channelSetIndex:cs.index,channelSetName:cs.name,offset});
            offset++;
        }
    }
    AddPrismWheelDefinition(fixture,fixtureHandle,result,offset);
    return result;
}
function FindFixtureHandle(fixture:ABEFixture):any|null { const context=GetPatchContext();if(context===null)return null;const grouping=FindGroupingFixture(context.fixtures,fixture.zone.start);if(grouping===null)return null;const children=GetObjectChildren(grouping);for(let i=0;i<children.length;i++){const child=children[i];if(child!==null&&child!==undefined&&GetPatchedFixtureNumber(child)===fixture.number)return child;}return null; }

export function BuildBeamCapturePlan(fixture:ABEFixture):ABEPresetCaptureStep[] {
    const result:ABEPresetCaptureStep[]=[];
    const handle=FindFixtureHandle(fixture);
        if(handle===null)return result;
    const masterGroup=GetZoneGroupNumber(fixture.zone,GROUP_ROLE_MASTER);
    const definitions=GetDefinitions(fixture,handle);
    for(let i=0;i<definitions.length;i++){
        const d=definitions[i];
        result.push({key:d.key,name:d.name,selectionCommand:"ClearAll; Group "+String(masterGroup),valueCommand:NormalizeName(d.attribute)==="effectwheel" ? "Attribute \""+d.attribute+"\" At ChannelSet "+String(d.channelSetIndex) : "Attribute \""+d.attribute+"\" At ChannelSet \""+d.channelSetName+"\"",storeCommand:"Store Preset 5."+String(GetZonePresetNumber(fixture.zone,d.offset))+" \""+d.name+"\" /Overwrite /NoConfirmation",clearCommand:"ClearAll"});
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
    for(let i=0;i<attrs.length;i++){Echo("[ABE]   ATTRIBUTE="+attrs[i].attribute+" CHANNELSETS="+String(attrs[i].channelSets.length));for(let s=0;s<attrs[i].channelSets.length;s++){const cs=attrs[i].channelSets[s];Echo("[ABE]     SET "+String(cs.index)+" = "+cs.name);}}
    const definitions=GetDefinitions(fixture,handle);
    for(let i=0;i<definitions.length;i++){const d=definitions[i];Echo("[ABE]   "+d.name+" -> "+d.attribute+" ChannelSet "+String(d.channelSetIndex)+" ("+d.channelSetName+") | STORE 5."+String(GetZonePresetNumber(fixture.zone,d.offset)));}
    Echo("[ABE]   TOTAL BEAM PRESETS="+String(steps.length));
    ReportStrobePlan(fixture);
}
