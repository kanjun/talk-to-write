var dg=Object.create;var Vh=Object.defineProperty;var pg=Object.getOwnPropertyDescriptor;var cg=Object.getOwnPropertyNames;var hg=Object.getPrototypeOf,fg=Object.prototype.hasOwnProperty;var Ft=(o=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(o,{get:(d,h)=>(typeof require<"u"?require:d)[h]}):o)(function(o){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+o+'" is not supported')});var At=(o,d)=>()=>(d||o((d={exports:{}}).exports,d),d.exports);var mg=(o,d,h,x)=>{if(d&&typeof d=="object"||typeof d=="function")for(let R of cg(d))!fg.call(o,R)&&R!==h&&Vh(o,R,{get:()=>d[R],enumerable:!(x=pg(d,R))||x.enumerable});return o};var gg=(o,d,h)=>(h=o!=null?dg(hg(o)):{},mg(d||!o||!o.__esModule?Vh(h,"default",{value:o,enumerable:!0}):h,o));var Lo=At(Gs=>{"use strict";Object.defineProperty(Gs,"__esModule",{value:!0});Gs.baseAssetPath=void 0;var Wg=typeof window<"u"&&typeof window.document<"u",_f=Wg?window.document.currentScript:null,vf="/";_f&&(vf=_f.src.replace(/#.*$/,"").replace(/\?.*$/,"").replace(/\/[^/]+$/,"/"));Gs.baseAssetPath=vf});var js=At(Hs=>{"use strict";Object.defineProperty(Hs,"__esModule",{value:!0});Hs.defaultModelFetcher=void 0;var Gg=o=>fetch(o).then(d=>d.arrayBuffer());Hs.defaultModelFetcher=Gg});var en=At(Ks=>{"use strict";Object.defineProperty(Ks,"__esModule",{value:!0});Ks.log=void 0;var No=o=>d=>{console.log(`VAD | ${o} >`,d)};Ks.log={error:No("error"),debug:No("debug"),warn:No("warn")}});var is=At(Qs=>{"use strict";Object.defineProperty(Qs,"__esModule",{value:!0});Qs.Message=void 0;var $f;(function(o){o.AudioFrame="AUDIO_FRAME",o.SpeechStart="SPEECH_START",o.VADMisfire="VAD_MISFIRE",o.SpeechEnd="SPEECH_END",o.SpeechStop="SPEECH_STOP",o.SpeechRealStart="SPEECH_REAL_START",o.FrameProcessed="FRAME_PROCESSED"})($f||(Qs.Message=$f={}))});var Zs=At(Vr=>{"use strict";Object.defineProperty(Vr,"__esModule",{value:!0});Vr.FrameProcessor=Vr.validateOptions=Vr.defaultFrameProcessorOptions=void 0;var ns=en(),Ai=is();Vr.defaultFrameProcessorOptions={positiveSpeechThreshold:.3,negativeSpeechThreshold:.25,preSpeechPadMs:800,redemptionMs:1400,minSpeechMs:400,submitUserSpeechOnPause:!1};function Hg(o){(o.positiveSpeechThreshold<0||o.positiveSpeechThreshold>1)&&ns.log.error("positiveSpeechThreshold should be a number between 0 and 1"),(o.negativeSpeechThreshold<0||o.negativeSpeechThreshold>o.positiveSpeechThreshold)&&ns.log.error("negativeSpeechThreshold should be between 0 and positiveSpeechThreshold"),o.preSpeechPadMs<0&&ns.log.error("preSpeechPadMs should be positive"),o.redemptionMs<0&&ns.log.error("redemptionMs should be positive"),o.minSpeechMs<0&&ns.log.error("minSpeechMs should be positive")}Vr.validateOptions=Hg;var xf=o=>{let d=o.reduce((x,R)=>(x.push(x.at(-1)+R.length),x),[0]),h=new Float32Array(d.at(-1));return o.forEach((x,R)=>{let S=d[R];h.set(x,S)}),h};function Sf(o,d){let h=Math.floor(o.redemptionMs/d),x=Math.floor(o.preSpeechPadMs/d),R=Math.floor(o.minSpeechMs/d);return{redemptionFrames:h,preSpeechPadFrames:x,minSpeechFrames:R}}var qo=class{constructor(d,h,x,R){this.modelProcessFunc=d,this.modelResetFunc=h,this.options=x,this.msPerFrame=R,this.speaking=!1,this.redemptionCounter=0,this.speechFrameCount=0,this.active=!1,this.speechRealStartFired=!1,this.setOptions=L=>{this.options={...this.options,...L};let{redemptionFrames:q,preSpeechPadFrames:G,minSpeechFrames:Z}=Sf(this.options,this.msPerFrame);this.redemptionFrames=q,this.preSpeechPadFrames=G,this.minSpeechFrames=Z},this.reset=()=>{this.speaking=!1,this.speechRealStartFired=!1,this.audioBuffer=[],this.modelResetFunc(),this.redemptionCounter=0,this.speechFrameCount=0},this.pause=L=>{this.active=!1,this.options.submitUserSpeechOnPause?this.endSegment(L):this.reset()},this.resume=()=>{this.active=!0},this.endSegment=L=>{let q=this.audioBuffer;this.audioBuffer=[];let G=this.speaking;if(this.reset(),G)if(q.reduce((de,Oe)=>Oe.isSpeech?de+1:de,0)>=this.minSpeechFrames){let de=xf(q.map(Oe=>Oe.frame));L({msg:Ai.Message.SpeechEnd,audio:de})}else L({msg:Ai.Message.VADMisfire});return{}},this.process=async(L,q)=>{if(!this.active)return;let G=await this.modelProcessFunc(L),Z=G.isSpeech>=this.options.positiveSpeechThreshold;if(q({probs:G,msg:Ai.Message.FrameProcessed,frame:L}),this.audioBuffer.push({frame:L,isSpeech:Z}),Z&&(this.speechFrameCount++,this.redemptionCounter=0),Z&&!this.speaking&&(this.speaking=!0,q({msg:Ai.Message.SpeechStart})),this.speaking&&this.speechFrameCount===this.minSpeechFrames&&!this.speechRealStartFired&&(this.speechRealStartFired=!0,q({msg:Ai.Message.SpeechRealStart})),G.isSpeech<this.options.negativeSpeechThreshold&&this.speaking&&++this.redemptionCounter>=this.redemptionFrames){this.redemptionCounter=0,this.speechFrameCount=0,this.speaking=!1,this.speechRealStartFired=!1;let de=this.audioBuffer;if(this.audioBuffer=[],de.reduce((oe,Te)=>Te.isSpeech?oe+1:oe,0)>=this.minSpeechFrames){let oe=xf(de.map(Te=>Te.frame));q({msg:Ai.Message.SpeechEnd,audio:oe})}else q({msg:Ai.Message.VADMisfire})}if(!this.speaking){for(;this.audioBuffer.length>this.preSpeechPadFrames;)this.audioBuffer.shift();this.speechFrameCount=0}},this.audioBuffer=[];let{redemptionFrames:S,preSpeechPadFrames:D,minSpeechFrames:W}=Sf(this.options,this.msPerFrame);this.redemptionFrames=S,this.preSpeechPadFrames=D,this.minSpeechFrames=W,this.reset()}};Vr.FrameProcessor=qo});var Cf=At((If,Vo)=>{"use strict";var jg=(()=>{var o=Object.defineProperty,d=Object.getOwnPropertyDescriptor,h=Object.getOwnPropertyNames,x=Object.prototype.hasOwnProperty,R=(e=>typeof Ft<"u"?Ft:typeof Proxy<"u"?new Proxy(e,{get:(t,r)=>(typeof Ft<"u"?Ft:t)[r]}):e)(function(e){if(typeof Ft<"u")return Ft.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')}),S=(e,t,r)=>()=>{if(r)throw r[0];try{return e&&(t=e(e=0)),t}catch(i){throw r=[i],i}},D=(e,t)=>{for(var r in t)o(e,r,{get:t[r],enumerable:!0})},W=(e,t,r,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of h(t))!x.call(e,n)&&n!==r&&o(e,n,{get:()=>t[n],enumerable:!(i=d(t,n))||i.enumerable});return e},L=e=>W(o({},"__esModule",{value:!0}),e),q,G,Z,de,Oe,oe,Te,Pe=S(()=>{"use strict";q=new Map,G=[],Z=new WeakMap,de=(e,t,r)=>{if(t&&typeof t.init=="function"&&typeof t.createInferenceSessionHandler=="function"){let i=q.get(e);if(i===void 0)q.set(e,{backend:t,priority:r});else{if(i.priority>r)return;if(i.priority===r&&i.backend!==t)throw new Error(`cannot register backend "${e}" using priority ${r}`)}if(r>=0){let n=G.indexOf(e);n!==-1&&G.splice(n,1);for(let s=0;s<G.length;s++)if(q.get(G[s]).priority<=r){G.splice(s,0,e);return}G.push(e)}return}throw new TypeError("not a valid backend")},Oe=async e=>{let t=q.get(e);if(!t)return"backend not found.";if(t.initialized)return t.backend;if(t.aborted)return t.error;{let r=!!t.initPromise;try{if(!r){let i=t.backend,n=Z.get(i);t.initPromise=n?n.then(async()=>i.init(e),async()=>i.init(e)):i.init(e),Z.set(i,t.initPromise)}return await t.initPromise,t.initialized=!0,t.backend}catch(i){return r||(t.error=`${i}`,t.aborted=!0),t.error}finally{delete t.initPromise}}},oe=async e=>{let t=e.executionProviders||[],r=t.map(l=>typeof l=="string"?l:l.name),i=r.length===0?G:r,n,s=[],a=new Set;for(let l of i){let p=await Oe(l);typeof p=="string"?s.push({name:l,err:p}):(n||(n=p),n===p&&a.add(l))}if(!n)throw new Error(`no available backend found. ERR: ${s.map(l=>`[${l.name}] ${l.err}`).join(", ")}`);for(let{name:l,err:p}of s)r.includes(l)&&console.warn(`removing requested execution provider "${l}" from session options because it is not available: ${p}`);let u=t.filter(l=>a.has(typeof l=="string"?l:l.name));return[n,new Proxy(e,{get:(l,p)=>p==="executionProviders"?u:Reflect.get(l,p)})]},Te=async()=>{let e=[];for(let r of G){if(typeof q.get(r).backend.createLoraAdapterHandler!="function")continue;let i=await Oe(r);if(typeof i!="string")return i;e.push({name:r,err:i})}let t=e.length===0?"":` ERR: ${e.map(r=>`[${r.name}] ${r.err}`).join(", ")}`;throw new Error(`no available backend supports LoRA adapters.${t}`)}}),Ie=S(()=>{"use strict";Pe()}),Fe,Ye=S(()=>{"use strict";Fe="1.31.1"}),$e,X,Me=S(()=>{"use strict";Ye(),$e="warning",X={wasm:{},webgl:{},webgpu:{},versions:{common:Fe},set logLevel(e){if(e!==void 0){if(typeof e!="string"||["verbose","info","warning","error","fatal"].indexOf(e)===-1)throw new Error(`Unsupported logging level: ${e}`);$e=e}},get logLevel(){return $e}},Object.defineProperty(X,"logLevel",{enumerable:!0})}),ne,mr=S(()=>{"use strict";Me(),ne=X}),Ht,gr,Ze,Ke,yt,wt,sr=S(()=>{"use strict";Me(),Ht=(e,t)=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.timeStamp(`${e}::ORT::${t}`)},gr=(e,t)=>{let r=new Error().stack?.split(/\r\n|\r|\n/g)||[],i=!1;for(let n=0;n<r.length;n++){if(i&&!r[n].includes("TRACE_FUNC")){let s=`FUNC_${e}::${r[n].trim().split(" ")[1]}`;t&&(s+=`::${t}`),Ht("CPU",s);return}r[n].includes("TRACE_FUNC")&&(i=!0)}},Ze=e=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||gr("BEGIN",e)},Ke=e=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||gr("END",e)},yt=e=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.time(`ORT::${e}`)},wt=e=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.timeEnd(`ORT::${e}`)}}),ar,Gr=S(()=>{"use strict";Pe(),sr(),ar=class Ef{constructor(t,r){this.backend=t,this.handler=r}static async create(t){if(Ze(),typeof t!="string"&&!(t instanceof Uint8Array))throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let r=await Te(),i=await r.createLoraAdapterHandler(t);return Ke(),new Ef(r,i)}async release(){return this.handler.dispose()}}}),Ar,ge,Ve=S(()=>{"use strict";Ar=(e,t)=>{let r=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1);r.width=e.dims[3],r.height=e.dims[2];let i=r.getContext("2d");if(i!=null){let n,s;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(n=e.dims[2],s=e.dims[3]):(n=e.dims[3],s=e.dims[2]);let a=t?.format!==void 0?t.format:"RGB",u=t?.norm,l,p;u===void 0||u.mean===void 0?l=[255,255,255,255]:typeof u.mean=="number"?l=[u.mean,u.mean,u.mean,u.mean]:(l=[u.mean[0],u.mean[1],u.mean[2],0],u.mean[3]!==void 0&&(l[3]=u.mean[3])),u===void 0||u.bias===void 0?p=[0,0,0,0]:typeof u.bias=="number"?p=[u.bias,u.bias,u.bias,u.bias]:(p=[u.bias[0],u.bias[1],u.bias[2],0],u.bias[3]!==void 0&&(p[3]=u.bias[3]));let c=s*n,m=0,g=c,b=c*2,y=-1;a==="RGBA"?(m=0,g=c,b=c*2,y=c*3):a==="RGB"?(m=0,g=c,b=c*2):a==="RBG"&&(m=0,b=c,g=c*2);for(let E=0;E<s;E++)for(let I=0;I<n;I++){let $=(e.data[m++]-p[0])*l[0],_=(e.data[g++]-p[1])*l[1],C=(e.data[b++]-p[2])*l[2],A=y===-1?255:(e.data[y++]-p[3])*l[3];i.fillStyle="rgba("+$+","+_+","+C+","+A+")",i.fillRect(I,E,1,1)}if("toDataURL"in r)return r.toDataURL();throw new Error("toDataURL is not supported")}else throw new Error("Can not access image data")},ge=(e,t)=>{let r=typeof document<"u"?document.createElement("canvas").getContext("2d"):new OffscreenCanvas(1,1).getContext("2d"),i;if(r!=null){let n,s,a;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(n=e.dims[2],s=e.dims[1],a=e.dims[3]):(n=e.dims[3],s=e.dims[2],a=e.dims[1]);let u=t!==void 0&&t.format!==void 0?t.format:"RGB",l=t?.norm,p,c;l===void 0||l.mean===void 0?p=[255,255,255,255]:typeof l.mean=="number"?p=[l.mean,l.mean,l.mean,l.mean]:(p=[l.mean[0],l.mean[1],l.mean[2],255],l.mean[3]!==void 0&&(p[3]=l.mean[3])),l===void 0||l.bias===void 0?c=[0,0,0,0]:typeof l.bias=="number"?c=[l.bias,l.bias,l.bias,l.bias]:(c=[l.bias[0],l.bias[1],l.bias[2],0],l.bias[3]!==void 0&&(c[3]=l.bias[3]));let m=s*n;if(t!==void 0&&(t.format!==void 0&&a===4&&t.format!=="RGBA"||a===3&&t.format!=="RGB"&&t.format!=="BGR"))throw new Error("Tensor format doesn't match input tensor dims");let g=4,b=0,y=1,E=2,I=3,$=0,_=m,C=m*2,A=-1;u==="RGBA"?($=0,_=m,C=m*2,A=m*3):u==="RGB"?($=0,_=m,C=m*2):u==="RBG"&&($=0,C=m,_=m*2),i=r.createImageData(n,s);for(let O=0;O<s*n;b+=g,y+=g,E+=g,I+=g,O++)i.data[b]=(e.data[$++]-c[0])*p[0],i.data[y]=(e.data[_++]-c[1])*p[1],i.data[E]=(e.data[C++]-c[2])*p[2],i.data[I]=A===-1?255:(e.data[A++]-c[3])*p[3]}else throw new Error("Can not access image data");return i}}),bt,_t,Lt,Or,Et,Hr,tn=S(()=>{"use strict";Kr(),bt=(e,t)=>{if(e===void 0)throw new Error("Image buffer must be defined");if(t.height===void 0||t.width===void 0)throw new Error("Image height and width must be defined");if(t.tensorLayout==="NHWC")throw new Error("NHWC Tensor layout is not supported yet");let{height:r,width:i}=t,n=t.norm??{mean:255,bias:0},s,a;typeof n.mean=="number"?s=[n.mean,n.mean,n.mean,n.mean]:s=[n.mean[0],n.mean[1],n.mean[2],n.mean[3]??255],typeof n.bias=="number"?a=[n.bias,n.bias,n.bias,n.bias]:a=[n.bias[0],n.bias[1],n.bias[2],n.bias[3]??0];let u=t.format!==void 0?t.format:"RGBA",l=t.tensorFormat!==void 0&&t.tensorFormat!==void 0?t.tensorFormat:"RGB",p=r*i,c=l==="RGBA"?new Float32Array(p*4):new Float32Array(p*3),m=4,g=0,b=1,y=2,E=3,I=0,$=p,_=p*2,C=-1;u==="RGB"&&(m=3,g=0,b=1,y=2,E=-1),l==="RGBA"?C=p*3:l==="RBG"?(I=0,_=p,$=p*2):l==="BGR"&&(_=0,$=p,I=p*2);for(let A=0;A<p;A++,g+=m,y+=m,b+=m,E+=m)c[I++]=(e[g]+a[0])/s[0],c[$++]=(e[b]+a[1])/s[1],c[_++]=(e[y]+a[2])/s[2],C!==-1&&E!==-1&&(c[C++]=(e[E]+a[3])/s[3]);return l==="RGBA"?new We("float32",c,[1,4,r,i]):new We("float32",c,[1,3,r,i])},_t=async(e,t)=>{let r=typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement,i=typeof ImageData<"u"&&e instanceof ImageData,n=typeof ImageBitmap<"u"&&e instanceof ImageBitmap,s=typeof e=="string",a,u=t??{},l=()=>{if(typeof document<"u")return document.createElement("canvas");if(typeof OffscreenCanvas<"u")return new OffscreenCanvas(1,1);throw new Error("Canvas is not supported")},p=c=>typeof HTMLCanvasElement<"u"&&c instanceof HTMLCanvasElement||c instanceof OffscreenCanvas?c.getContext("2d"):null;if(r){let c=l();c.width=e.width,c.height=e.height;let m=p(c);if(m!=null){let g=e.height,b=e.width;if(t!==void 0&&t.resizedHeight!==void 0&&t.resizedWidth!==void 0&&(g=t.resizedHeight,b=t.resizedWidth),t!==void 0){if(u=t,t.tensorFormat!==void 0)throw new Error("Image input config format must be RGBA for HTMLImageElement");u.tensorFormat="RGBA",u.height=g,u.width=b}else u.tensorFormat="RGBA",u.height=g,u.width=b;m.drawImage(e,0,0),a=m.getImageData(0,0,b,g).data}else throw new Error("Can not access image data")}else if(i){let c,m;if(t!==void 0&&t.resizedWidth!==void 0&&t.resizedHeight!==void 0?(c=t.resizedHeight,m=t.resizedWidth):(c=e.height,m=e.width),t!==void 0&&(u=t),u.format="RGBA",u.height=c,u.width=m,t!==void 0){let g=l();g.width=m,g.height=c;let b=p(g);if(b!=null)b.putImageData(e,0,0),a=b.getImageData(0,0,m,c).data;else throw new Error("Can not access image data")}else a=e.data}else if(n){if(t===void 0)throw new Error("Please provide image config with format for Imagebitmap");let c=l();c.width=e.width,c.height=e.height;let m=p(c);if(m!=null){let g=e.height,b=e.width;return m.drawImage(e,0,0,b,g),a=m.getImageData(0,0,b,g).data,u.height=g,u.width=b,bt(a,u)}else throw new Error("Can not access image data")}else{if(s)return new Promise((c,m)=>{let g=l(),b=p(g);if(!e||!b)return m();let y=new Image;y.crossOrigin="Anonymous",y.src=e,y.onload=()=>{g.width=y.width,g.height=y.height,b.drawImage(y,0,0,g.width,g.height);let E=b.getImageData(0,0,g.width,g.height);u.height=g.height,u.width=g.width,c(bt(E.data,u))}});throw new Error("Input data provided is not supported - aborted tensor creation")}if(a!==void 0)return bt(a,u);throw new Error("Input data provided is not supported - aborted tensor creation")},Lt=(e,t)=>{let{width:r,height:i,download:n,dispose:s}=t,a=[1,i,r,4];return new We({location:"texture",type:"float32",texture:e,dims:a,download:n,dispose:s})},Or=(e,t)=>{let{dataType:r,dims:i,download:n,dispose:s}=t;return new We({location:"gpu-buffer",type:r??"float32",gpuBuffer:e,dims:i,download:n,dispose:s})},Et=(e,t)=>{let{dataType:r,dims:i,download:n,dispose:s}=t;return new We({location:"ml-tensor",type:r??"float32",mlTensor:e,dims:i,download:n,dispose:s})},Hr=(e,t,r)=>new We({location:"cpu-pinned",type:e,data:t,dims:r??[t.length]})}),nt,Jt,jr,rn,aa=S(()=>{"use strict";nt=new Map([["float32",Float32Array],["uint8",Uint8Array],["int8",Int8Array],["uint16",Uint16Array],["int16",Int16Array],["int32",Int32Array],["bool",Uint8Array],["float64",Float64Array],["uint32",Uint32Array],["int4",Uint8Array],["uint4",Uint8Array]]),Jt=new Map([[Float32Array,"float32"],[Uint8Array,"uint8"],[Int8Array,"int8"],[Uint16Array,"uint16"],[Int16Array,"int16"],[Int32Array,"int32"],[Float64Array,"float64"],[Uint32Array,"uint32"]]),jr=!1,rn=()=>{if(!jr){jr=!0;let e=typeof BigInt64Array<"u"&&BigInt64Array.from,t=typeof BigUint64Array<"u"&&BigUint64Array.from,r=globalThis.Float16Array,i=typeof r<"u"&&r.from;e&&(nt.set("int64",BigInt64Array),Jt.set(BigInt64Array,"int64")),t&&(nt.set("uint64",BigUint64Array),Jt.set(BigUint64Array,"uint64")),i?(nt.set("float16",r),Jt.set(r,"float16")):nt.set("float16",Uint16Array)}}}),nn,sn,oa=S(()=>{"use strict";Kr(),nn=e=>{let t=1;for(let r=0;r<e.length;r++){let i=e[r];if(typeof i!="number"||!Number.isSafeInteger(i))throw new TypeError(`dims[${r}] must be an integer, got: ${i}`);if(i<0)throw new RangeError(`dims[${r}] must be a non-negative integer, got: ${i}`);t*=i}return t},sn=(e,t)=>{switch(e.location){case"cpu":return new We(e.type,e.data,t);case"cpu-pinned":return new We({location:"cpu-pinned",data:e.data,type:e.type,dims:t});case"texture":return new We({location:"texture",texture:e.texture,type:e.type,dims:t});case"gpu-buffer":return new We({location:"gpu-buffer",gpuBuffer:e.gpuBuffer,type:e.type,dims:t});case"ml-tensor":return new We({location:"ml-tensor",mlTensor:e.mlTensor,type:e.type,dims:t});default:throw new Error(`tensorReshape: tensor location ${e.location} is not supported`)}}}),We,Kr=S(()=>{"use strict";Ve(),tn(),aa(),oa(),We=class{constructor(e,t,r){rn();let i,n;if(typeof e=="object"&&"location"in e)switch(this.dataLocation=e.location,i=e.type,n=e.dims,e.location){case"cpu-pinned":{let a=nt.get(i);if(!a)throw new TypeError(`unsupported type "${i}" to create tensor from pinned buffer`);if(!(e.data instanceof a))throw new TypeError(`buffer should be of type ${a.name}`);this.cpuData=e.data;break}case"texture":{if(i!=="float32")throw new TypeError(`unsupported type "${i}" to create tensor from texture`);this.gpuTextureData=e.texture,this.downloader=e.download,this.disposer=e.dispose;break}case"gpu-buffer":{if(i!=="float32"&&i!=="float16"&&i!=="int32"&&i!=="int64"&&i!=="uint32"&&i!=="uint8"&&i!=="bool"&&i!=="uint4"&&i!=="int4")throw new TypeError(`unsupported type "${i}" to create tensor from gpu buffer`);this.gpuBufferData=e.gpuBuffer,this.downloader=e.download,this.disposer=e.dispose;break}case"ml-tensor":{if(i!=="float32"&&i!=="float16"&&i!=="int32"&&i!=="int64"&&i!=="uint32"&&i!=="uint64"&&i!=="int8"&&i!=="uint8"&&i!=="bool"&&i!=="uint4"&&i!=="int4")throw new TypeError(`unsupported type "${i}" to create tensor from MLTensor`);this.mlTensorData=e.mlTensor,this.downloader=e.download,this.disposer=e.dispose;break}default:throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`)}else{let a,u;if(typeof e=="string")if(i=e,u=r,e==="string"){if(!Array.isArray(t))throw new TypeError("A string tensor's data must be a string array.");a=t}else{let l=nt.get(e);if(l===void 0)throw new TypeError(`Unsupported tensor type: ${e}.`);if(Array.isArray(t)){if(e==="float16"&&l===Uint16Array||e==="uint4"||e==="int4")throw new TypeError(`Creating a ${e} tensor from number array is not supported. Please use ${l.name} as data.`);e==="uint64"||e==="int64"?a=l.from(t,BigInt):a=l.from(t)}else if(t instanceof l)a=t;else if(t instanceof Uint8ClampedArray)if(e==="uint8")a=Uint8Array.from(t);else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");else if(e==="float16"&&t instanceof Uint16Array&&l!==Uint16Array)a=new globalThis.Float16Array(t.buffer,t.byteOffset,t.length);else throw new TypeError(`A ${i} tensor's data must be type of ${l}`)}else if(u=t,Array.isArray(e)){if(e.length===0)throw new TypeError("Tensor type cannot be inferred from an empty array.");let l=typeof e[0];if(l==="string")i="string",a=e;else if(l==="boolean")i="bool",a=Uint8Array.from(e);else throw new TypeError(`Invalid element type of data array: ${l}.`)}else if(e instanceof Uint8ClampedArray)i="uint8",a=Uint8Array.from(e);else{let l=Jt.get(e.constructor);if(l===void 0)throw new TypeError(`Unsupported type for tensor data: ${e.constructor}.`);i=l,a=e}if(u===void 0)u=[a.length];else if(!Array.isArray(u))throw new TypeError("A tensor's dims must be a number array");n=u,this.cpuData=a,this.dataLocation="cpu"}let s=nn(n);if(this.cpuData&&s!==this.cpuData.length&&!((i==="uint4"||i==="int4")&&Math.ceil(s/2)===this.cpuData.length))throw new Error(`Tensor's size(${s}) does not match data length(${this.cpuData.length}).`);this.type=i,this.dims=n,this.size=s}static async fromImage(e,t){return _t(e,t)}static fromTexture(e,t){return Lt(e,t)}static fromGpuBuffer(e,t){return Or(e,t)}static fromMLTensor(e,t){return Et(e,t)}static fromPinnedBuffer(e,t,r){return Hr(e,t,r)}toDataURL(e){return Ar(this,e)}toImageData(e){return ge(this,e)}get data(){if(this.ensureValid(),!this.cpuData)throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");return this.cpuData}get location(){return this.dataLocation}get texture(){if(this.ensureValid(),!this.gpuTextureData)throw new Error("The data is not stored as a WebGL texture.");return this.gpuTextureData}get gpuBuffer(){if(this.ensureValid(),!this.gpuBufferData)throw new Error("The data is not stored as a WebGPU buffer.");return this.gpuBufferData}get mlTensor(){if(this.ensureValid(),!this.mlTensorData)throw new Error("The data is not stored as a WebNN MLTensor.");return this.mlTensorData}async getData(e){switch(this.ensureValid(),this.dataLocation){case"cpu":case"cpu-pinned":return this.data;case"texture":case"gpu-buffer":case"ml-tensor":{if(!this.downloader)throw new Error("The current tensor is not created with a specified data downloader.");if(this.isDownloading)throw new Error("The current tensor is being downloaded.");try{this.isDownloading=!0;let t=await this.downloader();return this.downloader=void 0,this.dataLocation="cpu",this.cpuData=t,e&&this.disposer&&(this.disposer(),this.disposer=void 0),t}finally{this.isDownloading=!1}}default:throw new Error(`cannot get data from location: ${this.dataLocation}`)}}dispose(){if(this.isDownloading)throw new Error("The current tensor is being downloaded.");this.disposer&&(this.disposer(),this.disposer=void 0),this.cpuData=void 0,this.gpuTextureData=void 0,this.gpuBufferData=void 0,this.mlTensorData=void 0,this.downloader=void 0,this.isDownloading=void 0,this.dataLocation="none"}ensureValid(){if(this.dataLocation==="none")throw new Error("The tensor is disposed.")}reshape(e){if(this.ensureValid(),this.downloader||this.disposer)throw new Error("Cannot reshape a tensor that owns GPU resource.");return sn(this,e)}}}),Je,an=S(()=>{"use strict";Kr(),Je=We}),on,ua=S(()=>{"use strict";Pe(),Gr(),an(),sr(),on=class Tf{constructor(t,r){this.handler=t,this.backend=r}async run(t,r,i){Ze(),yt("InferenceSession.run");let n={},s={};if(typeof t!="object"||t===null||t instanceof Je||Array.isArray(t))throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");let a=!0;if(typeof r=="object"){if(r===null)throw new TypeError("Unexpected argument[1]: cannot be null.");if(r instanceof Je)throw new TypeError("'fetches' cannot be a Tensor");if(Array.isArray(r)){if(r.length===0)throw new TypeError("'fetches' cannot be an empty array.");a=!1;for(let c of r){if(typeof c!="string")throw new TypeError("'fetches' must be a string array or an object.");if(this.outputNames.indexOf(c)===-1)throw new RangeError(`'fetches' contains invalid output name: ${c}.`);n[c]=null}if(typeof i=="object"&&i!==null)s=i;else if(typeof i<"u")throw new TypeError("'options' must be an object.")}else{let c=!1,m=Object.getOwnPropertyNames(r);for(let g of this.outputNames)if(m.indexOf(g)!==-1){let b=r[g];(b===null||b instanceof Je)&&(c=!0,a=!1,n[g]=b)}if(c){if(typeof i=="object"&&i!==null)s=i;else if(typeof i<"u")throw new TypeError("'options' must be an object.")}else s=r}}else if(typeof r<"u")throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");for(let c of this.inputNames)if(typeof t[c]>"u")throw new Error(`input '${c}' is missing in 'feeds'.`);if(a)for(let c of this.outputNames)n[c]=null;let u;if(s.activeLoraAdapters!==void 0){if(!Array.isArray(s.activeLoraAdapters))throw new TypeError("'activeLoraAdapters' must be an array.");u=s.activeLoraAdapters.map(c=>{if(!(c instanceof ar))throw new TypeError("'activeLoraAdapters' must be an array of LoraAdapter objects.");if(c.backend!==this.backend)throw new Error("LoRA adapter was created by a different backend than the session.");return c.handler})}let l=await this.handler.run(t,n,s,u),p={};for(let c in l)if(Object.hasOwnProperty.call(l,c)){let m=l[c];m instanceof Je?p[c]=m:p[c]=new Je(m.type,m.data,m.dims)}return wt("InferenceSession.run"),Ke(),p}async release(){return this.handler.dispose()}static async create(t,r,i,n){Ze(),yt("InferenceSession.create");let s,a={};if(typeof t=="string"){if(s=t,typeof r=="object"&&r!==null)a=r;else if(typeof r<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof Uint8Array){if(s=t,typeof r=="object"&&r!==null)a=r;else if(typeof r<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof ArrayBuffer||typeof SharedArrayBuffer<"u"&&t instanceof SharedArrayBuffer){let c=t,m=0,g=t.byteLength;if(typeof r=="object"&&r!==null)a=r;else if(typeof r=="number"){if(m=r,!Number.isSafeInteger(m))throw new RangeError("'byteOffset' must be an integer.");if(m<0||m>=c.byteLength)throw new RangeError(`'byteOffset' is out of range [0, ${c.byteLength}).`);if(g=t.byteLength-m,typeof i=="number"){if(g=i,!Number.isSafeInteger(g))throw new RangeError("'byteLength' must be an integer.");if(g<=0||m+g>c.byteLength)throw new RangeError(`'byteLength' is out of range (0, ${c.byteLength-m}].`);if(typeof n=="object"&&n!==null)a=n;else if(typeof n<"u")throw new TypeError("'options' must be an object.")}else if(typeof i<"u")throw new TypeError("'byteLength' must be a number.")}else if(typeof r<"u")throw new TypeError("'options' must be an object.");s=new Uint8Array(c,m,g)}else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let[u,l]=await oe(a),p=await u.createInferenceSessionHandler(s,l);return wt("InferenceSession.create"),Ke(),new Tf(p,u)}startProfiling(){this.handler.startProfiling()}endProfiling(){this.handler.endProfiling()}get inputNames(){return this.handler.inputNames}get outputNames(){return this.handler.outputNames}get inputMetadata(){return this.handler.inputMetadata}get outputMetadata(){return this.handler.outputMetadata}}}),Qr,la=S(()=>{"use strict";ua(),Qr=on}),Zr,da=S(()=>{"use strict";Gr(),Zr=ar}),pa=S(()=>{"use strict"}),ca=S(()=>{"use strict"}),ha=S(()=>{"use strict"}),fa=S(()=>{"use strict"}),un={};D(un,{InferenceSession:()=>Qr,LoraAdapter:()=>Zr,TRACE:()=>Ht,TRACE_EVENT_BEGIN:()=>yt,TRACE_EVENT_END:()=>wt,TRACE_FUNC_BEGIN:()=>Ze,TRACE_FUNC_END:()=>Ke,Tensor:()=>Je,env:()=>ne,registerBackend:()=>de});var st=S(()=>{"use strict";Ie(),mr(),la(),da(),an(),pa(),ca(),sr(),ha(),fa()}),Xr=S(()=>{"use strict"}),ln={};D(ln,{default:()=>dn});var Yr,Jr,dn,ma=S(()=>{"use strict";Eh(),zt(),ni(),Yr="ort-wasm-proxy-worker",Jr=globalThis.self?.name===Yr,Jr&&(self.onmessage=e=>{let{type:t,in:r}=e.data;try{switch(t){case"init-wasm":oi(r.wasm).then(()=>{co(r).then(()=>{postMessage({type:t})},i=>{postMessage({type:t,err:i})})},i=>{postMessage({type:t,err:i})});break;case"init-ep":{let{epName:i,env:n}=r;ho(n,i).then(()=>{postMessage({type:t})},s=>{postMessage({type:t,err:s})});break}case"copy-from":{let{buffer:i}=r,n=Cs(i);postMessage({type:t,out:n});break}case"create":{let{model:i,options:n}=r;mo(i,n).then(s=>{postMessage({type:t,out:s})},s=>{postMessage({type:t,err:s})});break}case"release":go(r),postMessage({type:t});break;case"run":{let{sessionId:i,inputIndices:n,inputs:s,outputIndices:a,options:u}=r;wo(i,n,s,a,new Array(a.length).fill(null),u).then(l=>{l.some(p=>p[3]!=="cpu")?postMessage({type:t,err:"Proxy does not support non-cpu tensor location."}):postMessage({type:t,out:l},_o([...s,...l]))},l=>{postMessage({type:t,err:l})});break}case"end-profiling":bo(r),postMessage({type:t});break;default:}}catch(i){postMessage({type:t,err:i})}}),dn=Jr?null:e=>new Worker(e??Ge,{type:"classic",name:Yr})}),pn,cn,Ge,ei,yr,hn,fn,ti,mn,ri,gn,ii,yn,ni=S(()=>{"use strict";Xr(),pn=typeof location>"u"?void 0:location.origin,cn=()=>typeof document<"u"?document.currentScript?.src:typeof self<"u"?self.location?.href:void 0,Ge=cn(),ei=()=>{if(Ge&&!Ge.startsWith("blob:"))return Ge.substring(0,Ge.lastIndexOf("/")+1)},yr=(e,t)=>{try{let r=t??Ge;return(r?new URL(e,r):new URL(e)).origin===pn}catch{return!1}},hn=(e,t)=>{let r=t??Ge;try{return(r?new URL(e,r):new URL(e)).href}catch{return}},fn=(e,t)=>`${t??"./"}${e}`,ti=async e=>{let t=await(await fetch(e,{credentials:"same-origin"})).blob();return URL.createObjectURL(t)},mn=async e=>(await import(e)).default,ri=(ma(),L(ln)).default,gn=async()=>{if(!Ge)throw new Error("Failed to load proxy worker: cannot determine the script source URL.");if(yr(Ge))return[void 0,ri()];let e=await ti(Ge);return[e,ri(e)]},ii=void 0,yn=async(e,t,r,i)=>{let n=ii&&!(e||t);if(n)if(Ge)n=yr(Ge)||i&&!r;else if(i&&!r)n=!0;else throw new Error("cannot determine the script source URL.");if(n)return[void 0,ii];{let s="ort-wasm-simd-threaded.jsep.mjs",a=e??hn(s,t),u=r&&a&&!yr(a,t),l=u?await ti(a):a??fn(s,t);return[u?l:void 0,await mn(l)]}}}),si,wr,er,ai,wn,bn,_n,oi,ue,zt=S(()=>{"use strict";ni(),wr=!1,er=!1,ai=!1,wn=()=>{if(typeof SharedArrayBuffer>"u")return!1;try{return typeof MessageChannel<"u"&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11]))}catch{return!1}},bn=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11]))}catch{return!1}},_n=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,19,1,17,0,65,1,253,15,65,2,253,15,65,3,253,15,253,147,2,11]))}catch{return!1}},oi=async e=>{if(wr)return Promise.resolve();if(er)throw new Error("multiple calls to 'initializeWebAssembly()' detected.");if(ai)throw new Error("previous call to 'initializeWebAssembly()' failed.");er=!0;let t=e.initTimeout,r=e.numThreads;if(e.simd!==!1){if(e.simd==="relaxed"){if(!_n())throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.")}else if(!bn())throw new Error("WebAssembly SIMD is not supported in the current environment.")}let i=wn();r>1&&!i&&(typeof self<"u"&&!self.crossOriginIsolated&&console.warn("env.wasm.numThreads is set to "+r+", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."),console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."),e.numThreads=r=1);let n=e.wasmPaths,s=typeof n=="string"?n:void 0,a=n?.mjs,u=a?.href??a,l=n?.wasm,p=l?.href??l,c=e.wasmBinary,[m,g]=await yn(u,s,r>1,!!c||!!p),b=!1,y=[];if(t>0&&y.push(new Promise(E=>{setTimeout(()=>{b=!0,E()},t)})),y.push(new Promise((E,I)=>{let $={numThreads:r};if(c)$.wasmBinary=c,$.locateFile=_=>_;else if(p||s)$.locateFile=_=>p??s+_;else if(u&&u.indexOf("blob:")!==0)$.locateFile=_=>new URL(_,u).href;else if(m){let _=ei();_&&($.locateFile=C=>_+C)}g($).then(_=>{er=!1,wr=!0,si=_,E(),m&&URL.revokeObjectURL(m)},_=>{er=!1,ai=!0,I(_)})})),await Promise.race(y),b)throw new Error(`WebAssembly backend initializing failed due to timeout: ${t}ms`)},ue=()=>{if(wr&&si)return si;throw new Error("WebAssembly is not initialized yet.")}}),et,br,se,ui=S(()=>{"use strict";zt(),et=(e,t)=>{let r=ue(),i=r.lengthBytesUTF8(e)+1,n=r._malloc(i);return r.stringToUTF8(e,n,i),t.push(n),n},br=(e,t,r,i)=>{if(typeof e=="object"&&e!==null){if(r.has(e))throw new Error("Circular reference in options");r.add(e)}Object.entries(e).forEach(([n,s])=>{let a=t?t+n:n;if(typeof s=="object")br(s,a+".",r,i);else if(typeof s=="string"||typeof s=="number")i(a,s.toString());else if(typeof s=="boolean")i(a,s?"1":"0");else throw new Error(`Can't handle extra config type: ${typeof s}`)})},se=e=>{let t=ue(),r=t.stackSave();try{let i=t.PTR_SIZE,n=t.stackAlloc(2*i);t._OrtGetLastError(n,n+i);let s=Number(t.getValue(n,i===4?"i32":"i64")),a=t.getValue(n+i,"*"),u=a?t.UTF8ToString(a):"";throw new Error(`${e} ERROR_CODE: ${s}, ERROR_MESSAGE: ${u}`)}finally{t.stackRestore(r)}}}),vn,ga=S(()=>{"use strict";zt(),ui(),vn=(e,t)=>{let r=ue(),i=0,n=[],s=e||{};try{if(e?.logSeverityLevel===void 0)s.logSeverityLevel=2;else if(typeof e.logSeverityLevel!="number"||!Number.isInteger(e.logSeverityLevel)||e.logSeverityLevel<0||e.logSeverityLevel>4)throw new Error(`log severity level is not valid: ${e.logSeverityLevel}`);if(e?.logVerbosityLevel===void 0)s.logVerbosityLevel=0;else if(typeof e.logVerbosityLevel!="number"||!Number.isInteger(e.logVerbosityLevel))throw new Error(`log verbosity level is not valid: ${e.logVerbosityLevel}`);e?.terminate===void 0&&(s.terminate=!1);let a=0;e?.tag!==void 0&&(a=et(e.tag,n)),i=r._OrtCreateRunOptions(s.logSeverityLevel,s.logVerbosityLevel,!!s.terminate,a),i===0&&se("Can't create run options."),e?.extra!==void 0&&br(e.extra,"",new WeakSet,(u,l)=>{let p=et(u,n),c=et(l,n);r._OrtAddRunConfigEntry(i,p,c)!==0&&se(`Can't set a run config entry: ${u} - ${l}.`)});for(let u of t)r._OrtRunOptionsAddActiveLoraAdapter(i,u)!==0&&se("Can't add an active LoRA adapter.");return[i,n]}catch(a){throw i!==0&&r._OrtReleaseRunOptions(i),n.forEach(u=>r._free(u)),a}}}),$n,xn,Sn,Ot,En,Tn,ya=S(()=>{"use strict";zt(),ui(),$n=e=>{switch(e){case"disabled":return 0;case"basic":return 1;case"extended":return 2;case"layout":return 3;case"all":return 99;default:throw new Error(`unsupported graph optimization level: ${e}`)}},xn=e=>{switch(e){case"sequential":return 0;case"parallel":return 1;default:throw new Error(`unsupported execution mode: ${e}`)}},Sn=e=>{e.extra||(e.extra={}),e.extra.session||(e.extra.session={});let t=e.extra.session;t.use_ort_model_bytes_directly||(t.use_ort_model_bytes_directly="1"),e.executionProviders&&e.executionProviders.some(r=>(typeof r=="string"?r:r.name)==="webgpu")&&(e.enableMemPattern=!1)},Ot=(e,t,r,i)=>{let n=et(t,i),s=et(r,i);ue()._OrtAddSessionConfigEntry(e,n,s)!==0&&se(`Can't set a session config entry: ${t} - ${r}.`)},En=async(e,t,r)=>{let i=t.executionProviders;for(let n of i){let s=typeof n=="string"?n:n.name,a=[],u;switch(s){case"webnn":if(s="WEBNN",Ot(e,"session.disable_quant_qdq","1",r),Ot(e,"session.disable_qdq_constant_folding","1",r),typeof n!="string"){let g=n?.deviceType;g&&Ot(e,"deviceType",g,r)}break;case"webgpu":if(s="JS",typeof n!="string"){let g=n;if(g?.preferredLayout){if(g.preferredLayout!=="NCHW"&&g.preferredLayout!=="NHWC")throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${g.preferredLayout}`);Ot(e,"preferredLayout",g.preferredLayout,r)}}break;case"wasm":case"cpu":continue;default:throw new Error(`not supported execution provider: ${s}`)}let l=a.length,p=0,c=0;if(l>0){p=ue()._malloc(l*ue().PTR_SIZE),r.push(p),c=ue()._malloc(l*ue().PTR_SIZE),r.push(c);for(let g=0;g<l;g++)ue().setValue(p+g*ue().PTR_SIZE,a[g][0],"*"),ue().setValue(c+g*ue().PTR_SIZE,a[g][1],"*")}let m;if(u!==void 0){let g=ue()._malloc(ue().PTR_SIZE);r.push(g),ue().setValue(g,u[0],"*"),m=await ue()._OrtAppendExecutionProviderV2(e,g,1,p,c,l)}else{let g=et(s,r);m=await ue()._OrtAppendExecutionProvider(e,g,p,c,l)}m!==0&&se(`Can't append execution provider: ${s}.`)}},Tn=async e=>{let t=ue(),r=0,i=[],n=e||{};Sn(n);try{let s=$n(n.graphOptimizationLevel??"all"),a=xn(n.executionMode??"sequential"),u=typeof n.logId=="string"?et(n.logId,i):0,l=n.logSeverityLevel??2;if(!Number.isInteger(l)||l<0||l>4)throw new Error(`log severity level is not valid: ${l}`);let p=n.logVerbosityLevel??0;if(!Number.isInteger(p)||p<0||p>4)throw new Error(`log verbosity level is not valid: ${p}`);let c=typeof n.optimizedModelFilePath=="string"?et(n.optimizedModelFilePath,i):0;if(r=t._OrtCreateSessionOptions(s,!!n.enableCpuMemArena,!!n.enableMemPattern,a,!!n.enableProfiling,0,u,l,p,c),r===0&&se("Can't create session options."),n.executionProviders&&await En(r,n,i),n.enableGraphCapture!==void 0){if(typeof n.enableGraphCapture!="boolean")throw new Error(`enableGraphCapture must be a boolean value: ${n.enableGraphCapture}`);Ot(r,"enableGraphCapture",n.enableGraphCapture.toString(),i)}if(n.freeDimensionOverrides)for(let[m,g]of Object.entries(n.freeDimensionOverrides)){if(typeof m!="string")throw new Error(`free dimension override name must be a string: ${m}`);if(typeof g!="number"||!Number.isInteger(g)||g<0)throw new Error(`free dimension override value must be a non-negative integer: ${g}`);let b=et(m,i);t._OrtAddFreeDimensionOverride(r,b,g)!==0&&se(`Can't set a free dimension override: ${m} - ${g}.`)}return n.extra!==void 0&&br(n.extra,"",new WeakSet,(m,g)=>{Ot(r,m,g,i)}),[r,i]}catch(s){throw r!==0&&t._OrtReleaseSessionOptions(r)!==0&&se("Can't release session options."),i.forEach(a=>t._free(a)),s}}}),Mt,Pt,Dt,li,di,pi,ci,Ri,ce=S(()=>{"use strict";Mt=e=>{switch(e){case"int8":return 3;case"uint8":return 2;case"bool":return 9;case"int16":return 5;case"uint16":return 4;case"int32":return 6;case"uint32":return 12;case"float16":return 10;case"float32":return 1;case"float64":return 11;case"string":return 8;case"int64":return 7;case"uint64":return 13;case"int4":return 22;case"uint4":return 21;default:throw new Error(`unsupported data type: ${e}`)}},Pt=e=>{switch(e){case 3:return"int8";case 2:return"uint8";case 9:return"bool";case 5:return"int16";case 4:return"uint16";case 6:return"int32";case 12:return"uint32";case 10:return"float16";case 1:return"float32";case 11:return"float64";case 8:return"string";case 7:return"int64";case 13:return"uint64";case 22:return"int4";case 21:return"uint4";default:throw new Error(`unsupported data type: ${e}`)}},Dt=(e,t)=>{let r=[-1,4,1,1,2,2,4,8,-1,1,2,8,4,8,-1,-1,-1,-1,-1,-1,-1,.5,.5][e],i=typeof t=="number"?t:t.reduce((n,s)=>n*s,1);return r>0?Math.ceil(i*r):void 0},li=e=>{switch(e){case"float16":return typeof Float16Array<"u"?Float16Array:Uint16Array;case"float32":return Float32Array;case"uint8":return Uint8Array;case"int8":return Int8Array;case"uint16":return Uint16Array;case"int16":return Int16Array;case"int32":return Int32Array;case"bool":return Uint8Array;case"float64":return Float64Array;case"uint32":return Uint32Array;case"int64":return BigInt64Array;case"uint64":return BigUint64Array;default:throw new Error(`unsupported type: ${e}`)}},di=e=>{switch(e){case"verbose":return 0;case"info":return 1;case"warning":return 2;case"error":return 3;case"fatal":return 4;default:throw new Error(`unsupported logging level: ${e}`)}},pi=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",ci=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint64"||e==="int8"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",Ri=e=>{switch(e){case"none":return 0;case"cpu":return 1;case"cpu-pinned":return 2;case"texture":return 3;case"gpu-buffer":return 4;case"ml-tensor":return 5;default:throw new Error(`unsupported data location: ${e}`)}}}),_r,hi=S(()=>{"use strict";Xr(),_r=async e=>{if(typeof e=="string"){let t=await fetch(e);if(!t.ok)throw new Error(`failed to load external data file: ${e}`);let r=t.headers.get("Content-Length"),i=r?parseInt(r,10):0;if(i<1073741824)return new Uint8Array(await t.arrayBuffer());{if(!t.body)throw new Error(`failed to load external data file: ${e}, no response body.`);let n=t.body.getReader(),s;try{s=new ArrayBuffer(i)}catch(u){if(u instanceof RangeError){let l=Math.ceil(i/65536);s=new WebAssembly.Memory({initial:l,maximum:l}).buffer}else throw u}let a=0;for(;;){let{done:u,value:l}=await n.read();if(u)break;let p=l.byteLength;new Uint8Array(s,a,p).set(l),a+=p}return new Uint8Array(s,0,i)}}else return e instanceof Blob?new Uint8Array(await e.arrayBuffer()):e instanceof Uint8Array?e:new Uint8Array(e)}}),kn,zi,Mi,or,Pi,Di,Re,Nt=S(()=>{"use strict";ce(),kn=["V","I","W","E","F"],zi=(e,t)=>{console.log(`[${kn[e]},${new Date().toISOString()}]${t}`)},Pi=(e,t)=>{Mi=e,or=t},Di=(e,t)=>{let r=di(e),i=di(Mi);r>=i&&zi(r,typeof t=="function"?t():t)},Re=(...e)=>{or&&Di(...e)}}),Bi,jt,F,Kt,In,Cn,Ui,ye=S(()=>{"use strict";Bi=class{static calcMatMulShape(e,t){return e[1]!==t[0]?void 0:[e[0],t[1]]}},jt=class{static calcShape(e,t,r=!1){let i=e.length,n=t.length;if(i===0)return t;if(n===0)return e;let s=Math.max(e.length,t.length),a=new Array(s);if(r){if(i<2||n<2)return;let u=Bi.calcMatMulShape([e[i-2],e[i-1]],[t[n-2],t[n-1]]);if(u===void 0)return;[a[s-2],a[s-1]]=u}for(let u=r?3:1;u<=s;u++){let l=i-u<0?1:e[i-u],p=n-u<0?1:t[n-u];if(l!==p&&l>1&&p>1)return;let c=Math.max(l,p);if(l&&p)a[s-u]=Math.max(l,p);else{if(c>1)return;a[s-u]=0}}return a}static isValidBroadcast(e,t){let r=e.length,i=t.length;if(r>i)return!1;for(let n=1;n<=r;n++)if(e[r-n]!==1&&e[r-n]!==t[i-n])return!1;return!0}},F=class Xs{static size(t){return Xs.getSizeFromDimensionRange(t,0,t.length)}static convertShape(t,r=4){let i=t.length;if(i===0)return[];let n=new Array(i),s=i-1;for(;s>=0;){if(t[s]%r===0){n[s]=t[s]/r;break}if(r%t[s]!==0)throw new Error("cannot convert shape");n[s]=1,r/=t[s],s--}for(s--;s>=0;s--)n[s]=t[s];return n}static sizeFromDimension(t,r){if(r<0||r>t.length)throw new Error(`invalid dimension of ${r} for sizeFromDimension as Tensor has ${t.length} dimensions.`);return Xs.getSizeFromDimensionRange(t,r,t.length)}static sizeToDimension(t,r){if(r<0||r>t.length)throw new Error(`invalid dimension of ${r} for sizeToDimension as Tensor has ${t.length} dimensions.`);return Xs.getSizeFromDimensionRange(t,0,r)}static getSizeFromDimensionRange(t,r,i){let n=1;for(let s=r;s<i;s++){if(t[s]<0)throw new Error("cannot get valid size from specified dimension range. Most likely the range contains negative values in them.");n*=Number(t[s])}return n}static computeStrides(t){let r=t.length;if(r===0)return[];if(r===1)return[1];let i=new Array(r);i[r-1]=1,i[r-2]=t[r-1];for(let n=r-3;n>=0;--n)i[n]=i[n+1]*t[n+1];return i}static normalizeAxis(t,r){if(t<-r&&t>=r)throw new Error("unsupported axis for this operation.");return t<0?t+r:t}static normalizeAxes(t,r){return t.map(i=>this.normalizeAxis(i,r??t.length))}static sortBasedOnPerm(t,r){return r?r.map(i=>t[i]):t.slice().reverse()}static padShape(t,r){let i=t.length;return t.map((n,s)=>n+r[s]+r[s+i])}static areEqual(t,r){return t.length!==r.length?!1:t.every((i,n)=>i===r[n])}},Kt=class Wr{static adjustPoolAttributes(t,r,i,n,s,a){if(!t&&i.length!==r.length-2)throw new Error("length of specified kernel shapes should be 2 less than length of input dimensions");if(t)for(let u=0;u<r.length-2;u++)u>=i.length?i.push(r[u+2]):i[u]=r[u+2];for(let u=0;u<i.length;u++)if(u<n.length){if(n[u]<0)throw new Error("strides should be greater than or equal to 1")}else n.push(1);for(let u=0;u<i.length;u++)if(u<s.length){if(s[u]<0)throw new Error("dilations should be greater than or equal to 1")}else s.push(1);for(let u=0;u<i.length*2;u++)if(u<a.length){if(a[u]<0)throw new Error("pad should be greater than or equal to 1")}else a.push(0);for(let u=0;u<i.length;u++){if(i[u]<=0)throw new Error("kernel shapes need to be greater than 0");if(a[u]>=i[u]||a[u+i.length]>=i[u])throw new Error("pads should be smaller than kernel")}}static adjustPadsBasedOnAutoPad(t,r,i,n,s,a,u){if(u){if(s.length!==2*(t.length-2))throw new Error("length of pads should be twice the length of data dimensions");if(r.length!==t.length-2)throw new Error("length of strides should be the length of data dimensions");if(n.length!==t.length-2)throw new Error("length of kernel shapes should be the length of data dimensions");for(let l=0;l<t.length-2;l++)Wr.adjustPadAndReturnShape(t[l+(a?1:2)],r[l],i[l],n[l],s,l,l+t.length-2,u)}}static computePoolOutputShape(t,r,i,n,s,a,u,l=0){if(r.length<=0)throw new Error("input shape must be of size greater than 0");let p=[r[0],r[1]];return Wr.computeShapeHelper(t,r,p,i,n,s,a,u,l),p}static computeConvOutputShape(t,r,i,n,s,a,u){if(t.length<=0||r.length<=0)throw new Error("invalid input tensor dims or invalid filter tensor dims");let l=[t[0],r[0]];return Wr.computeShapeHelper(!1,t,l,i,n,s,a,u),l}static computeShapeHelper(t,r,i,n,s,a,u,l,p=0){if(t)for(let c=0;c<r.length-2;c++)i.push(1);else for(let c=0;c<r.length-2;c++)i.push(Wr.adjustPadAndReturnShape(r[c+2],n[c],s[c],a[c],u,c,c+r.length-2,l,p))}static computeOutputSize(t,r,i,n,s){let a=Math.floor(t/r)+1;return s===1&&(a=Math.ceil(t/r)+1,(a-1)*r>=i+n&&(a-=1)),a}static adjustPadAndReturnShape(t,r,i,n,s,a,u,l,p=0){let c=i*(n-1)+1;if(l&&l!=="NOTSET")switch(l){case"VALID":return s[a]=0,s[u]=0,Wr.computeOutputSize(t-c,r,t,0,p);case"SAME_LOWER":case"SAME_UPPER":if(i!==1)throw new Error("Dilation not supported for SAME_UPPER or SAME_LOWER");{let m=(Math.floor((t+r-1)/r)-1)*r+n-t;return s[a]=Math.floor(l==="SAME_LOWER"?(m+1)/2:m/2),s[u]=m-s[a],Wr.computeOutputSize(t+s[a]+s[u]-c,r,t,s[a],p)}default:throw new Error("Unsupported AutoPad type")}else return Wr.computeOutputSize(t+s[a]+s[u]-c,r,t,s[a],p)}},In=class{static getShapeOfGemmResult(e,t,r,i,n){if(e.length!==2||r.length!==2)throw new Error("shape need to be of size 2");let s,a,u;t?(s=e[1],a=e[0]):(s=e[0],a=e[1]);let l=-1;if(i?(u=r[0],l=1):(u=r[1],l=0),r[l]!==a)throw new Error("dimension mismatch");if(s<=0||u<=0||a<=0)throw new Error("invalid shape specified");if(n&&!jt.isValidBroadcast(n,[s,u]))throw new Error("gemm: invalid bias shape for broadcast");return[s,u,a]}},Cn=-34028234663852886e22,Ui=34028234663852886e22}),fi,Fi=S(()=>{"use strict";ce(),fi=(e,t)=>new(li(t))(e)}),Li,qt,It,vr,$r,Rr,zr,mi,Mr,ur,lr,ps=S(()=>{"use strict";ce(),Nt(),Li=new Map([["float32",32],["float16",16],["int32",32],["uint32",32],["int64",64],["uint64",64],["int8",8],["uint8",8],["int4",4],["uint4",4]]),qt=(e,t)=>{if(t==="int32")return e;let r=Li.get(t);if(!r)throw new Error(`WebNN backend does not support data type: ${t}`);let i=r/8;if(e.byteLength%i!==0)throw new Error(`Invalid Uint8Array length - must be a multiple of ${i}.`);let n=e.byteLength/i,s=new(li(t))(e.buffer,e.byteOffset,n);switch(t){case"int64":case"uint64":{let a=new Int32Array(n);for(let u=0;u<n;u++){let l=s[u];if(l>2147483647n||l<-2147483648n)throw new Error("Can not convert int64 data to int32 - value out of range.");a[u]=Number(l)}return new Uint8Array(a.buffer)}case"int8":case"uint8":case"uint32":{if(t==="uint32"&&s.some(u=>u>2147483647))throw new Error("Can not convert uint32 data to int32 - value out of range.");let a=Int32Array.from(s,Number);return new Uint8Array(a.buffer)}default:throw new Error(`Unsupported data conversion from ${t} to 'int32'`)}},It=(e,t)=>{if(t==="int32")return e;if(e.byteLength%4!==0)throw new Error("Invalid Uint8Array length - must be a multiple of 4 (int32).");let r=e.byteLength/4,i=new Int32Array(e.buffer,e.byteOffset,r);switch(t){case"int64":{let n=BigInt64Array.from(i,BigInt);return new Uint8Array(n.buffer)}case"uint64":{if(i.some(s=>s<0))throw new Error("Can not convert int32 data to uin64 - negative value found.");let n=BigUint64Array.from(i,BigInt);return new Uint8Array(n.buffer)}case"int8":{if(i.some(s=>s<-128||s>127))throw new Error("Can not convert int32 data to int8 - value out of range.");let n=Int8Array.from(i,Number);return new Uint8Array(n.buffer)}case"uint8":{if(i.some(n=>n<0||n>255))throw new Error("Can not convert int32 data to uint8 - value out of range.");return Uint8Array.from(i,Number)}case"uint32":{if(i.some(s=>s<0))throw new Error("Can not convert int32 data to uint32 - negative value found.");let n=Uint32Array.from(i,Number);return new Uint8Array(n.buffer)}default:throw new Error(`Unsupported data conversion from 'int32' to ${t}`)}},vr=1,$r=()=>vr++,Rr=new Map([["int8","int32"],["uint8","int32"],["uint32","int32"],["int64","int32"]]),zr=(e,t)=>{let r=Li.get(e);if(!r)throw new Error(`WebNN backend does not support data type: ${e}`);return t.length>0?Math.ceil(t.reduce((i,n)=>i*n)*r/8):0},mi=class{constructor(e){this.isDataConverted=!1;let{sessionId:t,context:r,tensor:i,dataType:n,shape:s,fallbackDataType:a}=e;this.sessionId=t,this.mlContext=r,this.mlTensor=i,this.dataType=n,this.tensorShape=s,this.fallbackDataType=a}get tensor(){return this.mlTensor}get type(){return this.dataType}get fallbackType(){return this.fallbackDataType}get shape(){return this.tensorShape}get byteLength(){return zr(this.dataType,this.tensorShape)}destroy(){Re("verbose",()=>"[WebNN] TensorWrapper.destroy"),this.mlTensor.destroy()}write(e){this.mlContext.writeTensor(this.mlTensor,e)}async read(e){if(this.fallbackDataType){let t=await this.mlContext.readTensor(this.mlTensor),r=It(new Uint8Array(t),this.dataType);if(e){(e instanceof ArrayBuffer?new Uint8Array(e):new Uint8Array(e.buffer,e.byteOffset,e.byteLength)).set(r);return}else return new Uint8Array(r).buffer}else return e?this.mlContext.readTensor(this.mlTensor,e):this.mlContext.readTensor(this.mlTensor)}canReuseTensor(e,t,r){return this.mlContext===e&&this.dataType===t&&this.tensorShape.length===r.length&&this.tensorShape.every((i,n)=>i===r[n])}setIsDataConverted(e){this.isDataConverted=e}},Mr=class{constructor(e,t){this.tensorManager=e,this.wrapper=t}get tensorWrapper(){return this.wrapper}releaseTensor(){this.tensorWrapper&&(this.tensorManager.releaseTensor(this.tensorWrapper),this.wrapper=void 0)}async ensureTensor(e,t,r,i){let n=this.tensorManager.getMLContext(e),s=this.tensorManager.getMLOpSupportLimits(e),a;if(!s?.input.dataTypes.includes(t)){if(a=Rr.get(t),!a||!s?.input.dataTypes.includes(a))throw new Error(`WebNN backend does not support data type: ${t}`);Re("verbose",()=>`[WebNN] TensorIdTracker.ensureTensor: fallback dataType from ${t} to ${a}`)}if(this.wrapper){if(this.wrapper.canReuseTensor(n,t,r))return this.wrapper.tensor;if(i){if(this.wrapper.byteLength!==zr(t,r))throw new Error("Unable to copy data to tensor with different size.");this.activeUpload=new Uint8Array(await this.wrapper.read())}this.tensorManager.releaseTensor(this.wrapper)}let u=typeof MLTensorUsage>"u"?void 0:MLTensorUsage.READ|MLTensorUsage.WRITE;return this.wrapper=await this.tensorManager.getCachedTensor(e,t,r,u,!0,!0,a),i&&this.activeUpload&&(this.wrapper.write(this.activeUpload),this.activeUpload=void 0),this.wrapper.tensor}upload(e){let t=e;if(this.wrapper){if(this.wrapper.fallbackType)if(this.wrapper.fallbackType==="int32")t=qt(e,this.wrapper.type),this.wrapper.setIsDataConverted(!0);else throw new Error(`Unsupported fallback data type: ${this.wrapper.fallbackType}`);if(e.byteLength===this.wrapper.byteLength){this.wrapper.write(t);return}else Re("verbose",()=>"Data size does not match tensor size. Releasing tensor."),this.releaseTensor()}this.activeUpload?this.activeUpload.set(t):this.activeUpload=new Uint8Array(t)}async download(e){if(this.activeUpload){let t=this.wrapper?.isDataConverted?It(this.activeUpload,this.wrapper?.type):this.activeUpload;if(e){e instanceof ArrayBuffer?new Uint8Array(e).set(t):new Uint8Array(e.buffer,e.byteOffset,e.byteLength).set(t);return}else return t.buffer}if(!this.wrapper)throw new Error("Tensor has not been created.");return e?this.wrapper.read(e):this.wrapper.read()}},ur=class{constructor(e){this.backend=e,this.tensorTrackersById=new Map,this.freeTensors=[],this.externalTensors=new Set}getMLContext(e){let t=this.backend.getMLContext(e);if(!t)throw new Error("MLContext not found for session.");return t}getMLOpSupportLimits(e){return this.backend.getMLOpSupportLimits(e)}reserveTensorId(){let e=$r();return this.tensorTrackersById.set(e,new Mr(this)),e}releaseTensorId(e){let t=this.tensorTrackersById.get(e);t&&(this.tensorTrackersById.delete(e),t.tensorWrapper&&this.releaseTensor(t.tensorWrapper))}async ensureTensor(e,t,r,i,n){Re("verbose",()=>`[WebNN] TensorManager.ensureTensor {tensorId: ${t}, dataType: ${r}, shape: ${i}, copyOld: ${n}}`);let s=this.tensorTrackersById.get(t);if(!s)throw new Error("Tensor not found.");return s.ensureTensor(e,r,i,n)}upload(e,t){let r=this.tensorTrackersById.get(e);if(!r)throw new Error("Tensor not found.");r.upload(t)}async download(e,t){Re("verbose",()=>`[WebNN] TensorManager.download {tensorId: ${e}, dstBuffer: ${t?.byteLength}}`);let r=this.tensorTrackersById.get(e);if(!r)throw new Error("Tensor not found.");return r.download(t)}releaseTensorsForSession(e){for(let t of this.freeTensors)t.sessionId===e&&t.destroy();this.freeTensors=this.freeTensors.filter(t=>t.sessionId!==e)}registerTensor(e,t,r,i){let n=this.getMLContext(e),s=$r(),a=new mi({sessionId:e,context:n,tensor:t,dataType:r,shape:i});return this.tensorTrackersById.set(s,new Mr(this,a)),this.externalTensors.add(a),s}async getCachedTensor(e,t,r,i,n,s,a){let u=this.getMLContext(e);for(let[p,c]of this.freeTensors.entries())if(c.canReuseTensor(u,t,r)){Re("verbose",()=>`[WebNN] Reusing tensor {dataType: ${t}, ${a?`fallbackDataType: ${a},`:""} shape: ${r}`);let m=this.freeTensors.splice(p,1)[0];return m.sessionId=e,m}Re("verbose",()=>`[WebNN] MLContext.createTensor {dataType: ${t}, ${a?`fallbackDataType: ${a},`:""} shape: ${r}}`);let l=await u.createTensor({dataType:a??t,shape:r,dimensions:r,usage:i,writable:n,readable:s});return new mi({sessionId:e,context:u,tensor:l,dataType:t,shape:r,fallbackDataType:a})}releaseTensor(e){this.externalTensors.has(e)&&this.externalTensors.delete(e),this.freeTensors.push(e)}},lr=(...e)=>new ur(...e)}),Pr,An,On,cs=S(()=>{"use strict";ce(),zt(),Fi(),ps(),Nt(),Pr=new Map([[1,"float32"],[10,"float16"],[6,"int32"],[12,"uint32"],[7,"int64"],[13,"uint64"],[22,"int4"],[21,"uint4"],[3,"int8"],[2,"uint8"],[9,"uint8"]]),An=(e,t)=>{if(e===t)return!0;if(e===void 0||t===void 0)return!1;let r=Object.keys(e).sort(),i=Object.keys(t).sort();return r.length===i.length&&r.every((n,s)=>n===i[s]&&e[n]===t[n])},On=class{constructor(e){this.tensorManager=lr(this),this.mlContextBySessionId=new Map,this.sessionIdsByMLContext=new Map,this.mlContextCache=[],this.sessionGraphInputs=new Map,this.sessionGraphOutputs=new Map,this.temporaryGraphInputs=[],this.temporaryGraphOutputs=[],this.temporarySessionTensorIds=new Map,this.mlOpSupportLimitsBySessionId=new Map,Pi(e.logLevel,!!e.debug)}get currentSessionId(){if(this.activeSessionId===void 0)throw new Error("No active session");return this.activeSessionId}onRunStart(e){Re("verbose",()=>`[WebNN] onRunStart {sessionId: ${e}}`),this.activeSessionId=e}onRunEnd(e){Re("verbose",()=>`[WebNN] onRunEnd {sessionId: ${e}}`);let t=this.temporarySessionTensorIds.get(e);if(t){for(let r of t)Re("verbose",()=>`[WebNN] releasing temporary tensor {tensorId: ${r}}`),this.tensorManager.releaseTensorId(r);this.temporarySessionTensorIds.delete(e),this.activeSessionId=void 0}}async createMLContext(e){if(e instanceof GPUDevice){let r=this.mlContextCache.findIndex(i=>i.gpuDevice===e);if(r!==-1)return this.mlContextCache[r].mlContext;{let i=await navigator.ml.createContext(e);return this.mlContextCache.push({gpuDevice:e,mlContext:i}),i}}else if(e===void 0){let r=this.mlContextCache.findIndex(i=>i.options===void 0&&i.gpuDevice===void 0);if(r!==-1)return this.mlContextCache[r].mlContext;{let i=await navigator.ml.createContext();return this.mlContextCache.push({mlContext:i}),i}}let t=this.mlContextCache.findIndex(r=>An(r.options,e));if(t!==-1)return this.mlContextCache[t].mlContext;{let r=await navigator.ml.createContext(e);return this.mlContextCache.push({options:e,mlContext:r}),r}}registerMLContext(e,t){this.mlContextBySessionId.set(e,t);let r=this.sessionIdsByMLContext.get(t);r||(r=new Set,this.sessionIdsByMLContext.set(t,r)),r.add(e),this.mlOpSupportLimitsBySessionId.has(e)||this.mlOpSupportLimitsBySessionId.set(e,t.opSupportLimits()),this.temporaryGraphInputs.length>0&&(this.sessionGraphInputs.set(e,this.temporaryGraphInputs),this.temporaryGraphInputs=[]),this.temporaryGraphOutputs.length>0&&(this.sessionGraphOutputs.set(e,this.temporaryGraphOutputs),this.temporaryGraphOutputs=[])}onReleaseSession(e){this.sessionGraphInputs.delete(e),this.sessionGraphOutputs.delete(e);let t=this.mlContextBySessionId.get(e);if(!t)return;this.tensorManager.releaseTensorsForSession(e),this.mlContextBySessionId.delete(e),this.mlOpSupportLimitsBySessionId.delete(e);let r=this.sessionIdsByMLContext.get(t);if(r.delete(e),r.size===0){this.sessionIdsByMLContext.delete(t);let i=this.mlContextCache.findIndex(n=>n.mlContext===t);i!==-1&&this.mlContextCache.splice(i,1)}}getMLContext(e){return this.mlContextBySessionId.get(e)}getMLOpSupportLimits(e){return this.mlOpSupportLimitsBySessionId.get(e)}reserveTensorId(){return this.tensorManager.reserveTensorId()}releaseTensorId(e){Re("verbose",()=>`[WebNN] releaseTensorId {tensorId: ${e}}`),this.tensorManager.releaseTensorId(e)}async ensureTensor(e,t,r,i,n){let s=Pr.get(r);if(!s)throw new Error(`Unsupported ONNX data type: ${r}`);return this.tensorManager.ensureTensor(e??this.currentSessionId,t,s,i,n)}async createTemporaryTensor(e,t,r){Re("verbose",()=>`[WebNN] createTemporaryTensor {onnxDataType: ${t}, shape: ${r}}`);let i=Pr.get(t);if(!i)throw new Error(`Unsupported ONNX data type: ${t}`);let n=this.tensorManager.reserveTensorId();await this.tensorManager.ensureTensor(e,n,i,r,!1);let s=this.temporarySessionTensorIds.get(e);return s?s.push(n):this.temporarySessionTensorIds.set(e,[n]),n}uploadTensor(e,t){if(!ue().shouldTransferToMLTensor)throw new Error("Trying to upload to a MLTensor while shouldTransferToMLTensor is false");Re("verbose",()=>`[WebNN] uploadTensor {tensorId: ${e}, data: ${t.byteLength}}`),this.tensorManager.upload(e,t)}async downloadTensor(e,t){return this.tensorManager.download(e,t)}createMLTensorDownloader(e,t){return async()=>{let r=await this.tensorManager.download(e);return fi(r,t)}}registerMLTensor(e,t,r,i){let n=Pr.get(r);if(!n)throw new Error(`Unsupported ONNX data type: ${r}`);let s=this.tensorManager.registerTensor(e,t,n,i);return Re("verbose",()=>`[WebNN] registerMLTensor {tensor: ${t}, dataType: ${n}, dimensions: ${i}} -> {tensorId: ${s}}`),s}registerGraphInput(e){this.temporaryGraphInputs.push(e)}registerGraphOutput(e){this.temporaryGraphOutputs.push(e)}isGraphInput(e,t){let r=this.sessionGraphInputs.get(e);return r?r.includes(t):!1}isGraphOutput(e,t){let r=this.sessionGraphOutputs.get(e);return r?r.includes(t):!1}isGraphInputOutputTypeSupported(e,t,r=!0){let i=Pr.get(Mt(t)),n=this.mlOpSupportLimitsBySessionId.get(e);return typeof i>"u"?!1:r?!!n?.input.dataTypes.includes(i):!!n?.output.dataTypes.includes(i)}flush(){}}}),Ni=S(()=>{"use strict"}),qi,gi,yi,Rn,Vi,wi,Wi,Gi,zn,hs=S(()=>{"use strict";Nt(),Ni(),qi=new Map([[64,250],[128,200],[256,200],[512,200],[2048,230],[4096,200],[8192,50],[16384,50],[32768,50],[65536,50],[131072,50],[262144,50],[524288,50],[1048576,50],[2097152,30],[4194304,20],[8388608,10],[12582912,10],[16777216,10],[26214400,15],[33554432,22],[44236800,2],[58982400,6],[67108864,6],[134217728,6],[167772160,6]]),gi=[],yi=e=>Math.ceil(Number(e)/16)*16,Rn=e=>{for(let t=0;t<gi.length;t++){let r=gi[t];if(e<=r)return r}return Math.ceil(e/16)*16},Vi=1,wi=()=>Vi++,Wi=async(e,t,r,i)=>{let n=yi(r),s=e.device.createBuffer({size:n,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{let a=e.getCommandEncoder();e.endComputePass(),a.copyBufferToBuffer(t,0,s,0,n),e.flush(),await s.mapAsync(GPUMapMode.READ);let u=s.getMappedRange();if(i){let l=i();return l.set(new Uint8Array(u,0,r)),l}else return new Uint8Array(u.slice(0,r))}finally{s.destroy()}},Gi=class{constructor(e){this.backend=e,this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.buffersPending=[],this.capturedPendingBuffers=new Map;for(let[t]of qi)gi.push(t),this.freeBuffers.set(t,[]),this.freeUniformBuffers.set(t,[]);this.sessionCount=0}upload(e,t){let r=t.buffer,i=t.byteOffset,n=t.byteLength,s=yi(n),a=this.storageCache.get(e);if(!a)throw new Error("gpu data for uploading does not exist");if(Number(a.originalSize)!==n)throw new Error(`inconsistent data size. gpu data size=${a.originalSize}, data size=${n}`);if(s===n&&i%4===0)this.backend.device.queue.writeBuffer(a.gpuData.buffer,0,r,i,n);else{let u=new Uint8Array(s);u.set(t),this.backend.device.queue.writeBuffer(a.gpuData.buffer,0,u,0,s)}Re("verbose",()=>`[WebGPU] GpuDataManager.upload(id=${e})`)}memcpy(e,t){let r=this.storageCache.get(e);if(!r)throw new Error("source gpu data for memcpy does not exist");let i=this.storageCache.get(t);if(!i)throw new Error("destination gpu data for memcpy does not exist");if(r.originalSize!==i.originalSize)throw new Error("inconsistent source and destination gpu data size");let n=yi(r.originalSize),s=this.backend.getCommandEncoder();this.backend.endComputePass(),s.copyBufferToBuffer(r.gpuData.buffer,0,i.gpuData.buffer,0,n)}registerExternalBuffer(e,t,r){let i;if(r){if(i=r[0],e===r[1])return Re("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${i}, buffer is the same, skip.`),i;if(this.backend.capturedCommandList.has(this.backend.currentSessionId))throw new Error(`Registering a different external buffer under graph capture mode is not supported yet.
             Please use the previous external buffer!`)}else i=wi();return this.storageCache.set(i,{gpuData:{id:i,type:0,buffer:e},originalSize:t}),Re("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${i}, registered.`),i}unregisterExternalBuffer(e){e!==void 0&&(this.storageCache.delete(e),Re("verbose",()=>`[WebGPU] GpuDataManager.unregisterExternalBuffer() => id=${e}`))}create(e,t=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST){let r=Rn(e),i,n=(t&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE,s=(t&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM;if(n||s){let u=(n?this.freeBuffers:this.freeUniformBuffers).get(r);u?u.length>0?i=u.pop():i=this.backend.device.createBuffer({size:r,usage:t}):i=this.backend.device.createBuffer({size:r,usage:t})}else i=this.backend.device.createBuffer({size:r,usage:t});let a={id:wi(),type:0,buffer:i};return this.storageCache.set(a.id,{gpuData:a,originalSize:Number(e)}),Re("verbose",()=>`[WebGPU] GpuDataManager.create(size=${e}) => id=${a.id}`),a}get(e){return this.storageCache.get(e)?.gpuData}release(e){let t=typeof e=="bigint"?Number(e):e,r=this.storageCache.get(t);if(!r){if(this.storageCache.size===0)return 0;throw new Error("releasing data does not exist")}return Re("verbose",()=>`[WebGPU] GpuDataManager.release(id=${t}), gpuDataId=${r.gpuData.id}`),this.storageCache.delete(t),this.buffersPending.push(r.gpuData.buffer),r.originalSize}async download(e,t){let r=this.storageCache.get(Number(e));if(!r)throw new Error("data does not exist");await Wi(this.backend,r.gpuData.buffer,r.originalSize,t)}refreshPendingBuffers(){if(this.buffersPending.length!==0)if(this.backend.sessionStatus==="default"){for(let e of this.buffersPending){let t=qi.get(e.size);if((e.usage&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE){let r=this.freeBuffers.get(e.size)||[];t===void 0||r.length>=t?e.destroy():r.push(e)}else if((e.usage&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM){let r=this.freeUniformBuffers.get(e.size)||[];t===void 0||r.length>=t?e.destroy():r.push(e)}else e.destroy()}this.buffersPending=[]}else{let e=this.capturedPendingBuffers.get(this.backend.currentSessionId);e||(e=[],this.capturedPendingBuffers.set(this.backend.currentSessionId,e));for(let t of this.buffersPending)e.push(t);this.buffersPending=[]}}dispose(){this.freeBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.freeUniformBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache.forEach(e=>{e.gpuData.buffer.destroy()}),this.capturedPendingBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.capturedPendingBuffers=new Map}onCreateSession(){this.sessionCount+=1}onReleaseSession(e){let t=this.capturedPendingBuffers.get(e);t&&(t.forEach(r=>{r.destroy()}),this.capturedPendingBuffers.delete(e)),this.sessionCount-=1,this.sessionCount===0&&(Re("warning",()=>"[WebGPU] Clearing webgpu buffer cache"),this.storageCache.forEach(r=>{r.gpuData.buffer.destroy()}),this.storageCache=new Map)}},zn=(...e)=>new Gi(...e)}),fs,De,Qe=S(()=>{"use strict";fs=class{constructor(e){Object.assign(this,e)}get cacheKey(){return this.key||(this.key=Object.getOwnPropertyNames(this).sort().map(e=>`${this[e]}`).join(";")),this.key}},De=e=>new fs(e)}),xr,Dr,tt,at,pe,He,Mn,Br,f,w,k,v,T,U,H,M,B,N=S(()=>{"use strict";ce(),ye(),xr=64,Dr=(e,t)=>{if(t===3)throw new Error("vec3 has same alignment as vec4, use vec4 instead");switch(Number(e)){case 10:return t>1?`vec${t}<f16>`:"f16";case 1:return t>1?`vec${t}<f32>`:"f32";case 6:return t>1?`vec${t}<i32>`:"i32";case 12:return t>1?`vec${t}<u32>`:"u32";case 7:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","i32"];case 13:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","u32"];case 9:if(t!==4)throw new Error("bool must be vec4");return["u32","vec4<bool>"];case 22:return"i32";case 21:return"u32";default:throw new Error(`Unknown data type: ${e}`)}},tt=(e,t=1)=>{let r=Dr(e,t);return typeof r=="string"?r:r[0]},at=(e,t=1)=>{let r=Dr(e,t);return typeof r=="string"?r:r[1]},pe=(...e)=>{let t=[];return e.forEach(r=>{r.length!==0&&t.push({type:12,data:r},{type:12,data:F.computeStrides(r)})}),t},He=e=>e%4===0?4:e%2===0?2:1,Mn=(e="f32",t,r="0")=>!t||t===1?`${e}(${r})`:`vec${t}<${e}>(${r})`,Br=(e,t,r)=>e==="f32"?r:t===1?`f32(${r})`:`vec${t}<f32>(${r})`,f=(e,t)=>t===4?`(${e}.x + ${e}.y + ${e}.z + ${e}.w)`:t===2?`(${e}.x + ${e}.y)`:t===3?`(${e}.x + ${e}.y + ${e}.z)`:e,w=(e,t,r,i)=>e.startsWith("uniforms.")&&r>4?typeof t=="string"?i==="f16"?`${e}[(${t}) / 8][(${t}) % 8 / 4][(${t}) % 8 % 4]`:`${e}[(${t}) / 4][(${t}) % 4]`:i==="f16"?`${e}[${Math.floor(t/8)}][${Math.floor(t%8/4)}][${t%8%4}]`:`${e}[${Math.floor(t/4)}][${t%4}]`:r>1?`${e}[${t}]`:e,k=(e,t,r,i,n)=>{let s=typeof r=="number",a=s?r:r.length,u=[...new Array(a).keys()],l=a<2?"u32":a<=4?`vec${a}<u32>`:`array<u32, ${a}>`,p=Dr(t,n),c=typeof p=="string"?p:p[1],m=typeof p=="string"?p:p[0],g={indices:l,value:c,storage:m,tensor:t},b=J=>typeof J=="string"?J:`${J}u`,y={offsetToIndices:!1,indicesToOffset:!1,broadcastedIndicesToOffset:!1,set:!1,setByIndices:!1,get:!1,getByIndices:!1},E=s?"uniforms.":"",I=`${E}${e}_shape`,$=`${E}${e}_strides`,_="";for(let J=0;J<a-1;J++)_+=`
    let dim${J} = current / ${w($,J,a)};
    let rest${J} = current % ${w($,J,a)};
    indices[${J}] = dim${J};
    current = rest${J};
    `;_+=`indices[${a-1}] = current;`;let C=a<2?"":`
  fn o2i_${e}(offset: u32) -> ${g.indices} {
    var indices: ${g.indices};
    var current = offset;
    ${_}
    return indices;
  }`,A=J=>(y.offsetToIndices=!0,a<2?J:`o2i_${e}(${J})`),O=[];if(a>=2)for(let J=a-1;J>=0;J--)O.push(`${w($,J,a)} * (indices[${J}])`);let z=a<2?"":`
  fn i2o_${e}(indices: ${g.indices}) -> u32 {
    return ${O.join("+")};
  }`,P=J=>(y.indicesToOffset=!0,a<2?J:`i2o_${e}(${J})`),V=(...J)=>a===0?"0u":`${g.indices}(${J.map(b).join(",")})`,Q=(J,ae)=>a<2?`${J}`:`${w(J,ae,a)}`,re=(J,ae,ie)=>a<2?`${J}=${ie};`:`${w(J,ae,a)}=${ie};`,ke={},fe=(J,ae)=>{y.broadcastedIndicesToOffset=!0;let ie=`${ae.name}broadcastedIndicesTo${e}Offset`;if(ie in ke)return`${ie}(${J})`;let le=[];for(let ft=a-1;ft>=0;ft--){let Lr=ae.indicesGet("outputIndices",ft+ae.rank-a);le.push(`${Q($,ft)} * (${Lr} % ${Q(I,ft)})`)}return ke[ie]=`fn ${ie}(outputIndices: ${ae.type.indices}) -> u32 {
             return ${le.length>0?le.join("+"):"0u"};
           }`,`${ie}(${J})`},_e=(J,ae)=>(()=>{if(g.storage===g.value)return`${e}[${J}]=${ae};`;if(g.storage==="vec2<u32>"&&g.value==="i32")return`${e}[${J}]=vec2<u32>(u32(${ae}), select(0u, 0xFFFFFFFFu, ${ae} < 0));`;if(g.storage==="vec2<u32>"&&g.value==="u32")return`${e}[${J}]=vec2<u32>(u32(${ae}), 0u);`;if(g.storage==="u32"&&g.value==="vec4<bool>")return`${e}[${J}]=dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(${ae}));`;throw new Error(`not supported combination of storage type ${g.storage} and value type ${g.value} yet`)})(),ve=J=>(()=>{if(g.storage===g.value)return`${e}[${J}]`;if(g.storage==="vec2<u32>"&&g.value==="i32")return`i32(${e}[${J}].x)`;if(g.storage==="vec2<u32>"&&g.value==="u32")return`u32(${e}[${J}].x)`;if(g.storage==="u32"&&g.value==="vec4<bool>")return`vec4<bool>(bool(${e}[${J}] & 0xFFu), bool(${e}[${J}] & 0xFF00u), bool(${e}[${J}] & 0xFF0000u), bool(${e}[${J}] & 0xFF000000u))`;throw new Error(`not supported combination of storage type ${g.storage} and value type ${g.value} yet`)})(),xe=a<2?"":`
  fn get_${e}ByIndices(indices: ${g.indices}) -> ${c} {
    return ${ve(`i2o_${e}(indices)`)};
  }`,me=a<2?"":(()=>{let J=u.map(ie=>`d${ie}: u32`).join(", "),ae=u.map(ie=>`d${ie}`).join(", ");return`
  fn get_${e}(${J}) -> ${c} {
    return get_${e}ByIndices(${V(ae)});
  }`})(),ee=(...J)=>{if(J.length!==a)throw new Error(`indices length must be ${a}`);let ae=J.map(b).join(",");return a===0?ve("0u"):a===1?ve(ae[0]):(y.get=!0,y.getByIndices=!0,y.indicesToOffset=!0,`get_${e}(${ae})`)},Le=J=>a<2?ve(J):(y.getByIndices=!0,y.indicesToOffset=!0,`get_${e}ByIndices(${J})`),Ae=a<2?"":`
  fn set_${e}ByIndices(indices: ${g.indices}, value: ${c}) {
    ${_e(`i2o_${e}(indices)`,"value")}
  }`,Ee=a<2?"":(()=>{let J=u.map(ie=>`d${ie}: u32`).join(", "),ae=u.map(ie=>`d${ie}`).join(", ");return`
  fn set_${e}(${J}, value: ${c}) {
    set_${e}ByIndices(${V(ae)}, value);
  }`})();return{impl:()=>{let J=[],ae=!1;return y.offsetToIndices&&(J.push(C),ae=!0),y.indicesToOffset&&(J.push(z),ae=!0),y.broadcastedIndicesToOffset&&(Object.values(ke).forEach(ie=>J.push(ie)),ae=!0),y.set&&(J.push(Ee),ae=!0),y.setByIndices&&(J.push(Ae),ae=!0),y.get&&(J.push(me),ae=!0),y.getByIndices&&(J.push(xe),ae=!0),!s&&ae&&J.unshift(`const ${I} = ${g.indices}(${r.join(",")});`,`const ${$} = ${g.indices}(${F.computeStrides(r).join(",")});`),J.join(`
`)},type:g,offsetToIndices:A,indicesToOffset:P,broadcastedIndicesToOffset:fe,indices:V,indicesGet:Q,indicesSet:re,set:(...J)=>{if(J.length!==a+1)throw new Error(`indices length must be ${a}`);let ae=J[a];if(typeof ae!="string")throw new Error("value must be string");let ie=J.slice(0,a).map(b).join(",");return a===0?_e("0u",ae):a===1?_e(ie[0],ae):(y.set=!0,y.setByIndices=!0,y.indicesToOffset=!0,`set_${e}(${ie}, ${ae})`)},setByOffset:_e,setByIndices:(J,ae)=>a<2?_e(J,ae):(y.setByIndices=!0,y.indicesToOffset=!0,`set_${e}ByIndices(${J}, ${ae});`),get:ee,getByOffset:ve,getByIndices:Le,usage:i,name:e,strides:$,shape:I,rank:a}},v=(e,t,r,i=1)=>k(e,t,r,"input",i),T=(e,t,r,i=1)=>k(e,t,r,"output",i),U=(e,t,r)=>k(e,t,r,"atomicOutput",1),H=(e,t,r,i=1)=>k(e,t,r,"internal",i),M=class{constructor(e,t){this.normalizedDispatchGroup=e,this.limits=t,this.internalVariables=[],this.variables=[],this.uniforms=[],this.variableIndex=0}guardAgainstOutOfBoundsWorkgroupSizes(e){return`if (global_idx >= ${typeof e=="number"?`${e}u`:e}) { return; }`}mainStart(e=xr){let t=typeof e=="number"?e:e[0],r=typeof e=="number"?1:e[1],i=typeof e=="number"?1:e[2];if(t>this.limits.maxComputeWorkgroupSizeX||r>this.limits.maxComputeWorkgroupSizeY||i>this.limits.maxComputeWorkgroupSizeZ)throw new Error(`workgroup size [${t}, ${r}, ${i}] exceeds the maximum workgroup size [${this.limits.maxComputeWorkgroupSizeX}, ${this.limits.maxComputeWorkgroupSizeY}, ${this.limits.maxComputeWorkgroupSizeZ}].`);if(t*r*i>this.limits.maxComputeInvocationsPerWorkgroup)throw new Error(`workgroup size [${t}, ${r}, ${i}] exceeds the maximum workgroup invocations ${this.limits.maxComputeInvocationsPerWorkgroup}.`);let n=this.normalizedDispatchGroup[1]===1&&this.normalizedDispatchGroup[2]===1,s=n?`@builtin(global_invocation_id) global_id : vec3<u32>,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(local_invocation_id) local_id : vec3<u32>`:`@builtin(global_invocation_id) global_id : vec3<u32>,
                                             @builtin(local_invocation_id) local_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(num_workgroups) num_workgroups : vec3<u32>`,a=n?`let global_idx = global_id.x;
         let workgroup_index = workgroup_id.x;`:`let workgroup_index = workgroup_id.z * num_workgroups[0] * num_workgroups[1] +
             workgroup_id.y * num_workgroups[0] + workgroup_id.x;
         let global_idx = workgroup_index * ${t*r*i}u + local_idx;`;return`@compute @workgroup_size(${t}, ${r}, ${i})
  fn main(${s}) {
    ${a}
  `}appendVariableUniforms(e){e.rank!==0&&(e.shape.startsWith("uniforms.")&&this.uniforms.push({name:e.shape.replace("uniforms.",""),type:"u32",length:e.rank}),e.strides.startsWith("uniforms.")&&this.uniforms.push({name:e.strides.replace("uniforms.",""),type:"u32",length:e.rank}))}declareVariable(e,t){if(e.usage==="internal")throw new Error("cannot use internal variable with declareVariable(). use registerInternalVariables() instead.");this.variables.push(e),this.appendVariableUniforms(e);let r=e.usage==="input"?"read":"read_write",i=e.usage==="atomicOutput"?"atomic<i32>":e.type.storage;return`@group(0) @binding(${t}) var<storage, ${r}> ${e.name}: array<${i}>;`}declareVariables(...e){return e.map(t=>this.declareVariable(t,this.variableIndex++)).join(`
`)}registerInternalVariable(e){if(e.usage!=="internal")throw new Error("cannot use input or output variable with registerInternalVariable(). use declareVariables() instead.");this.internalVariables.push(e),this.appendVariableUniforms(e)}registerInternalVariables(...e){return e.forEach(t=>this.registerInternalVariable(t)),this}registerUniform(e,t,r=1){return this.uniforms.push({name:e,type:t,length:r}),this}registerUniforms(e){return this.uniforms=this.uniforms.concat(e),this}uniformDeclaration(){if(this.uniforms.length===0)return"";let e=[];for(let{name:t,type:r,length:i}of this.uniforms)if(i&&i>4)r==="f16"?e.push(`@align(16) ${t}:array<mat2x4<${r}>, ${Math.ceil(i/8)}>`):e.push(`${t}:array<vec4<${r}>, ${Math.ceil(i/4)}>`);else{let n=i==null||i===1?r:`vec${i}<${r}>`;e.push(`${t}:${n}`)}return`
      struct Uniforms { ${e.join(", ")} };
      @group(0) @binding(${this.variableIndex}) var<uniform> uniforms: Uniforms;`}get additionalImplementations(){return this.uniformDeclaration()+this.variables.map(e=>e.impl()).join(`
`)+this.internalVariables.map(e=>e.impl()).join(`
`)}get variablesInfo(){if(this.uniforms.length===0)return;let e=t=>[12,10,1,6][["u32","f16","f32","i32"].indexOf(t)];return this.uniforms.map(t=>[e(t.type),t.length??1])}},B=(e,t)=>new M(e,t)}),j,Y,K,te,he,Ne,ze,we,be,Se=S(()=>{"use strict";ce(),ye(),Qe(),N(),j=(e,t)=>{if(!e||e.length!==1)throw new Error("Transpose requires 1 input.");if(t.length!==0&&t.length!==e[0].dims.length)throw new Error(`perm size ${t.length} does not match input rank ${e[0].dims.length}`)},Y=(e,t)=>t.length!==0?t:[...new Array(e).keys()].reverse(),K=(e,t)=>F.sortBasedOnPerm(e,Y(e.length,t)),te=(e,t,r,i)=>{let n=`fn perm(i: ${i.type.indices}) -> ${r.type.indices} {
    var a: ${r.type.indices};`;for(let s=0;s<t;++s)n+=`a[${e[s]}]=i[${s}];`;return n+="return a;}"},he=(e,t)=>{let r=[],i=[];for(let n=0;n<e.length;++n)e[n]!==1&&r.push(e[n]),e[t[n]]!==1&&i.push(t[n]);return{newShape:r,newPerm:i}},Ne=(e,t)=>{let r=0;for(let i=0;i<e.length;++i)if(t[e[i]]!==1){if(e[i]<r)return!1;r=e[i]}return!0},ze=(e,t)=>{let r=e.dataType,i=e.dims.length,n=Y(i,t),s=K(e.dims,n),a=e.dims,u=s,l=i<2||Ne(n,e.dims),p;if(l)return p=y=>{let E=v("input",r,a,4),I=T("output",r,u,4);return`
  ${y.registerUniform("output_size","u32").declareVariables(E,I)}
  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    output[global_idx] = input[global_idx];
  }`},{name:"TransposeCopy",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let y=F.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(y/64/4)},programUniforms:[{type:12,data:Math.ceil(y/4)}]}},getShaderSource:p};let{newShape:c,newPerm:m}=he(e.dims,n),g=F.areEqual(m,[2,3,1]),b=F.areEqual(m,[3,1,2]);if(c.length===2||g||b){a=g?[c[0],c[1]*c[2]]:b?[c[0]*c[1],c[2]]:c,u=[a[1],a[0]];let y=16;return p=E=>{let I=v("a",r,a.length),$=T("output",r,u.length);return`
  ${E.registerUniform("output_size","u32").declareVariables(I,$)}
  var<workgroup> tile : array<array<${$.type.value}, ${y+1}>, ${y}>;
  ${E.mainStart([y,y,1])}
    let stride = (uniforms.output_shape[1] - 1) / ${y} + 1;
    let workgroup_id_x = workgroup_index % stride;
    let workgroup_id_y = workgroup_index / stride;
    let input_col = workgroup_id_y * ${y}u + local_id.x;
    let input_row = workgroup_id_x * ${y}u + local_id.y;
    if (input_row < uniforms.a_shape[0] && input_col < uniforms.a_shape[1]) {
      tile[local_id.y][local_id.x] = ${I.getByIndices(`${I.type.indices}(input_row, input_col)`)};
    }
    workgroupBarrier();

    let output_col = workgroup_id_x * ${y}u + local_id.x;
    let output_row = workgroup_id_y * ${y}u + local_id.y;
    if (output_row < uniforms.output_shape[0] && output_col < uniforms.output_shape[1]) {
      ${$.setByIndices(`${$.type.indices}(output_row, output_col)`,"tile[local_id.x][local_id.y]")}
    }
  }`},{name:"TransposeShared",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let E=F.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(u[1]/y),y:Math.ceil(u[0]/y)},programUniforms:[{type:12,data:E},...pe(a,u)]}},getShaderSource:p}}return p=y=>{let E=v("a",r,a.length),I=T("output",r,u.length);return`
  ${y.registerUniform("output_size","u32").declareVariables(E,I)}

  ${te(n,i,E,I)}

  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${I.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${I.setByOffset("global_idx",E.getByIndices("aIndices"))}
  }`},{name:"Transpose",shaderCache:{hint:`${t}`,inputDependencies:["rank"]},getRunData:()=>{let y=F.size(s);return{outputs:[{dims:s,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:[{type:12,data:y},...pe(a,u)]}},getShaderSource:p}},we=(e,t)=>{j(e.inputs,t.perm),e.compute(ze(e.inputs[0],t.perm))},be=e=>De({perm:e.perm})}),Be,rt,ut,lt,Sr,ms,Pn,Dn,Hi,Bn,qe,vt,Un,Ce,Vt,gs,tr,bi,dt,Ct,ji,Ki=S(()=>{"use strict";ce(),ye(),N(),wa(),Se(),Be={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate * candidate",logSumExp:"bestValue + exp(candidate)",l1:"bestValue + abs(candidate)",l2:"bestValue + candidate * candidate",logSum:"bestValue + candidate"},rt={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate",logSumExp:"bestValue + candidate",l1:"bestValue + candidate",l2:"bestValue + candidate",logSum:"bestValue + candidate"},ut={max:"_A[offset]",min:"_A[offset]",mean:"0",sum:"0",prod:"1",sumSquare:"0",logSumExp:"0",l1:"0",l2:"0",logSum:"0"},lt={max:"bestValue",min:"bestValue",sum:"bestValue",prod:"bestValue",sumSquare:"bestValue",logSumExp:"log(bestValue)",l1:"bestValue",l2:"sqrt(bestValue)",logSum:"log(bestValue)"},Sr=(e,t)=>{let r=[];for(let i=t-e;i<t;++i)r.push(i);return r},ms=(e,t)=>{let r=[],i=e.length;for(let s=0;s<i;s++)t.indexOf(s)===-1&&r.push(e[s]);let n=t.map(s=>e[s]);return[r,n]},Pn=(e,t)=>{let r=e.length+t.length,i=[],n=0;for(let s=0;s<r;s++)t.indexOf(s)===-1?i.push(e[n++]):i.push(1);return i},Dn=(e,t)=>{for(let r=0;r<e.length;++r)if(e[e.length-r-1]!==t-1-r)return!1;return!0},Hi=(e,t)=>{let r=[];if(!Dn(e,t)){for(let i=0;i<t;++i)e.indexOf(i)===-1&&r.push(i);e.forEach(i=>r.push(i))}return r},Bn=(e,t,r,i,n,s,a)=>{let u=r[0].dims,l=F.size(s),p=F.size(a),c=v("_A",r[0].dataType,u),m=T("output",n,s),g=64;l===1&&(g=256);let b=`
          var<workgroup> aBestValues : array<f32, ${g}>;
       `,y=E=>`
        ${E.registerUniform("reduceSize","u32").declareVariables(c,m)}
        ${b}
        fn DIV_CEIL(a : u32, b : u32) -> u32 {
          return ((a - 1u) / b + 1u);
         }
         ${E.mainStart(g)}

          let outputIndex = global_idx / ${g};
          let offset = outputIndex * uniforms.reduceSize;

          var bestValue = f32(${ut[i]});
          let Length = uniforms.reduceSize;
          for (var k = local_idx; k < Length; k = k + ${g}) {
           let candidate = f32(${c.getByOffset("offset + k")});
           bestValue = ${Be[i]};
          }
          aBestValues[local_idx] = bestValue;
          workgroupBarrier();

         var reduceSize = min(Length, ${g}u);
         for (var currentSize = reduceSize / 2u; reduceSize > 1u;
             currentSize = reduceSize / 2u) {
           let interval = DIV_CEIL(reduceSize, 2u);
           if (local_idx < currentSize) {
            let candidate = aBestValues[local_idx + interval];
            bestValue = ${rt[i]};
            aBestValues[local_idx] = bestValue;
           }
           reduceSize = interval;
           workgroupBarrier();
         }

         if (local_idx == 0u) {
          ${m.setByOffset("outputIndex",`${i==="mean"?`${m.type.storage}(bestValue / f32(uniforms.reduceSize))`:`${m.type.storage}(${lt[i]})`}`)};
         }
        }`;return{name:e,shaderCache:{hint:`${t};${g}`,inputDependencies:["type"]},getShaderSource:y,getRunData:()=>({outputs:[{dims:s,dataType:n}],dispatchGroup:{x:l},programUniforms:[{type:12,data:p}]})}},qe=(e,t,r,i)=>{let n=e.inputs.length===1?r:Qt(e.inputs,r),s=n.axes;s.length===0&&!n.noopWithEmptyAxes&&(s=e.inputs[0].dims.map((b,y)=>y));let a=F.normalizeAxes(s,e.inputs[0].dims.length),u=a,l=e.inputs[0],p=Hi(u,e.inputs[0].dims.length);p.length>0&&(l=e.compute(ze(e.inputs[0],p),{inputs:[0],outputs:[-1]})[0],u=Sr(u.length,l.dims.length));let[c,m]=ms(l.dims,u),g=c;n.keepDims&&(g=Pn(c,a)),e.compute(Bn(t,n.cacheKey,[l],i,e.inputs[0].dataType,g,m),{inputs:[l]})},vt=(e,t)=>{qe(e,"ReduceMeanShared",t,"mean")},Un=(e,t)=>{qe(e,"ReduceL1Shared",t,"l1")},Ce=(e,t)=>{qe(e,"ReduceL2Shared",t,"l2")},Vt=(e,t)=>{qe(e,"ReduceLogSumExpShared",t,"logSumExp")},gs=(e,t)=>{qe(e,"ReduceMaxShared",t,"max")},tr=(e,t)=>{qe(e,"ReduceMinShared",t,"min")},bi=(e,t)=>{qe(e,"ReduceProdShared",t,"prod")},dt=(e,t)=>{qe(e,"ReduceSumShared",t,"sum")},Ct=(e,t)=>{qe(e,"ReduceSumSquareShared",t,"sumSquare")},ji=(e,t)=>{qe(e,"ReduceLogSumShared",t,"logSum")}}),Bt,ys,Wt,Qt,Tt,pt,Xe,Zt,ws,bs,au,ou,uu,lu,du,rr,pu,cu,hu,fu,mu,gu,yu,wu,bu,_u,wa=S(()=>{"use strict";ce(),ye(),Qe(),N(),Ki(),Bt=e=>{if(!e||e.length===0||e.length>2)throw new Error("Reduce op requires 1 or 2 inputs.");if(e.length===2&&e[1].dims.length!==1)throw new Error("Invalid axes input dims.")},ys=e=>["","",`var value = ${e.getByIndices("input_indices")};`,""],Wt=(e,t,r,i,n,s,a=!1,u=!1)=>{let l=[],p=r[0].dims,c=p.length,m=F.normalizeAxes(n,c),g=!u&&m.length===0;p.forEach((E,I)=>{g||m.indexOf(I)>=0?a&&l.push(1):l.push(E)});let b=l.length,y=F.size(l);return{name:e,shaderCache:t,getShaderSource:E=>{let I=[],$=v("_A",r[0].dataType,c),_=T("output",s,b),C=i($,_,m),A=C[2];for(let O=0,z=0;O<c;O++)g||m.indexOf(O)>=0?(a&&z++,A=`for(var j${O}: u32 = 0; j${O} < ${p[O]}; j${O}++) {
                  ${C[2].includes("last_index")?`let last_index = j${O};`:""}
                  ${$.indicesSet("input_indices",O,`j${O}`)}
                  ${A}
                }`):(I.push(`${$.indicesSet("input_indices",O,_.indicesGet("output_indices",z))};`),z++);return`

        ${E.registerUniform("output_size","u32").declareVariables($,_)}

        ${E.mainStart()}
          ${E.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          var input_indices: ${$.type.indices};
          let output_indices = ${_.offsetToIndices("global_idx")};

          ${I.join(`
`)}
          ${C[0]}       // init ops for reduce max/min
          ${C[1]}
          ${A}
          ${C[3]}
          ${C.length===4?_.setByOffset("global_idx","value"):C.slice(4).join(`
`)}
        }`},getRunData:()=>({outputs:[{dims:l,dataType:s}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:[{type:12,data:y},...pe(p,l)]})}},Qt=(e,t)=>{let r=[];return e[1].dims[0]>0&&e[1].getBigInt64Array().forEach(i=>r.push(Number(i))),De({axes:r,keepDims:t.keepDims,noopWithEmptyAxes:t.noopWithEmptyAxes})},Tt=(e,t,r,i)=>{let n=e.inputs,s=n.length===1?r:Qt(n,r);e.compute(Wt(t,{hint:s.cacheKey,inputDependencies:["rank"]},[n[0]],s.noopWithEmptyAxes&&s.axes.length===0?ys:i,s.axes,n[0].dataType,s.keepDims,s.noopWithEmptyAxes),{inputs:[0]})},pt=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceLogSum",t,(r,i)=>[`var value = ${i.type.storage}(0);`,"",`value += ${r.getByIndices("input_indices")};`,"value = log(value);"])},Xe=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceL1",t,(r,i)=>[`var value = ${i.type.storage}(0);`,"",`value += abs(${r.getByIndices("input_indices")});`,""])},Zt=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceL2",t,(r,i)=>[`var t = ${i.type.value}(0); var value = ${i.type.value}(0);`,"",`t = ${r.getByIndices("input_indices")}; value += (t * t);`,"value = sqrt(value);"])},ws=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceLogSumExp",t,(r,i)=>[`var value = ${i.type.storage}(0);`,"",`value += exp(${r.getByIndices("input_indices")});`,"value = log(value);"])},bs=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceMax",t,(r,i,n)=>{let s=[];for(let a=0;a<r.rank;a++)(n.indexOf(a)>=0||n.length===0)&&s.push(r.indicesSet("input_indices",a,0));return[`${s.join(`
`)}`,`var value = ${r.getByIndices("input_indices")};`,`value = max(value, ${r.getByIndices("input_indices")});`,""]})},au=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceMean",t,(r,i,n)=>{let s=1;for(let a=0;a<r.rank;a++)(n.indexOf(a)>=0||n.length===0)&&(s*=e.inputs[0].dims[a]);return["var sum = f32(0);","",`sum += f32(${r.getByIndices("input_indices")});`,`let value = ${i.type.value}(sum / ${s});`]})},ou=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceMin",t,(r,i,n)=>{let s=[];for(let a=0;a<r.rank;a++)(n.indexOf(a)>=0||n.length===0)&&s.push(`input_indices[${a}] = 0;`);return[`${s.join(`
`)}`,`var value = ${r.getByIndices("input_indices")};`,`value = min(value, ${r.getByIndices("input_indices")});`,""]})},uu=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceProd",t,(r,i)=>[`var value = ${i.type.storage}(1);`,"",`value *= ${r.getByIndices("input_indices")};`,""])},lu=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceSum",t,(r,i)=>[`var value = ${i.type.storage}(0);`,"",`value += ${r.getByIndices("input_indices")};`,""])},du=(e,t)=>{Bt(e.inputs),Tt(e,"ReduceSumSquare",t,(r,i)=>[`var t = ${i.type.value}(0); var value = ${i.type.value}(0);`,"",`t = ${r.getByIndices("input_indices")}; value += t * t;`,""])},rr=(e,t,r)=>{if(t.length===0)return r;let i=1,n=1;for(let s=0;s<t.length;s++)t.indexOf(s)===-1?i*=e[s]:n*=e[s];return n<32&&i>1024},pu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?au(e,t):vt(e,t)},cu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Xe(e,t):Un(e,t)},hu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Zt(e,t):Ce(e,t)},fu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?ws(e,t):Vt(e,t)},mu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?bs(e,t):gs(e,t)},gu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?ou(e,t):tr(e,t)},yu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?uu(e,t):bi(e,t)},wu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?lu(e,t):dt(e,t)},bu=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?du(e,t):Ct(e,t)},_u=(e,t)=>{rr(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?pt(e,t):ji(e,t)}}),ba,vu,$u,_a,cm=S(()=>{"use strict";ce(),Qe(),wa(),ba=e=>{if(!e||e.length===0||e.length>2)throw new Error("ArgMinMaxOp op requires 1 or 2 inputs.");if(e[0].dataType!==1)throw new Error("Invalid input type.")},vu=(e,t)=>{ba(e.inputs);let r=(i,n,s)=>{let a=[];for(let u=0;u<i.rank;u++)(s.indexOf(u)>=0||s.length===0)&&a.push(`input_indices[${u}] = 0;`);return[`${a.join(`
`)}`,`var value = ${i.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${i.getByIndices("input_indices")} ${t.selectLastIndex>0?"<=":"<"} value) {
         value = ${i.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",n.setByOffset("global_idx","best_index")]};e.compute(Wt("ArgMin",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],r,[t.axis],7,t.keepDims),{inputs:[0]})},$u=(e,t)=>{ba(e.inputs);let r=(i,n,s)=>{let a=[];for(let u=0;u<i.rank;u++)(s.indexOf(u)>=0||s.length===0)&&a.push(`input_indices[${u}] = 0;`);return[`${a.join(`
`)}`,`var value = ${i.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${i.getByIndices("input_indices")} ${t.selectLastIndex>0?">=":">"} value) {
         value = ${i.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",n.setByOffset("global_idx","best_index")]};e.compute(Wt("argMax",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],r,[t.axis],7,t.keepDims),{inputs:[0]})},_a=e=>De(e)}),xu,_s,Su,Eu,Tu,Fn,ku,Iu,va=S(()=>{"use strict";ce(),ye(),Ni(),N(),xu=(e,t)=>{let r=e[0],i=e[1],n=e[2],s=e[3],a=e[4],u=e[5];if(a&&u)throw new Error("Attention cannot have both past and attention_bias");if(r.dims.length!==3)throw new Error('Input "input" must have 3 dimensions');let l=r.dims[0],p=r.dims[1],c=r.dims[2];if(n.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimensions');if(i.dims.length!==2)throw new Error('Input "weights" is expected to have 2 dimensions');if(i.dims[0]!==c)throw new Error("Input 1 dimension 0 should have same length as dimension 2 of input 0");if(n.dims[0]!==i.dims[1])throw new Error('Input "bias" dimension 0 should have same length as dimension 1 of input "weights"');let m=n.dims[0]/3,g=m,b=g;if(t.qkvHiddenSizes.length>0){if(t.qkvHiddenSizes.length!==3)throw new Error("qkv_hidden_sizes attribute should have 3 elements");for(let C of t.qkvHiddenSizes)if(C%t.numHeads!==0)throw new Error("qkv_hidden_sizes should be divisible by num_heads");m=t.qkvHiddenSizes[0],g=t.qkvHiddenSizes[1],b=t.qkvHiddenSizes[2]}let y=p;if(m!==g)throw new Error("qkv_hidden_sizes first element should be same as the second");if(n.dims[0]!==m+g+b)throw new Error('Input "bias" dimension 0 should have same length as sum of Q/K/V hidden sizes');let E=0;if(a){if(g!==b)throw new Error('Input "past" expect k_hidden_size == v_hidden_size');if(a.dims.length!==5)throw new Error('Input "past" must have 5 dimensions');if(a.dims[0]!==2)throw new Error('Input "past" first dimension must be 2');if(a.dims[1]!==l)throw new Error('Input "past" second dimension must be batch_size');if(a.dims[2]!==t.numHeads)throw new Error('Input "past" third dimension must be num_heads');if(a.dims[4]!==g/t.numHeads)throw new Error('Input "past" fifth dimension must be k_hidden_size / num_heads');t.pastPresentShareBuffer||(E=a.dims[3])}let I=y+E,$=-1,_=0;if(s)throw new Error("Mask not supported");if(a)throw new Error("past is not supported");if(u){if(u.dims.length!==4)throw new Error('Input "attention_bias" must have 4 dimensions');if(u.dims[0]!==l||u.dims[1]!==t.numHeads||u.dims[2]!==p||u.dims[3]!==I)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:l,sequenceLength:p,pastSequenceLength:E,kvSequenceLength:y,totalSequenceLength:I,maxSequenceLength:$,inputHiddenSize:c,hiddenSize:m,vHiddenSize:b,headSize:Math.floor(m/t.numHeads),vHeadSize:Math.floor(b/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:_,scale:t.scale,broadcastResPosBias:!1,passPastInKv:!1,qkvFormat:1}},_s=(e,t,r)=>t&&e?`
      let total_sequence_length_input = u32(${t.getByOffset("0")});
      let present_sequence_length = max(total_sequence_length_input, uniforms.past_sequence_length);
      let is_subsequent_prompt: bool = sequence_length > 1 && sequence_length != total_sequence_length_input;
      let is_first_prompt: bool = is_subsequent_prompt == false && sequence_length == total_sequence_length_input;
      total_sequence_length = u32(${e?.getByOffset("batchIdx")}) + 1;
      var past_sequence_length: u32 = 0;
      if (is_first_prompt == false) {
        past_sequence_length = total_sequence_length - sequence_length;
      }
       `:`
    ${r?"let past_sequence_length = uniforms.past_sequence_length":""};
    let present_sequence_length = total_sequence_length;
    `,Su=(e,t,r,i,n,s,a,u)=>{let l=He(a?1:s),p=64,c=s/l;c<p&&(p=32);let m=Math.ceil(s/l/p),g=[{type:12,data:t},{type:12,data:r},{type:12,data:i},{type:12,data:n},{type:12,data:c},{type:12,data:m}],b=tt(e.dataType,l),y=at(1,l),E=["type"];a&&E.push("type"),u&&E.push("type");let I=$=>{let _=T("x",e.dataType,e.dims,l),C=[_],A=a?v("seq_lens",a.dataType,a.dims):void 0;A&&C.push(A);let O=u?v("total_sequence_length_input",u.dataType,u.dims):void 0;O&&C.push(O);let z=at(e.dataType),P=[{name:"batch_size",type:"u32"},{name:"num_heads",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"sequence_length",type:"u32"},{name:"total_sequence_length",type:"u32"},{name:"elements_per_thread",type:"u32"}];return`
  var<workgroup> thread_max: array<f32, ${p}>;
  var<workgroup> thread_sum: array<f32, ${p}>;
  ${$.registerUniforms(P).declareVariables(...C)}
  ${$.mainStart([p,1,1])}
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let sequence_length = uniforms.sequence_length;
    var total_sequence_length = uniforms.total_sequence_length;
    ${_s(A,O,!1)}
    let local_offset = local_idx * uniforms.elements_per_thread;
    let offset = (global_idx / ${p}) * uniforms.total_sequence_length + local_offset;
    let seq_causal_length = ${a?"u32(past_sequence_length + workgroup_id.y + 1)":"total_sequence_length"};
    var thread_max_vector = ${y}(-3.4028234663852886e+38f);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      thread_max_vector = max(${y}(x[offset + i]), thread_max_vector);
    }
    thread_max[local_idx] = ${(()=>{switch(l){case 1:return"thread_max_vector";case 2:return"max(thread_max_vector.x, thread_max_vector.y)";case 4:return"max(max(thread_max_vector.x, thread_max_vector.y), max(thread_max_vector.z, thread_max_vector.w))";default:throw new Error(`Unsupported components: ${l}`)}})()};
    workgroupBarrier();

    var max_value =  f32(-3.4028234663852886e+38f);
    for (var i = 0u; i < ${p}; i++) {
      max_value = max(thread_max[i], max_value);
    }

    var sum_vector = ${y}(0);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      sum_vector += exp(${y}(x[offset + i]) - max_value);
    }
    thread_sum[local_idx] = ${(()=>{switch(l){case 1:return"sum_vector";case 2:return"sum_vector.x + sum_vector.y";case 4:return"sum_vector.x + sum_vector.y + sum_vector.z + sum_vector.w";default:throw new Error(`Unsupported components: ${l}`)}})()};
    workgroupBarrier();

    var sum: f32 = 0;
    for (var i = 0u; i < ${p}; i++) {
      sum += thread_sum[i];
    }

    if (sum == 0) {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        x[offset + i] = ${_.type.value}(${z}(1.0) / ${z}(seq_causal_length));
      }
    } else {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        var f32input = ${y}(x[offset + i]);
        x[offset + i] = ${_.type.value}(exp(f32input - max_value) / sum);
      }
    }
      ${a?`
        for (var total_seq_id: u32 = seq_causal_length; total_seq_id + local_offset < uniforms.total_sequence_length; total_seq_id++) {
          x[offset + total_seq_id] = ${_.type.value}(${z}(0));
        }`:""};
  }`};return{name:"AttentionProbsSoftmax",shaderCache:{hint:`${p};${b};${l}`,inputDependencies:E},getShaderSource:I,getRunData:()=>({outputs:[],dispatchGroup:{x:1,y:n,z:t*r},programUniforms:g})}},Eu=(e,t,r,i,n,s,a,u,l)=>{let p=a+s.kvSequenceLength,c=[s.batchSize,s.numHeads,s.sequenceLength,p],m=e>1&&i,g=s.kvNumHeads?s.kvNumHeads:s.numHeads,b=m?[s.batchSize,g,p,s.headSize]:void 0,y=s.nReps?s.nReps:1,E=s.scale===0?1/Math.sqrt(s.headSize):s.scale,I=He(s.headSize),$=s.headSize/I,_=12,C={x:Math.ceil(p/_),y:Math.ceil(s.sequenceLength/_),z:s.batchSize*s.numHeads},A=[{type:12,data:s.sequenceLength},{type:12,data:$},{type:12,data:p},{type:12,data:s.numHeads},{type:12,data:s.headSize},{type:1,data:E},{type:12,data:a},{type:12,data:s.kvSequenceLength},{type:12,data:y}],O=m&&i&&F.size(i.dims)>0,z=["type","type"];O&&z.push("type"),n&&z.push("type"),u&&z.push("type"),l&&z.push("type");let P=[{dims:c,dataType:t.dataType,gpuDataType:0}];m&&P.push({dims:b,dataType:t.dataType,gpuDataType:0});let V=Q=>{let re=v("q",t.dataType,t.dims,I),ke=v("key",r.dataType,r.dims,I),fe=[re,ke];if(O){let Ae=v("past_key",i.dataType,i.dims,I);fe.push(Ae)}n&&fe.push(v("attention_bias",n.dataType,n.dims));let _e=u?v("seq_lens",u.dataType,u.dims):void 0;_e&&fe.push(_e);let ve=l?v("total_sequence_length_input",l.dataType,l.dims):void 0;ve&&fe.push(ve);let xe=T("output",t.dataType,c),me=[xe];m&&me.push(T("present_key",t.dataType,b,I));let ee=at(1,I),Le=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"alpha",type:"f32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${_}u;

  var<workgroup> tileQ: array<${re.type.storage}, ${_*_}>;
  var<workgroup> tileK: array<${re.type.storage}, ${_*_}>;
  ${Q.registerUniforms(Le).declareVariables(...fe,...me)}
  ${Q.mainStart([_,_,1])}
    // x holds the N and y holds the M
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let kvHeadIdx = ${y===1?"headIdx":"headIdx / uniforms.n_reps"};
    let kv_num_heads = ${y===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let m = workgroup_id.y * TILE_SIZE;
    let n = workgroup_id.x * TILE_SIZE;
    let sequence_length = uniforms.M;
    var total_sequence_length = uniforms.N;
    ${_s(_e,ve,!0)}
    let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx;
    let qOffset = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
    ${O&&m?"let pastKeyOffset = absKvHeadIdx * uniforms.past_sequence_length * uniforms.K;":""};
    let kOffset = absKvHeadIdx * uniforms.kv_sequence_length * uniforms.K;
    ${m?"let presentKeyOffset = absKvHeadIdx * uniforms.N * uniforms.K;":""}
    var value = ${ee}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (global_id.y < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = q[qOffset + local_id.y * uniforms.K + w + local_id.x];
      }
      if (n + local_id.y < uniforms.N && w + local_id.x < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
      ${O&&m?`
              if (n + local_id.y < past_sequence_length) {
                tileK[idx] = past_key[pastKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
              } else if (n + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
                tileK[idx] = key[kOffset + (n + local_id.y - past_sequence_length) * uniforms.K + w + local_id.x];
              }`:`
          if (n + local_id.y < uniforms.kv_sequence_length) {
            tileK[idx] = key[kOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
          }`}
      ${m?`if (n + local_id.y < present_sequence_length) {
        present_key[presentKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x] = tileK[idx];
      }`:""}
      }
      workgroupBarrier();

      for (var k: u32 = 0u; k < TILE_SIZE && w+k < uniforms.K; k++) {
          value += ${ee}(tileQ[TILE_SIZE * local_id.y + k] * tileK[TILE_SIZE * local_id.x + k]);
      }

      workgroupBarrier();
    }

    if (global_id.y < uniforms.M && global_id.x < total_sequence_length) {
      let headOffset = workgroup_id.z * uniforms.M * uniforms.N;
      let outputIdx = headOffset + global_id.y * uniforms.N + global_id.x;
      var sum: f32 = ${(()=>{switch(I){case 1:return"value";case 2:return"value.x + value.y";case 4:return"value.x + value.y + value.z + value.w";default:throw new Error(`Unsupported components: ${I}`)}})()};
        output[outputIdx] = ${xe.type.value} (sum * uniforms.alpha) + ${n?"attention_bias[outputIdx]":"0.0"};
    }
  }`};return{name:"AttentionProbs",shaderCache:{hint:`${I};${n!==void 0};${i!==void 0};${e}`,inputDependencies:z},getRunData:()=>({outputs:P,dispatchGroup:C,programUniforms:A}),getShaderSource:V}},Tu=(e,t,r,i,n,s,a=void 0,u=void 0)=>{let l=s+n.kvSequenceLength,p=n.nReps?n.nReps:1,c=n.vHiddenSize*p,m=e>1&&i,g=n.kvNumHeads?n.kvNumHeads:n.numHeads,b=m?[n.batchSize,g,l,n.headSize]:void 0,y=[n.batchSize,n.sequenceLength,c],E=12,I={x:Math.ceil(n.vHeadSize/E),y:Math.ceil(n.sequenceLength/E),z:n.batchSize*n.numHeads},$=[{type:12,data:n.sequenceLength},{type:12,data:l},{type:12,data:n.vHeadSize},{type:12,data:n.numHeads},{type:12,data:n.headSize},{type:12,data:c},{type:12,data:s},{type:12,data:n.kvSequenceLength},{type:12,data:p}],_=m&&i&&F.size(i.dims)>0,C=["type","type"];_&&C.push("type"),a&&C.push("type"),u&&C.push("type");let A=[{dims:y,dataType:t.dataType,gpuDataType:0}];m&&A.push({dims:b,dataType:t.dataType,gpuDataType:0});let O=z=>{let P=v("probs",t.dataType,t.dims),V=v("v",r.dataType,r.dims),Q=[P,V];_&&Q.push(v("past_value",i.dataType,i.dims));let re=a?v("seq_lens",a.dataType,a.dims):void 0;a&&Q.push(re);let ke=u?v("total_sequence_length_input",u.dataType,u.dims):void 0;u&&Q.push(ke);let fe=[T("output",t.dataType,y)];m&&fe.push(T("present_value",t.dataType,b));let _e=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"v_hidden_size",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${E}u;
  var<workgroup> tileQ: array<${P.type.value}, ${E*E}>;
  var<workgroup> tileV: array<${P.type.value}, ${E*E}>;
  ${z.registerUniforms(_e).declareVariables(...Q,...fe)}
  ${z.mainStart([E,E,1])}
   let headIdx = workgroup_id.z % uniforms.num_heads;
   let batchIdx = workgroup_id.z / uniforms.num_heads;
   let kvHeadIdx = ${p===1?"headIdx":"headIdx / uniforms.n_reps"};
   let kv_num_heads = ${p===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
   let m = global_id.y;
   let n = global_id.x;
   let sequence_length = uniforms.M;
   var total_sequence_length = uniforms.K;
   ${_s(re,ke,!0)}
   let offsetA = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
   let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx; // kvHeadIdx is relative to the batch
   ${_&&m?"let pastValueOffset = absKvHeadIdx * uniforms.N * uniforms.past_sequence_length + n;":""};
   let vOffset = absKvHeadIdx * uniforms.N * uniforms.kv_sequence_length + n;
   ${m?"let presentValueOffset = absKvHeadIdx * uniforms.N * uniforms.K + n;":""}
   var value = ${P.type.storage}(0);
   for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = probs[offsetA + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
        ${_&&m?`
        if (w + local_id.y < past_sequence_length) {
          tileV[idx] = past_value[pastValueOffset + (w + local_id.y) * uniforms.N];
        } else if (w + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
          tileV[idx] = v[vOffset + (w + local_id.y - past_sequence_length) * uniforms.N];
        }
      `:`
            if (w + local_id.y < uniforms.kv_sequence_length) {
              tileV[idx] = v[vOffset + (w + local_id.y) * uniforms.N];
            }`}
        ${m?`
            if (w + local_id.y < present_sequence_length) {
          present_value[presentValueOffset + (w + local_id.y) * uniforms.N] = tileV[idx];
        }`:""}
      }
     workgroupBarrier();
     for (var k: u32 = 0u; k < TILE_SIZE && w+k < total_sequence_length; k++) {
       value += tileQ[TILE_SIZE * local_id.y + k] * tileV[TILE_SIZE * k + local_id.x];
     }
     workgroupBarrier();
   }

   // we need to transpose output from BNSH_v to BSND_v
   if (m < uniforms.M && n < uniforms.N) {
     let outputIdx = batchIdx * uniforms.M * uniforms.v_hidden_size + m * uniforms.v_hidden_size
       + headIdx * uniforms.N + n;
     output[outputIdx] = value;
   }
  }`};return{name:"AttentionScore",shaderCache:{hint:`${i!==void 0};${e}`,inputDependencies:C},getRunData:()=>({outputs:A,dispatchGroup:I,programUniforms:$}),getShaderSource:O}},Fn=(e,t,r,i,n,s,a,u,l,p,c=void 0,m=void 0)=>{let g=Math.min(e.outputCount,1+(a?1:0)+(u?1:0)),b=g>1?a:void 0,y=g>1?u:void 0,E=g>1?p.pastSequenceLength:0,I=E+p.kvSequenceLength,$=l&&F.size(l.dims)>0?l:void 0,_=[t,r];b&&F.size(b.dims)>0&&_.push(b),$&&_.push($),c&&_.push(c),m&&_.push(m);let C=e.compute(Eu(g,t,r,b,$,p,E,c,m),{inputs:_,outputs:g>1?[-1,1]:[-1]})[0];e.compute(Su(C,p.batchSize,p.numHeads,E,p.sequenceLength,I,c,m),{inputs:c&&m?[C,c,m]:[C],outputs:[]});let A=[C,i];y&&F.size(y.dims)>0&&A.push(y),c&&A.push(c),m&&A.push(m),e.compute(Tu(g,C,i,y,p,E,c,m),{inputs:A,outputs:g>1?[0,2]:[0]})},ku=(e,t)=>{let r=[t.batchSize,t.numHeads,t.sequenceLength,t.headSize],i=t.sequenceLength,n=t.inputHiddenSize,s=t.headSize,a=12,u={x:Math.ceil(t.headSize/a),y:Math.ceil(t.sequenceLength/a),z:t.batchSize*t.numHeads},l=[e.inputs[0],e.inputs[1],e.inputs[2]],p=[{type:12,data:i},{type:12,data:n},{type:12,data:s},{type:12,data:t.numHeads},{type:12,data:t.headSize},{type:12,data:t.hiddenSize},{type:12,data:t.hiddenSize+t.hiddenSize+t.vHiddenSize}],c=m=>{let g=T("output_q",l[0].dataType,r),b=T("output_k",l[0].dataType,r),y=T("output_v",l[0].dataType,r),E=v("input",l[0].dataType,l[0].dims),I=v("weight",l[1].dataType,l[1].dims),$=v("bias",l[2].dataType,l[2].dims),_=E.type.storage,C=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"hidden_size",type:"u32"},{name:"ldb",type:"u32"}];return`
  const TILE_SIZE = ${a}u;
  var<workgroup> tileInput: array<${_}, ${a*a}>;
  var<workgroup> tileWeightQ: array<${_}, ${a*a}>;
  var<workgroup> tileWeightK: array<${_}, ${a*a}>;
  var<workgroup> tileWeightV: array<${_}, ${a*a}>;
  ${m.registerUniforms(C).declareVariables(E,I,$,g,b,y)}
  ${m.mainStart([a,a,1])}
    let batchIndex = workgroup_id.z / uniforms.num_heads;
    let headNumber = workgroup_id.z % uniforms.num_heads;
    let m = global_id.y;
    let n = global_id.x;

    let inputOffset = batchIndex * (uniforms.M * uniforms.K) + m * uniforms.K;
    let biasOffsetQ = headNumber * uniforms.head_size;
    let biasOffsetK = uniforms.hidden_size + biasOffsetQ;
    let biasOffsetV = uniforms.hidden_size + biasOffsetK;

    var valueQ = ${_}(0);
    var valueK = ${_}(0);
    var valueV = ${_}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileInput[TILE_SIZE * local_id.y + local_id.x] = input[inputOffset + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        let offset = n + (w + local_id.y) * uniforms.ldb;
        tileWeightQ[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetQ + offset];
        tileWeightK[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetK + offset];
        tileWeightV[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetV + offset];
      }
      workgroupBarrier();
      for (var k: u32 = 0u; k<TILE_SIZE && w+k < uniforms.K; k++) {
        let inputTileOffset = TILE_SIZE * local_id.y + k;
        let weightTileOffset = TILE_SIZE * k + local_id.x;
        valueQ += tileInput[inputTileOffset] * tileWeightQ[weightTileOffset];
        valueK += tileInput[inputTileOffset] * tileWeightK[weightTileOffset];
        valueV += tileInput[inputTileOffset] * tileWeightV[weightTileOffset];
      }

      workgroupBarrier();
    }

    let headOffset = (m * uniforms.N + n) % uniforms.head_size;
    valueQ += bias[headOffset + biasOffsetQ];
    valueK += bias[headOffset + biasOffsetK];
    valueV += bias[headOffset + biasOffsetV];

    let offset = workgroup_id.z * uniforms.M * uniforms.N;
    if (m < uniforms.M && n < uniforms.N) {
      let outputIdx = offset + m * uniforms.N + n;
      output_q[outputIdx] = valueQ;
      output_k[outputIdx] = valueK;
      output_v[outputIdx] = valueV;
    }
  }`};return e.compute({name:"AttentionPrepare",shaderCache:{inputDependencies:["type","type","type"]},getRunData:()=>({outputs:[{dims:r,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:r,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:r,dataType:e.inputs[0].dataType,gpuDataType:0}],dispatchGroup:u,programUniforms:p}),getShaderSource:c},{inputs:l,outputs:[-1,-1,-1]})},Iu=(e,t)=>{let r=xu(e.inputs,t),[i,n,s]=ku(e,r);return Fn(e,i,n,s,e.inputs[4],void 0,void 0,void 0,e.inputs[5],r)}}),Cu,Au,Ou,Ru,hm=S(()=>{"use strict";st(),ce(),ye(),Qe(),N(),Cu=(e,t)=>{if(!e||e.length!==5)throw new Error("BatchNormalization requires 5 inputs");let r=(i,n,s)=>{let a=n.length;if(a!==i.length)throw new Error(`${s}: num dimensions != ${a}`);n.forEach((u,l)=>{if(u!==i[l])throw new Error(`${s}: dim[${l}] do not match`)})};if(e[0].dims.length>1){let i=t.format==="NHWC"?t.spatial?e[0].dims.slice(-1):e[0].dims.slice(-1).concat(e[0].dims.slice(1,e[0].dims.length-1)):e[0].dims.slice(1,t.spatial?2:void 0);r(e[1].dims,i,"Invalid input scale"),r(e[2].dims,i,"Invalid input B"),r(e[3].dims,i,"Invalid input mean"),r(e[4].dims,i,"Invalid input var")}else r(e[1].dims,[1],"Invalid input scale"),r(e[2].dims,[1],"Invalid input B"),r(e[3].dims,[1],"Invalid input mean"),r(e[4].dims,[1],"Invalid input var")},Au=(e,t)=>{let{epsilon:r,spatial:i,format:n}=t,s=e[0].dims,a=i?He(s[s.length-1]):1,u=n==="NHWC"&&s.length>1?a:1,l=F.size(s)/a,p=i,c=p?s.length:s,m=v("x",e[0].dataType,e[0].dims,a),g=v("scale",e[1].dataType,e[1].dims,u),b=v("bias",e[2].dataType,e[2].dims,u),y=v("inputMean",e[3].dataType,e[3].dims,u),E=v("inputVar",e[4].dataType,e[4].dims,u),I=T("y",e[0].dataType,c,a),$=()=>{let C="";if(i)C=`let cOffset = ${s.length===1?"0u":n==="NHWC"?`outputIndices[${s.length-1}] / ${a}`:"outputIndices[1]"};`;else if(n==="NCHW")C=`
            ${I.indicesSet("outputIndices","0","0")}
            let cOffset = ${I.indicesToOffset("outputIndices")};`;else{C=`var cIndices = ${g.type.indices}(0);
                       cIndices[0] = outputIndices[${s.length-1}];`;for(let A=1;A<g.rank;A++)C+=`cIndices[${A}] = outputIndices[${A}];`;C+=`let cOffset = ${g.indicesToOffset("cIndices")};`}return C},_=C=>`
  const epsilon = ${r};
  ${C.registerUniform("outputSize","u32").declareVariables(m,g,b,y,E,I)}
  ${C.mainStart()}
  ${C.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
    var outputIndices = ${I.offsetToIndices(`global_idx * ${a}`)};
    ${$()}
    let scale = ${g.getByOffset("cOffset")};
    let bias = ${b.getByOffset("cOffset")};
    let inputMean = ${y.getByOffset("cOffset")};
    let inputVar = ${E.getByOffset("cOffset")};
    let x = ${m.getByOffset("global_idx")};
    let value = (x - inputMean) * inverseSqrt(inputVar + epsilon) * scale + bias;
    ${I.setByOffset("global_idx","value")}
  }`;return{name:"BatchNormalization",shaderCache:{hint:`${t.epsilon}_${t.format}_${i}_${a}`,inputDependencies:p?["rank","type","type","type","type"]:void 0},getShaderSource:_,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:p?[{type:12,data:l},...pe(s)]:[{type:12,data:l}]})}},Ou=e=>De(e),Ru=(e,t)=>{let{inputs:r,outputCount:i}=e,n=Ou({...t,outputCount:i});if(ne.webgpu.validateInputContent&&Cu(r,n),t.trainingMode)throw new Error("BatchNormalization trainingMode is not supported yet.");e.compute(Au(r,n))}}),zu,Mu,Pu,fm=S(()=>{"use strict";ye(),N(),zu=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![320,640,1280].includes(e[0].dims[2]))throw new Error("number of channels should be 320, 640 or 1280");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},Mu=e=>{let t=e[0].dims,r=e[0].dims[2],i=F.size(t)/4,n=e[0].dataType,s=v("input",n,t,4),a=v("bias",n,[r],4),u=v("residual",n,t,4),l=T("output",n,t,4);return{name:"BiasAdd",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(i/64)}}),getShaderSource:p=>`
  const channels = ${r}u / 4;
  ${p.declareVariables(s,a,u,l)}

  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes(i)}
    let value = ${s.getByOffset("global_idx")}
      + ${a.getByOffset("global_idx % channels")} + ${u.getByOffset("global_idx")};
    ${l.setByOffset("global_idx","value")}
  }`}},Pu=e=>{zu(e.inputs),e.compute(Mu(e.inputs))}}),Du,Ue,Bu,Uu,Fu,Lu,Nu,qu,Vu,Wu,Gu,Hu,ju,Ku,Qu,Zu,Ln,Xu,vs,Yu,Ju,el,tl,rl,il,nl,sl,al,ol,ul,ll,dl,pl,cl,hl,fl,$a,ml,xa,Sa,gl,yl,wl,bl,_l,vl,Ea=S(()=>{"use strict";ce(),ye(),Qe(),N(),Du=(e,t,r,i,n,s,a)=>{let u=Math.ceil(t/4),l="";typeof n=="string"?l=`${n}(a)`:l=n("a");let p=v("inputData",r,[u],4),c=T("outputData",i,[u],4),m=[{name:"vec_size",type:"u32"}];return a&&m.push(...a),`
      ${e.registerUniforms(m).declareVariables(p,c)}

  ${s??""}

  ${e.mainStart()}
    ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}

    let a = ${p.getByOffset("global_idx")};
    ${c.setByOffset("global_idx",l)}
  }`},Ue=(e,t,r,i,n,s=e.dataType,a,u)=>{let l=[{type:12,data:Math.ceil(F.size(e.dims)/4)}];return a&&l.push(...a),{name:t,shaderCache:{hint:n,inputDependencies:["type"]},getShaderSource:p=>Du(p,F.size(e.dims),e.dataType,s,r,i,u),getRunData:p=>({outputs:[{dims:e.dims,dataType:s}],dispatchGroup:{x:Math.ceil(F.size(p[0].dims)/64/4)},programUniforms:l})}},Bu=e=>{e.compute(Ue(e.inputs[0],"Abs","abs"))},Uu=e=>{e.compute(Ue(e.inputs[0],"Acos","acos"))},Fu=e=>{e.compute(Ue(e.inputs[0],"Acosh","acosh"))},Lu=e=>{e.compute(Ue(e.inputs[0],"Asin","asin"))},Nu=e=>{e.compute(Ue(e.inputs[0],"Asinh","asinh"))},qu=e=>{e.compute(Ue(e.inputs[0],"Atan","atan"))},Vu=e=>{e.compute(Ue(e.inputs[0],"Atanh","atanh"))},Wu=e=>De(e),Gu=(e,t)=>{let r;switch(t.to){case 10:r="vec4<f16>";break;case 1:r="vec4<f32>";break;case 12:r="vec4<u32>";break;case 6:r="vec4<i32>";break;case 9:r="vec4<bool>";break;default:throw new RangeError(`not supported type (specified in attribute 'to' from 'Cast' operator): ${t.to}`)}e.compute(Ue(e.inputs[0],"Cast",r,void 0,t.cacheKey,t.to))},Hu=e=>{let t,r,i=e.length>=2&&e[1].data!==0,n=e.length>=3&&e[2].data!==0;switch(e[0].dataType){case 1:t=i?e[1].getFloat32Array()[0]:-34028234663852886e22,r=n?e[2].getFloat32Array()[0]:34028234663852886e22;break;case 10:t=i?e[1].getUint16Array()[0]:64511,r=n?e[2].getUint16Array()[0]:31743;break;default:throw new Error("Unsupport data type")}return De({min:t,max:r})},ju=(e,t)=>{let r=t||Hu(e.inputs),i=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"Clip",n=>`clamp(${n}, vec4<${i}>(uniforms.min), vec4<${i}>(uniforms.max))`,void 0,r.cacheKey,void 0,[{type:e.inputs[0].dataType,data:r.min},{type:e.inputs[0].dataType,data:r.max}],[{name:"min",type:i},{name:"max",type:i}]),{inputs:[0]})},Ku=e=>{e.compute(Ue(e.inputs[0],"Ceil","ceil"))},Qu=e=>{e.compute(Ue(e.inputs[0],"Cos","cos"))},Zu=e=>{e.compute(Ue(e.inputs[0],"Cosh","cosh"))},Ln=e=>De(e),Xu=(e,t)=>{let r=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"Elu",i=>`elu_vf32(${i})`,`
  const elu_alpha_ = ${r}(${t.alpha});

  fn elu_f32(a: ${r}) -> ${r} {
  return select((exp(a) - 1.0) * elu_alpha_, a, a >= 0.0);
  }

  fn elu_vf32(v: vec4<${r}>) -> vec4<${r}> {
  return vec4(elu_f32(v.x), elu_f32(v.y), elu_f32(v.z), elu_f32(v.w));
  }`,t.cacheKey))},vs=(e="f32")=>`
const r0: ${e} = 0.3275911;
const r1: ${e} = 0.254829592;
const r2: ${e} = -0.284496736;
const r3: ${e} = 1.421413741;
const r4: ${e} = -1.453152027;
const r5: ${e} = 1.061405429;

fn erf_vf32(v: vec4<${e}>) -> vec4<${e}> {
  let absv = abs(v);
  let x = 1.0 / (1.0 + r0 * absv);
  return sign(v) * (1.0 - ((((r5 * x + r4) * x + r3) * x + r2) * x + r1) * x * exp(-absv * absv));
}`,Yu=e=>{let t=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"Erf",r=>`erf_vf32(${r})`,vs(t)))},Ju=e=>{e.compute(Ue(e.inputs[0],"Exp","exp"))},el=e=>{e.compute(Ue(e.inputs[0],"Floor","floor"))},tl=e=>{let t=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"Gelu",r=>`0.5 * ${r} * (1.0 + erf_vf32(${r} * 0.7071067811865475))`,vs(t)))},rl=(e,t)=>{let r=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"LeakyRelu",i=>`select(leaky_relu_alpha_ * ${i}, ${i}, ${i} >= vec4<${r}>(0.0))`,`const leaky_relu_alpha_ = ${r}(${t.alpha});`,t.cacheKey))},il=e=>{e.compute(Ue(e.inputs[0],"Not",t=>`!${t}`))},nl=e=>{e.compute(Ue(e.inputs[0],"Neg",t=>`-${t}`))},sl=e=>{e.compute(Ue(e.inputs[0],"Reciprocal",t=>`1.0/${t}`))},al=e=>{let t=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"Relu",r=>`select(vec4<${t}>(0.0), ${r}, ${r} > vec4<${t}>(0.0))`))},ol=e=>{e.compute(Ue(e.inputs[0],"Sigmoid",t=>`(1.0 / (1.0 + exp(-${t})))`))},ul=e=>De(e),ll=(e,t)=>{let r=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"HardSigmoid",i=>`max(vec4<${r}>(0.0), min(vec4<${r}>(1.0), ${t.alpha} * ${i} + vec4<${r}>(${t.beta})))`,void 0,t.cacheKey))},dl=e=>{let t=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"HardSwish",r=>`${r} * max(vec4<${t}>(0.0), min(vec4<${t}>(1.0), vec4<${t}>(${t}(1.0 / 6.0)) * ${r} + vec4<${t}>(0.5)))`))},pl=e=>{e.compute(Ue(e.inputs[0],"Sin","sin"))},cl=e=>{e.compute(Ue(e.inputs[0],"Sinh","sinh"))},hl=e=>{e.compute(Ue(e.inputs[0],"Sqrt","sqrt"))},fl=e=>{e.compute(Ue(e.inputs[0],"Tan","tan"))},$a=e=>`sign(${e}) * (1 - exp(-2 * abs(${e}))) / (1 + exp(-2 * abs(${e})))`,ml=e=>{e.compute(Ue(e.inputs[0],"Tanh",$a))},xa=(e="f32")=>`
const fast_gelu_a: ${e} = 0.5;
const fast_gelu_b: ${e} = 0.7978845608028654;
const fast_gelu_c: ${e} = 0.035677408136300125;

fn tanh_v(v: vec4<${e}>) -> vec4<${e}> {
  return ${$a("v")};
}
`,Sa=e=>`(fast_gelu_a + fast_gelu_a * tanh_v(${e} * (fast_gelu_c * ${e} * ${e} + fast_gelu_b))) * ${e}`,gl=e=>{let t=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"FastGelu",Sa,xa(t),void 0,e.inputs[0].dataType))},yl=(e,t)=>{let r=at(e.inputs[0].dataType);return e.compute(Ue(e.inputs[0],"ThresholdedRelu",i=>`select(vec4<${r}>(0.0), ${i}, ${i} > thresholded_relu_alpha_)`,`const thresholded_relu_alpha_ = vec4<${r}>(${t.alpha});`,t.cacheKey)),0},wl=e=>{e.compute(Ue(e.inputs[0],"Log","log"))},bl=(e,t)=>`
const alpha = vec4<${e}>(${t});
const one = ${e}(1.0);
const zero = ${e}(0.0);

fn quick_gelu_impl(x: vec4<${e}>) -> vec4<${e}> {
  let v = x *alpha;
  var x1 : vec4<${e}>;
  for (var i = 0; i < 4; i = i + 1) {
    if (v[i] >= zero) {
      x1[i] = one / (one + exp(-v[i]));
    } else {
      x1[i] = one - one / (one + exp(v[i]));
    }
  }
  return x * x1;
}
`,_l=e=>`quick_gelu_impl(${e})`,vl=(e,t)=>{let r=at(e.inputs[0].dataType);e.compute(Ue(e.inputs[0],"QuickGelu",_l,bl(r,t.alpha),t.cacheKey,e.inputs[0].dataType))}}),$l,xl,Sl,mm=S(()=>{"use strict";ye(),N(),Ea(),$l=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![2560,5120,10240].includes(e[0].dims[2]))throw new Error("hidden state should be 2560, 5120 or 10240");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},xl=e=>{let t=e[0].dims.slice();t[2]=t[2]/2;let r=v("input",e[0].dataType,e[0].dims,4),i=v("bias",e[0].dataType,[e[0].dims[2]],4),n=T("output",e[0].dataType,t,4),s=F.size(t)/4,a=tt(e[0].dataType);return{name:"BiasSplitGelu",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(s/64)}}),getShaderSource:u=>`
  const M_SQRT2 = sqrt(2.0);
  const halfChannels = ${e[0].dims[2]/4/2}u;

  ${u.declareVariables(r,i,n)}

  ${vs(a)}

  ${u.mainStart()}
    ${u.guardAgainstOutOfBoundsWorkgroupSizes(s)}
    let biasIdx = global_idx % halfChannels;
    let batchIndex = global_idx / halfChannels;
    let inputOffset = biasIdx + batchIndex * halfChannels * 2;
    let valueLeft = input[inputOffset] + bias[biasIdx];
    let valueRight = input[inputOffset + halfChannels] + bias[biasIdx + halfChannels];
    let geluRight = valueRight * 0.5 * (erf_vf32(valueRight / M_SQRT2) + 1);

    ${n.setByOffset("global_idx","valueLeft * geluRight")}
  }`}},Sl=e=>{$l(e.inputs),e.compute(xl(e.inputs))}}),El,Tl,ir,kl,Il,Cl,Al,Ol,Rl,zl,Ml,Pl,Dl,gm=S(()=>{"use strict";ce(),ye(),N(),El=(e,t,r,i,n,s,a,u,l,p,c,m)=>{let g,b;typeof u=="string"?g=b=(_,C)=>`${u}((${_}),(${C}))`:typeof u=="function"?g=b=u:(g=u.scalar,b=u.vector);let y=T("outputData",c,i.length,4),E=v("aData",l,t.length,4),I=v("bData",p,r.length,4),$;if(n)if(s){let _=F.size(t)===1,C=F.size(r)===1,A=t.length>0&&t[t.length-1]%4===0,O=r.length>0&&r[r.length-1]%4===0;_||C?$=y.setByOffset("global_idx",b(_?`${E.type.value}(${E.getByOffset("0")}.x)`:E.getByOffset("global_idx"),C?`${I.type.value}(${I.getByOffset("0")}.x)`:I.getByOffset("global_idx"))):$=`
            let outputIndices = ${y.offsetToIndices("global_idx * 4u")};
            let offsetA = ${E.broadcastedIndicesToOffset("outputIndices",y)};
            let offsetB = ${I.broadcastedIndicesToOffset("outputIndices",y)};
            ${y.setByOffset("global_idx",b(a||A?E.getByOffset("offsetA / 4u"):`${E.type.value}(${E.getByOffset("offsetA / 4u")}[offsetA % 4u])`,a||O?I.getByOffset("offsetB / 4u"):`${I.type.value}(${I.getByOffset("offsetB / 4u")}[offsetB % 4u])`))}
          `}else $=y.setByOffset("global_idx",b(E.getByOffset("global_idx"),I.getByOffset("global_idx")));else{if(!s)throw new Error("no necessary to use scalar implementation for element-wise binary op implementation.");let _=(C,A,O="")=>{let z=`aData[indexA${A}][componentA${A}]`,P=`bData[indexB${A}][componentB${A}]`;return`
            let outputIndices${A} = ${y.offsetToIndices(`global_idx * 4u + ${A}u`)};
            let offsetA${A} = ${E.broadcastedIndicesToOffset(`outputIndices${A}`,y)};
            let offsetB${A} = ${I.broadcastedIndicesToOffset(`outputIndices${A}`,y)};
            let indexA${A} = offsetA${A} / 4u;
            let indexB${A} = offsetB${A} / 4u;
            let componentA${A} = offsetA${A} % 4u;
            let componentB${A} = offsetB${A} % 4u;
            ${C}[${A}] = ${O}(${g(z,P)});
          `};c===9?$=`
            var data = vec4<u32>(0);
            ${_("data",0,"u32")}
            ${_("data",1,"u32")}
            ${_("data",2,"u32")}
            ${_("data",3,"u32")}
            outputData[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:$=`
            ${_("outputData[global_idx]",0)}
            ${_("outputData[global_idx]",1)}
            ${_("outputData[global_idx]",2)}
            ${_("outputData[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(E,I,y)}

        ${m??""}

        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${$}
      }`},Tl=(e,t,r,i,n,s,a=r.dataType)=>{let u=r.dims.map(Number),l=i.dims.map(Number),p=!F.areEqual(u,l),c=u,m=F.size(u),g=!1,b=!1,y=[p];if(p){let E=jt.calcShape(u,l,!1);if(!E)throw new Error("Can't perform binary op on the given tensors");c=E.slice(),m=F.size(c);let I=F.size(u)===1,$=F.size(l)===1,_=u.length>0&&u[u.length-1]%4===0,C=l.length>0&&l[l.length-1]%4===0;y.push(I),y.push($),y.push(_),y.push(C);let A=1;for(let O=1;O<c.length;O++){let z=u[u.length-O],P=l[l.length-O];if(z===P)A*=z;else break}A%4===0?(b=!0,g=!0):(I||$||_||C)&&(g=!0)}else g=!0;return y.push(g),{name:e,shaderCache:{hint:t+y.map(E=>E.toString()).join("_"),inputDependencies:["rank","rank"]},getShaderSource:E=>El(E,u,l,c,g,p,b,n,r.dataType,i.dataType,a,s),getRunData:()=>({outputs:[{dims:c,dataType:a}],dispatchGroup:{x:Math.ceil(m/64/4)},programUniforms:[{type:12,data:Math.ceil(F.size(c)/4)},...pe(u,l,c)]})}},ir=(e,t,r,i,n,s)=>{e.compute(Tl(t,n??"",e.inputs[0],e.inputs[1],r,i,s))},kl=e=>{ir(e,"Add",(t,r)=>`${t}+${r}`)},Il=e=>{ir(e,"Div",(t,r)=>`${t}/${r}`)},Cl=e=>{ir(e,"Equal",{scalar:(t,r)=>`u32(${t}==${r})`,vector:(t,r)=>`vec4<u32>(${t}==${r})`},void 0,void 0,9)},Al=e=>{ir(e,"Mul",(t,r)=>`${t}*${r}`)},Ol=e=>{let t=v("input",e.inputs[0].dataType,e.inputs[0].dims).type.value;ir(e,"Pow",{scalar:(r,i)=>`pow_custom(${r},${i})`,vector:(r,i)=>`pow_vector_custom(${r},${i})`},`
    fn pow_custom(a : ${t}, b : ${t}) -> ${t} {
      if (b == ${t}(0.0)) {
        return ${t}(1.0);
      } else if (a < ${t}(0.0) && f32(b) != floor(f32(b))) {
        return ${t}(pow(f32(a), f32(b))); // NaN
      }
      return select(sign(a), ${t}(1.0), round(f32(abs(b) % ${t}(2.0))) != 1.0) * ${t}(${t==="i32"?"round":""}(pow(f32(abs(a)), f32(b))));
    }
    fn pow_vector_custom(a : vec4<${t}>, b : vec4<${t}>) -> vec4<${t}> {
      // TODO: implement vectorized pow
      return vec4<${t}>(pow_custom(a.x, b.x), pow_custom(a.y, b.y), pow_custom(a.z, b.z), pow_custom(a.w, b.w));
    }
      `)},Rl=e=>{ir(e,"Sub",(t,r)=>`${t}-${r}`)},zl=e=>{ir(e,"Greater",{scalar:(t,r)=>`u32(${t}>${r})`,vector:(t,r)=>`vec4<u32>(${t}>${r})`},void 0,void 0,9)},Ml=e=>{ir(e,"Less",{scalar:(t,r)=>`u32(${t}<${r})`,vector:(t,r)=>`vec4<u32>(${t}<${r})`},void 0,void 0,9)},Pl=e=>{ir(e,"GreaterOrEqual",{scalar:(t,r)=>`u32(${t}>=${r})`,vector:(t,r)=>`vec4<u32>(${t}>=${r})`},void 0,void 0,9)},Dl=e=>{ir(e,"LessOrEqual",{scalar:(t,r)=>`u32(${t}<=${r})`,vector:(t,r)=>`vec4<u32>(${t}<=${r})`},void 0,void 0,9)}}),Bl,Ul,Fl,Ll,ym=S(()=>{"use strict";ce(),ye(),Qe(),N(),Bl=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");let r=0,i=e[r],n=i.dataType,s=i.dims.length;e.forEach((a,u)=>{if(u!==r){if(a.dataType!==n)throw new Error("input tensors should be one type");if(a.dims.length!==s)throw new Error("input tensors should have the same shape");a.dims.forEach((l,p)=>{if(p!==t&&l!==i.dims[p])throw new Error("non concat dimensions must match")})}})},Ul=(e,t,r,i,n=0)=>{let s=e.reduce(($,_)=>$+F.size(_.dims),0),a=new Array(e.length),u=new Array(e.length),l=new Array(e.length),p=0,c=n,m=[],g=[],b=[{type:12,data:s}];for(let $=0;$<e.length;++$)a[$]=p,u[$]=c,p+=F.size(e[$].dims),c+=e[$].dims[t],g.push(e[$].dims.length),l[$]=v(`input${$}`,i,g[$]),m.push("rank"),b.push({type:12,data:a[$]}),b.push({type:12,data:u[$]});for(let $=0;$<e.length;++$)b.push(...pe(e[$].dims));b.push(...pe(r));let y=T("output",i,r.length),E=l.map(($,_)=>{let C=`
        let inputOffset = ${`global_idx - uniforms.inputOffset${_}`};
        var outputIndices = ${$.offsetToIndices("inputOffset")};
        ${y.indicesGet("outputIndices",t)} += uniforms.outputAxisOffset${_};
        ${y.setByIndices("outputIndices",$.getByOffset("inputOffset"))}`;return e.length===1?C:_===0?`if (inputIndex == 0u) {${C}}`:_===e.length-1?`else {${C}}`:`else if (inputIndex == ${_}u) {${C}}`}).join(`
`),I=$=>`

  ${(()=>{$.registerUniform("outputSize","u32");for(let _=0;_<e.length;_++)$.registerUniform(`inputOffset${_}`,"u32"),$.registerUniform(`outputAxisOffset${_}`,"u32");return $.declareVariables(...l,y)})()}

  fn calculateInputIndex(global_idx: u32) -> u32 {
    ${l.slice(1).map((_,C)=>`if (global_idx < uniforms.inputOffset${C+1}) {
      return ${C}u;
    }`).join(`
`)}
    return ${e.length-1}u;
  }

  ${$.mainStart()}
    ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

    let inputIndex = calculateInputIndex(global_idx);
    ${E}
  }`;return{name:"Concat",shaderCache:{hint:`${t}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:r,dataType:i}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:b}),getShaderSource:I}},Fl=(e,t)=>{let r=e.inputs,i=r[0].dims,n=F.normalizeAxis(t.axis,i.length);Bl(r,n);let s=i.slice();s[n]=r.reduce((p,c)=>p+(c.dims.length>n?c.dims[n]:0),0);let a=r.filter(p=>F.size(p.dims)>0);if(a.length===0){e.output(0,s);return}let u=e.deviceLimits.maxStorageBuffersPerShaderStage-1,l=0;for(let p=0;p<a.length;p+=u){let c=a.slice(p,p+u);e.compute(Ul(c,n,s,r[0].dataType,l),{inputs:c,outputs:[0]}),l+=c.reduce((m,g)=>m+g.dims[n],0)}},Ll=e=>De({axis:e.axis})}),_i,vi,$i,Ta,xi=S(()=>{"use strict";ce(),ye(),_i=(e,t,r="f32")=>{switch(e.activation){case"Relu":return`value = max(value, ${t}(0.0));`;case"Sigmoid":return`value = (${t}(1.0) / (${t}(1.0) + exp(-value)));`;case"Clip":return`value = clamp(value, ${t}(${r}(uniforms.clip_min)), ${t}(${r}(uniforms.clip_max)));`;case"HardSigmoid":return`value = max(${t}(0.0), min(${t}(1.0), ${r}(uniforms.alpha) * value + ${r}(uniforms.beta)));`;case"LeakyRelu":return`value = select(${r}(uniforms.alpha) * value, value, value >= ${t}(0.0));`;case"Tanh":return`let e2x = exp(-2.0 * abs(value));
              value = sign(value) * (1.0 - e2x) / (1.0 + e2x);
        `;case"":return"";default:throw new Error(`Unsupported activation ${e.activation}`)}},vi=(e,t)=>{e.activation==="Clip"?t.push({type:1,data:e.clipMax},{type:1,data:e.clipMin}):e.activation==="HardSigmoid"?t.push({type:1,data:e.alpha},{type:1,data:e.beta}):e.activation==="LeakyRelu"&&t.push({type:1,data:e.alpha})},$i=(e,t)=>{e.activation==="Clip"?t.push({name:"clip_max",type:"f32"},{name:"clip_min",type:"f32"}):e.activation==="HardSigmoid"?t.push({name:"alpha",type:"f32"},{name:"beta",type:"f32"}):e.activation==="LeakyRelu"&&t.push({name:"alpha",type:"f32"})},Ta=e=>{let t=e?.activation||"";if(t==="HardSigmoid"){let[r,i]=e?.activation_params||[.2,.5];return{activation:t,alpha:r,beta:i}}else if(t==="Clip"){let[r,i]=e?.activation_params||[Cn,Ui];return{activation:t,clipMax:i,clipMin:r}}else if(t==="LeakyRelu"){let[r]=e?.activation_params||[.01];return{activation:t,alpha:r}}return{activation:t}}}),$t,Nl,ka=S(()=>{"use strict";$t=(e,t)=>{switch(e){case 1:return t;case 2:return`vec2<${t}>`;case 3:return`vec3<${t}>`;case 4:return`vec4<${t}>`;default:throw new Error(`${e}-component is not supported.`)}},Nl=e=>`
      ${e?"value = value + getBiasByOutputCoords(coords);":""}
      `}),ql,wm=S(()=>{"use strict";ql=e=>`
fn getIndexFromCoords4D(coords : vec4<i32>, shape : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
      shape.y * shape.z * shape.w, shape.z * shape.w, shape.w, 1));
}
fn getOutputIndexFromCoords(coords : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
    i32(${e}.x), i32(${e}.y), i32(${e}.z), 1));
}
`}),Nn,Ia,Ca=S(()=>{"use strict";ce(),ye(),N(),xi(),Nn=(e,t,r,i,n)=>{let s=i-r;return`
      ${Array.from({length:r}).map((a,u)=>`
      if (${w(t.shape,u,t.rank)} != 1) {
        ${t.indicesSet(e,u,w(n,u+s,i))}
      } else {
        ${t.indicesSet(e,u,0)}
      }`).join("")}
`},Ia=(e,t,r,i,n=!1,s)=>{let a=e[0].dims,u=e[1].dims,l=a[a.length-2],p=u[u.length-1],c=a[a.length-1],m=He(p),g=He(c),b=He(l),y=F.size(r)/m/b,E=e.length>2,I=i?i.slice(0,-2):r.slice(0,-2),$=[F.size(I),l,p],_=[{type:12,data:y},{type:12,data:l},{type:12,data:p},{type:12,data:c}];vi(t,_),_.push(...pe(I,a,u)),E&&_.push(...pe(e[2].dims)),_.push(...pe($));let C=A=>{let O=H("batch_dims",e[0].dataType,I.length),z=v("a",e[0].dataType,a.length,g),P=v("b",e[1].dataType,u.length,m),V=T("output",e[0].dataType,$.length,m),Q=tt(V.type.tensor),re=_i(t,V.type.value,Q),ke=[z,P],fe="";if(E){let xe=n?m:1;ke.push(v("bias",e[2].dataType,e[2].dims.length,xe)),fe=`${n?`value += bias[col / ${xe}];`:`value += ${V.type.value}(bias[row + i]);`}`}let _e=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"}];$i(t,_e);let ve=()=>{let xe=`var a_data: ${z.type.value};`;for(let me=0;me<g;me++)xe+=`
              let b_data${me} = b[(b_offset + (k + ${me}) * uniforms.N + col) / ${m}];`;for(let me=0;me<b;me++){xe+=`a_data = a[(a_offset + (row + ${me}) * uniforms.K + k) / ${g}];`;for(let ee=0;ee<g;ee++)xe+=`
            values[${me}] = fma(${P.type.value}(a_data${g===1?"":`[${ee}]`}), b_data${ee}, values[${me}]);
`}return xe};return`
  ${A.registerUniforms(_e).registerInternalVariables(O).declareVariables(...ke,V)}
  ${A.mainStart()}
    ${A.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let col = (global_idx % (uniforms.N / ${m})) * ${m};
    var index1 = global_idx / (uniforms.N / ${m});
    let stride1 = uniforms.M / ${b};
    let row = (index1 % stride1) * ${b};
    let batch = index1 / stride1;

    ${r.length===2?"":`let batch_indices = ${O.offsetToIndices("batch")};`}

    var a_indices: ${z.type.indices};
    ${Nn("a_indices",z,z.rank-2,O.rank,"batch_indices")}
    ${z.indicesSet("a_indices",z.rank-2,0)}
    ${z.indicesSet("a_indices",z.rank-1,0)}
    let a_offset = ${z.indicesToOffset("a_indices")};

    var b_indices: ${P.type.indices};
    ${Nn("b_indices",P,P.rank-2,O.rank,"batch_indices")}
    ${P.indicesSet("b_indices",P.rank-2,0)}
    ${P.indicesSet("b_indices",P.rank-1,0)}
    let b_offset = ${P.indicesToOffset("b_indices")};
    var values: array<${V.type.value}, ${b}>;
    for (var k: u32 = 0u; k < uniforms.K; k = k + ${g}) {
      ${ve()}
    }
    for (var i = 0u; i < ${b}u; i++) {
      var value = values[i];
      ${fe}
      ${re}
      let cur_indices = ${V.type.indices}(batch, row + i, col);
      let offset = ${V.indicesToOffset("cur_indices")};
      ${V.setByOffset(`offset / ${m}`,"value")};
    }
  }
  `};return{name:"MatMulNaive",shaderCache:{hint:`${t.activation};${m};${g};${b};${n}`,inputDependencies:E?["rank","rank","rank"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:s?s(r):r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:_}),getShaderSource:C}}}),Vl,Wl,Aa,Oa,Gl,Ra,Hl,$s,za=S(()=>{"use strict";ce(),ye(),N(),xi(),Ca(),ka(),Vl=(e,t)=>e?`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          kStart + inputRow,
          globalRowStart / innerElementSize + inputCol${t?", batchIndices":""});
        `:`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          globalRow + innerRow,
          kStart / innerElementSize + inputCol${t?", batchIndices":""});
        `,Wl=(e,t)=>e?`
        let ACached0 = mm_Asub[k * innerElementSize][localRow];
        let ACached1 = mm_Asub[k * innerElementSize + 1][localRow];
        let ACached2 = mm_Asub[k * innerElementSize + 2][localRow];
        ${t===3?"":"let ACached3 = mm_Asub[k * innerElementSize + 3][localRow];"}
        for (var i = 0; i < rowPerThread; i = i + 1) {
          acc[i] = BCached0 * ACached0[i] + acc[i];
          acc[i] = BCached1 * ACached1[i] + acc[i];
          acc[i] = BCached2 * ACached2[i] + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached3[i] + acc[i];"}
        }`:`
        for (var i = 0; i < rowPerThread; i = i + 1) {
          let ACached = mm_Asub[tileRow + i][k];
          acc[i] = BCached0 * ACached.x + acc[i];
          acc[i] = BCached1 * ACached.y + acc[i];
          acc[i] = BCached2 * ACached.z + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached.w + acc[i];"}
        }`,Aa=(e,t,r="f32",i,n=!1,s=32,a=!1,u=32)=>{let l=t[1]*e[1],p=t[0]*e[0],c=n?l:s,m=n?s:l,g=c/t[0],b=s/t[1];if(!((n&&g===4&&e[1]===4||!n&&(g===3||g===4))&&c%t[0]===0&&s%t[1]===0&&e[0]===4))throw new Error(`If transposeA ${n} is true, innerElementSize ${g} and workPerThread[1] ${e[1]} must be 4.
      Otherwise, innerElementSize ${g} must be 3 or 4.
  tileAWidth ${c} must be divisible by workgroupSize[0]${t[0]}. tileInner ${s} must be divisible by workgroupSize[1] ${t[1]}. colPerThread ${e[0]} must be 4.`);return`
var<workgroup> mm_Asub: array<array<vec${g}<${r}>, ${c/g}>, ${m}>;
var<workgroup> mm_Bsub: array<array<vec4<${r}>, ${p/e[0]}>, ${s}>;

const rowPerThread = ${e[1]};
const colPerThread = ${e[0]};
const innerElementSize = ${g};
const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
  let localRow = i32(localId.y);
  let tileRow = localRow * rowPerThread;
  let tileCol = i32(localId.x);

  let globalRow =i32(globalId.y) * rowPerThread;
  let globalCol = i32(globalId.x);
  let batch = ${a?"0":"i32(globalId.z)"};
  ${i?`let batchIndices = ${i.offsetToIndices("u32(batch)")};`:""}
  let globalRowStart = i32(workgroupId.y) * ${l};

  let num_tiles = ${a?`${Math.ceil(u/s)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
  var kStart = ${a?`i32(globalId.z) * ${u}`:"0"};

  var acc: array<vec4<${r}>, rowPerThread>;

  // Loop over shared dimension.
  let tileRowB = localRow * ${b};
  for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let inputRow = tileRow + innerRow;
          let inputCol = tileCol;
          ${Vl(n,i)}
      }

      // Load one tile of B into local memory.
      for (var innerRow = 0; innerRow < ${b}; innerRow = innerRow + 1) {
          let inputRow = tileRowB + innerRow;
          let inputCol = tileCol;
          mm_Bsub[inputRow][inputCol] = mm_readB(batch, kStart + inputRow, globalCol${i?", batchIndices":""});
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      for (var k = 0; k < tileInner / innerElementSize; k = k + 1) {
          let BCached0 = mm_Bsub[k * innerElementSize][tileCol];
          let BCached1 = mm_Bsub[k * innerElementSize + 1][tileCol];
          let BCached2 = mm_Bsub[k * innerElementSize + 2][tileCol];
          ${g===3?"":"let BCached3 = mm_Bsub[k * innerElementSize + 3][tileCol];"}

          ${Wl(n,g)}
      }

      workgroupBarrier();
  }

  for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      mm_write(batch, globalRow + innerRow, globalCol, acc[innerRow]);
  }
}`},Oa=(e,t)=>e?`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              kStart + inputRow,
              globalRowStart + inputCol${t?", batchIndices":""});
            `:`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              globalRowStart + inputRow,
              kStart + inputCol${t?", batchIndices":""});
            `,Gl=e=>e?"let ACached = mm_Asub[k][tileRow + innerRow];":"let ACached = mm_Asub[tileRow + innerRow][k];",Ra=(e,t,r="f32",i,n=!1,s=32,a=!1,u=32,l=!1)=>{let p=e[1]*t[1],c=e[0]*t[0],m=n?p:s,g=n?s:p;if(!(g%t[1]===0&&m%t[0]===0&&s%t[1]===0))throw new Error(`tileAHight ${g} must be divisible by workgroupSize[1]${t[1]}, tileAWidth ${m} must be divisible by workgroupSize[0]${t[0]}, tileInner ${s} must be divisible by workgroupSize[1]${t[1]}`);let b=g/t[1],y=m/t[0],E=s/t[1],I=l?`
    let localRow = i32(localId.y);
    let localCol = i32(localId.x);
    let globalRowStart = i32(workgroupId.y) * ${p};
    let globalColStart = i32(workgroupId.x) * ${c};

    // Loop over shared dimension.
    for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var inputRow = localRow; inputRow < ${g}; inputRow = inputRow + ${t[1]}) {
        for (var inputCol = localCol; inputCol < ${m}; inputCol = inputCol + ${t[0]}) {
          ${Oa(n,i)}
        }
      }
      // Load one tile of B into local memory.
      for (var inputRow = localRow; inputRow < ${s}; inputRow = inputRow + ${t[1]}) {
            for (var inputCol = localCol; inputCol < ${c}; inputCol = inputCol + ${t[0]}) {
          mm_Bsub[inputRow][inputCol] = mm_readB(batch,
            kStart + inputRow,
            globalColStart + inputCol${i?", batchIndices":""});
        }
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      var BCached : array<${r}, colPerThread>;
      for (var k = 0; k < tileInner; k = k + 1) {
        for (var inner = 0; inner < colPerThread; inner = inner + 1) {
          BCached[inner] = mm_Bsub[k][localCol + inner * ${t[0]}];
        }
        for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let ACached = ${n?`mm_Asub[k][localRow + innerRow * ${t[1]}];`:`mm_Asub[localRow + innerRow * ${t[1]}][k];`}
          for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
            acc[innerRow][innerCol] = acc[innerRow][innerCol] +
                ACached * BCached[innerCol];
          }
        }
      }
      workgroupBarrier();
    }
    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      let gRow = globalRowStart + localRow + innerRow * ${t[1]};
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        let gCol = globalColStart + localCol + innerCol * ${t[0]};
        mm_write(batch, gRow, gCol, acc[innerRow][innerCol]);
      }
    }
    `:`
let tileRow = i32(localId.y) * rowPerThread;
let tileCol = i32(localId.x) * colPerThread;

let globalRow = i32(globalId.y) * rowPerThread;
let globalCol = i32(globalId.x) * colPerThread;
let globalRowStart = i32(workgroupId.y) * ${p};

let tileRowA = i32(localId.y) * ${b};
let tileColA = i32(localId.x) * ${y};
let tileRowB = i32(localId.y) * ${E};
// Loop over shared dimension.
for (var t = 0; t < num_tiles; t = t + 1) {
  // Load one tile of A into local memory.
  for (var innerRow = 0; innerRow < ${b}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < ${y}; innerCol = innerCol + 1) {
      let inputRow = tileRowA + innerRow;
      let inputCol = tileColA + innerCol;
      ${Oa(n,i)}
    }
  }

  // Load one tile of B into local memory.
  for (var innerRow = 0; innerRow < ${E}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
      let inputRow = tileRowB + innerRow;
      let inputCol = tileCol + innerCol;
      mm_Bsub[inputRow][inputCol] = mm_readB(batch,
        kStart + inputRow,
        globalCol + innerCol${i?", batchIndices":""});
    }
  }
  kStart = kStart + tileInner;
  workgroupBarrier();

  // Compute acc values for a single thread.
  var BCached : array<${r}, colPerThread>;
  for (var k = 0; k < tileInner; k = k + 1) {
    for (var inner = 0; inner < colPerThread; inner = inner + 1) {
      BCached[inner] = mm_Bsub[k][tileCol + inner];
    }

    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      ${Gl(n)}
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        acc[innerRow][innerCol] = acc[innerRow][innerCol] + ACached * BCached[innerCol];
      }
    }
  }

  workgroupBarrier();
}

for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
  for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
    mm_write(batch, globalRow + innerRow, globalCol + innerCol,
        acc[innerRow][innerCol]);
  }
}
`;return`
  var<workgroup> mm_Asub : array<array<${r}, ${m}>, ${g}>;
  var<workgroup> mm_Bsub : array<array<${r}, ${c}>, ${s}>;
  const rowPerThread = ${e[1]};
  const colPerThread = ${e[0]};
  const tileInner = ${s};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
    let batch = ${a?"0":"i32(globalId.z)"};
    ${i?`let batchIndices = ${i.offsetToIndices("u32(batch)")};`:""}
    let num_tiles = ${a?`${Math.ceil(u/s)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
    var kStart = ${a?`i32(globalId.z) * ${u}`:"0"};

    var acc : array<array<${r}, colPerThread>, rowPerThread>;
    ${I}
  }
`},Hl=(e,t,r,i,n=!1)=>{let[s,a,u,l]=i,p=tt(i[0].type.tensor);return`
    fn mm_readA(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${$t(e,p)} {
      var value = ${$t(e,p)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_a_outer && col < uniforms.dim_inner)
      {
        var aIndices: ${a.type.indices};
        ${Nn("aIndices",a,a.rank-2,s.rank,"batchIndices")}
        ${a.indicesSet("aIndices",a.rank-2,"u32(row)")}
        ${a.indicesSet("aIndices",a.rank-1,"u32(colIn)")}
        value = ${a.getByIndices("aIndices")};
      }
      return value;
    }

    fn mm_readB(batch: i32, row: i32, colIn: i32, batchIndices: ${s.type.indices}) -> ${$t(e,p)} {
      var value = ${$t(e,p)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_inner && col < uniforms.dim_b_outer)
      {
        var bIndices: ${u.type.indices};
        ${Nn("bIndices",u,u.rank-2,s.rank,"batchIndices")}
        ${u.indicesSet("bIndices",u.rank-2,"u32(row)")}
        ${u.indicesSet("bIndices",u.rank-1,"u32(colIn)")}
        value = ${u.getByIndices("bIndices")};
      }
      return value;
    }

    fn mm_write(batch: i32, row: i32, colIn: i32, valueIn: ${$t(e,p)}) {
      let col = colIn * ${e};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer) {
        var value = valueIn;
        let coords = vec3<i32>(batch, row, colIn);
        ${t?`value = value + ${n?"bias[colIn]":`${$t(e,p)}(bias[row])`};`:""}
        ${r}
        ${l.setByIndices("vec3<u32>(coords)","value")}
      }
    }
    `},$s=(e,t,r,i,n=!1,s)=>{let a=e[0].dims,u=e[1].dims,l=a.slice(0,-2),p=u.slice(0,-2),c=i?i.slice(0,-2):r.slice(0,-2),m=F.size(c),g=a[a.length-2],b=a[a.length-1],y=u[u.length-1],E=b%4===0&&y%4===0,I=g<=8?[4,1,1]:[4,4,1],$=[8,8,1],_=[Math.ceil(y/$[0]/I[0]),Math.ceil(g/$[1]/I[1]),Math.ceil(m/$[2]/I[2])],C=E?4:1,A=[...l,g,b/C],O=A.length,z=[...p,b,y/C],P=z.length,V=[m,g,y/C],Q=[{type:6,data:g},{type:6,data:y},{type:6,data:b}];vi(t,Q),Q.push(...pe(c,A,z));let re=["rank","rank"],ke=e.length>2;ke&&(Q.push(...pe(e[2].dims)),re.push("rank")),Q.push(...pe(V));let fe=_e=>{let ve=c.length,xe=H("batchDims",e[0].dataType,ve,1),me=tt(e[0].dataType),ee=v("a",e[0].dataType,O,C),Le=v("b",e[1].dataType,P,C),Ae=T("result",e[0].dataType,V.length,C),Ee=[ee,Le];if(ke){let ft=n?C:1;Ee.push(v("bias",e[2].dataType,e[2].dims.length,ft))}let J=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"}];$i(t,J);let ae=tt(Ae.type.tensor),ie=_i(t,Ae.type.value,ae),le=Hl(C,ke,ie,[xe,ee,Le,Ae],n);return`
  ${_e.registerUniforms(J).registerInternalVariables(xe).declareVariables(...Ee,Ae)}
  ${le}
  ${E?Aa(I,$,me,xe):Ra(I,$,me,xe)}
                   `};return{name:"MatMul",shaderCache:{hint:`${I};${t.activation};${E};${n}`,inputDependencies:re},getRunData:()=>({outputs:[{dims:s?s(r):r,dataType:e[0].dataType}],dispatchGroup:{x:_[0],y:_[1],z:_[2]},programUniforms:Q}),getShaderSource:fe}}}),jl,Kl,bm=S(()=>{"use strict";ce(),Nt(),N(),xi(),ka(),wm(),za(),jl=(e,t,r,i,n=!1,s,a=4,u=4,l=4,p="f32")=>{let c=Q=>{switch(Q){case 1:return"resData = x[xIndex];";case 3:return`resData = vec3<${p}>(x[xIndex], x[xIndex + 1], x[xIndex + 2]);`;case 4:return"resData = x[xIndex / 4];";default:throw new Error(`innerElementSize ${Q} is not supported.`)}},m=Q=>{switch(Q){case 1:return"return w[row * i32(uniforms.w_shape[3]) + colIn];";case 4:return"return w[row * i32(uniforms.w_shape[3]) / 4 + colIn];";default:throw new Error(`innerElementSize ${Q} is not supported.`)}},g=e?`
    let coord = vec4<i32>(batch, xRow, xCol, xCh);
    `:`
    let coord = vec4<i32>(batch, xCh, xRow, xCol);
    `,b=e?`
    let coords = vec4<i32>(
      batch,
      row / outWidth,
      row % outWidth,
      col);
    `:`
    let coords = vec4<i32>(
      batch,
      row,
      col / outWidth,
      col % outWidth);
    `,y=e?"i32(uniforms.x_shape[1])":"i32(uniforms.x_shape[2])",E=e?"i32(uniforms.x_shape[2])":"i32(uniforms.x_shape[3])",I=e?"row":"col",$=e?"col":"row",_=`
    let inChannels = i32(uniforms.w_shape[2]);
    let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
    let outRow = ${I} / outWidth;
    let outCol = ${I} % outWidth;

    let WRow = ${$} / (i32(uniforms.w_shape[1]) * inChannels);
    let WCol = ${$} / inChannels % i32(uniforms.w_shape[1]);
    let xRow = outRow * uniforms.stride[0] + uniforms.dilation[0] * WRow - uniforms.pad[0];
    let xCol = outCol * uniforms.stride[1] + uniforms.dilation[1] * WCol - uniforms.pad[1];
    let xCh = ${$} % inChannels;
    var resData = ${$t(a,p)}(0.0);
    // The bounds checking is always needed since we use it to pad zero for
    // the 'same' padding type.
    if (xRow >= 0 && xRow < ${y} && xCol >= 0 && xCol < ${E}) {
      ${g}
      let xIndex = getIndexFromCoords4D(coord, vec4<i32>(uniforms.x_shape));
      ${c(a)}
    }
    return resData;`,C=e?t&&i?`
    let col = colIn * ${a};
    ${_}`:`
    let col = colIn * ${a};
    if (row < uniforms.dim_a_outer && col < uniforms.dim_inner) {
      ${_}
    }
    return ${$t(a,p)}(0.0);`:i&&r?`
    let col = colIn * ${a};
    ${_}`:`
    let col = colIn * ${a};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${_}
    }
    return ${$t(a,p)}(0.0);`,A=e?i&&r?m(u):`
    let col = colIn * ${u};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${m(u)}
    }
    return ${$t(u,p)}(0.0);`:`
    let col = colIn * ${u};
    if (row < uniforms.dim_inner && col < uniforms.dim_a_outer) {
      ${m(u)}
    }
    return ${$t(u,p)}(0.0);`,O=$t(l,p),z=$t(e?a:u,p),P=$t(e?u:a,p),V=_i(s,O,p);return`
    fn mm_readA(batch: i32, row : i32, colIn : i32) -> ${z} {
      ${e?C:A}
    }

    fn mm_readB(batch: i32, row : i32, colIn : i32) -> ${P} {
      ${e?A:C}
    }

    fn mm_write(batch: i32, row : i32, colIn : i32, valueIn : ${O}) {
      let col = colIn * ${l};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer)
      {
      var value = valueIn;
      let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
      ${b}
      ${Nl(n)}
      ${V}
      setOutputAtCoords(coords[0], coords[1], coords[2], coords[3], value);
      }
    }`},Kl=(e,t,r,i,n,s,a,u,l)=>{let p=t.format==="NHWC",c=p?e[0].dims[3]:e[0].dims[1],m=r[0],g=p?r[2]:r[3],b=p?r[1]:r[2],y=p?r[3]:r[1],E=p&&(c%4===0||c%3===0)&&y%4===0,I=p?y:g*b,$=p?g*b:y,_=[8,8,1],C=i<=8?[4,1,1]:[4,4,1],A=[Math.ceil(I/_[0]/C[0]),Math.ceil($/_[1]/C[1]),Math.ceil(m/_[2]/C[2])];Re("verbose",()=>`[conv2d_mm_webgpu] dispatch = ${A}`);let O=E?p&&c%4!==0?3:4:1,z=_[1]*C[1],P=_[0]*C[0],V=Math.max(_[0]*O,_[1]),Q=i%z===0,re=n%P===0,ke=s%V===0,fe=E?[O,4,4]:[1,1,1],_e=[{type:6,data:i},{type:6,data:n},{type:6,data:s},{type:6,data:[t.pads[0],t.pads[1]]},{type:6,data:t.strides},{type:6,data:t.dilations}];vi(t,_e),_e.push(...pe(e[0].dims,e[1].dims));let ve=["rank","rank"];a&&(_e.push(...pe(e[2].dims)),ve.push("rank")),_e.push(...pe(r));let xe=me=>{let ee=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"},{name:"pad",type:"i32",length:2},{name:"stride",type:"i32",length:2},{name:"dilation",type:"i32",length:2}];$i(t,ee);let Le=E?4:1,Ae=tt(e[0].dataType),Ee=`
      fn setOutputAtIndex(flatIndex : i32, value : ${E?`vec4<${Ae}>`:Ae}) {
        result[flatIndex] = ${E?`vec4<${Ae}>`:Ae}(value);
      }
      fn setOutputAtCoords(d0 : i32, d1 : i32, d2 : i32, d3 : i32, value : ${E?`vec4<${Ae}>`:Ae}) {
        let flatIndex = getOutputIndexFromCoords(vec4<i32>(d0, d1, d2, d3));
        setOutputAtIndex(flatIndex ${E?"/ 4":""}, value);
      }`,J=v("x",e[0].dataType,e[0].dims.length,O===3?1:O),ae=v("w",e[1].dataType,e[1].dims.length,Le),ie=[J,ae],le=T("result",e[0].dataType,r.length,Le);if(a){let ft=v("bias",e[2].dataType,e[2].dims.length,Le);ie.push(ft),Ee+=`
        fn getBiasByOutputCoords(coords : vec4<i32>) -> ${E?`vec4<${Ae}>`:Ae} {
          return bias[coords.${p?"w":"y"}${E?"/ 4":""}];
        }`}return`
        ${ql("uniforms.result_strides")}
        //struct Uniforms { xShape : vec4<i32>, wShape : vec4<i32>, outShape : vec4<i32>,
        //  outShapeStrides: vec3<i32>, filterDims : vec2<i32>, pad : vec2<i32>, stride : vec2<i32>,
        //  dilation : vec2<i32>, dimAOuter : i32, dimBOuter : i32, dimInner : i32 };
        ${me.registerUniforms(ee).declareVariables(...ie,le)}
        ${Ee}
        ${jl(p,Q,re,ke,a,t,fe[0],fe[1],fe[2],Ae)}
        ${E?Aa(C,_,Ae,void 0,!p,V):Ra(C,_,Ae,void 0,!p,V,!1,void 0,u)}`};return{name:"Conv2DMatMul",shaderCache:{hint:`${t.cacheKey};${O};${E};${Q};${re};${ke};${z};${P};${V}`,inputDependencies:ve},getRunData:()=>({outputs:[{dims:l?l(r):r,dataType:e[0].dataType}],dispatchGroup:{x:A[0],y:A[1],z:A[2]},programUniforms:_e}),getShaderSource:xe}}}),Ql,Ma,qn,Zl,Pa,Xl,Yl,Jl,_m=S(()=>{"use strict";ce(),Nt(),ye(),N(),xi(),ka(),Ql=e=>{let t=1;for(let r=0;r<e.length;r++)t*=e[r];return t},Ma=e=>typeof e=="number"?[e,e,e]:e,qn=(e,t)=>t<=1?e:e+(e-1)*(t-1),Zl=(e,t,r,i=1)=>{let n=qn(t,i);return Math.floor((e[0]*(r-1)-r+n)/2)},Pa=(e,t,r,i,n)=>{n==null&&(n=Zl(e,t[0],i[0]));let s=[0,0,0,r];for(let a=0;a<3;a++)e[a]+2*n>=t[a]&&(s[a]=Math.trunc((e[a]-t[a]+2*n)/i[a]+1));return s},Xl=(e,t,r,i,n,s,a,u,l,p)=>{let c,m,g,b;if(e==="VALID"&&(e=0),typeof e=="number"){c={top:e,bottom:e,left:e,right:e,front:e,back:e};let y=Pa([t,r,i,1],[u,l,p],1,[n,s,a],e);m=y[0],g=y[1],b=y[2]}else if(Array.isArray(e)){if(!e.every((E,I,$)=>E===$[0]))throw Error(`Unsupported padding parameter: ${e}`);c={top:e[0],bottom:e[1],left:e[2],right:e[3],front:e[4],back:e[5]};let y=Pa([t,r,i,1],[u,l,p],1,[n,s,a],e[0]);m=y[0],g=y[1],b=y[2]}else if(e==="SAME_UPPER"){m=Math.ceil(t/n),g=Math.ceil(r/s),b=Math.ceil(i/a);let y=(m-1)*n+u-t,E=(g-1)*s+l-r,I=(b-1)*a+p-i,$=Math.floor(y/2),_=y-$,C=Math.floor(E/2),A=E-C,O=Math.floor(I/2),z=I-O;c={top:C,bottom:A,left:O,right:z,front:$,back:_}}else throw Error(`Unknown padding parameter: ${e}`);return{padInfo:c,outDepth:m,outHeight:g,outWidth:b}},Yl=(e,t,r,i,n,s=!1,a="channelsLast")=>{let u,l,p,c,m;if(a==="channelsLast")[u,l,p,c,m]=e;else if(a==="channelsFirst")[u,m,l,p,c]=e;else throw new Error(`Unknown dataFormat ${a}`);let[g,,b,y,E]=t,[I,$,_]=Ma(r),[C,A,O]=Ma(i),z=qn(b,C),P=qn(y,A),V=qn(E,O),{padInfo:Q,outDepth:re,outHeight:ke,outWidth:fe}=Xl(n,l,p,c,I,$,_,z,P,V),_e=s?g*m:g,ve=[0,0,0,0,0];return a==="channelsFirst"?ve=[u,_e,re,ke,fe]:a==="channelsLast"&&(ve=[u,re,ke,fe,_e]),{batchSize:u,dataFormat:a,inDepth:l,inHeight:p,inWidth:c,inChannels:m,outDepth:re,outHeight:ke,outWidth:fe,outChannels:_e,padInfo:Q,strideDepth:I,strideHeight:$,strideWidth:_,filterDepth:b,filterHeight:y,filterWidth:E,effectiveFilterDepth:z,effectiveFilterHeight:P,effectiveFilterWidth:V,dilationDepth:C,dilationHeight:A,dilationWidth:O,inShape:e,outShape:ve,filterShape:t}},Jl=(e,t,r,i,n,s)=>{let a=s==="channelsLast",u=a?e[0].dims[3]:e[0].dims[1],l=!1,p=[64,1,1],c={x:r.map((_,C)=>C)},m=[Math.ceil(Ql(c.x.map(_=>r[_]))/p[0]),1,1];Re("verbose",()=>`[conv3d_naive_webgpu] dispatch = ${m}`);let g=l?a&&u%4!==0?3:4:1,b=F.size(r),y=[{type:12,data:b},{type:12,data:i},{type:12,data:n},{type:12,data:t.strides},{type:12,data:t.dilations}];vi(t,y),y.push(...pe(e[0].dims,e[1].dims));let E=["rank","rank"],I=e.length===3;I&&(y.push(...pe(e[2].dims)),E.push("rank")),y.push(...pe(r));let $=_=>{let C=[{name:"output_size",type:"u32"},{name:"filter_dims",type:"u32",length:i.length},{name:"pads",type:"u32",length:n.length},{name:"strides",type:"u32",length:t.strides.length},{name:"dilations",type:"u32",length:t.dilations.length}];$i(t,C);let A=l?4:1,O=tt(e[0].dataType),z=v("x",e[0].dataType,e[0].dims.length,g===3?1:g),P=v("W",e[1].dataType,e[1].dims.length,A),V=[z,P],Q=T("result",e[0].dataType,r.length,A),re="";if(I){let _e=v("bias",e[2].dataType,e[2].dims.length,A);V.push(_e),re+=`
        fn getBiasByOutputCoords(coords : array<u32, 5>) -> ${l?`vec4<${O}>`:O} {
          return bias[${a?w("coords",4,5):w("coords",1,5)}${l?"/ 4":""}];
        }`}let ke=$t(g,O),fe=_i(t,ke,O);return`
            ${re}
            fn getX(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${O} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${z.getByIndices("aIndices")};
            }
            fn getW(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${O} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${P.getByIndices("aIndices")};
            }
          ${_.registerUniforms(C).declareVariables(...V,Q)}
          ${_.mainStart()}
          ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
              let coords = ${Q.offsetToIndices("global_idx")};
              let batch = ${w("coords",0,z.rank)};
              let d2 = ${a?w("coords",z.rank-1,z.rank):w("coords",1,z.rank)};
              let xFRCCorner = vec3<u32>(${a?w("coords",1,z.rank):w("coords",2,z.rank)},
              ${a?w("coords",2,z.rank):w("coords",3,z.rank)},
              ${a?w("coords",3,z.rank):w("coords",4,z.rank)}) * uniforms.strides - uniforms.pads;
              let xFCorner = xFRCCorner.x;
              let xRCorner = xFRCCorner.y;
              let xCCorner = xFRCCorner.z;
              let xShapeY = ${a?w("uniforms.x_shape",1,z.rank):w("uniforms.x_shape",2,z.rank)};
              let xShapeZ = ${a?w("uniforms.x_shape",2,z.rank):w("uniforms.x_shape",3,z.rank)};
              let xShapeW = ${a?w("uniforms.x_shape",3,z.rank):w("uniforms.x_shape",4,z.rank)};
              let xShapeU = ${a?w("uniforms.x_shape",4,z.rank):w("uniforms.x_shape",1,z.rank)};
              let inputDepthNearestVec4 = (xShapeU / 4) * 4;
              let inputDepthVec4Remainder = xShapeU % 4;

              var value = ${O}(0);
              for (var wF = 0u; wF < uniforms.filter_dims[0]; wF++) {
                let xF = xFCorner + wF * uniforms.dilations[0];
                if (xF < 0 || xF >= xShapeY) {
                  continue;
                }

                for (var wR = 0u; wR < uniforms.filter_dims[1]; wR++) {
                  let xR = xRCorner + wR * uniforms.dilations[1];
                  if (xR < 0 || xR >= xShapeZ) {
                    continue;
                  }

                  for (var wC = 0u; wC < uniforms.filter_dims[2]; wC++) {
                    let xC = xCCorner + wC * uniforms.dilations[2];
                    if (xC < 0 || xC >= xShapeW) {
                      continue;
                    }

                    for (var d1 = 0u; d1 < inputDepthNearestVec4; d1 += 4) {
                      ${a?`let xValues = vec4<${O}>(
                               getX(batch, xF, xR, xC, d1),
                               getX(batch, xF, xR, xC, d1 + 1),
                               getX(batch, xF, xR, xC, d1 + 2),
                               getX(batch, xF, xR, xC, d1 + 3));
                            `:`let xValues = vec4<${O}>(
                               getX(batch, d1, xF, xR, xC),
                               getX(batch, d1 + 1, xF, xR, xC),
                               getX(batch, d1 + 2, xF, xR, xC),
                               getX(batch, d1 + 3, xF, xR, xC));
                            `}
                            let wValues = vec4<${O}>(
                              getW(d2, d1, wF, wR, wC),
                              getW(d2, d1 + 1, wF, wR, wC),
                              getW(d2, d1 + 2, wF, wR, wC),
                              getW(d2, d1 + 3, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                    if (inputDepthVec4Remainder == 1) {
                        ${a?`value += getX(batch, xF, xR, xC, inputDepthNearestVec4)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`:`value += getX(batch, inputDepthNearestVec4, xF, xR, xC)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`}
                    } else if (inputDepthVec4Remainder == 2) {
                      ${a?`let xValues = vec2<${O}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1));
                      `:`let xValues = vec2<${O}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC));
                    `}
                    let wValues = vec2<${O}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC));
                      value += dot(xValues, wValues);
                    } else if (inputDepthVec4Remainder == 3) {
                      ${a?`let xValues = vec3<${O}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 2));
                      `:`let xValues = vec3<${O}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 2, xF, xR, xC));
                    `}
                    let wValues = vec3<${O}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 2, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                  }
                }
              }
              ${I?"value = value + getBiasByOutputCoords(coords)":""};
              ${fe}
              result[global_idx] = ${O}(value);
          }`};return{name:"Conv3DNaive",shaderCache:{hint:`${t.cacheKey};${a};${g};${I}`,inputDependencies:E},getRunData:()=>({outputs:[{dims:r,dataType:e[0].dataType}],dispatchGroup:{x:m[0],y:m[1],z:m[2]},programUniforms:y}),getShaderSource:$}}}),ed,td,vm=S(()=>{"use strict";ce(),ye(),N(),xi(),ed=(e,t,r,i)=>{let n=e.length>2,s=n?"value += b[output_channel];":"",a=e[0].dims,u=e[1].dims,l=t.format==="NHWC",p=l?r[3]:r[1],c=p/t.group,m=l&&c>=4?He(p):1,g=F.size(r)/m,b=[{type:12,data:g},{type:12,data:t.dilations},{type:12,data:[t.strides[0],t.strides[1]]},{type:12,data:[t.pads[0],t.pads[1]]},{type:12,data:c}];vi(t,b),b.push(...pe(a,[u[0],u[1],u[2],u[3]/m]));let y=n?["rank","rank","rank"]:["rank","rank"];b.push(...pe([r[0],r[1],r[2],r[3]/m]));let E=I=>{let $=T("output",e[0].dataType,r.length,m),_=tt($.type.tensor),C=_i(t,$.type.value,_),A=v("x",e[0].dataType,a.length),O=v("w",e[1].dataType,u.length,m),z=[A,O];n&&z.push(v("b",e[2].dataType,e[2].dims,m));let P=[{name:"output_size",type:"u32"},{name:"dilations",type:"u32",length:t.dilations.length},{name:"strides",type:"u32",length:2},{name:"pads",type:"u32",length:2},{name:"output_channels_per_group",type:"u32"}];$i(t,P);let V=l?`
      for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[0]; wHeight++) {
        let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

        if (xHeight < 0u || xHeight >= uniforms.x_shape[1]) {
          continue;
        }

        for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[1]; wWidth++) {
          let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
          if (xWidth < 0u || xWidth >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[2]; wInChannel++) {
            let input_channel = in_channel_offset + wInChannel;
            let xVal = ${A.get("batch","xHeight","xWidth","input_channel")};
            let wVal = ${O.get("wHeight","wWidth","wInChannel","output_channel")};
            value += xVal * wVal;
          }
        }
      }
      `:`
      for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[1]; wInChannel++) {
        let input_channel = in_channel_offset + wInChannel;
        for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[2]; wHeight++) {
          let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

          if (xHeight < 0u || xHeight >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[3]; wWidth++) {
            let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
            if (xWidth < 0u || xWidth >= uniforms.x_shape[3]) {
              continue;
            }

            let xVal = ${A.get("batch","input_channel","xHeight","xWidth")};
            let wVal = ${O.get("output_channel","wInChannel","wHeight","wWidth")};
            value += xVal * wVal;
          }
        }
      }
      `;return`
  ${I.registerUniforms(P).declareVariables(...z,$)}

  ${I.mainStart()}
    ${I.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let outputIndices = ${$.offsetToIndices("global_idx")};
    let batch: u32 = outputIndices[0];
    let output_channel: u32 = outputIndices[${l?3:1}];
    let xRCCorner: vec2<u32> = vec2<u32>(outputIndices[${l?1:2}], outputIndices[${l?2:3}]) * uniforms.strides - uniforms.pads;
    let group_id: u32 = output_channel * ${m} / uniforms.output_channels_per_group;
    var in_channel_offset = group_id * uniforms.w_shape[${l?2:1}];

    var value: ${$.type.value} = ${$.type.value}(0);
    ${V}
    ${s}
    ${C}
    ${$.setByOffset("global_idx","value")}
  }`};return{name:"GroupedConv",shaderCache:{hint:`${t.cacheKey}_${m}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:i?i(r):r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:b}),getShaderSource:E}},td=(e,t,r,i)=>{let n=e.length>2,s=He(r[3]),a=He(r[2]),u=F.size(r)/s/a,l=[e[0].dims[0],e[0].dims[1],e[0].dims[2],e[0].dims[3]/s],p=[e[1].dims[0],e[1].dims[1],e[1].dims[2],e[1].dims[3]/s],c=[r[0],r[1],r[2],r[3]/s],m=[{type:12,data:u},{type:6,data:[t.strides[0],t.strides[1]]},{type:6,data:[t.pads[0],t.pads[1]]}];vi(t,m),m.push(...pe(l,p,c));let g=(a-1)*t.strides[1]+p[1],b=y=>{let E=T("output",e[0].dataType,c.length,s),I=tt(E.type.tensor),$=_i(t,E.type.value,I),_=v("x",e[0].dataType,l.length,s),C=v("w",e[1].dataType,p.length,s),A=[_,C];n&&A.push(v("b",e[2].dataType,e[2].dims,s));let O=n?"value += b[output_channel];":"",z=[{name:"output_size",type:"u32"},{name:"strides",type:"i32",length:2},{name:"pads",type:"i32",length:2}];return $i(t,z),`
  ${y.registerUniforms(z).declareVariables(...A,E)}
  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let width0 = uniforms.output_shape[3];
    let output_channel = global_idx % width0;
    var index1 = global_idx / width0;
    let width1 = uniforms.output_shape[2] / ${a}u;
    let col = (index1 % width1) * ${a}u;
    index1 = index1 / width1;
    let row = index1 % uniforms.output_shape[1];
    let batch = index1 / uniforms.output_shape[1];

    let x_corner = vec2<i32>(i32(row), i32(col)) * uniforms.strides - uniforms.pads;

    var x_vals: array<${_.type.value}, ${g}>;
    var values: array<${E.type.value}, ${a}>;
    let input_channel = output_channel;
    // Use constant instead of uniform can give better performance for w's height/width.
    for (var w_height: u32 = 0u; w_height < ${p[0]}; w_height++) {
      let x_height = x_corner.x + i32(w_height);
      if (x_height >= 0 && u32(x_height) < uniforms.x_shape[1]) {
        for (var i = 0; i < ${g}; i++) {
          let x_width = x_corner.y + i;
          if (x_width >= 0 && u32(x_width) < uniforms.x_shape[2]) {
            x_vals[i] = ${_.get("batch","u32(x_height)","u32(x_width)","input_channel")};
          } else {
            x_vals[i] = ${_.type.value}(0);
          }
        }
        for (var w_width: u32 = 0u; w_width < ${p[1]}; w_width++) {
          let w_val = ${C.get("w_height","w_width","0","output_channel")};
          for (var i = 0u; i < ${a}u; i++) {
            values[i] = fma(x_vals[i * u32(uniforms.strides[1]) + w_width], w_val, values[i]);
          }
        }
      }
    }

    for (var i = 0u; i < ${a}u; i++) {
      var value = values[i];
      ${O}
      ${$}
      ${E.set("batch","row","col + i","output_channel","value")};
    }
  }`};return{name:"GroupedConv-Vectorize",shaderCache:{hint:`${t.cacheKey};${s};${a};${g};${p[0]};${p[1]}`,inputDependencies:n?["rank","rank","type"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:i?i(r):r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:m}),getShaderSource:b}}}),rd,xs,id,Ss,Da,Ba,nd,sd,Ua,$m=S(()=>{"use strict";ye(),bm(),_m(),za(),vm(),xi(),Ca(),Se(),rd=(e,t,r,i,n,s)=>{let a=e[0],u=e.slice(s?1:2,s?3:4),l=u.length,p=t[0],c=t.slice(2).map((g,b)=>g+(g-1)*(r[b]-1)),m=u.map((g,b)=>g+i[b]+i[b+l]).map((g,b)=>Math.floor((g-c[b]+n[b])/n[b]));return m.splice(0,0,a),m.splice(s?3:1,0,p),m},xs=[2,3,1,0],id=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length>5)throw new Error("greater than 5D is not supported");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let r=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],i=e[1].dims[1]*t.group;if(r!==i)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");if(e.length===3&&(e[2].dims.length!==1||e[1].dims[0]!==e[2].dims[0]))throw new Error("invalid bias");let n=e[0].dims.length-2;if(t.dilations.length!==n)throw new Error(`dilations should be ${n}D`);if(t.strides.length!==n)throw new Error(`strides should be ${n}D`);if(t.pads.length!==n*2)throw new Error(`pads should be ${n*2}D`);if(t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape")},Ss=(e,t)=>{let r=e.kernelShape.slice();r.length<t[1].dims.length-2&&r.push(...Array(t[1].dims.length-2-r.length).fill(0));for(let s=2;s<t[1].dims.length;++s)r[s-2]===0&&(r[s-2]=t[1].dims[s]);let i=e.pads.slice();Kt.adjustPadsBasedOnAutoPad(t[0].dims,e.strides,e.dilations,r,i,e.format==="NHWC",e.autoPad);let n=Object.assign({},e);return Object.assign(n,{kernelShape:r,pads:i}),n},Da=e=>{let t=Ta(e),r=e.format,i=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],n=e.dilations,s=e.group,a=e.kernel_shape,u=e.pads,l=e.strides,p=e.w_is_const();return{autoPad:i,format:r,dilations:n,group:s,kernelShape:a,pads:u,strides:l,wIsConst:p,...t,cacheKey:`${e.format};${t.activation};`}},Ba=(e,t,r,i)=>{let n=r.format==="NHWC",s=rd(t[0].dims,t[1].dims,r.dilations,r.pads,r.strides,n);if(r.group!==1){let z=[t[0]];if(n){let P=e.kernelCustomData.wT??e.compute(ze(t[1],xs),{inputs:[1],outputs:[r.wIsConst?-2:-1]})[0];r.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=P),z.push(P)}else z.push(t[1]);t.length===3&&z.push(t[2]),!e.adapterInfo.isArchitecture("ampere")&&n&&t[1].dims[0]===r.group&&t[1].dims[1]===1&&r.dilations[0]===1&&r.dilations[1]===1?e.compute(td(z,r,s,i),{inputs:z}):e.compute(ed(z,r,s,i),{inputs:z});return}let a=t.length===3,u=t[0].dims[n?1:2],l=t[0].dims[n?2:3],p=t[0].dims[n?3:1],c=t[1].dims[2],m=t[1].dims[3],g=s[n?1:2],b=s[n?2:3],y=s[n?3:1],E=n&&c===u&&m===l&&r.pads[0]===0&&r.pads[1]===0;if(E||c===1&&m===1&&r.dilations[0]===1&&r.dilations[1]===1&&r.strides[0]===1&&r.strides[1]===1&&r.pads[0]===0&&r.pads[1]===0){let z=s[0],P,V,Q,re=[];if(n){let _e=e.kernelCustomData.wT??e.compute(ze(t[1],xs),{inputs:[1],outputs:[r.wIsConst?-2:-1]})[0];if(r.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=_e),E){let ve=u*l*p;P=t[0].reshape([1,z,ve]),V=_e.reshape([1,ve,y]),Q=[1,z,y]}else P=t[0].reshape([z,u*l,p]),V=_e.reshape([1,p,y]),Q=[z,g*b,y];re.push(P),re.push(V)}else P=t[0].reshape([z,p,u*l]),V=t[1].reshape([1,y,p]),Q=[z,y,g*b],re.push(V),re.push(P);a&&re.push(t[2]);let ke=Q[2],fe=re[0].dims[re[0].dims.length-1];ke<8&&fe<8?e.compute(Ia(re,r,s,Q,n,i),{inputs:re}):e.compute($s(re,r,s,Q,n,i),{inputs:re});return}let I=!0,$=e.kernelCustomData.wT??e.compute(ze(t[1],xs),{inputs:[1],outputs:[r.wIsConst?-2:-1]})[0];r.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=$);let _=[t[0],$];a&&_.push(t[2]);let C=n?g*b:y,A=n?y:g*b,O=c*m*p;e.compute(Kl(_,r,s,C,A,O,a,I,i),{inputs:_})},nd=(e,t)=>{let r=t.format==="NHWC",i=[e.inputs[0].reshape(r?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&i.push(e.inputs[2]);let n=[0,t.pads[0],0,t.pads[1]],s=[1].concat(t.strides),a=[1].concat(t.dilations),u=[1].concat(t.kernelShape),l=Ss({...t,pads:n,strides:s,dilations:a,kernelShape:u},i);Ba(e,i,l,p=>r?[p[0],p[2],p[3]]:[p[0],p[1],p[3]])},sd=(e,t,r)=>{let i=r.format==="NHWC"?"channelsLast":"channelsFirst",n=Ss(r,t),s=r.autoPad==="NOTSET"?r.pads:r.autoPad,a=Yl(t[0].dims,t[1].dims,r.strides,r.dilations,s,!1,i);e.compute(Jl(t,n,a.outShape,[a.filterDepth,a.filterHeight,a.filterWidth],[a.padInfo.front,a.padInfo.top,a.padInfo.left],i))},Ua=(e,t)=>{if(id(e.inputs,t),e.inputs[0].dims.length===3)nd(e,t);else if(e.inputs[0].dims.length===5)sd(e,e.inputs,t);else{let r=Ss(t,e.inputs);Ba(e,e.inputs,r)}}}),ad,xm=S(()=>{"use strict";ce(),Nt(),ye(),N(),ad=(e,t,r)=>{let i=e.length>2,n=t.outputShape,s=t.format==="NHWC",a=t.group,u=e[1].dims,l=u[2]/a,p=u[3],c=s?He(l):1,m=s&&p===1&&l>=4,g=m?Math.floor(l/4)*4:Math.floor(l/c)*c,b=l-g,y=s?He(p):1,E=s?p===1?c:y:1,I=F.size(n)/y,$=[Math.ceil(I/64),1,1];Re("verbose",()=>`[conv2d_backprop_webgpu] dispatch = ${$}`);let _=["rank","rank"],C=[t.strides[0],t.strides[1]],A=[t.kernelShape[s?1:2],t.kernelShape[s?2:3]],O=[t.dilations[0],t.dilations[1]],z=[A[0]+(t.dilations[0]<=1?0:(t.kernelShape[s?1:2]-1)*(t.dilations[0]-1)),A[1]+(t.dilations[1]<=1?0:(t.kernelShape[s?2:3]-1)*(t.dilations[1]-1))],P=[z[0]-1-Math.floor((t.pads[0]+t.pads[2])/2),z[1]-1-Math.floor((t.pads[1]+t.pads[3])/2)],V=[{type:12,data:I},{type:12,data:C},{type:12,data:A},{type:12,data:O},{type:12,data:z},{type:6,data:P},{type:12,data:g},{type:12,data:l},{type:12,data:p},...pe(e[0].dims,e[1].dims)];i&&(V.push(...pe(e[2].dims)),_.push("rank")),V.push(...pe(n));let Q=re=>{let ke=[{name:"output_size",type:"u32"},{name:"strides",type:"u32",length:C.length},{name:"filter_dims",type:"u32",length:A.length},{name:"dilations",type:"u32",length:A.length},{name:"effective_filter_dims",type:"u32",length:z.length},{name:"pads",type:"i32",length:P.length},{name:"input_channels_per_group_int",type:"u32"},{name:"input_channels_per_group",type:"u32"},{name:"output_channels_per_group",type:"u32"}],fe=tt(e[0].dataType),_e=s?1:2,ve=s?2:3,xe=s?3:1,me=v("W",e[1].dataType,e[1].dims.length,E),ee=v("Dy",e[0].dataType,e[0].dims.length,c),Le=[ee,me];i&&Le.push(v("bias",e[2].dataType,[n[xe]].length,y));let Ae=T("result",e[0].dataType,n.length,y),Ee=()=>{let ie="";if(m)c===4?ie+=`
        let xValue = ${ee.getByOffset("x_offset")};
        let wValue = ${me.getByOffset("w_offset")};
        dotProd = dotProd + dot(xValue, wValue);
        x_offset += 1u;
        w_offset += 1u;`:c===2?ie+=`
          dotProd = dotProd + dot(vec4<${fe}>(${ee.getByOffset("x_offset")}, ${ee.getByOffset("x_offset + 1u")}), vec4<${fe}>(${me.getByOffset("w_offset")}, ${me.getByOffset("w_offset + 1u")}));
          x_offset += 2u;
          w_offset += 2u;`:c===1&&(ie+=`
          dotProd = dotProd + dot(vec4<${fe}>(${ee.getByOffset("x_offset")}, ${ee.getByOffset("x_offset + 1u")}, ${ee.getByOffset("x_offset + 2u")}, ${ee.getByOffset("x_offset + 3u")}), vec4<${fe}>(${me.getByOffset("w_offset")}, ${me.getByOffset("w_offset + 1u")}, ${me.getByOffset("w_offset + 2u")}, ${me.getByOffset("w_offset + 3u")}));
          x_offset += 4u;
          w_offset += 4u;`);else if(ie+=`
                  let xValue = ${s?ee.getByOffset(`${ee.indicesToOffset(`${ee.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${c}`):ee.get("batch","inputChannel","idyR","idyC")};
        `,c===1)ie+=`
          let w_offset = ${me.indicesToOffset(`${me.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel, wOutChannel)`)};
          let wValue = ${me.getByOffset(`w_offset / ${E}`)};
          dotProd = dotProd + xValue * wValue;`;else for(let le=0;le<c;le++)ie+=`
            let wValue${le} = ${me.getByOffset(`${me.indicesToOffset(`${me.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel + ${le}, wOutChannel)`)} / ${E}`)};
            dotProd = dotProd + xValue[${le}] * wValue${le};`;return ie},J=()=>{if(b===0)return"";if(!m)throw new Error(`packInputAs4 ${m} is not true.`);let ie="";if(c===1){ie+="dotProd = dotProd";for(let le=0;le<b;le++)ie+=`
            + ${ee.getByOffset(`x_offset + ${le}`)} * ${me.getByOffset(`w_offset + ${le}`)}`;ie+=";"}else if(c===2){if(b!==2)throw new Error(`Invalid inputChannelsRemainder ${b}.`);ie+=`
          let xValue = ${ee.getByOffset("x_offset")};
          let wValue = ${me.getByOffset("w_offset")};
          dotProd = dotProd + dot(xValue, wValue);`}return ie},ae=`
            let outputIndices = ${Ae.offsetToIndices(`global_idx * ${y}`)};
            let batch = ${Ae.indicesGet("outputIndices",0)};
            let d1 = ${Ae.indicesGet("outputIndices",xe)};
            let r = ${Ae.indicesGet("outputIndices",_e)};
            let c = ${Ae.indicesGet("outputIndices",ve)};
            let dyCorner = vec2<i32>(i32(r), i32(c)) - uniforms.pads;
            let dyRCorner = dyCorner.x;
            let dyCCorner = dyCorner.y;
            let groupId = d1 / uniforms.output_channels_per_group;
            let wOutChannel = d1 - groupId * uniforms.output_channels_per_group;
            // Convolve dy(?, ?, d2) with w(:, :, d1, d2) to compute dx(xR, xC, d1).
            // ? = to be determined. : = across all values in that axis.
            var dotProd = ${Ae.type.value}(0.0);
            var wR: u32 = 0;
            if (uniforms.dilations.x == 1) {
              // Minimum wR >= 0 that satisfies (dyRCorner + wR) % (uniforms.strides.x) == 0
              wR = u32(((dyRCorner + i32(uniforms.strides.x) - 1) / i32(uniforms.strides.x)) * i32(uniforms.strides.x) - dyRCorner);
            }
            for (; wR < uniforms.effective_filter_dims.x; wR = wR + 1) {
              if (wR % uniforms.dilations.x != 0) {
                continue;
              }
              let dyR = (${fe}(dyRCorner) + ${fe}(wR)) / ${fe}(uniforms.strides[0]);
              let wRPerm = uniforms.filter_dims.x - 1 - wR / uniforms.dilations.x;
              if (dyR < 0.0 || dyR >= ${fe}(uniforms.Dy_shape[${_e}]) || fract(dyR) > 0.0 ||
                  wRPerm < 0) {
                continue;
              }
              let idyR: u32 = u32(dyR);
              var wC: u32 = 0;
              if (uniforms.dilations.y == 1) {
                // Minimum wC >= 0 that satisfies (dyCCorner + wC) % (uniforms.strides.y) == 0
                wC = u32(((dyCCorner + i32(uniforms.strides.y) - 1) / i32(uniforms.strides.y)) * i32(uniforms.strides.y) - dyCCorner);
              }
              for (; wC < uniforms.effective_filter_dims.y; wC = wC + 1) {
                if (wC % uniforms.dilations.y != 0) {
                  continue;
                }
                let dyC = (${fe}(dyCCorner) + ${fe}(wC)) / ${fe}(uniforms.strides.y);
                let wCPerm = uniforms.filter_dims.y - 1 - wC / uniforms.dilations.y;
                if (dyC < 0.0 || dyC >= ${fe}(uniforms.Dy_shape[${ve}]) ||
                    fract(dyC) > 0.0 || wCPerm < 0) {
                  continue;
                }
                let idyC: u32 = u32(dyC);
                var inputChannel = groupId * uniforms.input_channels_per_group;
                ${m?`
                var x_offset = ${ee.indicesToOffset(`${ee.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${c};
                var w_offset = ${me.indicesToOffset(`${me.type.indices}(wRPerm, wCPerm, inputChannel, wOutChannel)`)} / ${E};
                  `:""}
                for (var d2: u32 = 0; d2 < uniforms.input_channels_per_group_int; d2 = d2 + ${m?4:c}) {
                  ${Ee()}
                  inputChannel = inputChannel + ${m?4:c};
                }
                ${J()}
                wC = wC + uniforms.strides.y - 1;
              }
              wR = wR + uniforms.strides[0] - 1;
            }
            let value = dotProd${i?` + bias[d1 / ${y}]`:""};
            ${Ae.setByOffset("global_idx","value")};
          `;return`
    ${re.registerUniforms(ke).declareVariables(...Le,Ae)}
      ${re.mainStart()}
      ${re.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")};
    ${ae}}`};return{name:"ConvTranspose2D",shaderCache:{hint:`${t.cacheKey};${c}${E}${y}${m}${b}`,inputDependencies:_},getRunData:()=>({dispatchGroup:{x:$[0],y:$[1],z:$[2]},outputs:[{dims:r?r(n):n,dataType:e[0].dataType}],programUniforms:V}),getShaderSource:Q}}}),od,ud,ld,Fa,dd,pd,La,cd,hd,Sm=S(()=>{"use strict";xm(),xi(),Se(),od=(e,t,r,i,n,s)=>(e-1)*t+r+(i-1)*n+1-s,ud=(e,t,r,i,n)=>{let s=Math.floor(e/2);t==="SAME_UPPER"?(r[i]=s,r[n]=e-s):t==="SAME_LOWER"&&(r[i]=e-s,r[n]=s)},ld=(e,t,r,i,n,s,a,u,l,p)=>{let c=e.length-2,m=p.length===0;l.length<c&&l.push(...Array(c-l.length).fill(0));let g=e[0],b=t[u?3:1]*n;for(let y=0,E=e.length-c-(u?1:0);y<c;++y,++E){let I=e[E],$=m?I*a[y]:p[y],_=od(I,a[y],s[y],t[E],r[y],$);ud(_,i,s,y,y+c),m&&p.push(a[y]*(I-1)+l[y]+(t[E]-1)*r[y]+1-s[y]-s[y+c])}p.splice(0,0,g),p.splice(u?3:1,0,b)},Fa=(e,t)=>{let r=e.kernelShape.slice();if(e.kernelShape.length===0||e.kernelShape.reduce((m,g)=>m*g,1)===0){r.length=0;for(let m=2;m<t[1].dims.length;++m)r.push(t[1].dims[m])}let i=e.format==="NHWC";r.splice(0,0,t[1].dims[0]),r.splice(i?3:1,0,t[1].dims[1]);let n=e.pads.slice(),s=e.outputShape.slice(),a=e.outputPadding.slice(),u=t[0].dims,l=e.dilations.slice();if(l.reduce((m,g)=>m+g,0)===0){let m=t[0].dims.length-2;l=new Array(m).fill(1)}let p=e.strides.slice();if(p.reduce((m,g)=>m+g,0)===0){let m=t[0].dims.length-2;p=new Array(m).fill(1)}ld(u,r,l,e.autoPad,e.group,n,p,i,a,s);let c=Object.assign({},e);return Object.assign(c,{kernelShape:r,pads:n,outputPadding:a,outputShape:s,dilations:l,strides:p}),c},dd=e=>{let t=Ta(e),r=e.format,i=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][typeof e.autoPad>"u"?0:e.autoPad],n=e.dilations,s=e.group??1,a=e.kernelShape,u=e.pads,l=e.strides,p=e.wIsConst(),c=e.outputPadding,m=e.outputShape;return{autoPad:i,format:r,dilations:n,group:s,kernelShape:a,outputPadding:c,outputShape:m,pads:u,strides:l,wIsConst:p,...t,cacheKey:`${e.format};${t.activation};`}},pd=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length!==4&&e[0].dims.length!==3)throw new Error("currently only support 2-dimensional conv");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let r=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],i=e[1].dims[0];if(r!==i)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");let n=e[1].dims[1]*t.group;if(e.length===3&&(e[2].dims.length!==1||e[2].dims[0]!==n))throw new Error("invalid bias");let s=e[0].dims.length-2;if(t.dilations.reduce((a,u)=>a+u,0)>0&&t.dilations.length!==s)throw new Error(`dilations should be ${s}D`);if(t.strides.reduce((a,u)=>a+u,0)>0&&t.strides.length!==s)throw new Error(`strides should be ${s}D`);if(t.pads.reduce((a,u)=>a+u,0)>0&&t.pads.length!==s*2)throw new Error(`pads should be ${s*2}D`);if(t.outputPadding.length!==s&&t.outputPadding.length!==0)throw new Error(`output_padding should be ${s}D`);if(t.kernelShape.reduce((a,u)=>a+u,0)>0&&t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape");if(t.outputShape.length!==0&&t.outputShape.length!==e[0].dims.length-2)throw new Error("invalid output shape")},La=(e,t,r,i)=>{let n=e.kernelCustomData.wT??e.compute(ze(t[1],[2,3,0,1]),{inputs:[1],outputs:[r.wIsConst?-2:-1]})[0];r.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=n);let s=[t[0],n];t.length===3&&s.push(t[2]),e.compute(ad(s,r,i),{inputs:s})},cd=(e,t)=>{let r=t.format==="NHWC",i=[e.inputs[0].reshape(r?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&i.push(e.inputs[2]);let n=t.kernelShape;(n.length===0||n[0]===0)&&(n=[e.inputs[1].dims[2]]);let s=t.dilations;(s.length===0||s[0]===0)&&(s=[1]);let a=t.strides;(a.length===0||a[0]===0)&&(a=[1]);let u=t.pads;u.length===0&&(u=[0,0]),u=[0,u[0],0,u[1]],a=[1].concat(a),s=[1].concat(s),n=[1].concat(n);let l=t.outputPadding;l=[0].concat(l);let p=Fa({...t,pads:u,strides:a,dilations:s,kernelShape:n,outputPadding:l},i);La(e,i,p,c=>r?[c[0],c[2],c[3]]:[c[0],c[1],c[3]])},hd=(e,t)=>{if(pd(e.inputs,t),e.inputs[0].dims.length===3)cd(e,t);else{let r=Fa(t,e.inputs);La(e,e.inputs,r)}}}),fd,md,gd,Em=S(()=>{"use strict";ce(),ye(),Qe(),N(),fd=(e,t,r,i)=>{let n=F.size(t),s=t.length,a=v("input",e,s),u=T("output",e,s),l=r.dataType===6?r.getInt32Array()[0]:Number(r.getBigInt64Array()[0]),p=F.normalizeAxis(l,s),c=m=>{let g=` i32(${a.indicesGet("inputIndices","uniforms.axis")}) `,b=w("uniforms.input_shape","uniforms.axis",s),y=i.reverse?g+(i.exclusive?" + 1":""):"0",E=i.reverse?b:g+(i.exclusive?"":" + 1");return`
                ${m.registerUniform("outputSize","u32").registerUniform("axis","u32").declareVariables(a,u)}
                ${m.mainStart()}
                  ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
                  var inputIndices = ${u.offsetToIndices("global_idx")};
                  var sum = ${u.type.value}(0);
                  let first : i32 = ${y};
                  let last : i32 = ${E};
                  for (var i : i32 = first; i < last; i++) {
                    ${a.indicesSet("inputIndices","uniforms.axis","u32(i)")};
                    sum = sum + ${a.getByIndices("inputIndices")};
                  }
                  ${u.setByOffset("global_idx","sum")};
                }`};return{name:"CumSum",shaderCache:{hint:i.cacheKey,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:t,dataType:e}],dispatchGroup:{x:Math.ceil(n/64)},programUniforms:[{type:12,data:n},{type:12,data:p},...pe(t,t)]}),getShaderSource:c}},md=(e,t)=>{let r=e.inputs[0].dims,i=e.inputs[0].dataType,n=e.inputs[1];e.compute(fd(i,r,n,t),{inputs:[0]})},gd=e=>{let t=e.exclusive===1,r=e.reverse===1;return De({exclusive:t,reverse:r})}}),yd,wd,bd,_d,vd,Tm=S(()=>{"use strict";ce(),ye(),Qe(),N(),yd=e=>{if(!e||e.length!==1)throw new Error("DepthToSpace requires 1 input.");if(e[0].dims.length!==4)throw new Error("DepthToSpace requires 4D input.")},wd=(e,t,r,i)=>{let n=[];n.push(`fn perm(i: ${i.type.indices}) -> ${r.type.indices} {
    var a: ${r.type.indices};`);for(let s=0;s<t;++s)n.push(r.indicesSet("a",e[s],`i[${s}]`));return n.push("return a;}"),n.join(`
`)},bd=(e,t)=>{let r,i,n,s,a,u,l=t.format==="NHWC",p=t.blocksize,c=t.mode==="DCR";l?([r,i,n,s]=e.dims,a=c?[r,i,n,p,p,s/p**2]:[r,i,n,s/p**2,p,p],u=c?[0,1,3,2,4,5]:[0,1,4,2,5,3]):([r,i,n,s]=[e.dims[0],e.dims[2],e.dims[3],e.dims[1]],a=c?[r,p,p,s/p**2,i,n]:[r,s/p**2,p,p,i,n],u=c?[0,3,4,1,5,2]:[0,1,4,2,5,3]);let m=e.reshape(a),g=m.dims.length,b=e.dataType,y=v("a",b,g),E=T("output",b,g),I=$=>`
  ${$.registerUniform("output_size","u32").declareVariables(y,E)}

  ${wd(u,g,y,E)}

  ${$.mainStart()}
    ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${E.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${E.setByOffset("global_idx",y.getByIndices("aIndices"))}
  }`;return{name:"DepthToSpace",shaderCache:{hint:`${e.dims};${t.blocksize};${t.mode}`,inputDependencies:["rank"]},getRunData:$=>{let _=l?[r,i*p,n*p,s/p**2]:[r,s/p**2,i*p,n*p],C=F.size(_),A=m.dims,O=F.sortBasedOnPerm(A,u);return{outputs:[{dims:_,dataType:$[0].dataType}],dispatchGroup:{x:Math.ceil(C/64)},programUniforms:[{type:12,data:C},...pe(A,O)]}},getShaderSource:I}},_d=(e,t)=>{yd(e.inputs),e.compute(bd(e.inputs[0],t))},vd=e=>De({blocksize:e.blocksize,mode:e.mode,format:e.format})}),Er,Vn,Es,Na,Ur,$d,xd,Sd,qa,Va,Wa,Ed,Td,Ga,kd,Id,Cd,km=S(()=>{"use strict";ce(),ye(),Qe(),N(),Er=256,Vn=512,Es=2*Math.PI,Na=e=>{let t=[],r=e;for(let i of[4,2,3,5])for(;r%i===0;)t.push(i),r/=i;return r===1?t:void 0},Ur=e=>{let t=e.toPrecision(9);return/[.eE]/.test(t)?t:`${t}.0`},$d=(e,t,r,i,n)=>{let s=r/e,a=Vn-i,u=p=>`smem[${a}u + base + ${p*t}u]`,l=`  for (var t = local_idx; t < ${s}u; t += ${Er}u) {
`;l+=`    let twiddleIndex = t % ${t}u;
    let angleUnit = f32(twiddleIndex);
`,l+=`    var leg: array<vec2<f32>, 5>;
`;for(let p=0;p<e;p++){let c=`${i}u + t + ${p*s}u`;if(p===0)l+=`    leg[0] = smem[${c}];
`;else{let m=n*Es*p/(e*t);l+=`    { let a = ${Ur(m)} * angleUnit; leg[${p}] = cmul(smem[${c}], vec2<f32>(cos(a), sin(a))); }
`}}if(l+=`    let base = (t / ${t}u) * ${t*e}u + twiddleIndex;
`,e===2)l+=`    ${u(0)} = leg[0] + leg[1];
    ${u(1)} = leg[0] - leg[1];
`;else if(e===4){let p=n<0?"vec2<f32>(oddDiff.y, -oddDiff.x)":"vec2<f32>(-oddDiff.y, oddDiff.x)";l+=`    let evenSum = leg[0] + leg[2]; let evenDiff = leg[0] - leg[2];
`,l+=`    let oddSum = leg[1] + leg[3]; let oddDiff = leg[1] - leg[3];
`,l+=`    let oddRot = ${p};
`,l+=`    ${u(0)} = evenSum + oddSum;
    ${u(1)} = evenDiff + oddRot;
`,l+=`    ${u(2)} = evenSum - oddSum;
    ${u(3)} = evenDiff - oddRot;
`}else for(let p=0;p<e;p++){let c=["leg[0]"];for(let m=1;m<e;m++){let g=n*Es*(m*p)/e,b=Ur(Math.cos(g)),y=Ur(Math.sin(g));c.push(`vec2<f32>(leg[${m}].x*${b} - leg[${m}].y*${y}, leg[${m}].x*${y} + leg[${m}].y*${b})`)}l+=`    ${u(p)} = ${c.join(" + ")};
`}return`${l}  }
  workgroupBarrier();
`},xd=(e,t,r)=>{let i="",n=1,s=0;for(let a of e)i+=$d(a,n,t,s,r),n*=a,s=Vn-s;return{code:i,resultOffset:s}},Sd=(e,t,r,i,n)=>{let s=e.dims,a=s.length,u=s[a-1],l=s[t],p=r&&i?(l-1)*2:l;n!==void 0&&(p=n);let c=r&&i?1:2,m=i&&!r?Math.floor(p/2)+1:p,g=s.slice();g[t]=m,g[a-1]=c;let b=1;for(let E=t+1;E<a-1;E++)b*=s[E];let y=F.size(s)/u/l;return{dataType:e.dataType,outputDims:g,length:p,signalLength:l,inner:b,batch:y,inputComponents:u,outputComponents:c,outputLength:m,inverse:r,onesided:i}},qa=(e,t)=>[t,e.length,e.inputComponents,e.outputComponents,e.inverse,e.onesided].join(";"),Va=e=>[{type:12,data:e.batch},{type:12,data:e.signalLength},{type:12,data:e.inner},{type:12,data:e.outputLength}],Wa=(e,t,r)=>e.registerUniform("batch","u32").registerUniform("signalLength","u32").registerUniform("inner","u32").registerUniform("outputLength","u32").declareVariables(t,r),Ed=e=>{let{dataType:t,length:r,inputComponents:i,outputComponents:n,inverse:s,onesided:a}=e,u=at(t),l=s?1:-1,p=s?1/r:1,c=Na(r),m=g=>{let b=v("x",t,[1]),y=T("y",t,[1]),E=O=>{let z=`inBase + (${O}) * uniforms.inner * ${i}u`,P=`f32(${b.getByOffset(z)})`,V=i===2?`f32(${b.getByOffset(`${z} + 1u`)})`:"0.0";return`vec2<f32>(${P}, ${V})`},I;if(s&&a){let O=Math.floor(r/2)+1,z=r%2===0?`select(provided, provided - 1u, provided == ${O}u)`:"provided";I=`
    let provided = min(uniforms.signalLength, ${O}u);
    for (var i = local_idx; i < ${r}u; i += ${Er}u) {
      if (i < provided) { smem[i] = ${E("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();
    for (var k = local_idx + 1u; k < ${z}; k += ${Er}u) {
      let h = smem[k];
      smem[${r}u - k] = vec2<f32>(h.x, -h.y);
    }
    workgroupBarrier();`}else I=`
    let loadCount = min(uniforms.signalLength, ${r}u);
    for (var i = local_idx; i < ${r}u; i += ${Er}u) {
      if (i < loadCount) { smem[i] = ${E("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();`;let{code:$,resultOffset:_}=xd(c,r,l),C=p===1?`smem[${_}u + i]`:`smem[${_}u + i] * ${Ur(p)}`,A=n===2?y.setByOffset("off + 1u",`${u}(v.y)`):"";return`
  ${Wa(g,b,y)}
  var<workgroup> smem: array<vec2<f32>, ${2*Vn}>;
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${g.mainStart(Er)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${i}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${n}u;
    ${I}
${$}    for (var i = local_idx; i < uniforms.outputLength; i += ${Er}u) {
      let v = ${C};
      let off = outBase + i * uniforms.inner * ${n}u;
      ${y.setByOffset("off",`${u}(v.x)`)}
      ${A}
    }
  }`};return{name:"DFT",shaderCache:{hint:qa(e,"fft"),inputDependencies:["type"]},getShaderSource:m,getRunData:()=>({outputs:[{dims:e.outputDims,dataType:t}],programUniforms:Va(e),dispatchGroup:{x:e.batch}})}},Td=e=>{let{dataType:t,length:r,inputComponents:i,outputComponents:n,inverse:s,onesided:a}=e,u=at(t),l=s?1:-1,p=s?1/r:1,c=m=>{let g=v("x",t,[1]),b=T("y",t,[1]),y=C=>{let A=`inBase + (${C}) * uniforms.inner * ${i}u`,O=`f32(${g.getByOffset(A)})`,z=i===2?`f32(${g.getByOffset(`${A} + 1u`)})`:"0.0";return`vec2<f32>(${O}, ${z})`},E=s&&a?`fn spectrum(inBase: u32, k: u32) -> vec2<f32> {
    let provided = min(uniforms.signalLength, ${Math.floor(r/2)+1}u);
    if (k < provided) { return ${y("k")}; }
    let m = ${r}u - k;
    if (m < provided) {
      let h = ${y("m")};
      return vec2<f32>(h.x, -h.y);
    }
    return vec2<f32>(0.0, 0.0);
  }`:`fn spectrum(inBase: u32, n: u32) -> vec2<f32> {
    if (n < uniforms.signalLength) { return ${y("n")}; }
    return vec2<f32>(0.0, 0.0);
  }`,I=`
      let angle = ${Ur(l*Es)} * f32(knMod) / ${Ur(r)};
      acc += cmul(spectrum(inBase, n), vec2<f32>(cos(angle), sin(angle)));
      knMod += k;
      if (knMod >= ${r}u) { knMod -= ${r}u; }`,$=n===2?b.setByOffset("off + 1u",`${u}(v.y)`):"",_=p===1?"acc":`acc * ${Ur(p)}`;return`
  ${Wa(m,g,b)}
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${E}
  ${m.mainStart(Er)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${i}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${n}u;
    for (var k = local_idx; k < uniforms.outputLength; k += ${Er}u) {
      var acc = vec2<f32>(0.0, 0.0);
      var knMod = 0u;
      for (var n = 0u; n < ${r}u; n++) {${I}
      }
      let v = ${_};
      let off = outBase + k * uniforms.inner * ${n}u;
      ${b.setByOffset("off",`${u}(v.x)`)}
      ${$}
    }
  }`};return{name:"DFT",shaderCache:{hint:qa(e,"direct"),inputDependencies:["type"]},getShaderSource:c,getRunData:()=>({outputs:[{dims:e.outputDims,dataType:t}],programUniforms:Va(e),dispatchGroup:{x:e.batch}})}},Ga=e=>{if(!e||e.dataType===0)return;if(F.size(e.dims)!==1)throw new Error("DFT optional scalar inputs must have exactly 1 element.");if(e.dataType===6)return e.getInt32Array()[0];let t=Number(e.getBigInt64Array()[0]);if(!Number.isSafeInteger(t))throw new Error("DFT optional scalar inputs are out of JavaScript safe integer range.");return t},kd=e=>{if(!e||e.length<1)throw new Error("DFT requires at least 1 input.");let t=e[0].dims;if(t.length<2)throw new Error("DFT input must have at least 2 dimensions.");let r=t[t.length-1];if(r!==1&&r!==2)throw new Error("DFT input's innermost dimension must be 1 (real) or 2 (complex).")},Id=(e,t)=>{kd(e.inputs);let r=e.inputs[0],i=r.dims.length,n=t.inverse!==0,s=t.onesided!==0,a=Ga(e.inputs[1]);if(a!==void 0&&a<=0)throw new Error("dft_length must be greater than zero.");let u=F.normalizeAxis(Ga(e.inputs[2])??t.axis,i);if(u===i-1)throw new Error("DFT axis must refer to a signal dimension, not the innermost (real/imaginary) dimension.");if(n&&s&&r.dims[i-1]!==2)throw new Error("Inverse one-sided DFT (IRFFT) requires complex-valued input (innermost dimension 2).");let l=Sd(r,u,n,s,a);if(l.length<=0)throw new Error(`Invalid DFT length: ${l.length}`);let p=l.length<=Vn&&Na(l.length)!==void 0?Ed(l):Td(l);e.compute(p,{inputs:[0]})},Cd=e=>De({axis:e.axis??1,inverse:e.inverse??0,onesided:e.onesided??0})}),Ts,Wn,Ha,Ad,Od,Rd,zd,ja,Md,Pd,Dd,Im=S(()=>{"use strict";ce(),ye(),Qe(),N(),Ts="[a-zA-Z]|\\.\\.\\.",Wn="("+Ts+")+",Ha="^"+Wn+"$",Ad="("+Wn+",)*"+Wn,Od="^"+Ad+"$",Rd=class{constructor(e=-1){this.symbolToIndices=new Map,this.inputIndex=e}addSymbol(e,t){let r=this.symbolToIndices.get(e);r===void 0?r=[t]:r.push(t),this.symbolToIndices.set(e,r)}},zd=class{constructor(e,t){this.equation=t,this.hasEllipsis=!1,this.symbolToInfo=new Map,this.lhs=new Array,this.outputDims=[];let[r,i]=t.includes("->")?t.split("->",2):[t,""];if(!r.match(RegExp(Od)))throw new Error("Invalid LHS term");if(r.split(",").forEach((n,s)=>{let a=e[s].dims.slice();if(!n.match(RegExp(Ha)))throw new Error("Invalid LHS term");let u=this.processTerm(n,!0,a,s);this.lhs.push(u)}),i==="")i+=[...this.symbolToInfo.entries()].filter(([n,s])=>s.count===1||n==="...").map(([n])=>n).join("");else if(!i.match(RegExp(Wn)))throw new Error("Invalid RHS");i.match(RegExp(Ts,"g"))?.forEach(n=>{if(n==="...")this.outputDims=this.outputDims.concat(this.ellipsisDims);else{let s=this.symbolToInfo.get(n);if(s===void 0)throw new Error("Invalid RHS symbol");this.outputDims.push(s.dimValue)}}),this.rhs=this.processTerm(i,!1,this.outputDims)}addSymbol(e,t,r){let i=this.symbolToInfo.get(e);if(i!==void 0){if(i.dimValue!==t&&i.count!==1)throw new Error("Dimension mismatch");i.count++,i.inputIndices.push(r)}else i={count:1,dimValue:t,inputIndices:[r]};this.symbolToInfo.set(e,i)}processTerm(e,t,r,i=-1){let n=r.length,s=!1,a=[],u=0;if(!e.match(RegExp(Ha))&&!t&&e!=="")throw new Error("Invalid LHS term");let l=e.match(RegExp(Ts,"g")),p=new Rd(i);return l?.forEach((c,m)=>{if(c==="..."){if(s)throw new Error("Only one ellipsis is allowed per input term");s=!0;let g=n-l.length+1;if(g<0)throw new Error("Ellipsis out of bounds");if(a=r.slice(u,u+g),this.hasEllipsis){if(this.ellipsisDims.length!==a.length||this.ellipsisDims.toString()!==a.toString())throw new Error("Ellipsis dimensions mismatch")}else if(t)this.hasEllipsis=!0,this.ellipsisDims=a;else throw new Error("Ellipsis must be specified in the LHS");for(let b=0;b<a.length;b++){let y=String.fromCharCode(48+b);p.addSymbol(y,m+b),this.addSymbol(y,r[u++],i)}}else p.addSymbol(c,m+(this.hasEllipsis?this.ellipsisDims.length-1:0)),this.addSymbol(c,r[u++],i)}),p}},ja=e=>e+"_max",Md=(e,t,r,i)=>{let n=e.map(p=>p.length).map((p,c)=>v(`input${c}`,t,p)),s=F.size(i),a=T("output",t,i.length),u=[...r.symbolToInfo.keys()].filter(p=>!r.rhs.symbolToIndices.has(p)),l=p=>{let c=[],m="var prod = 1.0;",g="var sum = 0.0;",b="sum += prod;",y=[],E=[],I=[],$=[],_=r.symbolToInfo.size===r.rhs.symbolToIndices.size;r.symbolToInfo.forEach((A,O)=>{if(r.rhs.symbolToIndices.has(O)){let z=r.rhs.symbolToIndices.get(O)?.[0];z!==void 0&&r.lhs.forEach((P,V)=>{if(A.inputIndices.includes(V)){let Q=P.symbolToIndices.get(O);if(Q===void 0)throw new Error("Invalid symbol error");Q.forEach(re=>{c.push(`${n[V].indicesSet(`input${V}Indices`,re,a.indicesGet("outputIndices",z))}`)})}})}else r.lhs.forEach((z,P)=>{if(A.inputIndices.includes(P)){let V=z.symbolToIndices.get(O);if(V===void 0)throw new Error("Invalid symbol error");V.forEach(Q=>{y.push(`${n[P].indicesSet(`input${P}Indices`,Q,`${O}`)}`)}),$.push(`prod *= ${n[P].getByIndices(`input${P}Indices`)};`)}}),E.push(`for(var ${O}: u32 = 0; ${O} < uniforms.${ja(O)}; ${O}++) {`),I.push("}")});let C=_?[...c,`let sum = ${n.map((A,O)=>A.getByIndices(`input${O}Indices`)).join(" * ")};`]:[...c,g,...E,...y,m,...$,b,...I];return`
            ${p.registerUniforms(u.map(A=>({name:`${ja(A)}`,type:"u32"}))).registerUniform("outputSize","u32").declareVariables(...n,a)}

            ${p.mainStart()}
            ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
            var outputIndices = ${a.offsetToIndices("global_idx")};
            ${n.map((A,O)=>`var input${O}Indices: ${n[O].type.indices};`).join(`
`)}
            ${C.join(`
`)};
            ${a.setByOffset("global_idx","sum")};
          }`};return{name:"Einsum",shaderCache:{hint:r.equation,inputDependencies:e.map(()=>"rank")},getRunData:()=>{let p=u.filter(m=>r.symbolToInfo.has(m)).map(m=>({type:12,data:r.symbolToInfo.get(m)?.dimValue||0}));p.push({type:12,data:s});let c=e.map((m,g)=>[...pe(m)]).reduce((m,g)=>m.concat(g),p);return c.push(...pe(i)),{outputs:[{dims:i,dataType:t}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:c}},getShaderSource:l}},Pd=(e,t)=>{let r=new zd(e.inputs,t.equation),i=r.outputDims,n=e.inputs.map((s,a)=>s.dims);e.compute(Md(n,e.inputs[0].dataType,r,i))},Dd=e=>{let t=e.equation.replace(/\s+/g,"");return De({equation:t})}}),Bd,Ka,Ud,Fd,Ld,Cm=S(()=>{"use strict";ce(),ye(),N(),Bd=e=>{if(!e||e.length!==2)throw new Error("Expand requires 2 input.");let t=e[0].dims,r=Array.from(e[1].getBigInt64Array(),Number),i=r.length<t.length?0:r.length-t.length,n=t.length<r.length?0:t.length-r.length;for(;i<r.length&&n<t.length;++i,++n)if(r[i]!==t[n]&&r[i]!==1&&t[n]!==1)throw new Error("Expand requires shape to be broadcastable to input")},Ka=(e,t)=>{let r=e.length-t.length,i=[];for(let n=0;n<r;++n)i.push(e[n]);for(let n=0;n<t.length;++n)i.push(t[n]===1?e[n+r]:t[n]);return i},Ud=(e,t)=>e.length>t.length?Ka(e,t):Ka(t,e),Fd=e=>{let t=e[0].dims,r=Array.from(e[1].getBigInt64Array(),Number),i=Ud(t,r),n=e[0].dataType,s=n===9||F.size(t)===1,a=n===9||t.length>0&&t[t.length-1]%4===0?4:1,u=s||i.length>0&&i[i.length-1]%4===0?4:1,l=Math.ceil(F.size(i)/u),p=m=>{let g=v("input",n,t.length,a),b=T("output",n,i.length,u),y;if(n===9){let E=(I,$,_="")=>`
          let outputIndices${$} = ${b.offsetToIndices(`outputOffset + ${$}u`)};
          let offset${$} = ${g.broadcastedIndicesToOffset(`outputIndices${$}`,b)};
          let index${$} = offset${$} / 4u;
          let component${$} = offset${$} % 4u;
          ${I}[${$}] = ${_}(${g.getByOffset(`index${$}`)}[component${$}]);
        `;y=`
        let outputOffset = global_idx * ${u};
        var data = vec4<u32>(0);
        ${E("data",0,"u32")}
        ${E("data",1,"u32")}
        ${E("data",2,"u32")}
        ${E("data",3,"u32")}
        ${b.setByOffset("global_idx","data")}
      }`}else y=`
        let outputIndices = ${b.offsetToIndices(`global_idx * ${u}`)};
        let inputOffset = ${g.broadcastedIndicesToOffset("outputIndices",b)};
        let data = ${b.type.value}(${g.getByOffset(`inputOffset / ${a}`)});
        ${b.setByOffset("global_idx","data")}
      }`;return`
    ${m.registerUniform("vec_size","u32").declareVariables(g,b)}
    ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
    ${y}`},c=[{type:12,data:l},...pe(t,i)];return{name:"Expand",shaderCache:{hint:`${i.length};${a}${u}`,inputDependencies:["rank"]},getShaderSource:p,getRunData:()=>({outputs:[{dims:i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:c})}},Ld=e=>{Bd(e.inputs),e.compute(Fd(e.inputs),{inputs:[0]})}}),Nd,qd,Am=S(()=>{"use strict";ce(),ye(),N(),Ea(),Nd=e=>{let t=e[0].dataType,r=F.size(e[0].dims),i=F.size(e[1].dims),n=i%4===0,s=a=>{let u=v("x",t,[1],4),l=v("bias",t,[1],4),p=T("y",t,[1],4),c=[{name:"output_vec_size",type:"u32"},{name:"bias_size",type:"u32"}],m=b=>`
      let bias${b}_offset: u32 = (global_idx * 4 + ${b}) % uniforms.bias_size;
      let bias${b} = ${l.getByOffset(`bias${b}_offset / 4`)}[bias${b}_offset % 4];`,g=n?`
      let bias = ${l.getByOffset("global_idx % (uniforms.bias_size / 4)")};`:`${m(0)}${m(1)}${m(2)}${m(3)}
      let bias = ${u.type.value}(bias0, bias1, bias2, bias3);`;return`${a.registerUniforms(c).declareVariables(u,l,p)}

    ${xa(at(t))}

    ${a.mainStart(xr)}
      ${a.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_vec_size")}

      let x = ${u.getByOffset("global_idx")};
      ${g}
      let x_in = x + bias;
      ${p.setByOffset("global_idx",Sa("x_in"))}
    }`};return{name:"FastGeluWithBias",shaderCache:{hint:`${n}`,inputDependencies:["type","type"]},getShaderSource:s,getRunData:a=>({outputs:[{dims:a[0].dims,dataType:a[0].dataType}],programUniforms:[{type:12,data:Math.ceil(r/4)},{type:12,data:i}],dispatchGroup:{x:Math.ceil(r/xr/4)}})}},qd=e=>{e.inputs.length<2||F.size(e.inputs[1].dims)===0?gl(e):e.compute(Nd(e.inputs))}}),Vd,Wd,Gd,Hd,Om=S(()=>{"use strict";ce(),ye(),Qe(),N(),Vd=e=>{if(!e||e.length!==2)throw new Error("Gather requires 2 inputs.")},Wd=(e,t)=>{let r=e[0].dims,i=e[1].dims,n=r.length,s=F.normalizeAxis(t.axis,n),a=r.slice(0);a.splice(s,1,...i);let u=r[s],l=e[0].dataType===9?4:1,p=Math.ceil(F.size(a)/l),c=[{type:12,data:p},{type:6,data:u},{type:12,data:s},...pe(e[0].dims,e[1].dims,a)],m=g=>{let b=v("data",e[0].dataType,e[0].dims.length,l),y=v("inputIndices",e[1].dataType,e[1].dims.length),E=T("output",e[0].dataType,a.length,l),I=_=>{let C=i.length,A=`var indicesIndices${_}  = ${y.type.indices}(0);`;for(let O=0;O<C;O++)A+=`${C>1?`indicesIndices${_}[${O}]`:`indicesIndices${_}`} = ${a.length>1?`outputIndices${_}[uniforms.axis + ${O}]`:`outputIndices${_}`};`;A+=`
          var idx${_} = ${y.getByIndices(`indicesIndices${_}`)};
          if (idx${_} < 0) {
            idx${_} = idx${_} + uniforms.axisDimLimit;
          }
          var dataIndices${_} : ${b.type.indices};
        `;for(let O=0,z=0;O<n;O++)O===s?(A+=`${n>1?`dataIndices${_}[${O}]`:`dataIndices${_}`} = u32(idx${_});`,z+=C):(A+=`${n>1?`dataIndices${_}[${O}]`:`dataIndices${_}`} = ${a.length>1?`outputIndices${_}[${z}]`:`outputIndices${_}`};`,z++);return A},$;if(e[0].dataType===9){let _=(C,A,O="")=>`
          let outputIndices${A} = ${E.offsetToIndices(`outputOffset + ${A}u`)};
          ${I(A)};
          let offset${A} = ${b.indicesToOffset(`dataIndices${A}`)};
          let index${A} = offset${A} / 4u;
          let component${A} = offset${A} % 4u;
          ${C}[${A}] = ${O}(${b.getByOffset(`index${A}`)}[component${A}]);
        `;$=`
        let outputOffset = global_idx * ${l};
        var value = vec4<u32>(0);
        ${_("value",0,"u32")}
        ${_("value",1,"u32")}
        ${_("value",2,"u32")}
        ${_("value",3,"u32")}
        ${E.setByOffset("global_idx","value")}
      `}else $=`
      let outputIndices = ${E.offsetToIndices("global_idx")};
      ${I("")};
      let value = ${b.getByIndices("dataIndices")};
      ${E.setByOffset("global_idx","value")};
      `;return`
      ${g.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(b,y,E)}
      ${g.mainStart()}
        ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        ${$}
      }`};return{name:"Gather",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:a,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(p/64)},programUniforms:c}),getShaderSource:m}},Gd=e=>De({axis:e.axis}),Hd=(e,t)=>{let r=e.inputs;Vd(r),e.compute(Wd(e.inputs,t))}}),jd,Kd,Qd,Rm=S(()=>{"use strict";ce(),ye(),N(),jd=(e,t,r,i,n,s,a,u,l)=>{let p=[{type:12,data:s},{type:12,data:i},{type:12,data:n},{type:12,data:r},{type:12,data:a},{type:12,data:u},{type:12,data:l}],c=[s];p.push(...pe(t.dims,c));let m=g=>{let b=v("indices_data",t.dataType,t.dims.length),y=T("input_slice_offsets_data",12,1,1),E=[b,y],I=[{name:"output_size",type:"u32"},{name:"batch_dims",type:"u32"},{name:"input_dims",type:"u32",length:n.length},{name:"sizes_from_slice_dims_data",type:"u32",length:r.length},{name:"num_slices_per_batch",type:"u32"},{name:"input_batch_stride",type:"u32"},{name:"num_slice_dims",type:"u32"}];return`
  ${g.registerUniforms(I).declareVariables(...E)}
  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let batch_idx = global_idx / uniforms.num_slices_per_batch;
    let base_offset = batch_idx * uniforms.input_batch_stride;

    let slice_indices_base_offset = global_idx * uniforms.num_slice_dims;
    var relative_slice_offset = 0;
    for (var dim_idx = 0u; dim_idx < uniforms.num_slice_dims; dim_idx ++) {
      var index = i32(indices_data[dim_idx + slice_indices_base_offset].x);
      let input_dim_idx = uniforms.batch_dims + dim_idx;
      if (index < 0) {
        ${n.length===1?"index += i32(uniforms.input_dims);":"index += i32(uniforms.input_dims[input_dim_idx]);"}
      }
      ${r.length===1?"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data);":"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data[dim_idx]);"}
    }

    input_slice_offsets_data[global_idx] =  base_offset + u32(relative_slice_offset);
  }`};return e.compute({name:"computeSliceOffsets",shaderCache:{hint:`${n.length}_${r.length}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:c,dataType:e.inputs[1].dataType}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:p}),getShaderSource:m},{inputs:[t],outputs:[-1]})[0]},Kd=(e,t)=>{let r=e.inputs,i=r[0].dims,n=r[0].dataType,s=r[1].dims,a=s[s.length-1],u=F.sizeToDimension(s,s.length-1),l=F.sizeFromDimension(i,t.batchDims+a),p=F.sizeToDimension(i,t.batchDims),c=F.sizeFromDimension(i,t.batchDims),m=u/p,g=new Array(a),b=l;for(let A=0;A<a;++A)g[a-1-A]=b,b*=i[t.batchDims+a-1-A];let y=jd(e,r[1],g,t.batchDims,i,u,m,c,a),E=t.batchDims+a;if(E>i.length)throw new Error("last dimension of indices must not be larger than rank of input tensor");let I=s.slice(0,-1).concat(i.slice(E)),$=F.size(I),_=[{type:12,data:$},{type:12,data:l},...pe(r[0].dims,y.dims,I)],C=A=>{let O=v("data",r[0].dataType,r[0].dims.length),z=v("slice_offsets",12,y.dims.length),P=T("output",r[0].dataType,I.length);return`
          ${A.registerUniform("output_size","u32").registerUniform("slice_size","u32").declareVariables(O,z,P)}
            ${A.mainStart()}
            ${A.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let slice_offset = slice_offsets[global_idx / uniforms.slice_size];
          output[global_idx] = data[u32(slice_offset) + global_idx % uniforms.slice_size];
        }`};e.compute({name:"GatherND",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:I,dataType:n}],dispatchGroup:{x:Math.ceil($/64)},programUniforms:_}),getShaderSource:C},{inputs:[r[0],y]})},Qd=e=>({batchDims:e.batch_dims,cacheKey:""})}),Zd,Xd,Yd,Jd,zm=S(()=>{"use strict";ce(),ye(),Qe(),N(),Zd=(e,t)=>{if(e.length<3||e.length>4)throw new Error("GatherBlockQuantized requires 3 or 4 inputs.");let r=F.normalizeAxis(t.quantizeAxis,e[0].dims.length),i=t.blockSize,n=e[0],s=e[2],a=e.length===4?e[3]:void 0;if(s.dims.length!==n.dims.length||!n.dims.map((u,l)=>l===r?Math.ceil(u/i)===s.dims[l]:u===s.dims[l]).reduce((u,l)=>u&&l,!0))throw new Error("Scales must have the same rank as the input tensor and the dims should match except on gatherAxis.");if(a){if(a.dataType!==n.dataType)throw new Error("Zero point must have the same data type as the input tensor.");if(a.dims.length!==s.dims.length||!a.dims.map((u,l)=>u===s.dims[l]).reduce((u,l)=>u&&l,!0))throw new Error("Zero point must have the same rank as the input tensor and the dims should match except on quantizeAxis.")}},Xd=(e,t)=>{let r=e[0].dims,i=e[1].dims,n=r.length,s=F.normalizeAxis(t.gatherAxis,n),a=F.normalizeAxis(t.quantizeAxis,n),u=r.slice(0);u.splice(s,1,...i);let l=F.size(u),p=e[2].dataType,c=e[0].dataType===22,m=[{type:12,data:l},{type:12,data:a},{type:12,data:s},{type:12,data:t.blockSize},...pe(...e.map((b,y)=>b.dims),u)],g=b=>{let y=v("data",e[0].dataType,e[0].dims.length),E=v("inputIndices",e[1].dataType,e[1].dims.length),I=v("scales",e[2].dataType,e[2].dims.length),$=e.length>3?v("zeroPoint",e[3].dataType,e[3].dims.length):void 0,_=T("output",p,u.length),C=[y,E,I];$&&C.push($);let A=[{name:"output_size",type:"u32"},{name:"quantize_axis",type:"u32"},{name:"gather_axis",type:"u32"},{name:"block_size",type:"u32"}];return`
        ${b.registerUniforms(A).declareVariables(...C,_)}
        ${b.mainStart()}
        let output_indices = ${_.offsetToIndices("global_idx")};
        var indices_indices = ${E.type.indices}(0);
        ${i.length>1?`
          for (var i: u32 = 0; i < ${i.length}; i++) {
            let index = ${_.indicesGet("output_indices","uniforms.gather_axis + i")};
            ${E.indicesSet("indices_indices","i","index")};
          }`:`indices_indices = ${_.indicesGet("output_indices","uniforms.gather_axis")};`};
        var data_indices = ${y.type.indices}(0);
        for (var i: u32 = 0; i < uniforms.gather_axis; i++) {
          let index = ${_.indicesGet("output_indices","i")};
          ${y.indicesSet("data_indices","i","index")};
        }
        var index_from_indices = ${E.getByIndices("indices_indices")};
        if (index_from_indices < 0) {
          index_from_indices += ${r[s]};
        }
        ${y.indicesSet("data_indices","uniforms.gather_axis","u32(index_from_indices)")};
        for (var i = uniforms.gather_axis + 1; i < ${u.length}; i++) {
          let index = ${_.indicesGet("output_indices",`i + ${i.length} - 1`)};
          ${y.indicesSet("data_indices","i","index")};
        }
        let data_offset = ${y.indicesToOffset("data_indices")};
        let data_index = data_offset % 8;
        // Convert 4-bit packed data to 8-bit packed data.
        let packed_4bit_quantized_data = ${y.getByOffset("data_offset / 8")};
        let packed_8bit_quantized_data = (packed_4bit_quantized_data >> (4 * (data_index % 2))) & 0x0f0f0f0f;
        let quantized_data_vec = ${c?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_quantized_data));
        let quantized_data = quantized_data_vec[data_index / 2];
        var scale_indices = data_indices;
        let quantize_axis_index = ${I.indicesGet("data_indices","uniforms.quantize_axis")} / uniforms.block_size;
        ${I.indicesSet("scale_indices","uniforms.quantize_axis","quantize_axis_index")};
        var scale = ${I.getByIndices("scale_indices")};
        ${$?`
              let zero_point_indices = scale_indices;
              let zero_point_offset = ${$.indicesToOffset("zero_point_indices")};
              let zero_point_index = zero_point_offset % 8;
              let packed_4bit_zero_points = ${$.getByOffset("zero_point_offset / 8")};
              let packed_8bit_zero_points = (packed_4bit_zero_points >> (4 * (zero_point_index % 2))) & 0x0f0f0f0f;
              let zero_point_vec = ${c?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_zero_points));
              let zero_point = zero_point_vec[zero_point_index / 2];`:"var zero_point = 0"};
        let dequantized_data = ${at(p)}(quantized_data - zero_point) * scale;
        ${_.setByOffset("global_idx","dequantized_data")};
    }`};return{name:"GatherBlockQuantized",shaderCache:{hint:`${t.cacheKey};${e.filter((b,y)=>y!==1).map(b=>b.dims.join("_")).join(";")}`,inputDependencies:Array.from({length:e.length},(b,y)=>"rank")},getRunData:()=>({outputs:[{dims:u,dataType:p}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:m}),getShaderSource:g}},Yd=(e,t)=>{let r=e.inputs;Zd(r,t),e.compute(Xd(e.inputs,t))},Jd=e=>De({blockSize:e.blockSize,gatherAxis:e.gatherAxis,quantizeAxis:e.quantizeAxis})}),ep,tp,rp,ip,Mm=S(()=>{"use strict";ce(),ye(),Qe(),N(),ep=e=>{if(!e||e.length!==2)throw new Error("GatherElements requires 2 inputs.");if(e[0].dims.length<1)throw new Error("GatherElements requires that the data input be rank >= 1.");if(e[0].dims.length!==e[1].dims.length)throw new Error(`GatherElements requires that the data input and
                     indices input tensors be of same rank.`)},tp=(e,t)=>{let r=e[0].dims,i=e[0].dataType,n=r.length,s=e[1].dims,a=e[1].dataType,u=F.normalizeAxis(t.axis,n),l=r[u],p=s.slice(0),c=F.size(p),m=v("input",i,n),g=v("indicesInput",a,s.length),b=T("output",i,p.length),y=[{type:12,data:c},{type:6,data:l},{type:12,data:u}];return y.push(...pe(r,s,p)),{name:"GatherElements",shaderCache:{inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:p,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:y}),getShaderSource:E=>`
      ${E.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(m,g,b)}
      ${E.mainStart()}
      ${E.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

      let outputIndices = ${b.offsetToIndices("global_idx")};

      var idx = ${g.getByOffset("global_idx")};
      if (idx < 0) {
        idx = idx + uniforms.axisDimLimit;
      }
      var inputIndices = ${m.type.indices}(outputIndices);
      ${m.indicesSet("inputIndices","uniforms.axis","u32(idx)")};
      let value = ${m.getByIndices("inputIndices")};

      ${b.setByOffset("global_idx","value")};
  }`}},rp=e=>De({axis:e.axis}),ip=(e,t)=>{let r=e.inputs;ep(r),e.compute(tp(e.inputs,t))}}),np,sp,ap,op,Pm=S(()=>{"use strict";ce(),ye(),N(),np=e=>{if(!e)throw new Error("Input is missing");if(e.length<2||e.length>3)throw new Error("Invaid input number.");if(e.length===3&&e[2].dims.length>2)throw new Error("Invalid input shape of C");if(e[0].dataType!==e[1].dataType||e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("Input types are mismatched")},sp=(e,t)=>{let r=e[0].dims.slice(),i=e[1].dims.slice(),[n,s,a]=In.getShapeOfGemmResult(r,t.transA,i,t.transB,e.length===3?e[2].dims:void 0),u=[n,s];if(!u)throw new Error("Can't use gemm on the given tensors");let l=16,p=Math.ceil(s/l),c=Math.ceil(n/l),m=!0,g=F.size(u),b=[{type:12,data:m?p:g},{type:12,data:n},{type:12,data:s},{type:12,data:a},{type:1,data:t.alpha},{type:1,data:t.beta}],y=["type","type"];e.length===3&&(b.push(...pe(e[2].dims)),y.push("rank")),b.push(...pe(u));let E=$=>{let _="";t.transA&&t.transB?_="value += a[k * uniforms.M + m] * b[n * uniforms.K + k];":t.transA&&!t.transB?_="value += a[k * uniforms.M + m] * b[k * uniforms.N + n];":!t.transA&&t.transB?_="value += a[m * uniforms.K + k] * b[n * uniforms.K + k];":!t.transA&&!t.transB&&(_="value += a[m * uniforms.K + k] * b[k * uniforms.N + n];");let C=t.alpha===1?"":"value *= uniforms.alpha;",A=v("a",e[0].dataType,e[0].dims),O=v("b",e[1].dataType,e[1].dims),z=A.type.value,P=null,V=[A,O];e.length===3&&(P=v("c",e[2].dataType,e[2].dims.length),V.push(P));let Q=T("output",e[0].dataType,u.length);V.push(Q);let re=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}];return`
  ${$.registerUniforms(re).declareVariables(...V)}

  ${$.mainStart()}
    ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let m = global_idx / uniforms.N;
    let n = global_idx % uniforms.N;

    var value = ${z}(0);
    for (var k: u32 = 0u; k < uniforms.K; k++) {
      ${_}
    }

    ${C}
    ${P!=null?`let cOffset = ${P.broadcastedIndicesToOffset("vec2(m, n)",Q)}; value += ${z}(uniforms.beta) * ${P.getByOffset("cOffset")};`:""}
    output[global_idx] = value;
  }`},I=$=>{let _=v("a",e[0].dataType,e[0].dims),C=v("b",e[1].dataType,e[1].dims),A=null,O=[_,C];e.length===3&&(A=v("c",e[2].dataType,e[2].dims.length),O.push(A));let z=T("output",e[0].dataType,u.length);O.push(z);let P=[{name:"num_tile_n",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}],V="",Q="";t.transA&&t.transB?(Q=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${_.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${C.type.value}(0);
      }
      `,V="value += tile_a[k][local_id.y] * tile_b[local_id.x][k];"):t.transA&&!t.transB?(Q=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${_.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${C.type.value}(0);
      }
      `,V="value += tile_a[k][local_id.y] * tile_b[k][local_id.x];"):!t.transA&&t.transB?(Q=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${_.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${C.type.value}(0);
      }
      `,V="value += tile_a[local_id.y][k] * tile_b[local_id.x][k];"):!t.transA&&!t.transB&&(Q=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${_.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${C.type.value}(0);
      }
      `,V="value += tile_a[local_id.y][k] * tile_b[k][local_id.x];");let re=t.alpha===1?"":"value *= uniforms.alpha;";return`
  ${$.registerUniforms(P).declareVariables(...O)}
  var<workgroup> tile_a: array<array<${_.type.storage}, ${l}>, ${l}>;
  var<workgroup> tile_b: array<array<${C.type.storage}, ${l}>, ${l}>;
  ${$.mainStart([l,l,1])}
    let tile_col_start = (workgroup_index % uniforms.num_tile_n) * ${l};
    let tile_row_start = (workgroup_index / uniforms.num_tile_n) * ${l};
    let num_tiles = (uniforms.K - 1) / ${l} + 1;
    var k_start = 0u;
    var value = ${z.type.value}(0);
    for (var t: u32 = 0u; t < num_tiles; t++) {
      ${Q}
      k_start = k_start + ${l};
      workgroupBarrier();

      for (var k: u32 = 0u; k < ${l}; k++) {
        ${V}
      }
      workgroupBarrier();
    }

    ${re}
    let m = tile_row_start + local_id.y;
    let n = tile_col_start + local_id.x;
    ${A!=null?`let cOffset = ${A.broadcastedIndicesToOffset("vec2(m, n)",z)}; value += ${z.type.value}(uniforms.beta) * ${A.getByOffset("cOffset")};`:""}
    if (m < uniforms.M && n < uniforms.N) {
      output[m * uniforms.N + n] = value;
    }
  }`};return m?{name:"GemmShared",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:u,dataType:e[0].dataType}],dispatchGroup:{x:p*c},programUniforms:b}),getShaderSource:I}:{name:"Gemm",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:u,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:b}),getShaderSource:E}},ap=e=>{let t=e.transA,r=e.transB,i=e.alpha,n=e.beta;return{transA:t,transB:r,alpha:i,beta:n,cacheKey:`${e.transA};${e.transB};${e.alpha===1}`}},op=(e,t)=>{np(e.inputs),e.compute(sp(e.inputs,t))}}),dr,Tr,Si,Ei,up,lp,dp,pp,cp,hp,fp,mp,gp,yp,Dm=S(()=>{"use strict";ce(),ye(),Qe(),N(),[dr,Tr,Si,Ei]=[0,1,2,3],up=e=>{if(e[0].dims.length!==4)throw new Error("only 4-D tensor is supported.");if(e[0].dims.length!==e[1].dims.length)throw new Error("input dimensions must be equal to grid dimensions");if(e[0].dims.length-2!==e[1].dims[e[1].dims.length-1])throw new Error(`last dimension of grid must be equal to ${e[0].dims.length-2}`);if(e[0].dims[0]!==e[1].dims[0])throw new Error("grid batch size must match input batch size")},lp=`
  fn gs_get_cubic_coeffs(x: f32) -> vec4<f32> {
    let cubic_alpha = -0.75f;
    let x_abs = abs(x);
    var coeffs: vec4<f32>;
    coeffs[0] = (((cubic_alpha * (x_abs + 1) - 5 * cubic_alpha) * (x_abs + 1) + 8 * cubic_alpha) * (x_abs + 1) - 4 * cubic_alpha);
    coeffs[1] = (((cubic_alpha + 2) * x_abs - (cubic_alpha + 3)) * x_abs * x_abs + 1);
    coeffs[2] = (((cubic_alpha + 2) * (1 - x_abs) - (cubic_alpha + 3)) * (1 - x_abs) * (1 - x_abs) + 1);
    coeffs[3] = (((cubic_alpha * (2 - x_abs) - 5 * cubic_alpha) * (2 - x_abs) + 8 * cubic_alpha) * (2 - x_abs) - 4 * cubic_alpha);
    return coeffs;
  }
`,dp=e=>`
  fn gs_bicubic_interpolate(p: mat4x4<${e}>, x: f32, y: f32) -> ${e} {
    var v: vec4<f32>;
    var coeffs = gs_get_cubic_coeffs(x);
    for (var i = 0; i < 4; i++) {
      v[i] = coeffs[0] * p[i][0] + coeffs[1] * p[i][1] + coeffs[2] * p[i][2] + coeffs[3] * p[i][3];
    }
    coeffs = gs_get_cubic_coeffs(y);
    let pixel = ${e}(coeffs[0] * v[0] + coeffs[1] * v[1] + coeffs[2] * v[2] + coeffs[3] * v[3]);
    return pixel;
  }
`,pp=e=>`
  fn gs_denormalize(n: f32, length: i32) -> f32 {
    ${e.alignCorners===0?`
    // alignCorners: false => [-1, 1] to [-0.5, length - 0.5]
    return ((n + 1.0) * f32(length) - 1.0) / 2.0;
    `:`
    // alignCorners: true => [-1, 1] to [0, length - 1]
    return (n + 1.0) / 2.0 * (f32(length - 1));
    `}
  }
`,cp=e=>`
  ${e.paddingMode==="reflection"?`
      fn gs_reflect(x: i32, x_min: f32, x_max: f32) -> u32 {
        var dx = 0.0;
        var fx = f32(x);
        let range = x_max - x_min;
        if (fx < x_min) {
          dx = x_min - fx;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_min + r;
          } else {
            fx = x_max - r;
          }
        } else if (fx > x_max) {
          dx = fx - x_max;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_max - r;
          } else {
            fx = x_min + r;
          }
        }
        return u32(fx);
      }`:""}
`,hp=(e,t,r)=>`
  fn pixel_at_grid(r: i32, c: i32, H: i32, W: i32, batch: u32, channel: u32, border: vec4<f32>) -> ${t} {
     var pixel = ${t}(0);
     var indices = vec4<u32>(0);
     indices[${dr}] = batch;
     indices[${Tr}] = channel;`+(()=>{switch(r.paddingMode){case"zeros":return`
          if (r >= 0 && r < H && c >=0 && c < W) {
            indices[${Si}] = u32(r);
            indices[${Ei}] = u32(c);
          } else {
            return ${t}(0);
          }
        `;case"border":return`
          indices[${Si}] = u32(clamp(r, 0, H - 1));
          indices[${Ei}] = u32(clamp(c, 0, W - 1));
        `;case"reflection":return`
          indices[${Si}] = gs_reflect(r, border[1], border[3]);
          indices[${Ei}] = gs_reflect(c, border[0], border[2]);
        `;default:throw new Error(`padding mode ${r.paddingMode} is not supported`)}})()+`
    return ${e.getByIndices("indices")};
  }
`,fp=(e,t,r)=>(()=>{switch(r.mode){case"nearest":return`
          let result = pixel_at_grid(i32(round(y)), i32(round(x)), H_in, W_in, indices[${dr}], indices[${Tr}], border);
        `;case"bilinear":return`
          let x1 = i32(floor(x));
          let y1 = i32(floor(y));
          let x2 = x1 + 1;
          let y2 = y1 + 1;

          let p11 = pixel_at_grid(y1, x1, H_in, W_in, indices[${dr}], indices[${Tr}], border);
          let p12 = pixel_at_grid(y1, x2, H_in, W_in, indices[${dr}], indices[${Tr}], border);
          let p21 = pixel_at_grid(y2, x1, H_in, W_in, indices[${dr}], indices[${Tr}], border);
          let p22 = pixel_at_grid(y2, x2, H_in, W_in, indices[${dr}], indices[${Tr}], border);

          let dx2 = ${t}(f32(x2) - x);
          let dx1 = ${t}(x - f32(x1));
          let dy2 = ${t}(f32(y2) - y);
          let dy1 = ${t}(y - f32(y1));
          let result = dy2 * (dx2 * p11 + dx1 * p12) + dy1 * (dx2 * p21 + dx1 * p22);
        `;case"bicubic":return`
          let x0 = i32(floor(x)) - 1;
          let y0 = i32(floor(y)) - 1;
          var p: mat4x4<${t}>;
          for (var h = 0; h < 4; h++) {
            for (var w = 0; w < 4; w++) {
              p[h][w] = pixel_at_grid(h + y0, w + x0, H_in, W_in, indices[${dr}], indices[${Tr}], border);
            }
          }

          let dx = x - f32(x0 + 1);
          let dy = y - f32(y0 + 1);
          let result = gs_bicubic_interpolate(p, dx, dy);
        `;default:throw new Error(`mode ${r.mode} is not supported`)}})()+`${e.setByOffset("global_idx","result")}`,mp=(e,t)=>{let r=v("x",e[0].dataType,e[0].dims.length),i=[e[1].dims[0],e[1].dims[1],e[1].dims[2]],n=v("grid",e[1].dataType,i.length,2),s=[e[0].dims[0],e[0].dims[1],e[1].dims[1],e[1].dims[2]];t.format==="NHWC"&&(s=[e[0].dims[0],e[1].dims[1],e[1].dims[2],e[0].dims[3]],[dr,Tr,Si,Ei]=[0,3,1,2]);let a=T("output",e[0].dataType,s.length),u=r.type.value,l=F.size(s),p=[{type:12,data:l},...pe(e[0].dims,i,s)],c=m=>`
  ${m.registerUniform("output_size","u32").declareVariables(r,n,a)}
  ${lp}
  ${dp(u)}
  ${pp(t)}
  ${cp(t)}
  ${hp(r,u,t)}

  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let H_in = i32(uniforms.x_shape[${Si}]);
      let W_in = i32(uniforms.x_shape[${Ei}]);

      ${t.alignCorners===0?`
      let x_min = -0.5;
      let x_max = f32(W_in) - 0.5;
      let y_min = -0.5;
      let y_max = f32(H_in) - 0.5;
      `:`
      let x_min = 0.0;
      let x_max = f32(W_in) - 1.0;
      let y_min = 0.0;
      let y_max = f32(H_in) - 1.0;
      `};
      let border = vec4<f32>(x_min, y_min, x_max, y_max);

      let indices = ${a.offsetToIndices("global_idx")};
      var grid_indices = vec3<u32>(indices[${dr}], indices[${Si}], indices[${Ei}]);
      let nxy = ${n.getByIndices("grid_indices")};
      var x = gs_denormalize(f32(nxy[0]), W_in);
      var y = gs_denormalize(f32(nxy[1]), H_in);

      ${fp(a,u,t)}
  }`;return{name:"GridSample",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:["type","type"]},getRunData:m=>{let g=F.size(s);return{outputs:[{dims:s,dataType:m[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:p}},getShaderSource:c}},gp=(e,t)=>{up(e.inputs),e.compute(mp(e.inputs,t))},yp=e=>De({alignCorners:e.align_corners,mode:e.mode,paddingMode:e.padding_mode,format:e.format})}),Rt,wp,bp,Qa,_p,Gn,vp,$p=S(()=>{"use strict";ce(),ye(),Qe(),Ni(),va(),N(),Se(),Rt=(e,t)=>e.length>t&&e[t].dims.length>0?e[t]:void 0,wp=(e,t)=>{let r=e[0],i=Rt(e,1),n=Rt(e,2),s=Rt(e,3),a=Rt(e,4),u=Rt(e,5),l=Rt(e,6),p=Rt(e,7);if(r.dims.length!==3&&r.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let c=r.dims[0],m=r.dims[1],g=r.dims.length===3?r.dims[2]:t.numHeads*r.dims[4],b=m,y=0,E=0,I=Math.floor(g/t.numHeads);if(l&&p&&F.size(l.dims)&&F.size(p.dims)){if(l.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(l.dims[0]!==c||l.dims[1]!==t.numHeads||l.dims[3]!==I)throw new Error('Input "past_key" shape (batch_size, num_heads, past_sequence_length, head_size)');if(p.dims[0]!==c||p.dims[1]!==t.numHeads||p.dims[3]!==I)throw new Error('Input "past_value" shape (batch_size, num_heads, past_sequence_length, head_size)');if(l.dims[2]!==p.dims[2])throw new Error('Input "past_key" and "past_value" shall have same dim 2 (past_sequence_length)');if(p.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');y=l.dims[2],E=l.dims[2]}else if(l&&F.size(l.dims)||p&&F.size(p.dims))throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let $;if(i&&F.size(i.dims)>0){if(r.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(i.dims.length<3||i.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(r.dims[0]!==i.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(i.dims.length===3){if(i.dims[2]!==r.dims[2])throw new Error('Input "query" and "key" shall have same dim 2 (hidden_size)');$=2,b=i.dims[1]}else if(i.dims.length===5){if(i.dims[2]!==t.numHeads||i.dims[3]!==2||i.dims[4]!==I)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(n)throw new Error('Expect "value" be none when "key" has packed kv format.');$=5,b=i.dims[1]}else{if(i.dims[1]!==t.numHeads||i.dims[3]!==I)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');$=0,b=i.dims[2]}}else{if(r.dims.length!==5)throw new Error('Input "query" is expected to have 5 dimensions when key is empty');if(r.dims[2]!==t.numHeads||r.dims[3]!==3)throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');$=3}if(s&&F.size(s.dims)>0){if(s.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimension');if(i&&i.dims.length===5&&i.dims[3]===2)throw new Error("bias is not allowed for packed kv.")}let _=y+b,C=0;if(a&&F.size(a.dims)>0){C=8;let P=a.dims;throw P.length===1?P[0]===c?C=1:P[0]===3*c+2&&(C=3):P.length===2&&P[0]===c&&P[1]===_&&(C=5),C===8?new Error('Input "key_padding_mask" shape shall be (batch_size) or (batch_size, total_sequence_length)'):new Error("Mask not supported")}let A=!1,O=g;if(n&&F.size(n.dims)>0){if(n.dims.length!==3&&n.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(r.dims[0]!==n.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(n.dims.length===3){if(b!==n.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');O=n.dims[2]}else{if(b!==n.dims[2])throw new Error('Input "key" and "value" shall have the same dim 2 (kv_sequence_length)');O=n.dims[1]*n.dims[3],A=!0}}let z=!1;if(a&&F.size(a.dims)>0)throw new Error("Key padding mask is not supported");if(u&&F.size(u.dims)>0){if(u.dims.length!==4)throw new Error('Input "attention_bias" is expected to have 4 dimensions');if(u.dims[0]!==c||u.dims[1]!==t.numHeads||u.dims[2]!==m||u.dims[3]!==_)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:c,sequenceLength:m,pastSequenceLength:y,kvSequenceLength:b,totalSequenceLength:_,maxSequenceLength:E,inputHiddenSize:0,hiddenSize:g,vHiddenSize:O,headSize:I,vHeadSize:Math.floor(O/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:C,scale:t.scale,broadcastResPosBias:z,passPastInKv:A,qkvFormat:$}},bp=e=>De({...e}),Qa=De({perm:[0,2,1,3]}),_p=(e,t,r,i,n,s,a)=>{let u=[i,n,s],l=F.size(u),p=[{type:12,data:l},{type:12,data:a},{type:12,data:s}],c=m=>{let g=T("qkv_with_bias",t.dataType,u),b=v("qkv",t.dataType,u),y=v("bias",r.dataType,u),E=[{name:"output_size",type:"u32"},{name:"bias_offset",type:"u32"},{name:"hidden_size",type:"u32"}];return`
  ${m.registerUniforms(E).declareVariables(b,y,g)}
  ${m.mainStart()}
    ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let bias_offset_idx = (global_idx % uniforms.hidden_size) + uniforms.bias_offset;

    qkv_with_bias[global_idx] = qkv[global_idx] + bias[bias_offset_idx];
  }`};return e.compute({name:"MultiHeadAttentionAddBias",shaderCache:{inputDependencies:["type","type"]},getRunData:()=>({outputs:[{dims:u,dataType:t.dataType,gpuDataType:0}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:p}),getShaderSource:c},{inputs:[t,r],outputs:[-1]})[0]},Gn=(e,t,r,i,n,s,a,u)=>{let l=s;if(a&&F.size(a.dims)>0){if(i===1)throw new Error("AddBiasReshape is not implemented. Please export your model with packed QKV or KV");return l=_p(e,s,a,t,i,r*n,u),l=l.reshape([t,i,r,n]),r===1||i===1?l:e.compute(ze(l,Qa.perm),{inputs:[l],outputs:[-1]})[0]}else return s.dims.length===3&&(l=s.reshape([t,i,r,n])),r===1||i===1?l:e.compute(ze(l,Qa.perm),{inputs:[l],outputs:[-1]})[0]},vp=(e,t)=>{let r=wp(e.inputs,t),i=e.inputs[0],n=Rt(e.inputs,1),s=Rt(e.inputs,2),a=Rt(e.inputs,3),u=Rt(e.inputs,4),l=Rt(e.inputs,5),p=Rt(e.inputs,6),c=Rt(e.inputs,7);if(i.dims.length===5)throw new Error("Packed QKV is not implemented");if(n?.dims.length===5)throw new Error("Packed KV is not implemented");let m=n&&s&&n.dims.length===4&&s.dims.length===4,g=Gn(e,r.batchSize,r.numHeads,r.sequenceLength,r.headSize,i,a,0);if(m)return Fn(e,g,n,s,u,void 0,p,c,l,r);if(!n||!s)throw new Error("key and value must be provided");let b=Gn(e,r.batchSize,r.numHeads,r.kvSequenceLength,r.headSize,n,a,r.hiddenSize),y=Gn(e,r.batchSize,r.numHeads,r.kvSequenceLength,r.vHeadSize,s,a,2*r.hiddenSize);Fn(e,g,b,y,u,void 0,p,c,l,r)}}),xp,Sp,Ep,Tp,Za,kp,Ip,Cp=S(()=>{"use strict";ce(),ye(),Qe(),N(),xp=e=>{if(!e||e.length<1)throw new Error("too few inputs")},Sp=(e,t)=>{let r=[],i=t.numOutputs;return e[1].dims[0]>0&&(e[1].getBigInt64Array().forEach(n=>r.push(Number(n))),i=r.length),De({numOutputs:i,axis:t.axis,splitSizes:r})},Ep=e=>`
fn calculateOutputIndex(index: u32) -> u32 {
    for (var i: u32 = 0u; i < ${e}u; i += 1u ) {
    if (index < ${w("uniforms.size_in_split_axis","i",e)}) {
        return i;
    }
    }
    return ${e}u;
}`,Tp=e=>{let t=e.length,r=[];for(let i=0;i<t;++i){let n=e[i].setByIndices("indices","input[global_idx]");t===1?r.push(n):i===0?r.push(`if (output_number == ${i}u) { ${n} }`):i===t-1?r.push(`else { ${n} }`):r.push(`else if (output_number == ${i}) { ${n} }`)}return`
      fn writeBufferData(output_number: u32, indices: ${e[0].type.indices}, global_idx: u32) {
        ${r.join(`
`)}
      }`},Za=(e,t)=>{let r=e[0].dims,i=F.size(r),n=e[0].dataType,s=F.normalizeAxis(t.axis,r.length),a=new Array(t.numOutputs),u=v("input",n,r.length),l=new Array(t.numOutputs),p=[],c=[],m=0,g=[{type:12,data:i}];for(let y=0;y<t.numOutputs;y++){m+=t.splitSizes[y],l[y]=m;let E=r.slice();E[s]=t.splitSizes[y],c.push(E),a[y]=T(`output${y}`,n,E.length),p.push({dims:c[y],dataType:e[0].dataType})}g.push({type:12,data:l},...pe(r,...c));let b=y=>`
  ${y.registerUniform("input_size","u32").registerUniform("size_in_split_axis","u32",l.length).declareVariables(u,...a)}
  ${Ep(l.length)}
  ${Tp(a)}

  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.input_size")}

    var indices = ${u.offsetToIndices("global_idx")};
    var index = ${u.indicesGet("indices",s)};
    let output_number = calculateOutputIndex(index);
    if (output_number != 0) {
      index -= ${w("uniforms.size_in_split_axis","output_number - 1u",l.length)};
      ${u.indicesSet("indices",s,"index")};
    }
    writeBufferData(output_number, indices, global_idx);
  }`;return{name:"Split",shaderCache:{hint:t.cacheKey,inputDependencies:["rank"]},getShaderSource:b,getRunData:()=>({outputs:p,dispatchGroup:{x:Math.ceil(i/64)},programUniforms:g})}},kp=(e,t)=>{xp(e.inputs);let r=e.inputs.length===1?t:Sp(e.inputs,t);e.compute(Za(e.inputs,r),{inputs:[0]})},Ip=e=>{let t=e.axis,r=e.splitSizes,i=e.numOutputs<0?r.length:e.numOutputs;if(i!==r.length)throw new Error("numOutputs and splitSizes length must be equal");return De({axis:t,numOutputs:i,splitSizes:r})}}),Ap,ks,Op,Rp=S(()=>{"use strict";ce(),ye(),Qe(),N(),Ap=(e,t)=>{let[r,i,n,s]=e,{numHeads:a,rotaryEmbeddingDim:u}=t;if(r.dims.length!==3&&r.dims.length!==4)throw new Error(`Input 'x' is expected to have 3 or 4 dimensions, got ${r.dims.length}`);if(!F.areEqual(i.dims,[])&&!F.areEqual(i.dims,[1])&&i.dims.length!==2)throw new Error(`Input 'position_ids' is expected to have 0, 1, or 2 dimensions, got ${i.dims.length}`);if(n.dims.length!==2)throw new Error(`Input 'cos_cache' is expected to have 2 dimensions, got ${n.dims.length}`);if(s.dims.length!==2)throw new Error(`Input 'sin_cache' is expected to have 2 dimensions, got ${s.dims.length}`);if(!F.areEqual(n.dims,s.dims))throw new Error("Inputs 'cos_cache' and 'sin_cache' are expected to have the same shape");if(u>0&&a===0)throw new Error("num_heads must be provided if rotary_embedding_dim is specified");let l=r.dims[0],p=r.dims[r.dims.length-2],c=n.dims[0],m=F.sizeFromDimension(r.dims,1)/p,g=u===0?n.dims[1]*2:m/a;if(u>g)throw new Error("rotary_embedding_dim must be less than or equal to head_size");if(i.dims.length===2){if(l!==i.dims[0])throw new Error(`Input 'position_ids' dimension 0 should be of size batch_size, got ${i.dims[0]}`);if(p!==i.dims[1])throw new Error(`Input 'position_ids' dimension 1 should be of size sequence_length, got ${i.dims[1]}`)}if(p>c)throw new Error("Updating cos_cache and sin_cache in RotaryEmbedding is not currently supported");if(g/2!==n.dims[1]&&u/2!==n.dims[1])throw new Error(`Input 'cos_cache' dimension 1 should be same as head_size / 2 or rotary_embedding_dim / 2, got ${n.dims[1]}`)},ks=(e,t)=>{let{interleaved:r,numHeads:i,rotaryEmbeddingDim:n,scale:s}=t,a=e[0].dims[0],u=F.sizeFromDimension(e[0].dims,1),l=e[0].dims[e[0].dims.length-2],p=u/l,c=e[2].dims[1],m=n===0?c*2:p/i,g=new Array(a,l,p/m,m-c),b=F.computeStrides(g),y=[{type:1,data:s},{type:12,data:g},{type:12,data:b},...e[0].dims.length===3?new Array({type:12,data:[u,p,m,1]}):[],...e[0].dims.length===4?new Array({type:12,data:[u,m,l*m,1]}):[],...pe(e[0].dims,e[1].dims,e[2].dims,e[3].dims,e[0].dims)],E=I=>{let $=v("input",e[0].dataType,e[0].dims.length),_=v("position_ids",e[1].dataType,e[1].dims.length),C=v("cos_cache",e[2].dataType,e[2].dims.length),A=v("sin_cache",e[3].dataType,e[3].dims.length),O=T("output",e[0].dataType,e[0].dims.length);return I.registerUniforms([{name:"scale",type:"f32"},{name:"global_shape",type:"u32",length:g.length},{name:"global_strides",type:"u32",length:b.length},{name:"input_output_strides",type:"u32",length:b.length}]),`
        ${I.declareVariables($,_,C,A,O)}

        ${I.mainStart(xr)}
          let half_rotary_emb_dim = uniforms.${C.name}_shape[1];
          let bsnh = global_idx / uniforms.global_strides % uniforms.global_shape;
          let size = uniforms.global_shape[0] * uniforms.global_strides[0];
          ${I.guardAgainstOutOfBoundsWorkgroupSizes("size")}

          if (bsnh[3] < half_rotary_emb_dim) {
            let position_ids_idx =
                ${_.broadcastedIndicesToOffset("bsnh.xy",T("",_.type.tensor,2))};
            let position_id =
                u32(${_.getByOffset("position_ids_idx")}) + select(0, bsnh[1], position_ids_idx == 0);
            let i = dot(bsnh, uniforms.input_output_strides) + select(0, bsnh[3], ${r});
            let j = i + select(half_rotary_emb_dim, 1, ${r});
            let re = ${$.getByOffset("i")} * ${C.get("position_id","bsnh[3]")} -
                ${$.getByOffset("j")} * ${A.get("position_id","bsnh[3]")};
            ${O.setByOffset("i","re")}
            let im = ${$.getByOffset("i")} * ${A.get("position_id","bsnh[3]")} +
                ${$.getByOffset("j")} * ${C.get("position_id","bsnh[3]")};
            ${O.setByOffset("j","im")}
          } else {
            let k = dot(bsnh, uniforms.input_output_strides) + half_rotary_emb_dim;
            ${O.setByOffset("k",$.getByOffset("k"))}
          }
        }`};return{name:"RotaryEmbedding",shaderCache:{hint:De({interleaved:r}).cacheKey,inputDependencies:["rank","rank","rank","rank"]},getShaderSource:E,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(F.size(g)/xr)},programUniforms:y})}},Op=(e,t)=>{Ap(e.inputs,t),e.compute(ks(e.inputs,t))}}),zp,Mp,Xa,Pp,Dp,Bm=S(()=>{"use strict";Qe(),ce(),va(),$p(),Cp(),Se(),Rp(),N(),zp=(e,t)=>{if(t.doRotary&&e.length<=7)throw new Error("cos_cache and sin_cache inputs are required if do_rotary is specified");let r=e[0],i=e[1],n=e[2],s=e[3],a=e[4];if(t.doRotary!==0&&e.length<=7)throw new Error("cos_cast and sin_cache are expected if do_rotary attribute is non-zero");if(t.localWindowSize!==-1)throw new Error("Local attention is not supported");if(t.softcap!==0)throw new Error("Softcap is not supported");if(t.rotaryInterleaved!==0)throw new Error("Rotary interleaved is not supported");if(t.smoothSoftmax)throw new Error("Smooth softmax is not supported");if(r.dims.length!==3&&r.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let u=!1,l=r.dims[0],p=r.dims[1],c=r.dims.length===3?u?r.dims[2]/3:r.dims[2]:t.numHeads*r.dims[4],m=p,g=0,b=!i||i.dims.length===0,y=Math.floor(b?c/(t.numHeads+2*t.kvNumHeads):c/t.numHeads);b&&(c=y*t.numHeads);let E=s&&s.dims.length!==0,I=a&&a.dims.length!==0;if(E&&s.dims.length===4&&s.dims[0]===l&&s.dims[1]!==t.kvNumHeads&&s.dims[2]===t.kvNumHeads&&s.dims[3]===y)throw new Error("BSNH pastKey/pastValue is not supported");if(E&&I){if(s.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(a.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');g=s.dims[2]}else if(E||I)throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let $=1;if(i&&i.dims.length>0){if(r.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(i.dims.length<3||i.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(r.dims[0]!==i.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(i.dims.length===3){if(r.dims[2]%i.dims[2]!==0)throw new Error('Dimension 2 of "query" should be a multiple of "key"');m=i.dims[1]}else if(i.dims.length===5){if(i.dims[2]!==t.numHeads||i.dims[3]!==2||i.dims[4]!==y)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(n)throw new Error('Expect "value" be none when "key" has packed kv format.');m=i.dims[1]}else{if(i.dims[1]!==t.numHeads||i.dims[3]!==y)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');m=i.dims[2]}}else{if(r.dims.length!==3&&r.dims.length!==5)throw new Error('Input "query" is expected to have 3 or 5 dimensions when key is empty');if(r.dims.length===5&&(r.dims[2]!==t.numHeads||r.dims[3]!==3))throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');$=3}let _=0,C=!1,A=t.kvNumHeads?y*t.kvNumHeads:c;if(n&&n.dims.length>0){if(n.dims.length!==3&&n.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(r.dims[0]!==n.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(n.dims.length===3){if(m!==n.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');A=n.dims[2]}else{if(m!==n.dims[2])throw new Error('Input "past_key" and "past_value" shall have the same dim 2 (kv_sequence_length)');A=n.dims[1]*n.dims[3],C=!0}}let O=e.length>4?e[5]:void 0;if(O){if(O.dims.length===0)throw new Error("seqlens_k must be at least 1D, got scalar.");let z=O.dims.reduce((P,V)=>P*V,1);if(z!==l)throw new Error(`seqlens_k must have batch_size (${l}) elements, got ${z}.`);for(let P=0;P<O.dims.length;P++)if(O.dims[P]!==1&&O.dims[P]!==l)throw new Error(`seqlens_k has unexpected shape. Each dimension must be 1 or batch_size (${l}), got dims[${P}] = ${O.dims[P]}.`)}return{batchSize:l,sequenceLength:p,pastSequenceLength:g,kvSequenceLength:m,totalSequenceLength:-1,maxSequenceLength:-1,inputHiddenSize:0,hiddenSize:c,vHiddenSize:A,headSize:y,vHeadSize:Math.floor(A/t.kvNumHeads),numHeads:t.numHeads,kvNumHeads:t.kvNumHeads,nReps:t.numHeads/t.kvNumHeads,pastPresentShareBuffer:!1,maskType:_,scale:t.scale,broadcastResPosBias:!1,passPastInKv:C,qkvFormat:$}},Mp=De({perm:[0,2,1,3]}),Xa=(e,t,r)=>{let i=t,n=r.kvNumHeads;return t.dims.length===3&&r.kvSequenceLength!==0&&(i=t.reshape([r.batchSize,r.kvSequenceLength,n,r.headSize]),i=e.compute(ze(i,Mp.perm),{inputs:[i],outputs:[-1]})[0]),i},Pp=(e,t,r,i)=>{let n=7,s=["type","type"],a=[e*t],u=e*t,l=[{type:12,data:u},{type:12,data:t},{type:12,data:e}],p=c=>{let m=v("seq_lens",r.dataType,r.dims),g=v("total_seq_lens",i.dataType,i.dims),b=T("pos_ids",n,a),y=[{name:"output_size",type:"u32"},{name:"sequence_length",type:"u32"},{name:"batch_size",type:"u32"}];return`
  ${c.registerUniforms(y).declareVariables(m,g,b)}
  ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let total_sequence_length = u32(${g.getByOffset("0")});
    let is_subsequent_prompt = uniforms.sequence_length > 1 && uniforms.sequence_length != total_sequence_length;
    let is_first_prompt = !is_subsequent_prompt && uniforms.sequence_length == total_sequence_length;
    let batch_idx = global_idx / uniforms.sequence_length;
    let sequence_idx = i32(global_idx % uniforms.sequence_length);
    var pos_id: i32 = 0;
    let seqlen = ${m.getByOffset("batch_idx")};
    let total_seqlen = seqlen + 1;
    if (is_first_prompt) {
      if (sequence_idx < total_seqlen) {
        pos_id = sequence_idx;
      } else {
        pos_id = 1;
      }
      ${b.setByOffset("global_idx","pos_id")}
    } else if (is_subsequent_prompt) {
      let past_seqlen = total_seqlen - i32(uniforms.sequence_length);
      if (past_seqlen + sequence_idx < total_seqlen) {
        pos_id = past_seqlen + sequence_idx;
      } else {
        pos_id = 1;
      }
      ${b.setByOffset("global_idx","pos_id")}
    } else if (global_idx < uniforms.batch_size) {
      ${b.setByOffset("global_idx","seqlen")}
    };
  }
  `};return{name:"GeneratePositionIds",shaderCache:{hint:`${e};${t}`,inputDependencies:s},getRunData:()=>({outputs:[{dims:a,dataType:n}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:l}),getShaderSource:p}},Dp=(e,t)=>{if(e.inputs.length>14&&e.inputs[14]||e.inputs.length>15&&e.inputs[15])throw new Error("GroupQueryAttention (JSEP): q_norm_weight / k_norm_weight inputs are not supported. The per-head Q/K RMS normalization prologue is implemented only on the CUDA and native WebGPU EPs.");let r=zp(e.inputs,t);if(e.inputs[0].dims.length===5)throw new Error("Packed QKV is not implemented");if(e.inputs[1]?.dims.length===5)throw new Error("Packed KV is not implemented");let i=e.inputs[0],n=e.inputs[1]&&e.inputs[1].dims.length>0?e.inputs[1]:void 0,s=e.inputs[2]&&e.inputs[2].dims.length>0?e.inputs[2]:void 0,a=e.inputs[3]&&e.inputs[3].dims.length!==0?e.inputs[3]:void 0,u=e.inputs[4]&&e.inputs[4].dims.length!==0?e.inputs[4]:void 0,l=e.inputs.length>4?e.inputs[5]:void 0,p=e.inputs.length>5?e.inputs[6]:void 0,c=r.kvNumHeads?r.kvNumHeads:r.numHeads,m=De({axis:2,numOutputs:3,splitSizes:[r.numHeads*r.headSize,c*r.headSize,c*r.headSize]}),[g,b,y]=!n&&!s?e.compute(Za([i],m),{inputs:[i],outputs:[-1,-1,-1]}):[i,n,s],E,I;if(t.doRotary){let A=e.compute(Pp(r.batchSize,r.sequenceLength,l,p),{inputs:[l,p],outputs:[-1]})[0],O=e.inputs[7],z=e.inputs[8],P=De({interleaved:t.rotaryInterleaved!==0,numHeads:r.numHeads,rotaryEmbeddingDim:0,scale:t.scale}),V=[g,A,O,z],Q=[-1];E=e.compute(ks(V,P),{inputs:V,outputs:Q})[0],V.splice(0,1,b);let re=De({interleaved:t.rotaryInterleaved!==0,numHeads:r.kvNumHeads,rotaryEmbeddingDim:0,scale:t.scale});I=e.compute(ks(V,re),{inputs:V,outputs:Q})[0]}let $=Gn(e,r.batchSize,r.numHeads,r.sequenceLength,r.headSize,t.doRotary?E:g,void 0,0),_=Xa(e,t.doRotary?I:b,r),C=Xa(e,y,r);Fn(e,$,_,C,void 0,void 0,a,u,void 0,r,l,p)}}),Ya,Bp,Up,Fp,Um=S(()=>{"use strict";ce(),ye(),Se(),N(),Ya=(e,t,r,i,n,s,a,u)=>{let l=He(s),p=l===1?"f32":`vec${l}f`,c=l===1?"vec2f":`mat2x${l}f`,m=n*a,g=64;m===1&&(g=256);let b=[n,a,s/l],y=[n,a,2],E=["rank","type","type"],I=[];I.push(...pe(b,y));let $=_=>{let C=v("x",t.dataType,3,l),A=v("scale",r.dataType,r.dims),O=v("bias",i.dataType,i.dims),z=T("output",1,3,2),P=[C,A,O,z];return`
  var<workgroup> workgroup_shared : array<${c}, ${g}>;
  const workgroup_size = ${g}u;
  ${_.declareVariables(...P)}
  ${_.mainStart(g)}
    let batch = workgroup_index / uniforms.x_shape[1];
    let channel = workgroup_index % uniforms.x_shape[1];
    let hight = uniforms.x_shape[2];
    // initialize workgroup memory
    var sum = ${p}(0);
    var squared_sum = ${p}(0);
    for (var h = local_idx; h < hight; h += workgroup_size) {
      let value = ${p}(${C.get("batch","channel","h")});
      sum += value;
      squared_sum += value * value;
    }
    workgroup_shared[local_idx] = ${c}(sum, squared_sum);
    workgroupBarrier();

    for (var currSize = workgroup_size >> 1;  currSize > 0; currSize = currSize >> 1) {
      if (local_idx < currSize) {
        workgroup_shared[local_idx] = workgroup_shared[local_idx] + workgroup_shared[local_idx + currSize];
      }
      workgroupBarrier();
    }
    if (local_idx == 0) {
      let sum_final = ${f("workgroup_shared[0][0]",l)} / f32(hight * ${l});
      let squared_sum_final = ${f("workgroup_shared[0][1]",l)} / f32(hight * ${l});

      let inv_std_dev = inverseSqrt(squared_sum_final - sum_final * sum_final + f32(${u}));
      let channel_scale = inv_std_dev * f32(scale[channel]);
      let channel_shift = f32(bias[channel]) - sum_final * channel_scale;
      output[workgroup_index] = vec2f(channel_scale, channel_shift);
    }
  }`};return e.compute({name:"InstanceNormComputeChannelScaleShift",shaderCache:{hint:`${l};${u};${g}`,inputDependencies:E},getRunData:()=>({outputs:[{dims:y,dataType:1}],dispatchGroup:{x:m},programUniforms:I}),getShaderSource:$},{inputs:[t,r,i],outputs:[-1]})[0]},Bp=(e,t,r)=>{let i=t[0].dims,n=i,s=2,a=i[0],u=i[1],l=F.sizeFromDimension(i,s),p=He(l),c=F.size(n)/p,m=Ya(e,t[0],t[1],t[2],a,l,u,r.epsilon),g=[a,u,l/p],b=[a,u],y=["type","none"],E=I=>{let $=v("x",t[0].dataType,g.length,p),_=v("scale_shift",1,b.length,2),C=T("output",t[0].dataType,g.length,p),A=[$,_,C];return`
  ${I.registerUniform("output_size","u32").declareVariables(...A)}
  ${I.mainStart()}
  ${I.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let outputIndices = ${C.offsetToIndices("global_idx")};
      let batch = outputIndices[0];
      let channel = outputIndices[1];
      let scale_shift = ${_.getByIndices("vec2<u32>(batch, channel)")};
      let value = ${$.getByOffset("global_idx")} * ${C.type.value}(scale_shift.x) + ${C.type.value}(scale_shift.y);
      ${C.setByOffset("global_idx","value")};
  }`};e.compute({name:"InstanceNormalization",shaderCache:{hint:`${p}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:n,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:[{type:12,data:c},...pe(g,b,g)]}),getShaderSource:E},{inputs:[t[0],m]})},Up=(e,t,r)=>{let i=t[0].dims,n=i,s=i[0],a=i[i.length-1],u=F.sizeFromDimension(i,1)/a,l=He(a),p=F.size(n)/l,c=[{type:12,data:u},{type:12,data:Math.floor(a/l)}],m=["type","type"],g=!1,b=[0,i.length-1];for(let $=0;$<i.length-2;$++)g=g||i[$+1]!==1,b.push($+1);g=g&&i[i.length-1]!==1;let y=g?e.compute(ze(e.inputs[0],b),{inputs:[e.inputs[0]],outputs:[-1]})[0]:e.inputs[0].reshape(Array.from({length:i.length},($,_)=>i[b[_]])),E=Ya(e,y,t[1],t[2],s,u,a,r.epsilon),I=$=>{let _=tt(t[0].dataType),C=l===1?"vec2f":`mat${l}x2f`,A=P=>{let V=P===0?"x":"y",Q=l===1?"f32":`vec${l}f`;switch(l){case 1:return`${_}(${Q}(scale.${V}))`;case 2:return`vec2<${_}>(${Q}(scale[0].${V}, scale[1].${V}))`;case 4:return`vec4<${_}>(${Q}(scale[0].${V}, scale[1].${V}, scale[2].${V}, scale[3].${V}))`;default:throw new Error(`Not supported compoents ${l}`)}},O=v("input",t[0].dataType,t[0].dims,l),z=T("output",t[0].dataType,n,l);return`
  @group(0) @binding(0) var<storage, read> input : array<${O.type.storage}>;
  @group(0) @binding(1) var<storage, read> scale_input : array<${C}>;
  @group(0) @binding(2) var<storage, read_write> output : array<${z.type.storage}>;
  struct Uniforms {H: u32, C : u32};
  @group(0) @binding(3) var<uniform> uniforms: Uniforms;

  ${$.mainStart()}
    let current_image_number = global_idx / (uniforms.C * uniforms.H);
    let current_channel_number = global_idx % uniforms.C;

    let scale_offset = current_image_number * uniforms.C + current_channel_number;
    let scale = scale_input[scale_offset];
    output[global_idx] = fma(input[global_idx], ${A(0)}, ${A(1)});
  }`};e.compute({name:"InstanceNormalizationNHWC",shaderCache:{hint:`${l}`,inputDependencies:m},getRunData:()=>({outputs:[{dims:n,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(p/64)},programUniforms:c}),getShaderSource:I},{inputs:[t[0],E]})},Fp=(e,t)=>{t.format==="NHWC"?Up(e,e.inputs,t):Bp(e,e.inputs,t)}}),Lp,Np,qp,Fm=S(()=>{"use strict";ce(),ye(),N(),Lp=e=>{if(!e||e.length<2)throw new Error("layerNorm requires at least 2 inputs.")},Np=(e,t,r)=>{let i=t.simplified,n=e[0].dims,s=e[1],a=!i&&e[2],u=n,l=F.normalizeAxis(t.axis,n.length),p=F.sizeToDimension(n,l),c=F.sizeFromDimension(n,l),m=F.size(s.dims),g=a?F.size(a.dims):0;if(m!==c||a&&g!==c)throw new Error(`Size of X.shape()[axis:] == ${c}.
       Size of scale and bias (if provided) must match this.
       Got scale size of ${m} and bias size of ${g}`);let b=[];for(let O=0;O<n.length;++O)O<l?b.push(n[O]):b.push(1);let y=He(c),E=["type","type"],I=[{type:12,data:p},{type:1,data:c},{type:12,data:Math.floor(c/y)},{type:1,data:t.epsilon}];a&&E.push("type");let $=r>1,_=r>2,C=O=>{let z=tt(e[0].dataType),P=[v("x",e[0].dataType,e[0].dims,y),v("scale",s.dataType,s.dims,y)];a&&P.push(v("bias",a.dataType,a.dims,y)),P.push(T("output",e[0].dataType,u,y)),$&&P.push(T("mean_data_output",1,b)),_&&P.push(T("inv_std_output",1,b));let V=[{name:"norm_count",type:"u32"},{name:"norm_size",type:"f32"},{name:"norm_size_vectorized",type:"u32"},{name:"epsilon",type:"f32"}];return`
  ${O.registerUniforms(V).declareVariables(...P)}
  ${O.mainStart()}
    ${O.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.norm_count")}
    let offset = global_idx * uniforms.norm_size_vectorized;
    var mean_vector = ${Mn("f32",y)};
    var mean_square_vector = ${Mn("f32",y)};

    for (var h: u32 = 0u; h < uniforms.norm_size_vectorized; h++) {
      let value = ${Br(z,y,"x[h + offset]")};
      mean_vector += value;
      mean_square_vector += value * value;
    }
    let mean = ${f("mean_vector",y)} / uniforms.norm_size;
    let inv_std_dev = inverseSqrt(${f("mean_square_vector",y)} / uniforms.norm_size ${i?"":"- mean * mean"} + uniforms.epsilon);

    for (var j: u32 = 0; j < uniforms.norm_size_vectorized; j++) {
      let f32input = ${Br(z,y,"x[j + offset]")};
      let f32scale = ${Br(z,y,"scale[j]")};
      output[j + offset] = ${P[0].type.value}((f32input ${i?"":"- mean"}) * inv_std_dev * f32scale
        ${a?`+ ${Br(z,y,"bias[j]")}`:""}
      );
    }

    ${$?"mean_data_output[global_idx] = mean":""};
    ${_?"inv_std_output[global_idx] = inv_std_dev":""};
  }`},A=[{dims:u,dataType:e[0].dataType}];return $&&A.push({dims:b,dataType:1}),_&&A.push({dims:b,dataType:1}),{name:"LayerNormalization",shaderCache:{hint:`${y};${r};${i}`,inputDependencies:E},getRunData:()=>({outputs:A,dispatchGroup:{x:Math.ceil(p/64)},programUniforms:I}),getShaderSource:C}},qp=(e,t)=>{Lp(e.inputs),e.compute(Np(e.inputs,t,e.outputCount))}}),Vp,Wp,Lm=S(()=>{"use strict";ye(),Ca(),za(),Vp=e=>{if(!e||e.length!==2)throw new Error("MatMul requires 2 inputs.");if(e[0].dims[e[0].dims.length-1]!==e[1].dims[e[1].dims.length-2])throw new Error("shared dimension does not match.")},Wp=e=>{Vp(e.inputs);let t=jt.calcShape(e.inputs[0].dims,e.inputs[1].dims,!0);if(!t)throw new Error("Can't use matmul on the given tensors");let r=t[t.length-1],i=e.inputs[0].dims[e.inputs[0].dims.length-1];if(r<8&&i<8)e.compute(Ia(e.inputs,{activation:""},t));else{let n=t[t.length-2],s=F.size(e.inputs[0].dims.slice(0,-2)),a=F.size(e.inputs[1].dims.slice(0,-2));if(s!==1&&n===1&&a===1){let u=e.inputs[0].reshape([1,s,i]),l=e.inputs[1].reshape([1,i,r]),p=[1,s,r],c=[u,l];e.compute($s(c,{activation:""},t,p),{inputs:c})}else e.compute($s(e.inputs,{activation:""},t))}}}),Gp,Hp,jp,Kp,Qp,Nm=S(()=>{"use strict";ce(),ye(),Qe(),N(),Gp=(e,t)=>{if(e.length<3||e.length>4)throw new Error("MatMulNBits requires 3 or 4 inputs");let r=e[0],i=r.dims.length;if(r.dims[i-1]!==t.k)throw new Error("The last dim of input shape does not match the k value");let n=Math.floor((t.k+t.blockSize-1)/t.blockSize),s=t.blockSize/8*t.bits,a=e[1];if(!F.areEqual(a.dims,[t.n,n,s]))throw new Error("The second inputs must be 3D tensor with shape N X nBlocksPerCol X blobSize");let u=e[2].dims;if(F.size(u)!==t.n*n)throw new Error("scales input size error.");if(e.length===4){let l=e[3].dims,p=t.n*(t.bits===8?n:Math.floor((n*t.bits+7)/8));if(F.size(l)!==p)throw new Error("zeroPoints input size error.")}},Hp=(e,t)=>{let r=e[0].dims,i=r.length,n=r[i-2],s=t.k,a=t.n,u=r.slice(0,i-2),l=F.size(u),p=e[1].dims[2]/4,c=e[0].dataType,m=He(t.k),g=He(p),b=He(a),y=u.concat([n,a]),E=n>1&&a/b%2===0?2:1,I=F.size(y)/b/E,$=64,_=[],C=[l,n,s/m],A=F.convertShape(e[1].dims).slice();A.splice(-1,1,p/g),_.push(...pe(C)),_.push(...pe(A)),_.push(...pe(e[2].dims)),e.length===4&&_.push(...pe(F.convertShape(e[3].dims)));let O=[l,n,a/b];_.push(...pe(O));let z=P=>{let V=C.length,Q=v("a",e[0].dataType,V,m),re=v("b",12,A.length,g),ke=v("scales",e[2].dataType,e[2].dims.length),fe=[Q,re,ke],_e=e.length===4?v("zero_points",12,e[3].dims.length):void 0;_e&&fe.push(_e);let ve=O.length,xe=T("output",e[0].dataType,ve,b),me=tt(e[0].dataType),ee=(()=>{switch(m){case 1:return`array<${me}, 8>`;case 2:return`mat4x2<${me}>`;case 4:return`mat2x4<${me}>`;default:throw new Error(`${m}-component is not supported.`)}})(),Le=Math.floor(32/t.bits),Ae=Math.floor(Le/8),Ee=()=>{let ie="";for(let le=0;le<Ae;le++){let ft=le*t.bits*4,Lr=ft+t.bits;ie+=`
          // reuse a data (pass ${le})
            var input_offset${le>0?le:""} = ${le===0?Q.indicesToOffset(`${Q.type.indices}(batch, row, word_offset)`):"input_offset"};
            var a_data${le>0?le:""}: ${ee};
            for (var j${le>0?le:""}: u32 = 0; j${le>0?le:""} < ${8/m}; j${le>0?le:""}++) {
              a_data${le>0?le:""}[j${le>0?le:""}] = ${Q.getByOffset(`input_offset${le>0?le:""}`)};
              input_offset${le>0?le:""}++;
            }
          `;for(let Ut=0;Ut<b*E;Ut++)ie+=`
            b_value = ${g===1?`b${Ut}_data`:`b${Ut}_data[i]`};
            ${t.bits===2?`{
              let half_word = b_value >> ${le*16}u;
              let byte_lo = half_word & 0xFFu;
              let byte_hi = (half_word >> 8u) & 0xFFu;
              let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
              b_value_lower = unpack4xU8(spread_word & b_mask);
              b_value_upper = unpack4xU8((spread_word >> 2u) & b_mask);
            }`:`b_value_lower = unpack4xU8((b_value >> ${ft}u) & b_mask);
            b_value_upper = unpack4xU8((b_value >> ${Lr}u) & b_mask);`}
            b_quantized_values = ${ee}(${Array.from({length:4},(kt,xt)=>`${me}(b_value_lower[${xt}]), ${me}(b_value_upper[${xt}])`).join(", ")});
            b_dequantized_values = ${m===1?`${ee}(${Array.from({length:8},(kt,xt)=>`(b_quantized_values[${xt}] - ${_e?`zero_point${Ut}`:"zero_point"}) * scale${Ut}`).join(", ")});`:`(b_quantized_values - ${ee}(${Array(8).fill(`${_e?`zero_point${Ut}`:"zero_point"}`).join(",")})) * scale${Ut};`};
            workgroup_shared[local_id.x * ${E} + ${Math.floor(Ut/b)}]${b>1?`[${Ut%b}]`:""} += ${Array.from({length:8/m},(kt,xt)=>`${m===1?`a_data${le>0?le:""}[${xt}] * b_dequantized_values[${xt}]`:`dot(a_data${le>0?le:""}[${xt}], b_dequantized_values[${xt}])`}`).join(" + ")};
          `}return ie},J=()=>{let ie=`
            var col_index = col * ${b};
            ${_e?`
            let zero_point_values_per_byte: u32 = ${Math.floor(8/t.bits)}u;
            let zero_point_bytes_per_col = (nBlocksPerCol + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            var zero_point_byte_count: u32;
            var zero_point_word_index: u32;
            var zero_point_byte_offset: u32;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            var zero_point_bits_offset: u32;
            var zero_point_word: u32;`:`
            // The default zero point is ${Math.pow(2,t.bits-1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${me}(${Math.pow(2,t.bits-1).toFixed(1)});`}
            `;for(let le=0;le<b*E;le++)ie+=`
            let scale${le} = ${ke.getByOffset("col_index * nBlocksPerCol + block")};
            ${_e?`
            zero_point_byte_count = col_index * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            zero_point_word_index = zero_point_byte_count >> 0x2u;
            zero_point_byte_offset = zero_point_byte_count & 0x3u;
            zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            zero_point_word = ${_e.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point${le} = ${me}((zero_point_word) & ${t.bits===2?"0x3u":"0xFu"});`:""}
            col_index += 1;`;return ie},ae=()=>{let ie=`col_index = col * ${b};`;for(let le=0;le<b*E;le++)ie+=`
            let b${le}_data = ${re.getByIndices(`${re.type.indices}(col_index, block, word)`)};
            col_index += 1;`;return ie+=`
            var b_value: u32;
            let b_mask: u32 = ${t.bits===2?"0x03030303u":"0x0F0F0F0Fu"};
            var b_value_lower: vec4<u32>;
            var b_value_upper: vec4<u32>;
            var b_quantized_values: ${ee};
            var b_dequantized_values: ${ee};`,ie};return`
        var<workgroup> workgroup_shared: array<${xe.type.value}, ${E*$}>;
        ${P.declareVariables(...fe,xe)}
        ${P.mainStart([$,1,1])}
          let output_indices = ${xe.offsetToIndices(`(global_idx / ${$}) * ${E}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let nBlocksPerCol = uniforms.b_shape[1];

          for (var block = local_id.x; block < nBlocksPerCol; block += ${$}) {
            //process one block
            var word_offset: u32 = block * ${t.blockSize/m};
            ${J()}
            for (var word: u32 = 0; word < ${p}; word += ${g}) {
              ${ae()}
              for (var i: u32 = 0; i < ${g}; i++) {
                ${Ee()}
                word_offset += ${Le/m};
              }
            }
          }
          workgroupBarrier();

          if (local_id.x < ${E}) {
            var output_value: ${xe.type.value} = ${xe.type.value}(0);
            var workgroup_shared_offset: u32 = local_id.x;
            for (var b: u32 = 0u; b < ${$}u; b++) {
              output_value += workgroup_shared[workgroup_shared_offset];
              workgroup_shared_offset += ${E};
            }
            ${xe.setByIndices(`${xe.type.indices}(batch, row, col + local_id.x)`,"output_value")};
          }
        }`};return{name:"MatMulNBits",shaderCache:{hint:`${t.blockSize};${t.bits};${m};${g};${b};${E};${$}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:y,dataType:c}],dispatchGroup:{x:I},programUniforms:_}),getShaderSource:z}},jp=(e,t)=>{let r=e[0].dims,i=r.length,n=r[i-2],s=t.k,a=t.n,u=r.slice(0,i-2),l=F.size(u),p=e[1].dims[2]/4,c=e[0].dataType,m=He(t.k),g=He(p),b=u.concat([n,a]),y=128,E=a%8===0?8:a%4===0?4:1,I=y/E,$=Math.floor(32/t.bits),_=I*g*$,C=_/m,A=_/t.blockSize,O=F.size(b)/E,z=[],P=[l,n,s/m],V=F.convertShape(e[1].dims).slice();V.splice(-1,1,p/g),z.push(...pe(P)),z.push(...pe(V)),z.push(...pe(e[2].dims)),e.length===4&&z.push(...pe(F.convertShape(e[3].dims)));let Q=[l,n,a];z.push(...pe(Q));let re=ke=>{let fe=P.length,_e=v("a",e[0].dataType,fe,m),ve=v("b",12,V.length,g),xe=v("scales",e[2].dataType,e[2].dims.length),me=[_e,ve,xe],ee=e.length===4?v("zero_points",12,e[3].dims.length):void 0;ee&&me.push(ee);let Le=Q.length,Ae=T("output",e[0].dataType,Le),Ee=tt(e[0].dataType),J=()=>{switch(m){case 1:return`
          let a_data0 = vec4<${Ee}>(sub_a[word_offset], sub_a[word_offset + 1], sub_a[word_offset + 2], sub_a[word_offset + 3]);
          let a_data1 = vec4<${Ee}>(sub_a[word_offset + 4], sub_a[word_offset + 5], sub_a[word_offset + 6], sub_a[word_offset + 7]);`;case 2:return`
          let a_data0 = vec4<${Ee}>(sub_a[word_offset], sub_a[word_offset + 1]);
          let a_data1 = vec4<${Ee}>(sub_a[word_offset + 2], sub_a[word_offset + 3]);`;case 4:return`
          let a_data0 = sub_a[word_offset];
          let a_data1 = sub_a[word_offset + 1];`;default:throw new Error(`${m}-component is not supported.`)}};return`
        var<workgroup> sub_a: array<${_e.type.value}, ${C}>;
        var<workgroup> inter_results: array<array<${Ae.type.value}, ${I}>, ${E}>;
        ${ke.declareVariables(...me,Ae)}
        ${ke.mainStart([I,E,1])}
          let output_indices = ${Ae.offsetToIndices(`workgroup_index * ${E}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let n_blocks_per_col = uniforms.b_shape[1];
          let num_tiles =  (n_blocks_per_col - 1) / ${A} + 1;

          // Loop over shared dimension.
          for (var tile: u32 = 0; tile < num_tiles; tile += 1) {
            let a_col_start = tile * ${C};
            // load one tile A data into shared memory.
            for (var a_offset = local_idx; a_offset < ${C}; a_offset += ${y})
            {
              let a_col = a_col_start + a_offset;
              if (a_col < uniforms.a_shape[2])
              {
                sub_a[a_offset] = ${_e.getByIndices(`${_e.type.indices}(batch, row, a_col)`)};
              } else {
                sub_a[a_offset] = ${_e.type.value}(0);
              }
            }
            workgroupBarrier();

            // each thread process one block
            let b_row = col + local_id.y;
            let block = tile * ${A} + local_id.x;
            ${ee?`
            let zero_point_values_per_byte: u32 = ${Math.floor(8/t.bits)}u;
            let zero_point_bytes_per_col = (n_blocks_per_col + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            let zero_point_byte_count = b_row * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            let zero_point_word_index = zero_point_byte_count >> 0x2u;
            let zero_point_byte_offset = zero_point_byte_count & 0x3u;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            let zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            let zero_point_word = ${ee.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point = ${Ee}((zero_point_word) & ${t.bits===2?"0x3u":"0xFu"});`:`
            // The default zero point is ${Math.pow(2,t.bits-1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${Ee}(${Math.pow(2,t.bits-1).toFixed(1)});`}
            let scale = ${xe.getByOffset("b_row * n_blocks_per_col + block")};
            let b_data = ${ve.getByIndices(`${ve.type.indices}(b_row, block, 0)`)};
            var word_offset = local_id.x * ${t.blockSize/m};
            for (var i: u32 = 0; i < ${g}; i++) {
              let b_value = ${g===1?"b_data":"b_data[i]"};
              ${(()=>{let ae=Math.floor($/8),ie="";for(let le=0;le<ae;le++){let ft=le*t.bits*4,Lr=ft+t.bits;ie+=`
              ${J()}
              {${t.bits===2?`
                let half_word = b_value >> ${le*16}u;
                let byte_lo = half_word & 0xFFu;
                let byte_hi = (half_word >> 8u) & 0xFFu;
                let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
                let b_value_lower = unpack4xU8(spread_word & 0x03030303u);
                let b_value_upper = unpack4xU8((spread_word >> 2u) & 0x03030303u);`:`
                let b_value_lower = unpack4xU8((b_value >> ${ft}u) & 0x0F0F0F0Fu);
                let b_value_upper = unpack4xU8((b_value >> ${Lr}u) & 0x0F0F0F0Fu);`}
                let b_quantized_values = mat2x4<${Ee}>(${Array.from({length:4},(Ut,kt)=>`${Ee}(b_value_lower[${kt}]), ${Ee}(b_value_upper[${kt}])`).join(", ")});
                let b_dequantized_values = (b_quantized_values - mat2x4<${Ee}>(${Array(8).fill("zero_point").join(",")})) * scale;
                inter_results[local_id.y][local_id.x] += ${Array.from({length:2},(Ut,kt)=>`${`dot(a_data${kt}, b_dequantized_values[${kt}])`}`).join(" + ")};
              }
              word_offset += ${8/m};`}return ie})()}
            }
            workgroupBarrier();
          }

          if (local_idx < ${E}) {
            var output_value: ${Ae.type.value} = ${Ae.type.value}(0);
            for (var b = 0u; b < ${I}; b++) {
              output_value += inter_results[local_idx][b];
            }
            if (col + local_idx < uniforms.output_shape[2])
            {
              ${Ae.setByIndices(`${Ae.type.indices}(batch, row, col + local_idx)`,"output_value")}
            }
          }
        }`};return{name:"BlockwiseMatMulNBits32",shaderCache:{hint:`${t.blockSize};${m};${g};${I};${E}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:b,dataType:c}],dispatchGroup:{x:O},programUniforms:z}),getShaderSource:re}},Kp=(e,t)=>{Gp(e.inputs,t),t.blockSize===32&&e.adapterInfo.isVendor("intel")&&e.adapterInfo.isArchitecture("gen-12lp")?e.compute(jp(e.inputs,t)):e.compute(Hp(e.inputs,t))},Qp=e=>De(e)}),Zp,Xp,Yp,Jp,ec,tc,rc,ic,nc,qm=S(()=>{"use strict";ce(),ye(),N(),Zp=e=>{if(!e||e.length<1)throw new Error("Too few inputs");if(e[0].dataType!==1&&e[0].dataType!==10)throw new Error("Input type must be float or float16.");if(e.length>=2){let t=e[0].dims.length*2===e[1].dims[0];if(e.length===4&&(t=e[3].dims[0]*2===e[1].dims[0]),!t)throw new Error("The pads should be a 1D tensor of shape [2 * input_rank] or [2 * num_axes].")}},Xp=(e,t,r)=>{let i="";for(let n=t-1;n>=0;--n)i+=`
            k = i32(${e.indicesGet("indices",n)}) - ${w("uniforms.pads",n,r)};
            if (k < 0) {
              break;
            }
            if (k >= i32(${w("uniforms.x_shape",n,t)})) {
              break;
            }
            offset += k * i32(${w("uniforms.x_strides",n,t)});
        `;return`
          value = ${e.type.value}(uniforms.constant_value);
          for (var i = 0; i < 1; i++) {
            var offset = 0;
            var k = 0;
            ${i}
            value = x[offset];
          }
      `},Yp=(e,t,r)=>{let i="";for(let n=t-1;n>=0;--n)i+=`
                k = i32(${e.indicesGet("indices",n)}) - ${w("uniforms.pads",n,r)};
                if (k < 0) {
                  k = -k;
                }
                {
                  let _2n_1 = 2 * (i32(${w("uniforms.x_shape",n,t)}) - 1);
                  k = k % _2n_1;
                  if(k >= i32(${w("uniforms.x_shape",n,t)})) {
                    k = _2n_1 - k;
                  }
                }
                offset += k * i32(${w("uniforms.x_strides",n,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `},Jp=(e,t,r)=>{let i="";for(let n=t-1;n>=0;--n)i+=`
                k = i32(${e.indicesGet("indices",n)}) - ${w("uniforms.pads",n,r)};
                if (k < 0) {
                  k = 0;
                }
                if (k >= i32(${w("uniforms.x_shape",n,t)})) {
                  k = i32(${w("uniforms.x_shape",n,t)}) - 1;
                }
                offset += k * i32(${w("uniforms.x_strides",n,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `},ec=(e,t,r)=>{let i="";for(let n=t-1;n>=0;--n)i+=`
                k = i32(${e.indicesGet("indices",n)}) - ${w("uniforms.pads",n,r)};
                if (k < 0)  {
                  k += i32(${w("uniforms.x_shape",n,t)}]);
                }
                if (k >= i32(${w("uniforms.x_shape",n,t)})) {
                  k -= i32(${w("uniforms.x_shape",n,t)});
                }
                offset += k * i32(${w("uniforms.x_strides",n,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${i}
              value = x[offset];
          `},tc=(e,t,r)=>{switch(r.mode){case 0:return Xp(e,t,r.pads.length);case 1:return Yp(e,t,r.pads.length);case 2:return Jp(e,t,r.pads.length);case 3:return ec(e,t,r.pads.length);default:throw new Error("Invalid mode")}},rc=(e,t)=>{let r=F.padShape(e[0].dims.slice(),t.pads),i=e[0].dims,n=F.size(r),s=[{type:12,data:n},{type:6,data:t.pads}],a=e.length>=3&&e[2].data;t.mode===0&&s.push({type:a?e[2].dataType:1,data:t.value}),s.push(...pe(e[0].dims,r));let u=["rank"],l=p=>{let c=T("output",e[0].dataType,r.length),m=v("x",e[0].dataType,i.length),g=m.type.value,b=tc(c,i.length,t),y=[{name:"output_size",type:"u32"},{name:"pads",type:"i32",length:t.pads.length}];return t.mode===0&&y.push({name:"constant_value",type:a?g:"f32"}),`
            ${p.registerUniforms(y).declareVariables(m,c)}
            ${p.mainStart()}
            ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

            let indices = ${c.offsetToIndices("global_idx")};

            var value = ${g}(0);
            ${b}
            output[global_idx] = value;
        }`};return{name:"Pad",shaderCache:{hint:`${t.mode}${a}`,inputDependencies:u},getRunData:()=>({outputs:[{dims:r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(F.size(r)/64)},programUniforms:s}),getShaderSource:l}},ic=(e,t)=>{if(e.length>1){let r=e[1].getBigInt64Array(),i=e.length>=3&&e[2].data?e[2].dataType===10?e[2].getUint16Array()[0]:e[2].getFloat32Array()[0]:0,n=e[0].dims.length,s=new Int32Array(2*n).fill(0);if(e.length>=4){let u=e[3].getBigInt64Array();for(let l=0;l<u.length;l++)s[Number(u[l])]=Number(r[l]),s[Number(u[l])+n]=Number(r[l+u.length])}else r.forEach((u,l)=>s[Number(l)]=Number(u));let a=[];return s.forEach(u=>a.push(u)),{mode:t.mode,value:i,pads:a}}else return t},nc=(e,t)=>{Zp(e.inputs);let r=ic(e.inputs,t);e.compute(rc(e.inputs,r),{inputs:[0]})}}),Hn,Ja,eo,to,ro,sc,ac,io,no,oc,uc,so,lc,dc,ao,pc,cc,hc,fc,Vm=S(()=>{"use strict";st(),ce(),ye(),N(),Hn=e=>{if(ne.webgpu.validateInputContent&&(!e||e.length!==1))throw new Error("Pool ops requires 1 input.")},Ja=(e,t,r)=>{let i=t.format==="NHWC",n=e.dims.slice();i&&n.splice(1,0,n.pop());let s=Object.hasOwnProperty.call(t,"dilations"),a=t.kernelShape.slice(),u=t.strides.slice(),l=s?t.dilations.slice():[],p=t.pads.slice();Kt.adjustPoolAttributes(r,n,a,u,l,p);let c=Kt.computePoolOutputShape(r,n,u,l,a,p,t.autoPad,t.ceilMode),m=Object.assign({},t);s?Object.assign(m,{kernelShape:a,strides:u,pads:p,dilations:l,cacheKey:t.cacheKey}):Object.assign(m,{kernelShape:a,strides:u,pads:p,cacheKey:t.cacheKey});let g=c.slice();return g.push(g.splice(1,1)[0]),[m,i?g:c]},eo=(e,t)=>{let r=t.format==="NHWC",i=F.size(e),n=F.size(t.kernelShape),s=[{type:12,data:i},{type:12,data:n}],a=[{name:"outputSize",type:"u32"},{name:"kernelSize",type:"u32"}];if(t.kernelShape.length<=2){let u=t.kernelShape[t.kernelShape.length-1],l=t.strides[t.strides.length-1],p=t.pads[t.pads.length/2-1],c=t.pads[t.pads.length-1],m=!!(p+c);s.push({type:12,data:u},{type:12,data:l},{type:12,data:p},{type:12,data:c}),a.push({name:"kw",type:"u32"},{name:"sw",type:"u32"},{name:"pwStart",type:"u32"},{name:"pwEnd",type:"u32"});let g=!1;if(t.kernelShape.length===2){let b=t.kernelShape[t.kernelShape.length-2],y=t.strides[t.strides.length-2],E=t.pads[t.pads.length/2-2],I=t.pads[t.pads.length-2];g=!!(E+I),s.push({type:12,data:b},{type:12,data:y},{type:12,data:E},{type:12,data:I}),a.push({name:"kh",type:"u32"},{name:"sh",type:"u32"},{name:"phStart",type:"u32"},{name:"phEnd",type:"u32"})}return[s,a,!0,m,g]}else{if(r)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let u=F.computeStrides(t.kernelShape);s.push({type:12,data:u},{type:12,data:t.pads},{type:12,data:t.strides}),a.push({name:"kernelStrides",type:"u32",length:u.length},{name:"pads",type:"u32",length:t.pads.length},{name:"strides",type:"u32",length:t.strides.length});let l=t.pads.reduce((p,c)=>p+c);return[s,a,!!l,!1,!1]}},to=(e,t,r,i,n,s,a,u,l,p,c,m)=>{let g=n.format==="NHWC",b=t.type.value,y=T("output",t.type.tensor,i);if(n.kernelShape.length<=2){let E="",I="",$="",_=r-(g?2:1);if(c?E=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${_}] = indices[${_}] * uniforms.sw - uniforms.pwStart + i;
                  if (xIndices[${_}] < 0 || xIndices[${_}]
                      >= uniforms.x_shape[${_}]) {
                    pad++;
                    continue;
                  }
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }`:E=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${_}] = indices[${_}] * uniforms.sw - uniforms.pwStart + i;
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${s}
                }`,n.kernelShape.length===2){let C=r-(g?3:2);m?I=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${C}] = indices[${C}] * uniforms.sh - uniforms.phStart + j;
                  if (xIndices[${C}] < 0 || xIndices[${C}] >= uniforms.x_shape[${C}]) {
                    pad += i32(uniforms.kw);
                    continue;
                  }
              `:I=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${C}] = indices[${C}] * uniforms.sh - uniforms.phStart + j;
                `,$=`
              }
            `}return`
            ${e.registerUniforms(l).declareVariables(t,y)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

              let indices = ${y.offsetToIndices("global_idx")};
              var xIndices = ${y.offsetToIndices("global_idx")};

              var value = ${b}(${u});
              var pad = 0;
              ${I}
              ${E}
              ${$}
              ${a}

              output[global_idx] = value;
            }`}else{if(g)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let E=n.kernelShape.length,I=n.pads.length,$="";return p?$=`
                if (xIndices[j] >= uniforms.x_shape[j]) {
                  pad++;
                  isPad = true;
                  break;
                }
              }
              if (!isPad) {
                let x_val = x[${t.indicesToOffset("xIndices")}];
                ${s}
              }`:$=`
              }
              let x_val = x[${t.indicesToOffset("xIndices")}];
              ${s}
            `,`
            ${e.registerUniforms(l).declareVariables(t,y)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
              let indices = ${y.offsetToIndices("global_idx")};
              var xIndices = ${y.offsetToIndices("global_idx")};

              var offsets: array<u32, ${E}>;

              var value = ${b}(${u});
              var pad = 0;
              var isPad = false;

              for (var i: u32 = 0u; i < uniforms.kernelSize; i++) {
                var offset = i;
                for (var j = 0u; j < ${E-1}u; j++) {
                  offsets[j] = offset / ${w("uniforms.kernelStrides","j",E)};
                  offset -= offsets[j] * ${w("uniforms.kernelStrides","j",E)};
                }
                offsets[${E-1}] = offset;

                isPad = false;
                for (var j = ${r-E}u; j < ${r}u; j++) {
                  xIndices[j] = indices[j] * ${w("uniforms.strides",`j - ${r-E}u`,E)}
                    + offsets[j - ${r-E}u] - ${w("uniforms.pads","j - 2u",I)};
                  ${$}
              }
              ${a}

              output[global_idx] = value;
            }`}},ro=e=>`${e.format};${e.ceilMode};${e.autoPad};${e.kernelShape.length}`,sc=e=>`${ro(e)};${e.countIncludePad}`,ac=e=>`${ro(e)};${e.storageOrder};${e.dilations}`,io=e=>({format:e.format,autoPad:["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],ceilMode:e.ceil_mode,kernelShape:e.kernel_shape,strides:e.strides,pads:e.pads}),no=(e,t,r,i)=>{let[n,s]=Ja(t,i,r),a=v("x",t.dataType,t.dims.length),u=a.type.value,l="value += x_val;",p="";n.countIncludePad?p+=`value /= ${u}(uniforms.kernelSize);`:p+=`value /= ${u}(i32(uniforms.kernelSize) - pad);`;let[c,m,g,b,y]=eo(s,n);c.push(...pe(t.dims,s));let E=["rank"];return{name:e,shaderCache:{hint:`${i.cacheKey};${g};${b};${y}`,inputDependencies:E},getRunData:()=>({outputs:[{dims:s,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(F.size(s)/64)},programUniforms:c}),getShaderSource:I=>to(I,a,t.dims.length,s.length,n,l,p,0,m,g,b,y)}},oc=e=>{let t=e.count_include_pad!==0,r=io(e);if(r.ceilMode!==0)throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding/divisor) is not yet implemented in the WebGPU AveragePool kernel");let i={countIncludePad:t,...r,cacheKey:""};return{...i,cacheKey:sc(i)}},uc=(e,t)=>{Hn(e.inputs),e.compute(no("AveragePool",e.inputs[0],!1,t))},so={autoPad:"",ceilMode:0,countIncludePad:!1,kernelShape:[],strides:[],pads:[],storageOrder:0,dilations:[]},lc=e=>{let t=e.format;return{format:t,...so,cacheKey:t}},dc=(e,t)=>{Hn(e.inputs),e.compute(no("GlobalAveragePool",e.inputs[0],!0,t))},ao=(e,t,r,i)=>{let[n,s]=Ja(t,i,r),a=`
      value = max(x_val, value);
    `,u="",l=v("x",t.dataType,t.dims.length),p=["rank"],[c,m,g,b,y]=eo(s,n);return c.push(...pe(t.dims,s)),{name:e,shaderCache:{hint:`${i.cacheKey};${g};${b};${y}`,inputDependencies:p},getRunData:()=>({outputs:[{dims:s,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(F.size(s)/64)},programUniforms:c}),getShaderSource:E=>to(E,l,t.dims.length,s.length,n,a,u,t.dataType===10?-65504:-1e5,m,g,b,y)}},pc=(e,t)=>{Hn(e.inputs),e.compute(ao("MaxPool",e.inputs[0],!1,t))},cc=e=>{let t=e.storage_order,r=e.dilations,i=io(e);if(t!==0)throw new Error("column major storage order is not yet supported for MaxPool");if(i.ceilMode!==0)throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding) is not yet implemented in the WebGPU MaxPool kernel");let n={storageOrder:t,dilations:r,...i,cacheKey:""};return{...n,cacheKey:ac(n)}},hc=e=>{let t=e.format;return{format:t,...so,cacheKey:t}},fc=(e,t)=>{Hn(e.inputs),e.compute(ao("GlobalMaxPool",e.inputs[0],!0,t))}}),mc,gc,yc,wc,Wm=S(()=>{"use strict";ce(),ye(),Qe(),N(),mc=(e,t)=>{if(e.length<2||e.length>3)throw new Error("DequantizeLinear requires 2 or 3 inputs.");if(e.length===3&&e[1].dims===e[2].dims)throw new Error("x-scale and x-zero-point must have the same shape.");if(e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[1].dims.length!==0&&e[1].dims.length!==1&&e[1].dims.length!==e[0].dims.length)throw new Error("scale input must be a scalar, a 1D tensor, or have the same rank as the input tensor.");if(e.length>2){if(e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[1].dims.length!==e[2].dims.length)throw new Error("scale and zero-point inputs must have the same rank.");if(!e[1].dims.map((r,i)=>r===e[2].dims[i]).reduce((r,i)=>r&&i,!0))throw new Error("scale and zero-point inputs must have the same shape.")}if(t.blockSize>0){if(e[1].dims.length===0||e[1].dims.length===1&&e[1].dims[0]===1)throw new Error("blockSize must be set only for block quantization.");if(!e[1].dims.map((n,s)=>s===t.axis||n===e[0].dims[s]).reduce((n,s)=>n&&s,!0))throw new Error("For block qunatization, scale input shape to match the input shape except for the axis");if(e[1].dims.length!==e[0].dims.length)throw new Error("For block qunatization the scale input rank must be the same as the x rank.");let r=e[0].dims[t.axis],i=e[1].dims[t.axis];if(t.blockSize<Math.ceil(r/i)||t.blockSize>Math.ceil(r/(i-1)-1))throw new Error("blockSize must be with in the range [ceil(dI / Si), ceil(dI / (Si - 1) - 1)].")}},gc=(e,t)=>{let r=F.normalizeAxis(t.axis,e[0].dims.length),i=e[0].dataType,n=i===3,s=e[0].dims,a=e[1].dataType,u=F.size(s),l=i===3||i===2,p=l?[Math.ceil(F.size(e[0].dims)/4)]:e[0].dims,c=e[1].dims,m=e.length>2?e[2]:void 0,g=m?l?[Math.ceil(F.size(m.dims)/4)]:m.dims:void 0,b=c.length===0||c.length===1&&c[0]===1,y=b===!1&&c.length===1,E=He(u),I=b&&(!l||E===4),$=I?E:1,_=I&&!l?E:1,C=v("input",l?12:i,p.length,_),A=v("scale",a,c.length),O=m?v("zero_point",l?12:i,g.length):void 0,z=T("output",a,s.length,$),P=[C,A];O&&P.push(O);let V=[p,c];m&&V.push(g);let Q=[{type:12,data:u/$},{type:12,data:r},{type:12,data:t.blockSize},...pe(...V,s)],re=ke=>{let fe=[{name:"output_size",type:"u32"},{name:"axis",type:"u32"},{name:"block_size",type:"u32"}];return`
      ${ke.registerUniforms(fe).declareVariables(...P,z)}
      ${ke.mainStart()}
          ${ke.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let output_indices = ${z.offsetToIndices("global_idx")};

          // Set input x
          ${l?`
            let input = ${C.getByOffset("global_idx / 4")};
            let x_vec = ${n?"unpack4xI8(input)":"unpack4xU8(input)"};
            let x_value = ${$===1?"x_vec[global_idx % 4]":"x_vec"};`:`let x_value = ${C.getByOffset("global_idx")};`};

          // Set scale input
          ${b?`let scale_value= ${A.getByOffset("0")}`:y?`
            let scale_index = ${z.indicesGet("output_indices","uniforms.axis")};
            let scale_value= ${A.getByOffset("scale_index")};`:`
            var scale_indices: ${A.type.indices} = output_indices;
            let index = ${A.indicesGet("scale_indices","uniforms.axis")} / uniforms.block_size;
            ${A.indicesSet("scale_indices","uniforms.axis","index")};
            let scale_value= ${A.getByIndices("scale_indices")};`};

          // Set zero-point input
          ${O?b?l?`
                let zero_point_input = ${O.getByOffset("0")};
                let zero_point_vec =  ${n?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value= zero_point_vec[0]`:`let zero_point_value = ${O.getByOffset("0")}`:y?l?`
                let zero_point_index = ${z.indicesGet("output_indices","uniforms.axis")};
                let zero_point_input = ${O.getByOffset("zero_point_index / 4")};
                let zero_point_vec =  ${n?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_index % 4]`:`
                let zero_point_index = ${z.indicesGet("output_indices","uniforms.axis")};
                let zero_point_value = ${O.getByOffset("zero_point_index")};`:l?`
                let zero_point_offset = ${A.indicesToOffset("scale_indices")};
                let zero_point_input = ${O.getByOffset("zero_point_offset / 4")};
                let zero_point_vec = ${n?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_offset % 4];`:`let zero_point_value = ${O.getByIndices("scale_indices")};`:`let zero_point_value = ${l?n?"i32":"u32":C.type.value}(0);`};
      // Compute and write output
      ${z.setByOffset("global_idx",`${z.type.value}(x_value - zero_point_value) * scale_value`)};
      }`};return{name:"DequantizeLinear",shaderCache:{hint:t.cacheKey,inputDependencies:O?["rank","rank","rank"]:["rank","rank"]},getShaderSource:re,getRunData:()=>({outputs:[{dims:s,dataType:a}],dispatchGroup:{x:Math.ceil(u/$/64),y:1,z:1},programUniforms:Q})}},yc=(e,t)=>{mc(e.inputs,t),e.compute(gc(e.inputs,t))},wc=e=>De({axis:e.axis,blockSize:e.blockSize})}),bc,_c,vc,Gm=S(()=>{"use strict";st(),ce(),N(),bc=(e,t,r)=>{let i=e===t,n=e<t&&r<0,s=e>t&&r>0;if(i||n||s)throw new Error("Range these inputs' contents are invalid.")},_c=(e,t,r,i)=>{let n=Math.abs(Math.ceil((t-e)/r)),s=[n],a=n,u=[{type:12,data:a},{type:i,data:e},{type:i,data:r},...pe(s)],l=p=>{let c=T("output",i,s.length),m=c.type.value,g=[{name:"outputSize",type:"u32"},{name:"start",type:m},{name:"delta",type:m}];return`
        ${p.registerUniforms(g).declareVariables(c)}
        ${p.mainStart()}
        ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        output[global_idx] = uniforms.start + ${m}(global_idx) * uniforms.delta;
      }`};return{name:"Range",shaderCache:{hint:`${i}`},getShaderSource:l,getRunData:()=>({outputs:[{dims:s,dataType:i}],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:u})}},vc=e=>{let t=0,r=0,i=0;e.inputs[0].dataType===6?(t=e.inputs[0].getInt32Array()[0],r=e.inputs[1].getInt32Array()[0],i=e.inputs[2].getInt32Array()[0]):e.inputs[0].dataType===1&&(t=e.inputs[0].getFloat32Array()[0],r=e.inputs[1].getFloat32Array()[0],i=e.inputs[2].getFloat32Array()[0]),ne.webgpu.validateInputContent&&bc(t,r,i),e.compute(_c(t,r,i,e.inputs[0].dataType),{inputs:[]})}}),$c,xc,Sc,Ec,Hm=S(()=>{"use strict";ce(),ye(),Qe(),N(),$c=(e,t,r,i)=>{if(e!=="none"&&i!=="i32"&&i!=="u32"&&i!=="f32")throw new Error(`Input ${i} is not supported with reduction ${e}.`);let n=`{
                var oldValue = 0;
                loop {
                  let newValueF32 =`,s=`;
                  let newValue = bitcast<i32>(newValueF32);
                  let res = atomicCompareExchangeWeak(&${t}, oldValue, newValue);
                  if res.exchanged {
                    break;
                  }
                  oldValue = res.old_value;
                }
              }`;switch(e){case"none":return`${t}=${r};`;case"add":return i==="i32"||i==="u32"?`atomicAdd(&${t}, bitcast<${i}>(${r}));`:`
              ${n}bitcast<${i}>(oldValue) + (${r})${s}`;case"max":return i==="i32"||i==="u32"?`atomicMax(&${t}, bitcast<${i}>(${r}));`:`
                ${n}max(bitcast<f32>(oldValue), (${r}))${s}`;case"min":return i==="i32"||i==="u32"?`atomicMin(&${t}, bitcast<${i}>(${r}));`:`${n}min(bitcast<${i}>(oldValue), (${r}))${s}`;case"mul":return`${n}(bitcast<${i}>(oldValue) * (${r}))${s}`;default:throw new Error(`Reduction ${e} is not supported.`)}},xc=(e,t)=>{let r=e[0].dims,i=e[1].dims,n=r,s=1,a=Math.ceil(F.sizeToDimension(i,i.length-1)/s),u=i[i.length-1],l=F.sizeFromDimension(r,u),p=[{type:12,data:a},{type:12,data:u},{type:12,data:l},...pe(e[1].dims,e[2].dims,n)],c=m=>{let g=v("indices",e[1].dataType,e[1].dims.length),b=v("updates",e[2].dataType,e[2].dims.length,s),y=t.reduction!=="none"&&t.reduction!==""?U("output",e[0].dataType,n.length):T("output",e[0].dataType,n.length,s);return`
      ${m.registerUniform("output_size","u32").registerUniform("last_index_dimension","u32").registerUniform("num_updates_elements","u32").declareVariables(g,b,y)}
      ${m.mainStart()}
        ${m.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
  var data_offset = 0u;
  let indices_start = uniforms.last_index_dimension * global_idx;
  let indices_end = indices_start + uniforms.last_index_dimension;
  for (var i = indices_start; i < indices_end; i++) {
    var index = i32(indices[i].x);
    ${e[0].dims.length===1?`
    let element_count_dim = uniforms.output_strides;
    let dim_value = uniforms.output_shape;`:`
    let element_count_dim = uniforms.output_strides[i - indices_start];
    let dim_value = uniforms.output_shape[i - indices_start];`}
    if (index >= 0) {
      if (index >= i32(dim_value)) {
        index = i32(dim_value - 1);
      }
    } else {
      if (index < -i32(dim_value)) {
        index = 0;
      } else {
        index += i32(dim_value);
      }
    }
    data_offset += u32((u32(index) * element_count_dim));
  }

  for (var i = 0u; i < uniforms.num_updates_elements; i++) {
    let value = updates[uniforms.num_updates_elements * global_idx + i];
    ${$c(t.reduction,"output[data_offset + i]","value",y.type.value)}
  }

      }`};return{name:"ScatterND",shaderCache:{hint:`${t.cacheKey}_${t.reduction}`,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:p}),getShaderSource:c}},Sc=e=>De({reduction:e.reduction}),Ec=(e,t)=>{e.compute(xc(e.inputs,t),{inputs:[e.inputs[1],e.inputs[2]],outputs:[]})}}),Tc,kc,Ic,oo,Cc,Ac,Oc,Rc,zc,Mc,Pc,Dc,uo,Bc,Uc,Fc,Lc,Nc,qc,Vc,jm=S(()=>{"use strict";ce(),ye(),Qe(),N(),Tc=(e,t)=>{if(e.every(r=>r>0||(()=>{throw new Error("Resize requires scales input values to be positive")})),e.length>0){if(t.mode==="linear"){if(!(e.length===2||e.length===3||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1||e.length===5&&e[0]===1&&e[1]===1))throw new Error(`For linear mode, Resize requires scales to be 2D, 3D, 4D with either two outermost or one innermost and
            one outermost scale values equal to 1, or 5D with two outermost scale values equal to 1`)}else if(t.mode==="cubic"&&!(e.length===2||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1))throw new Error("Resize requires scales input size to be 2 or 4 for cubic mode")}},kc=(e,t,r)=>{t.every(n=>n>=0&&n<r||(()=>{throw new Error("Resize requires axes input values to be positive and less than rank")}));let i=new Array(r).fill(1);return t.forEach((n,s)=>i[n]=e[s]),i},Ic=(e,t,r,i,n,s)=>{let[a,u,l]=r>10?[1,2,3]:[-1,e.length>1?1:-1,-1],p=e[0].dims.length;if(a>0&&e.length>a&&e[a].dims.length>0)e[a].getFloat32Array().forEach(c=>s.push(c));else if(t.coordinateTransformMode==="tf_crop_and_resize")throw new Error("Resize requires RoI input to be specified when coordinateTransformMode is tfCropAndResize");if(u>0&&e.length>u&&e[u].dims.length===1&&e[u].dims[0]>0){if(e[u].getFloat32Array().forEach(c=>i.push(c)),i.length!==0&&i.length!==p&&r>=18&&i.length!==t.axes.length)throw new Error("Resize requires scales input size to be same as input rank or axes size for opset 18 and up");Tc(i,t),t.axes.length>0&&kc(i,t.axes,p).forEach((c,m)=>i[m]=c)}if(l>0&&e.length>l&&e[l].dims.length===1&&e[l].dims[0]>0&&(e[l].getBigInt64Array().forEach(c=>n.push(Number(c))),n.length!==0&&n.length!==p&&r>=18&&n.length!==t.axes.length))throw new Error("Resize requires sizes input size to be same as input rank or axes size for opset 18 and up");if(t.axes.length>0){if(i.length!==0&&i.length!==t.axes.length)throw new Error('Resize requires "scales" input size to be of axes rank when axes attributes is specified');if(n.length!==0&&n.length!==t.axes.length)throw new Error('Resize requires "sizes" input size to be of rank axes rank when axes attributes is specified')}if(typeof i<"u"&&typeof n<"u"&&i.length>0&&n.length>p)throw new Error("Resize requires only of scales or sizes to be specified")},oo=(e,t,r,i)=>`
  // The whole part and the fractional part are calculated separately due to inaccuracy of floating
  // point division. As an example, f32(21) / f32(7) may evaluate to 2.99... instead of 3, causing an
  // offset-by-one error later in floor().
  let big = (${e}) * (${t});
  let whole = ${i}(big / (${r}));
  let fract = ${i}(big % (${r})) / ${i}(${r});
  return whole + fract;
`,Cc=(e,t)=>`fn getOriginalCoordinateFromResizedCoordinate(xResized: u32, xScale: f32, lengthResized: u32,
     lengthOriginal: u32, roiStart: f32, roiEnd: f32) -> ${t} { `+(()=>{switch(e){case"asymmetric":return`
          if (xScale < 1.0 || floor(xScale) != xScale) {
            return ${t}(xResized) / ${t}(xScale);
          } else {
            ${oo("xResized","lengthOriginal","lengthResized",t)}
          }
        `;case"pytorch_half_pixel":return`if (lengthResized > 1) {
                    return (${t}(xResized) + 0.5) / ${t}(xScale) - 0.5;
                  } else {
                    return 0.0;
                  }`;case"tf_half_pixel_for_nn":return`return (${t}(xResized) + 0.5) / ${t}(xScale);`;case"align_corners":return`if (lengthResized == 1) {
                    return 0.0;
                  } else {
                    ${oo("xResized","lengthOriginal - 1","lengthResized - 1",t)}
                  }`;case"tf_crop_and_resize":return`if (lengthResized > 1) {
                    return ${t}(roiStart) * ${t}(lengthOriginal - 1) +
                        (${t}(xResized) * ${t}(roiEnd - roiStart) * ${t}(lengthOriginal - 1)) /
                        ${t}(lengthResized - 1);
                  } else {
                    return 0.5 * ${t}(roiStart + roiEnd) * ${t}(lengthOriginal - 1);
                  }`;case"half_pixel_symmetric":return`const outputWidth = ${t}xScale * ${t}(lengthResized);
                  const adjustment = ${t}(lengthResized) / outputWidth;
                  const center = ${t}(lengthOriginal) / 2;
                  const offset = center * (1 - adjustment);
                  return offset + ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;case"half_pixel":return`return ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;default:throw new Error(`Coordinate transform mode ${e} is not supported`)}})()+"}",Ac=(e,t,r)=>`fn getNearestPixelFromOriginal(xOriginal: ${r}, isDownSample: bool) -> ${r} {`+(()=>{switch(e){case"round_prefer_ceil":return"if (fract(xOriginal) == 0.5) {             return ceil(xOriginal);           } else {             return round(xOriginal);           }";case"floor":return"return floor(xOriginal);";case"ceil":return"return ceil(xOriginal);";case"round_prefer_floor":return"if (fract(xOriginal) == 0.5) {                     return floor(xOriginal);                   } else {                     return round(xOriginal);                   }";default:if(t<11)return"if (isDownSample)                     {                       return ceil(xOriginal);                     } else {                       return xOriginal;                     }";throw new Error(`Nearest mode ${e} is not supported`)}})()+"}",Oc=(e,t,r)=>{let i=new Array(r).fill(0).concat(new Array(r).fill(1)),n=e.length===0?i:e.slice();return t.length>0?(t.forEach((s,a)=>{i[s]=n[a],i[a+r]=n[t.length+a]}),i):n},Rc=(e,t,r,i)=>{let n=[];if(r.length>0)if(i.length>0){if(e.forEach(s=>n.push(s)),Math.max(...i)>e.length)throw new Error("axes is out of bound");i.forEach((s,a)=>n[s]=r[a])}else r.forEach(s=>n.push(s));else{if(t.length===0)throw new Error("Resize requires either scales or sizes.");n=e.map((s,a)=>Math.round(s*t[a]))}return n},zc=(e,t,r)=>{let i=(()=>{switch(r.keepAspectRatioPolicy){case"not_larger":return r.axes.length>0?Math.min(...r.axes.map(s=>t[s]),Number.MAX_VALUE):Math.min(...t,Number.MAX_VALUE);case"not_smaller":return r.axes.length>0?Math.max(...r.axes.map(s=>t[s]),Number.MIN_VALUE):Math.max(...t,Number.MIN_VALUE);default:throw new Error(`Keep aspect ratio policy ${r.keepAspectRatioPolicy} is not supported`)}})();t.fill(1,0,t.length);let n=e.slice();return r.axes.length>0?(r.axes.forEach(s=>t[s]=i),r.axes.forEach(s=>n[s]=Math.round(e[s]*t[s]))):(t.fill(i,0,t.length),n.forEach((s,a)=>n[a]=Math.round(s*t[a]))),n},Mc=(e,t,r,i,n)=>`
    fn calculateOriginalIndicesFromOutputIndices(output_indices: ${e.type.indices}) -> array<${e.type.value}, ${r.length}> {
      var original_indices: array<${e.type.value}, ${r.length}>;
      for (var i:u32 = 0; i < ${r.length}; i++) {
        var output_index = ${e.indicesGet("output_indices","i")};
        var scale = ${w("uniforms.scales","i",i)};
        var roi_low = ${w("uniforms.roi","i",n)};
        var roi_hi = ${w("uniforms.roi",`i + ${t.length}`,n)};
        if (scale == 1.0) {
          original_indices[i] = ${e.type.value}(output_index);
        } else {
          var input_shape_i = ${w("uniforms.input_shape","i",t.length)};
          var output_shape_i = ${w("uniforms.output_shape","i",r.length)};
          original_indices[i] = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                           input_shape_i, roi_low, roi_hi);
        }
      }
      return original_indices;
    }`,Pc=(e,t,r,i,n,s,a)=>`
    fn calculateInputIndicesFromOutputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
      var input_indices: ${e.type.indices};
      for (var i:u32 = 0; i < ${i.length}; i++) {
        var output_index = ${t.indicesGet("output_indices","i")};
        var input_index: u32;
        var scale = ${w("uniforms.scales","i",n)};
        if (scale == 1.0) {
          input_index = output_index;
        } else {
          var roi_low = ${w("uniforms.roi","i",s)};
          var roi_hi = ${w("uniforms.roi",`i + ${r.length}`,s)};
          var input_shape_i = ${w("uniforms.input_shape","i",r.length)};
          var output_shape_i = ${w("uniforms.output_shape","i",i.length)};
          var original_idx = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                        input_shape_i, roi_low, roi_hi);
          if (!${a} || (original_idx >= 0 && original_idx < ${t.type.value}(input_shape_i))) {
            if (original_idx < 0) {
              input_index = 0;
            } else if (original_idx > ${t.type.value}(input_shape_i - 1)) {
              input_index = input_shape_i - 1;
            } else {
              input_index = u32(getNearestPixelFromOriginal(original_idx, scale < 1));
            }
          } else {
            input_index = u32(original_idx);
          }
        }
        ${e.indicesSet("input_indices","i","input_index")}
      }
      return input_indices;
    }`,Dc=(e,t)=>`
    fn checkInputIndices(input_indices: ${e.type.indices}) -> bool {
      for (var i:u32 = 0; i < ${t.length}; i++) {
        var input_index = ${e.indicesGet("input_indices","i")};
        if (input_index < 0 || input_index >= ${w("uniforms.input_shape","i",t.length)}) {
          return false;
        }
      }
      return true;
    }`,uo=(e,t,r,i)=>e.rank>i?`
    ${e.indicesSet("input_indices",t,"channel")};
    ${e.indicesSet("input_indices",r,"batch")};
`:"",Bc=(e,t,r,i,n)=>{let[s,a,u,l]=r.length===2?[-1,0,1,-1]:[0,2,3,1],p=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, row: u32, col: u32) -> ${p} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",a,`max(0, min(row, ${r[a]} - 1))`)};
      ${e.indicesSet("input_indices",u,`max(0, min(col, ${r[u]} - 1))`)};
      ${uo(e,l,s,2)}
      return ${e.getByIndices("input_indices")};
    }

    fn bilinearInterpolation(output_indices: ${t.type.indices}) -> ${p} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var row:${p} = originalIndices[${a}];
      var col:${p} = originalIndices[${u}];
      ${i?`if (row < 0 || row > (${r[a]} - 1) || col < 0 || col > (${r[u]} - 1)) {
        return ${n};
      }`:""};
      row = max(0, min(row, ${r[a]} - 1));
      col = max(0, min(col, ${r[u]} - 1));
      var row1: u32 = u32(row);
      var col1: u32 = u32(col);
      var row2: u32 = u32(row + 1);
      var col2: u32 = u32(col + 1);
      var channel: u32 = ${r.length>2?`u32(originalIndices[${l}])`:"0"};
      var batch: u32 =  ${r.length>2?`u32(originalIndices[${s}])`:"0"};
      var x11: ${p} = getInputValue(batch, channel, row1, col1);
      var x12: ${p} = getInputValue(batch, channel, row1, col2);
      var x21: ${p} = getInputValue(batch, channel, row2, col1);
      var x22: ${p} = getInputValue(batch, channel, row2, col2);
      var dx1: ${p} = abs(row - ${p}(row1));
      var dx2: ${p} = abs(${p}(row2) - row);
      var dy1: ${p} = abs(col - ${p}(col1));
      var dy2: ${p} = abs(${p}(col2) - col);
      if (row1 == row2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (col1 == col2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      return (x11 * dx2 * dy2 + x12 * dx2 * dy1 + x21 * dx1 * dy2 + x22 * dx1 * dy1);
    }`},Uc=(e,t,r,i,n,s,a,u,l,p)=>{let c=r.length===2,m=!0,[g,b]=c?[0,1]:m?[2,3]:[1,2],y=e.type.value,E=I=>{let $=I===g?"row":"col";return`
      fn ${$}CubicInterpolation(input_indices: ${e.type.indices}, output_indices: ${t.type.indices}) -> ${y} {
        var output_index = ${t.indicesGet("output_indices",I)};
        var originalIdx: ${y} = getOriginalCoordinateFromResizedCoordinate(output_index, ${n[I]},
        ${i[I]}, ${r[I]}, ${s[I]}, ${s[I]} + ${r.length});
        var fractOriginalIdx: ${y} = originalIdx - floor(originalIdx);
        var coefs = getCubicInterpolationCoefs(fractOriginalIdx);

        if (${u} && (originalIdx < 0 || originalIdx > (${r[I]} - 1))) {
          return ${l};
        }
        var data: array<${y}, 4> = array<${y}, 4>(0.0, 0.0, 0.0, 0.0);
        for (var i: i32 = -1; i < 3; i++) {
          var ${$}: ${y} = originalIdx + ${y}(i);
          if (${$} < 0 || ${$} >= ${r[I]}) {
            ${p?`coefs[i + 1] = 0.0;
                        continue;`:u?`return ${l};`:`${$} = max(0, min(${$}, ${r[I]} - 1));`};
          }
        var input_indices_copy: ${e.type.indices} = input_indices;
          ${e.indicesSet("input_indices_copy",I,`u32(${$})`)};
          data[i + 1] = ${I===g?e.getByIndices("input_indices_copy"):"rowCubicInterpolation(input_indices_copy, output_indices)"};
        }
        return cubicInterpolation1D(data, coefs);
      }`};return`
    ${E(g)};
    ${E(b)};
  fn getCubicInterpolationCoefs(s: ${y}) -> array<${y}, 4> {
    var absS = abs(s);
    var coeffs: array<${y}, 4> = array<${y}, 4>(0.0, 0.0, 0.0, 0.0);
    var oneMinusAbsS: ${y} = 1.0 - absS;
    var twoMinusAbsS: ${y} = 2.0 - absS;
    var onePlusAbsS: ${y} = 1.0 + absS;
    coeffs[0] = ((${a} * onePlusAbsS - 5 * ${a}) * onePlusAbsS + 8 * ${a}) * onePlusAbsS - 4 * ${a};
    coeffs[1] = ((${a} + 2) * absS - (${a} + 3)) * absS * absS + 1;
    coeffs[2] = ((${a} + 2) * oneMinusAbsS - (${a} + 3)) * oneMinusAbsS * oneMinusAbsS + 1;
    coeffs[3] = ((${a} * twoMinusAbsS - 5 * ${a}) * twoMinusAbsS + 8 * ${a}) * twoMinusAbsS - 4 * ${a};
    return coeffs;
  }

  fn cubicInterpolation1D(x: array<${y}, 4>, coefs: array<${y}, 4>) -> ${y} {
    var coefsSum: ${y} = coefs[0] + coefs[1] + coefs[2] + coefs[3];
    return (x[0] * coefs[0] + x[1] * coefs[1]+ x[2] * coefs[2]+ x[3] * coefs[3]) / coefsSum;
  }

  fn bicubicInterpolation(output_indices: ${t.type.indices}) -> ${y} {
    var input_indices: ${e.type.indices} = output_indices;
    return colCubicInterpolation(input_indices, output_indices);
  }
    `},Fc=(e,t,r,i,n)=>{let[s,a,u,l,p]=r.length===3?[-1,0,1,2,-1]:[0,2,3,4,1],c=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, depth:u32, height: u32, width: u32) -> ${c} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",a,`max(0, min(depth, ${r[a]} - 1))`)};
      ${e.indicesSet("input_indices",u,`max(0, min(height, ${r[u]} - 1))`)};
      ${e.indicesSet("input_indices",l,`max(0, min(width, ${r[l]} - 1))`)};
      ${uo(e,p,s,3)}
      return ${e.getByIndices("input_indices")};
    }

    fn trilinearInterpolation(output_indices: ${t.type.indices}) -> ${c} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var depth:${c} = originalIndices[${a}];
      var height:${c} = originalIndices[${u}];
      var width:${c} = originalIndices[${l}];
      ${i?`if (depth < 0 || depth > (${r[a]} - 1) || height < 0 || height > (${r[u]} - 1) || width < 0 || (width > ${r[l]} - 1)) {
      return ${n};
        }`:""};

    depth = max(0, min(depth, ${r[a]} - 1));
      height = max(0, min(height, ${r[u]} - 1));
      width = max(0, min(width, ${r[l]} - 1));
      var depth1: u32 = u32(depth);
      var height1: u32 = u32(height);
      var width1: u32 = u32(width);
      var depth2: u32 = u32(depth + 1);
      var height2: u32 = u32(height + 1);
      var width2: u32 = u32(width + 1);
      var channel: u32 = ${r.length>3?`u32(originalIndices[${p}])`:"0"};
      var batch: u32 =  ${r.length>3?`u32(originalIndices[${s}])`:"0"};

      var x111: ${c} = getInputValue(batch, channel, depth1, height1, width1);
      var x112: ${c} = getInputValue(batch, channel, depth1, height1, width2);
      var x121: ${c} = getInputValue(batch, channel, depth1, height2, width1);
      var x122: ${c} = getInputValue(batch, channel, depth1, height2, width2);
      var x211: ${c} = getInputValue(batch, channel, depth2, height1, width1);
      var x212: ${c} = getInputValue(batch, channel, depth2, height1, width2);
      var x221: ${c} = getInputValue(batch, channel, depth2, height2, width1);
      var x222: ${c} = getInputValue(batch, channel, depth2, height2, width2);
      var dx1: ${c} = abs(depth - ${c}(depth1));
      var dx2: ${c} = abs(${c}(depth2) - depth);
      var dy1: ${c} = abs(height - ${c}(height1));
      var dy2: ${c} = abs(${c}(height2) - height);
      var dz1: ${c} = abs(width - ${c}(width1));
      var dz2: ${c} = abs(${c}(width2) - width);
      if (depth1 == depth2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (height1 == height2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      if (width1 == width2) {
        dz1 = 0.5;
        dz2 = 0.5;
      }
      return (x111 * dx2 * dy2 * dz2 + x112 * dx2 * dy2 * dz1 + x121 * dx2 * dy1 *dz2 + x122 * dx2 * dy1 * dz1 +
              x211 * dx1 * dy2 * dz2 + x212 * dx1 * dy2 * dz1 + x221 * dx1 * dy1 *dz2 + x222 * dx1 * dy1 * dz1);
    }`},Lc=(e,t,r,i,n,s)=>{let a=e.dims,u=Oc(s,t.axes,a.length),l=Rc(a,i,n,t.axes),p=i.slice();i.length===0&&(p=a.map((_,C)=>_===0?1:l[C]/_),t.keepAspectRatioPolicy!=="stretch"&&(l=zc(a,p,t)));let c=T("output",e.dataType,l.length),m=v("input",e.dataType,a.length),g=F.size(l),b=a.length===l.length&&a.every((_,C)=>_===l[C]),y=t.coordinateTransformMode==="tf_crop_and_resize",E=t.extrapolationValue,I=m.type.value,$=_=>`
      ${b?"":`
      ${Cc(t.coordinateTransformMode,I)};
      ${(()=>{switch(t.mode){case"nearest":return`
              ${Dc(m,a)};
              ${Ac(t.nearestMode,r,I)};
              ${Pc(m,c,a,l,p.length,u.length,y)};
              `;case"linear":return`
              ${Mc(c,a,l,p.length,u.length)};
              ${(()=>{if(a.length===2||a.length===4)return`${Bc(m,c,a,y,E)}`;if(a.length===3||a.length===5)return`${Fc(m,c,a,y,E)}`;throw Error("Linear mode only supports input dims 2, 3, 4 and 5 are supported in linear mode.")})()};
            `;case"cubic":return`
            ${(()=>{if(a.length===2||a.length===4)return`${Uc(m,c,a,l,p,u,t.cubicCoeffA,y,t.extrapolationValue,t.excludeOutside)}`;throw Error("Cubic mode only supports input dims 2 and 4 are supported in linear mode.")})()};
            `;default:throw Error("Invalid resize mode")}})()};
      `}
      ${_.registerUniform("output_size","u32").registerUniform("scales","f32",p.length).registerUniform("roi","f32",u.length).declareVariables(m,c)}
      ${_.mainStart()}
        ${_.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
        ${b?"output[global_idx] = input[global_idx];":`
        let output_indices = ${c.offsetToIndices("global_idx")};
        var input_indices: ${m.type.indices};
        ${(()=>{switch(t.mode){case"nearest":return`input_indices = calculateInputIndicesFromOutputIndices(output_indices);
                if (checkInputIndices(input_indices)) {
                  output[global_idx] = ${m.getByIndices("input_indices")};
                } else {
                  output[global_idx] = ${t.extrapolationValue};
                }`;case"linear":return`output[global_idx] = ${a.length===2||a.length===4?"bilinearInterpolation":"trilinearInterpolation"}(output_indices);`;case"cubic":return"output[global_idx] = bicubicInterpolation(output_indices);";default:throw Error(`Unsupported resize mode: ${t.mode}`)}})()};
`}
      }`;return{name:"Resize",shaderCache:{hint:`${t.cacheKey}|${r}|${p.length>0?t.mode==="cubic"?p:p.length:""}|${n.length>0?n:""}|${u.length>0?u:""}|${b}|${t.mode==="nearest"?a.length:a}`,inputDependencies:["rank"]},getShaderSource:$,getRunData:()=>({outputs:[{dims:l,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:[{type:12,data:g},{type:1,data:p},{type:1,data:u},...pe(a,l)]})}},Nc=e=>{let t=e.customDataBuffer;return new Uint32Array(t.buffer,t.byteOffset,1)[0]},qc=(e,t)=>{let r=[],i=[],n=[],s=Nc(e);if(t.antialias!==0)throw Error("Only default value (0) for Antialias attribute is supported");Ic(e.inputs,t,s,r,i,n),e.compute(Lc(e.inputs[0],t,s,r,i,n),{inputs:[0]})},Vc=e=>{let t=e.antialias,r=e.axes,i=e.coordinateTransformMode,n=e.cubicCoeffA,s=e.excludeOutside!==0,a=e.extrapolationValue,u=e.keepAspectRatioPolicy,l=e.mode,p=e.nearestMode===""?"simple":e.nearestMode;return De({antialias:t,axes:r,coordinateTransformMode:i,cubicCoeffA:n,excludeOutside:s,extrapolationValue:a,keepAspectRatioPolicy:u,mode:l,nearestMode:p})}}),Wc,Gc,Hc,Km=S(()=>{"use strict";ce(),ye(),N(),Wc=e=>{if(!e||e.length<3)throw new Error("layerNorm requires at least 3 inputs.");let t=e[0],r=e[1],i=e[2];if(t.dataType!==r.dataType||t.dataType!==i.dataType)throw new Error("All inputs must have the same data type");if(t.dims.length!==3&&t.dims.length!==2)throw new Error("Input must be 2D or 3D");if(r.dims.length!==3&&r.dims.length!==2)throw new Error("Skip must be 2D or 3D");let n=t.dims[t.dims.length-1],s=t.dims[t.dims.length-2];if(r.dims[r.dims.length-1]!==n)throw new Error("Skip must have the same hidden size as input");if(r.dims[r.dims.length-2]!==s)throw new Error("Skip must have the same sequence length as input");if(i.dims.length!==1)throw new Error("Gamma must be 1D");if(i.dims[i.dims.length-1]!==n)throw new Error("Gamma must have the same hidden size as input");if(e.length>3){let a=e[3];if(a.dims.length!==1)throw new Error("Beta must be 1D");if(a.dims[a.dims.length-1]!==n)throw new Error("Beta must have the same hidden size as input")}if(e.length>4){let a=e[4];if(a.dims.length!==1)throw new Error("Bias must be 1D");if(a.dims[a.dims.length-1]!==n)throw new Error("Bias must have the same hidden size as input")}},Gc=(e,t,r,i)=>{let n=t.simplified,s=e[0].dims,a=F.size(s),u=s,l=a,p=s.slice(-1)[0],c=i?s.slice(0,-1).concat(1):[],m=!n&&e.length>3,g=e.length>4,b=i&&r>1,y=i&&r>2,E=r>3,I=64,$=He(p),_=[{type:12,data:l},{type:12,data:$},{type:12,data:p},{type:1,data:t.epsilon}],C=O=>{let z=[{name:"output_size",type:"u32"},{name:"components",type:"u32"},{name:"hidden_size",type:"u32"},{name:"epsilon",type:"f32"}],P=[v("x",e[0].dataType,e[0].dims,$),v("skip",e[1].dataType,e[1].dims,$),v("gamma",e[2].dataType,e[2].dims,$)];m&&P.push(v("beta",e[3].dataType,e[3].dims,$)),g&&P.push(v("bias",e[4].dataType,e[4].dims,$)),P.push(T("output",e[0].dataType,u,$)),b&&P.push(T("mean_output",1,c)),y&&P.push(T("inv_std_output",1,c)),E&&P.push(T("input_skip_bias_sum",e[0].dataType,u,$));let V=tt(e[0].dataType),Q=tt(1,$);return`

      ${O.registerUniforms(z).declareVariables(...P)}
      var<workgroup> sum_shared : array<${Q}, ${I}>;
      var<workgroup> sum_squared_shared : array<${Q}, ${I}>;

      ${O.mainStart([I,1,1])}
        let ix = local_id.x;
        let iy = global_id.x / ${I};

        let hidden_size_vectorized: u32 = uniforms.hidden_size / uniforms.components;
        var stride = hidden_size_vectorized / ${I};
        let offset = ix * stride + iy * hidden_size_vectorized;
        let offset1d = stride * ix;
        if (ix == ${I-1}) {
          stride = hidden_size_vectorized - stride * ix;
        }
        for (var i: u32 = 0; i < stride; i++) {
          let skip_value = skip[offset + i];
          let bias_value = ${g?"bias[offset1d + i]":V+"(0.0)"};
          let input_value = x[offset + i];
          let value = input_value + skip_value + bias_value;
          ${E?"input_skip_bias_sum[offset + i] = value;":""}
          output[offset + i] = value;
          let f32_value = ${Br(V,$,"value")};
          sum_shared[ix] += f32_value;
          sum_squared_shared[ix] += f32_value * f32_value;
        }
        workgroupBarrier();

        var reduce_size : u32 = ${I};
        for (var curr_size = reduce_size >> 1;  curr_size > 0; curr_size = reduce_size >> 1) {
          reduce_size = curr_size + (reduce_size & 1);
          if (ix < curr_size) {
            sum_shared[ix] += sum_shared[ix + reduce_size];
            sum_squared_shared[ix] += sum_squared_shared[ix + reduce_size];
          }
          workgroupBarrier();
        }

        let sum = sum_shared[0];
        let square_sum = sum_squared_shared[0];
        let mean = ${f("sum",$)} / f32(uniforms.hidden_size);
        let inv_std_dev = inverseSqrt(${f("square_sum",$)} / f32(uniforms.hidden_size) ${n?"":"- mean * mean"} + uniforms.epsilon);
        ${b?"mean_output[global_idx] = mean;":""}
        ${y?"inv_std_output[global_idx] = inv_std_dev;":""}

        for (var i: u32 = 0; i < stride; i++) {
          output[offset + i] = (output[offset + i] ${n?"":`- ${V}(mean)`}) *
            ${V}(inv_std_dev) * gamma[offset1d + i]
            ${m?"+ beta[offset1d + i]":""};
        }
      }`},A=[{dims:u,dataType:e[0].dataType}];return r>1&&A.push({dims:c,dataType:1}),r>2&&A.push({dims:c,dataType:1}),r>3&&A.push({dims:s,dataType:e[0].dataType}),{name:"SkipLayerNormalization",shaderCache:{hint:`${$};${b};${y};${E}`,inputDependencies:e.map((O,z)=>"type")},getShaderSource:C,getRunData:()=>({outputs:A,dispatchGroup:{x:Math.ceil(l/p)},programUniforms:_})}},Hc=(e,t)=>{Wc(e.inputs);let r=[0];e.outputCount>1&&r.push(-3),e.outputCount>2&&r.push(-3),e.outputCount>3&&r.push(3),e.compute(Gc(e.inputs,t,e.outputCount,!1),{outputs:r})}}),jc,jn,Kc,lo,Qc,Zc,Xc,Yc,Qm=S(()=>{"use strict";ce(),ye(),Qe(),N(),jc=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");if(t.axes.length!==0){if(t.axes.length!==t.starts.length||t.axes.length!==t.ends.length)throw new Error("axes, starts and ends must have the same length")}else if(t.starts.length!==t.ends.length)throw new Error("starts and ends must have the same length");e.slice(1).forEach((r,i)=>{if(e[i+1].dataType!==6&&e[i+1].dataType!==7)throw new Error(`Input ${i} must be an array of int32 or int64`)})},jn=(e,t)=>{let r=[];if(e.length>t)if(e[t].dataType===7)e[t].getBigInt64Array().forEach(i=>r.push(Number(i)));else if(e[t].dataType===6)e[t].getInt32Array().forEach(i=>r.push(Number(i)));else throw new Error(`Input ${t} must be an array of int32 or int64`);return r},Kc=(e,t)=>{if(e.length>1){let r=jn(e,1),i=jn(e,2),n=jn(e,3);return n.length===0&&(n=[...Array(e[0].dims.length).keys()]),De({starts:r,ends:i,axes:n})}else return t},lo=(e,t,r,i,n)=>{let s=e;return e<0&&(s+=r[i[t]]),n[t]<0?Math.max(0,Math.min(s,r[i[t]]-1)):Math.max(0,Math.min(s,r[i[t]]))},Qc=(e,t,r)=>`fn calculateInputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
          var input_indices: ${e.type.indices};
          var carry = 0u;
          for (var i = ${r.length-1}; i >= 0; i--) {
            let input_shape_i = ${w("uniforms.input_shape","i",r.length)};
            let steps_i = ${w("uniforms.steps","i",r.length)};
            let signs_i = ${w("uniforms.signs","i",r.length)};
            let starts_i = ${w("uniforms.starts","i",r.length)};
            var output_index = ${t.indicesGet("output_indices","i")};
            var input_index = output_index * steps_i + starts_i + carry;
            carry = input_index / input_shape_i;
            input_index = input_index % input_shape_i;
            if (signs_i < 0) {
              input_index = input_shape_i - input_index - 1u + starts_i;
            }
            ${e.indicesSet("input_indices","i","input_index")};
          }
          return input_indices;
      }`,Zc=(e,t)=>{let r=e[0].dims,i=F.size(r),n=t.axes.length>0?F.normalizeAxes(t.axes,r.length):[...Array(r.length).keys()],s=jn(e,4);s.forEach($=>$!==0||(()=>{throw new Error("step cannot be 0")})),s.length===0&&(s=Array(n.length).fill(1));let a=t.starts.map(($,_)=>lo($,_,r,n,s)),u=t.ends.map(($,_)=>lo($,_,r,n,s));if(n.length!==a.length||n.length!==u.length)throw new Error("start, ends and axes should have the same number of elements");if(n.length!==r.length)for(let $=0;$<r.length;++$)n.includes($)||(a.splice($,0,0),u.splice($,0,r[$]),s.splice($,0,1));let l=s.map($=>Math.sign($));s.forEach(($,_,C)=>{if($<0){let A=(u[_]-a[_])/$,O=a[_],z=O+A*s[_];a[_]=z,u[_]=O,C[_]=-$}});let p=r.slice(0);n.forEach(($,_)=>{p[$]=Math.ceil((u[$]-a[$])/s[$])});let c={dims:p,dataType:e[0].dataType},m=T("output",e[0].dataType,p.length),g=v("input",e[0].dataType,e[0].dims.length),b=F.size(p),y=[{name:"outputSize",type:"u32"},{name:"starts",type:"u32",length:a.length},{name:"signs",type:"i32",length:l.length},{name:"steps",type:"u32",length:s.length}],E=[{type:12,data:b},{type:12,data:a},{type:6,data:l},{type:12,data:s},...pe(e[0].dims,p)],I=$=>`
      ${$.registerUniforms(y).declareVariables(g,m)}
        ${Qc(g,m,r)}
        ${$.mainStart()}
          ${$.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
          let output_indices = ${m.offsetToIndices("global_idx")};
          let input_indices = calculateInputIndices(output_indices);
          ${m.setByOffset("global_idx",g.getByIndices("input_indices"))}
      }`;return{name:"Slice",shaderCache:{hint:`${l.length}_${a.length}_${s.length}`,inputDependencies:["rank"]},getShaderSource:I,getRunData:()=>({outputs:[c],dispatchGroup:{x:Math.ceil(i/64)},programUniforms:E})}},Xc=(e,t)=>{jc(e.inputs,t);let r=Kc(e.inputs,t);e.compute(Zc(e.inputs,r),{inputs:[0]})},Yc=e=>{let t=e.starts,r=e.ends,i=e.axes;return De({starts:t,ends:r,axes:i})}}),Jc,eh,th,rh,Zm=S(()=>{"use strict";ce(),ye(),Qe(),Se(),N(),Jc=e=>{if(!e||e.length!==1)throw new Error("Softmax op requires 1 input.")},eh=(e,t)=>{let r=e.inputs[0],i=r.dims,n=F.size(i),s=i.length,a=F.normalizeAxis(t.axis,s),u=a<i.length-1,l,p=[];u?(p=Array.from({length:s},(P,V)=>V),p[a]=s-1,p[s-1]=a,l=e.compute(ze(r,p),{inputs:[r],outputs:[-1]})[0]):l=r;let c=l.dims,m=c[s-1],g=n/m,b=He(m),y=m/b,E=64;g===1&&(E=256);let I=(P,V)=>V===4?`max(max(${P}.x, ${P}.y), max(${P}.z, ${P}.w))`:V===2?`max(${P}.x, ${P}.y)`:V===3?`max(max(${P}.x, ${P}.y), ${P}.z)`:P,$=v("x",l.dataType,l.dims,b),_=T("result",l.dataType,l.dims,b),C=$.type.value,A=tt(l.dataType)==="f32"?`var threadMax = ${C}(-3.4028234663852886e+38f);`:`var threadMax = ${C}(-65504.0h);`,O=P=>`
      var<workgroup> rowMaxShared : ${C};
      var<workgroup> rowSumShared : ${C};
      var<workgroup> threadShared : array<${C}, ${E}>;

      fn getValue(row: i32, col: i32, row_stride: i32) -> ${C} {
        let index = row * row_stride + col;
        return x[index];
      }

      fn setValue(row: i32, col: i32, row_stride: i32, value: ${C}) {
        let index = row * row_stride + col;
        result[index] = value;
      }
      ${P.registerUniform("packedCols","i32").declareVariables($,_)}
      ${P.mainStart(E)}
        let gindex = i32(global_idx);
        let lindex = i32(local_idx);
        const wg = ${E};
        let row = gindex / wg;
        let cols = uniforms.packedCols;
        let row_stride : i32 = uniforms.packedCols;

        // find the rows max
        ${A}
        for (var col = lindex; col < cols; col += wg) {
          let value = getValue(row, col, row_stride);
          threadMax = max(threadMax, value);
        }
        if (lindex < cols) {
          threadShared[lindex] = threadMax;
        }
        workgroupBarrier();

        var reduceSize = min(cols, wg);
        for (var currSize = reduceSize >> 1;  currSize > 0; currSize = reduceSize >> 1) {
          reduceSize = currSize + (reduceSize & 1);
          if (lindex < currSize) {
            threadShared[lindex] = max(threadShared[lindex], threadShared[lindex + reduceSize]);
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowMaxShared = ${C}(${I("threadShared[0]",b)});
        }
        workgroupBarrier();

        // find the rows sum
        var threadSum = ${C}(0.0);
        for (var col = lindex; col < cols; col += wg) {
          let subExp = exp(getValue(row, col, row_stride) - rowMaxShared);
          threadSum += subExp;
        }
        threadShared[lindex] = threadSum;
        workgroupBarrier();

        for (var currSize = wg >> 1;  currSize > 0; currSize = currSize >> 1) {
          if (lindex < currSize) {
            threadShared[lindex] = threadShared[lindex] + threadShared[lindex + currSize];
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowSumShared = ${C}(${f("threadShared[0]",b)});
        }
        workgroupBarrier();

        // calculate final value for each element in the row
        for (var col = lindex; col < cols; col += wg) {
          var value = exp(getValue(row, col, row_stride) - rowMaxShared) / rowSumShared;
          // max operation protects against NaN since all values should be >=0
          value = max(value, ${C}(0.0));
          setValue(row, col, row_stride, value);
        }
      }`,z=e.compute({name:"Softmax",shaderCache:{hint:`${b};${E}`,inputDependencies:["type"]},getRunData:()=>({outputs:[{dims:c,dataType:l.dataType}],dispatchGroup:{x:g},programUniforms:[{type:6,data:y}]}),getShaderSource:O},{inputs:[l],outputs:[u?-1:0]})[0];u&&e.compute(ze(z,p),{inputs:[z]})},th=(e,t)=>{Jc(e.inputs),eh(e,t)},rh=e=>De({axis:e.axis})}),po,ih,nh,sh,ah,Xm=S(()=>{"use strict";ce(),ye(),N(),po=e=>Array.from(e.getBigInt64Array(),Number),ih=e=>{if(!e||e.length!==2)throw new Error("Tile requires 2 inputs.");if(e[0].dataType!==1&&e[0].dataType!==10&&e[0].dataType!==6&&e[0].dataType!==12)throw new Error("Tile only support float, float16, int32, and uint32 data types");if(e[1].dataType!==7)throw new Error("Tile `repeats` input should be of int64 data type");if(e[1].dims.length!==1)throw new Error("Tile `repeats` input should be 1-D");if(po(e[1]).length!==e[0].dims.length)throw new Error("Tile `repeats` input should have same number of elements as rank of input data tensor")},nh=(e,t)=>{let r=[];for(let i=0;i<e.length;++i)r.push(e[i]*t[i]);return r},sh=(e,t)=>{let r=e[0].dims,i=t??po(e[1]),n=nh(r,i),s=F.size(n),a=e[0].dataType,u=v("input",a,r.length),l=T("output",a,n.length),p=c=>`
      const inputShape = ${u.indices(...r)};
      ${c.registerUniform("output_size","u32").declareVariables(u,l)}
      ${c.mainStart()}
      ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let output_indices = ${l.offsetToIndices("global_idx")};
      var input_indices: ${u.type.indices};
      for (var i = 0; i < ${r.length}; i++) {
        let input_dim_i = ${u.indicesGet("uniforms.input_shape","i")};
        let input_dim_value = ${l.indicesGet("output_indices","i")}  % input_dim_i;

        ${u.indicesSet("input_indices","i","input_dim_value")}
      }
      ${l.setByOffset("global_idx",u.getByIndices("input_indices"))}
    }`;return{name:"Tile",shaderCache:{hint:`${i}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:[{type:12,data:s},...pe(e[0].dims,n)]}),getShaderSource:p}},ah=e=>{ih(e.inputs),e.compute(sh(e.inputs),{inputs:[0]})}}),oh,uh,lh,Ym=S(()=>{"use strict";ce(),ye(),N(),oh=(e,t,r,i,n)=>{let s=T("output_data",n,r.length,4),a=v("a_data",t[1].dataType,t[1].dims.length,4),u=v("b_data",t[2].dataType,t[2].dims.length,4),l=v("c_data",t[0].dataType,t[0].dims.length,4),p,c=(m,g,b)=>`select(${g}, ${m}, ${b})`;if(!i)p=s.setByOffset("global_idx",c(a.getByOffset("global_idx"),u.getByOffset("global_idx"),l.getByOffset("global_idx")));else{let m=(g,b,y="")=>{let E=`a_data[index_a${b}][component_a${b}]`,I=`b_data[index_b${b}][component_b${b}]`,$=`bool(c_data[index_c${b}] & (0xffu << (component_c${b} * 8)))`;return`
            let output_indices${b} = ${s.offsetToIndices(`global_idx * 4u + ${b}u`)};
            let offset_a${b} = ${a.broadcastedIndicesToOffset(`output_indices${b}`,s)};
            let offset_b${b} = ${u.broadcastedIndicesToOffset(`output_indices${b}`,s)};
            let offset_c${b} = ${l.broadcastedIndicesToOffset(`output_indices${b}`,s)};
            let index_a${b} = offset_a${b} / 4u;
            let index_b${b} = offset_b${b} / 4u;
            let index_c${b} = offset_c${b} / 4u;
            let component_a${b} = offset_a${b} % 4u;
            let component_b${b} = offset_b${b} % 4u;
            let component_c${b} = offset_c${b} % 4u;
            ${g}[${b}] = ${y}(${c(E,I,$)});
          `};n===9?p=`
            var data = vec4<u32>(0);
            ${m("data",0,"u32")}
            ${m("data",1,"u32")}
            ${m("data",2,"u32")}
            ${m("data",3,"u32")}
            output_data[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:p=`
            ${m("output_data[global_idx]",0)}
            ${m("output_data[global_idx]",1)}
            ${m("output_data[global_idx]",2)}
            ${m("output_data[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(l,a,u,s)}
        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${p}
      }`},uh=e=>{let t=e[1].dims,r=e[2].dims,i=e[0].dims,n=e[1].dataType,s=!(F.areEqual(t,r)&&F.areEqual(r,i)),a=t,u=F.size(t);if(s){let p=jt.calcShape(jt.calcShape(t,r,!1),i,!1);if(!p)throw new Error("Can't perform where op on the given tensors");a=p,u=F.size(a)}let l=Math.ceil(u/4);return{name:"Where",shaderCache:{inputDependencies:["rank","rank","rank"]},getShaderSource:p=>oh(p,e,a,s,n),getRunData:()=>({outputs:[{dims:a,dataType:n}],dispatchGroup:{x:Math.ceil(u/64/4)},programUniforms:[{type:12,data:l},...pe(i,t,r,a)]})}},lh=e=>{e.compute(uh(e.inputs))}}),dh,Jm=S(()=>{"use strict";cm(),va(),hm(),fm(),mm(),gm(),ym(),$m(),Sm(),Em(),Tm(),km(),Im(),Cm(),Am(),Om(),Rm(),zm(),Mm(),Pm(),Dm(),Bm(),Um(),Fm(),Lm(),Nm(),$p(),qm(),Vm(),Wm(),Gm(),Hm(),wa(),jm(),Rp(),Km(),Qm(),Zm(),Cp(),Xm(),Se(),Ea(),Ym(),dh=new Map([["Abs",[Bu]],["Acos",[Uu]],["Acosh",[Fu]],["Add",[kl]],["ArgMax",[$u,_a]],["ArgMin",[vu,_a]],["Asin",[Lu]],["Asinh",[Nu]],["Atan",[qu]],["Atanh",[Vu]],["Attention",[Iu]],["AveragePool",[uc,oc]],["BatchNormalization",[Ru]],["BiasAdd",[Pu]],["BiasSplitGelu",[Sl]],["Cast",[Gu,Wu]],["Ceil",[Ku]],["Clip",[ju]],["Concat",[Fl,Ll]],["Conv",[Ua,Da]],["ConvTranspose",[hd,dd]],["Cos",[Qu]],["Cosh",[Zu]],["CumSum",[md,gd]],["DepthToSpace",[_d,vd]],["DequantizeLinear",[yc,wc]],["DFT",[Id,Cd]],["Div",[Il]],["Einsum",[Pd,Dd]],["Elu",[Xu,Ln]],["Equal",[Cl]],["Erf",[Yu]],["Exp",[Ju]],["Expand",[Ld]],["FastGelu",[qd]],["Floor",[el]],["FusedConv",[Ua,Da]],["Gather",[Hd,Gd]],["GatherElements",[ip,rp]],["GatherBlockQuantized",[Yd,Jd]],["GatherND",[Kd,Qd]],["Gelu",[tl]],["Gemm",[op,ap]],["GlobalAveragePool",[dc,lc]],["GlobalMaxPool",[fc,hc]],["Greater",[zl]],["GreaterOrEqual",[Pl]],["GridSample",[gp,yp]],["GroupQueryAttention",[Dp]],["HardSigmoid",[ll,ul]],["HardSwish",[dl]],["InstanceNormalization",[Fp]],["LayerNormalization",[qp]],["LeakyRelu",[rl,Ln]],["Less",[Ml]],["LessOrEqual",[Dl]],["Log",[wl]],["MatMul",[Wp]],["MatMulNBits",[Kp,Qp]],["MaxPool",[pc,cc]],["Mul",[Al]],["MultiHeadAttention",[vp,bp]],["Neg",[nl]],["Not",[il]],["Pad",[nc]],["Pow",[Ol]],["QuickGelu",[vl,Ln]],["Range",[vc]],["Reciprocal",[sl]],["ReduceMin",[gu]],["ReduceMean",[pu]],["ReduceMax",[mu]],["ReduceSum",[wu]],["ReduceProd",[yu]],["ReduceL1",[cu]],["ReduceL2",[hu]],["ReduceLogSum",[_u]],["ReduceLogSumExp",[fu]],["ReduceSumSquare",[bu]],["Relu",[al]],["Resize",[qc,Vc]],["RotaryEmbedding",[Op]],["ScatterND",[Ec,Sc]],["Sigmoid",[ol]],["Sin",[pl]],["Sinh",[cl]],["Slice",[Xc,Yc]],["SkipLayerNormalization",[Hc]],["Split",[kp,Ip]],["Sqrt",[hl]],["Softmax",[th,rh]],["Sub",[Rl]],["Tan",[fl]],["Tanh",[ml]],["ThresholdedRelu",[yl,Ln]],["Tile",[ah]],["Transpose",[we,be]],["Where",[lh]]])}),ph,eg=S(()=>{"use strict";st(),Nt(),N(),ph=class{constructor(e){this.backend=e,this.repo=new Map,this.attributesBound=!1}getArtifact(e){return this.repo.get(e)}setArtifact(e,t){this.repo.set(e,t)}run(e,t,r,i,n){Ze(e.programInfo.name);let s=this.backend.device,a=this.backend.getComputePassEncoder();this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2);let u=[];for(let p of t)u.push({binding:u.length,resource:{buffer:p.buffer}});for(let p of r)u.push({binding:u.length,resource:{buffer:p.buffer}});n&&u.push({binding:u.length,resource:n});let l=s.createBindGroup({layout:e.computePipeline.getBindGroupLayout(0),entries:u,label:e.programInfo.name});if(this.backend.sessionStatus==="capturing"){let p={kernelId:this.backend.currentKernelId,computePipeline:e.computePipeline,bindGroup:l,dispatchGroup:i};this.backend.capturedCommandList.get(this.backend.currentSessionId).push(p)}a.setPipeline(e.computePipeline),a.setBindGroup(0,l),a.dispatchWorkgroups(...i),this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2+1),this.backend.pendingDispatchNumber++,(this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber||this.backend.queryType==="at-passes")&&this.backend.endComputePass(),this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber&&this.backend.flush(),Ke(e.programInfo.name)}dispose(){}build(e,t){Ze(e.name);let r=this.backend.device,i=[];[{feature:"shader-f16",extension:"f16"},{feature:"subgroups",extension:"subgroups"}].forEach(p=>{r.features.has(p.feature)&&i.push(`enable ${p.extension};`)});let n=B(t,this.backend.device.limits),s=e.getShaderSource(n),a=`${i.join(`
`)}
${n.additionalImplementations}
${s}`,u=r.createShaderModule({code:a,label:e.name});Re("verbose",()=>`[WebGPU] ${e.name} shader code: ${a}`);let l=r.createComputePipeline({compute:{module:u,entryPoint:"main"},layout:"auto",label:e.name});return Ke(e.name),{programInfo:e,computePipeline:l,uniformVariablesInfo:n.variablesInfo}}normalizeDispatchGroupSize(e){let t=typeof e=="number"?e:e.x,r=typeof e=="number"?1:e.y||1,i=typeof e=="number"?1:e.z||1,n=this.backend.device.limits.maxComputeWorkgroupsPerDimension;if(t<=n&&r<=n&&i<=n)return[t,r,i];let s=t*r*i,a=Math.ceil(Math.sqrt(s));if(a>n){if(a=Math.ceil(Math.cbrt(s)),a>n)throw new Error("Total dispatch size exceeds WebGPU maximum.");return[a,a,a]}else return[a,a,1]}}}),ch={};D(ch,{WebGpuBackend:()=>gh});var hh,fh,mh,gh,tg=S(()=>{"use strict";st(),ce(),Nt(),Fi(),hs(),Jm(),eg(),hh=(e,t)=>{if(t.length!==e.length)throw new Error(`inputDependencies length ${t.length} is not equal to inputTensors length ${e.length}.`);let r=[];for(let i=0;i<e.length;++i){let n=e[i].dataType;switch(t[i]){case"none":{r.push("");break}case"type":{r.push(`${n}`);break}case"rank":{let s=e[i].dims.length;r.push(`${n};${s}`);break}case"dims":{let s=e[i].dims.join(",");r.push(`${n};${s}`);break}default:throw new Error(`unsupported input dependency: ${t[i]}`)}}return r.join("|")},fh=(e,t,r)=>{let i=e.name;return e.shaderCache?.hint&&(i+="["+e.shaderCache.hint+"]"),i+=":"+r+`:${hh(t,e.shaderCache?.inputDependencies??new Array(t.length).fill("dims"))}`,i},mh=class{constructor(e){e&&(this.architecture=e.architecture,this.vendor=e.vendor)}isArchitecture(e){return this.architecture===e}isVendor(e){return this.vendor===e}},gh=class{constructor(){this.currentSessionId=null,this.currentKernelId=null,this.commandEncoder=null,this.computePassEncoder=null,this.maxDispatchNumber=16,this.pendingDispatchNumber=0,this.pendingKernels=[],this.pendingQueries=new Map,this.sessionStatus="default",this.capturedCommandList=new Map,this.capturedPendingKernels=new Map,this.sessionExternalDataMapping=new Map}get currentKernelCustomData(){if(this.currentKernelId===null)throw new Error("currentKernelCustomData(): currentKernelId is null. (should not happen)");let e=this.kernelCustomData.get(this.currentKernelId);return e||(e={},this.kernelCustomData.set(this.currentKernelId,e)),e}async initialize(e,t){this.env=e;let r=[],i={requiredLimits:{maxComputeWorkgroupStorageSize:t.limits.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:t.limits.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize,maxComputeInvocationsPerWorkgroup:t.limits.maxComputeInvocationsPerWorkgroup,maxComputeWorkgroupSizeX:t.limits.maxComputeWorkgroupSizeX,maxComputeWorkgroupSizeY:t.limits.maxComputeWorkgroupSizeY,maxComputeWorkgroupSizeZ:t.limits.maxComputeWorkgroupSizeZ},requiredFeatures:r},n=u=>t.features.has(u)&&r.push(u)&&!0;n("chromium-experimental-timestamp-query-inside-passes")||n("timestamp-query"),n("shader-f16"),n("subgroups"),this.device=await t.requestDevice(i);let s=t,a=t.info??(typeof s.requestAdapterInfo=="function"?await s.requestAdapterInfo():void 0);this.adapterInfo=new mh(a),this.gpuDataManager=zn(this),this.programManager=new ph(this),this.kernels=new Map,this.kernelPersistentData=new Map,this.kernelCustomData=new Map,Pi(e.logLevel,!!e.debug),this.device.onuncapturederror=u=>{u.error instanceof GPUValidationError&&console.error(`An uncaught WebGPU validation error was raised: ${u.error.message}`)},Object.defineProperty(this.env.webgpu,"device",{value:this.device,writable:!1,enumerable:!0,configurable:!0}),Object.defineProperty(this.env.webgpu,"adapter",{value:t,writable:!1,enumerable:!0,configurable:!1}),this.setQueryType()}dispose(){typeof this.querySet<"u"&&this.querySet.destroy(),this.gpuDataManager.dispose(),this.device&&this.env?.webgpu&&this.device.lost.then(()=>{delete this.env.webgpu.device})}getCommandEncoder(){return this.commandEncoder||(this.commandEncoder=this.device.createCommandEncoder()),this.commandEncoder}getComputePassEncoder(){if(!this.computePassEncoder){let e=this.getCommandEncoder(),t={};this.queryType==="at-passes"&&(t.timestampWrites={querySet:this.querySet,beginningOfPassWriteIndex:this.pendingDispatchNumber*2,endOfPassWriteIndex:this.pendingDispatchNumber*2+1}),this.computePassEncoder=e.beginComputePass(t)}return this.computePassEncoder}endComputePass(){this.computePassEncoder&&(this.computePassEncoder.end(),this.computePassEncoder=null)}flush(){if(!this.commandEncoder)return;Ze(),this.endComputePass();let e;this.queryType!=="none"&&(this.commandEncoder.resolveQuerySet(this.querySet,0,this.pendingDispatchNumber*2,this.queryResolveBuffer,0),e=this.device.createBuffer({size:this.pendingDispatchNumber*2*8,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pendingQueries.set(e,this.pendingKernels),this.pendingKernels=[],this.commandEncoder.copyBufferToBuffer(this.queryResolveBuffer,0,e,0,this.pendingDispatchNumber*2*8)),this.device.queue.submit([this.commandEncoder.finish()]),this.gpuDataManager.refreshPendingBuffers(),this.commandEncoder=null,this.pendingDispatchNumber=0,this.queryType!=="none"&&e.mapAsync(GPUMapMode.READ).then(()=>{let t=new BigUint64Array(e.getMappedRange()),r=this.pendingQueries.get(e);for(let i=0;i<t.length/2;i++){let n=r[i],s=n.kernelId,a=this.kernels.get(s),u=a.kernelType,l=a.kernelName,p=n.programName,c=n.inputTensorViews,m=n.outputTensorViews,g=t[i*2],b=t[i*2+1];typeof this.queryTimeBase>"u"&&(this.queryTimeBase=g);let y=Number(g-this.queryTimeBase),E=Number(b-this.queryTimeBase);if(!Number.isSafeInteger(y)||!Number.isSafeInteger(E))throw new RangeError("incorrect timestamp range");if(this.env.webgpu.profiling?.ondata)this.env.webgpu.profiling.ondata({version:1,inputsMetadata:c.map(I=>({dims:I.dims,dataType:Pt(I.dataType)})),outputsMetadata:m.map(I=>({dims:I.dims,dataType:Pt(I.dataType)})),kernelId:s,kernelType:u,kernelName:l,programName:p,startTime:y,endTime:E});else{let I="";c.forEach((_,C)=>{I+=`input[${C}]: [${_.dims}] | ${Pt(_.dataType)}, `});let $="";m.forEach((_,C)=>{$+=`output[${C}]: [${_.dims}] | ${Pt(_.dataType)}, `}),console.log(`[profiling] kernel "${s}|${u}|${l}|${p}" ${I}${$}start time: ${y} ns, execution time: ${E-y} ns`)}Ht("GPU",`${p}::${g}::${b}`)}e.unmap(),this.pendingQueries.delete(e)}),Ke()}run(e,t,r,i,n,s){Ze(e.name);let a=[];for(let _=0;_<t.length;++_){let C=t[_].data;if(C===0)continue;let A=this.gpuDataManager.get(C);if(!A)throw new Error(`no GPU data for input: ${C}`);a.push(A)}let{outputs:u,dispatchGroup:l,programUniforms:p}=e.getRunData(t),c=r.length===0?u.map((_,C)=>C):r;if(c.length!==u.length)throw new Error(`Output size ${c.length} must be equal to ${u.length}.`);let m=[],g=[];for(let _=0;_<u.length;++_){if(!Number.isInteger(c[_])||c[_]<-3||c[_]>=s)throw new Error(`Invalid output index: ${c[_]}`);if(c[_]===-3)continue;let C=c[_]===-1,A=c[_]===-2,O=C||A?n(u[_].dataType,u[_].dims):i(c[_],u[_].dataType,u[_].dims);if(m.push(O),O.data===0)continue;let z=this.gpuDataManager.get(O.data);if(!z)throw new Error(`no GPU data for output: ${O.data}`);if(C&&this.temporaryData.push(z),A){let P=this.kernelPersistentData.get(this.currentKernelId);P||(P=[],this.kernelPersistentData.set(this.currentKernelId,P)),P.push(z)}g.push(z)}if(a.length!==t.length||g.length!==m.length){if(g.length===0)return Ke(e.name),m;throw new Error(`Program ${e.name} has zero-sized tensor(s) in inputs or outputs. This is not supported now.`)}let b;if(p){let _=0,C=[];p.forEach(P=>{let V=typeof P.data=="number"?[P.data]:P.data;if(V.length===0)return;let Q=P.type===10?2:4,re,ke;P.type===10?(ke=V.length>4?16:V.length>2?8:V.length*Q,re=V.length>4?16:Q*V.length):(ke=V.length<=2?V.length*Q:16,re=16),_=Math.ceil(_/ke)*ke,C.push(_);let fe=P.type===10?8:4;_+=V.length>4?Math.ceil(V.length/fe)*re:V.length*Q});let A=16;_=Math.ceil(_/A)*A;let O=new ArrayBuffer(_);p.forEach((P,V)=>{let Q=C[V],re=typeof P.data=="number"?[P.data]:P.data;if(P.type===6)new Int32Array(O,Q,re.length).set(re);else if(P.type===12)new Uint32Array(O,Q,re.length).set(re);else if(P.type===10)new Uint16Array(O,Q,re.length).set(re);else if(P.type===1)new Float32Array(O,Q,re.length).set(re);else throw new Error(`Unsupported uniform type: ${Pt(P.type)}`)});let z=this.gpuDataManager.create(_,GPUBufferUsage.COPY_DST|GPUBufferUsage.UNIFORM);this.device.queue.writeBuffer(z.buffer,0,O,0,_),this.gpuDataManager.release(z.id),b={offset:0,size:_,buffer:z.buffer}}let y=this.programManager.normalizeDispatchGroupSize(l),E=y[1]===1&&y[2]===1,I=fh(e,t,E),$=this.programManager.getArtifact(I);if($||($=this.programManager.build(e,y),this.programManager.setArtifact(I,$),Re("info",()=>`[artifact] key: ${I}, programName: ${e.name}`)),p&&$.uniformVariablesInfo){if(p.length!==$.uniformVariablesInfo.length)throw new Error(`Uniform variables count mismatch: expect ${$.uniformVariablesInfo.length}, got ${p.length} in program "${$.programInfo.name}".`);for(let _=0;_<p.length;_++){let C=p[_],A=C.type,O=typeof C.data=="number"?1:C.data.length,[z,P]=$.uniformVariablesInfo[_];if(A!==z||O!==P)throw new Error(`Uniform variable ${_} mismatch: expect type ${z} with size ${P}, got type ${A} with size ${O} in program "${$.programInfo.name}".`)}}if(Re("info",()=>`[ProgramManager] run "${e.name}" (key=${I}) with ${y[0]}x${y[1]}x${y[2]}`),this.queryType!=="none"||this.sessionStatus==="capturing"){let _={kernelId:this.currentKernelId,programName:$.programInfo.name,inputTensorViews:t,outputTensorViews:m};this.pendingKernels.push(_),this.sessionStatus==="capturing"&&this.capturedPendingKernels.get(this.currentSessionId).push(_)}return this.programManager.run($,a,g,y,b),Ke(e.name),m}upload(e,t){this.gpuDataManager.upload(e,t)}memcpy(e,t){this.gpuDataManager.memcpy(e,t)}async download(e,t){await this.gpuDataManager.download(e,t)}alloc(e){return this.gpuDataManager.create(e).id}free(e){return this.gpuDataManager.release(e)}createKernel(e,t,r,i){let n=dh.get(e);if(!n)throw new Error(`kernel not implemented: ${e}`);let s={kernelType:e,kernelName:i,kernelEntry:n[0],attributes:[n[1],r]};this.kernels.set(t,s)}releaseKernel(e){let t=this.kernelPersistentData.get(e);if(t){for(let r of t)this.gpuDataManager.release(r.id);this.kernelPersistentData.delete(e)}this.kernelCustomData.delete(e),this.kernels.delete(e)}computeKernel(e,t,r){let i=this.kernels.get(e);if(!i)throw new Error(`kernel not created: ${e}`);let n=i.kernelType,s=i.kernelName,a=i.kernelEntry,u=i.attributes;if(this.currentKernelId!==null)throw new Error(`kernel "[${n}] ${s}" is not allowed to be called recursively`);this.currentKernelId=e,u[0]&&(u[1]=u[0](u[1]),u[0]=void 0),Re("info",()=>`[WebGPU] Start to run kernel "[${n}] ${s}"...`);let l=this.env.debug;this.temporaryData=[];try{return l&&this.device.pushErrorScope("validation"),a(t,u[1]),0}catch(p){return r.push(Promise.resolve(`[WebGPU] Kernel "[${n}] ${s}" failed. ${p}`)),1}finally{l&&r.push(this.device.popErrorScope().then(p=>p?`GPU validation error for kernel "[${n}] ${s}": ${p.message}`:null));for(let p of this.temporaryData)this.gpuDataManager.release(p.id);this.temporaryData=[],this.currentKernelId=null}}registerBuffer(e,t,r,i){let n=this.sessionExternalDataMapping.get(e);n||(n=new Map,this.sessionExternalDataMapping.set(e,n));let s=n.get(t),a=this.gpuDataManager.registerExternalBuffer(r,i,s);return n.set(t,[a,r]),a}unregisterBuffers(e){let t=this.sessionExternalDataMapping.get(e);t&&(t.forEach(r=>this.gpuDataManager.unregisterExternalBuffer(r[0])),this.sessionExternalDataMapping.delete(e))}getBuffer(e){let t=this.gpuDataManager.get(e);if(!t)throw new Error(`no GPU data for buffer: ${e}`);return t.buffer}createDownloader(e,t,r){return async()=>{let i=await Wi(this,e,t);return fi(i.buffer,r)}}writeTimestamp(e){this.queryType==="inside-passes"&&this.computePassEncoder.writeTimestamp(this.querySet,e)}setQueryType(){this.queryType="none",(this.env.webgpu.profiling?.mode==="default"||(typeof this.env.trace>"u"?this.env.wasm.trace:this.env.trace))&&(this.device.features.has("chromium-experimental-timestamp-query-inside-passes")?this.queryType="inside-passes":this.device.features.has("timestamp-query")&&(this.queryType="at-passes"),this.queryType!=="none"&&typeof this.querySet>"u"&&(this.querySet=this.device.createQuerySet({type:"timestamp",count:this.maxDispatchNumber*2}),this.queryResolveBuffer=this.device.createBuffer({size:this.maxDispatchNumber*2*8,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.QUERY_RESOLVE})))}captureBegin(){Re("info","captureBegin"),this.capturedCommandList.get(this.currentSessionId)||this.capturedCommandList.set(this.currentSessionId,[]),this.capturedPendingKernels.get(this.currentSessionId)||this.capturedPendingKernels.set(this.currentSessionId,[]),this.flush(),this.sessionStatus="capturing"}captureEnd(){Re("info","captureEnd"),this.flush(),this.sessionStatus="default"}replay(){Re("info","replay"),this.sessionStatus="replaying";let e=this.capturedCommandList.get(this.currentSessionId),t=this.capturedPendingKernels.get(this.currentSessionId),r=e.length;this.pendingKernels=[];for(let i=0;i<r;i++){let n=this.getComputePassEncoder(),s=e[i];this.writeTimestamp(this.pendingDispatchNumber*2),n.setPipeline(s.computePipeline),n.setBindGroup(0,s.bindGroup),n.dispatchWorkgroups(...s.dispatchGroup),this.writeTimestamp(this.pendingDispatchNumber*2+1),this.pendingDispatchNumber++,this.queryType!=="none"&&this.pendingKernels.push(t[i]),(this.pendingDispatchNumber>=this.maxDispatchNumber||this.queryType==="at-passes")&&this.endComputePass(),this.pendingDispatchNumber>=this.maxDispatchNumber&&this.flush()}this.flush(),this.sessionStatus="default"}onCreateSession(){this.gpuDataManager.onCreateSession()}onReleaseSession(e){this.unregisterBuffers(e),this.capturedCommandList.has(e)&&this.capturedCommandList.delete(e),this.capturedPendingKernels.has(e)&&this.capturedPendingKernels.delete(e),this.gpuDataManager.onReleaseSession(e)}onRunStart(e){this.currentSessionId=e,this.setQueryType()}}}),yh={};D(yh,{init:()=>bh});var Is,wh,bh,rg=S(()=>{"use strict";ce(),Nt(),ye(),cs(),Is=class kf{constructor(t,r,i,n){this.module=t,this.dataType=r,this.data=i,this.dims=n}getFloat32Array(){if(this.dataType!==1)throw new Error("Invalid data type");let t=F.size(this.dims);return t===0?new Float32Array:new Float32Array(this.module.HEAP8.buffer,this.data,t)}getBigInt64Array(){if(this.dataType!==7)throw new Error("Invalid data type");let t=F.size(this.dims);return t===0?new BigInt64Array:new BigInt64Array(this.module.HEAP8.buffer,this.data,t)}getInt32Array(){if(this.dataType!==6)throw new Error("Invalid data type");let t=F.size(this.dims);return t===0?new Int32Array:new Int32Array(this.module.HEAP8.buffer,this.data,t)}getUint16Array(){if(this.dataType!==10&&this.dataType!==4)throw new Error("Invalid data type");let t=F.size(this.dims);return t===0?new Uint16Array:new Uint16Array(this.module.HEAP8.buffer,this.data,t)}reshape(t){if(F.size(t)!==F.size(this.dims))throw new Error("Invalid new shape");return new kf(this.module,this.dataType,this.data,t)}},wh=class{constructor(e,t,r){this.module=e,this.backend=t,this.customDataOffset=0,this.customDataSize=0,this.adapterInfo=t.adapterInfo,this.deviceLimits=t.device.limits;let i=e.PTR_SIZE,n=r/e.PTR_SIZE,s=i===4?"i32":"i64";this.opKernelContext=Number(e.getValue(i*n++,s));let a=Number(e.getValue(i*n++,s));this.outputCount=Number(e.getValue(i*n++,s)),this.customDataOffset=Number(e.getValue(i*n++,"*")),this.customDataSize=Number(e.getValue(i*n++,s));let u=[];for(let l=0;l<a;l++){let p=Number(e.getValue(i*n++,s)),c=Number(e.getValue(i*n++,"*")),m=Number(e.getValue(i*n++,s)),g=[];for(let b=0;b<m;b++)g.push(Number(e.getValue(i*n++,s)));u.push(new Is(e,p,c,g))}this.inputs=u}get kernelCustomData(){return this.backend.currentKernelCustomData}get customDataBuffer(){return this.module.HEAPU8.subarray(this.customDataOffset,this.customDataOffset+this.customDataSize)}compute(e,t){let r=t?.inputs?.map(a=>typeof a=="number"?this.inputs[a]:a)??this.inputs,i=t?.outputs??[],n=(a,u,l)=>new Is(this.module,u,this.output(a,l),l),s=(a,u)=>{let l=Dt(a,u);if(!l)throw new Error(`Unsupported data type: ${a}`);let p=l>0?this.backend.gpuDataManager.create(l).id:0;return new Is(this.module,a,p,u)};return this.backend.run(e,r,i,n,s,this.outputCount)}output(e,t){let r=this.module.stackSave();try{let i=this.module.PTR_SIZE,n=i===4?"i32":"i64",s=this.module.stackAlloc((1+t.length)*i);this.module.setValue(s,t.length,n);for(let a=0;a<t.length;a++)this.module.setValue(s+i*(a+1),t[a],n);return this.module._JsepOutput(this.opKernelContext,e,s)}catch(i){throw new Error(`Failed to generate kernel's output[${e}] with dims [${t}]. If you are running with pre-allocated output, please make sure the output type/dims are correct. Error: ${i}`)}finally{this.module.stackRestore(r)}}},bh=async(e,t,r,i)=>{let n=t.jsepInit;if(!n)throw new Error("Failed to initialize JSEP. The WebAssembly module is not built with JSEP support.");if(e==="webgpu"){let s=(tg(),L(ch)).WebGpuBackend,a=new s;await a.initialize(r,i),n("webgpu",[a,u=>a.alloc(Number(u)),u=>a.free(u),(u,l,p,c=!1)=>{if(c)Re("verbose",()=>`[WebGPU] jsepCopyGpuToGpu: src=${Number(u)}, dst=${Number(l)}, size=${Number(p)}`),a.memcpy(Number(u),Number(l));else{Re("verbose",()=>`[WebGPU] jsepCopyCpuToGpu: dataOffset=${Number(u)}, gpuDataId=${Number(l)}, size=${Number(p)}`);let m=t.HEAPU8.subarray(Number(u>>>0),Number(u>>>0)+Number(p));a.upload(Number(l),m)}},async(u,l,p)=>{Re("verbose",()=>`[WebGPU] jsepCopyGpuToCpu: gpuDataId=${u}, dataOffset=${l}, size=${p}`),await a.download(Number(u),()=>t.HEAPU8.subarray(Number(l)>>>0,Number(l+p)>>>0))},(u,l,p)=>a.createKernel(u,Number(l),p,t.UTF8ToString(t._JsepGetNodeName(Number(l)))),u=>a.releaseKernel(u),(u,l,p,c)=>{Re("verbose",()=>`[WebGPU] jsepRun: sessionHandle=${p}, kernel=${u}, contextDataOffset=${l}`);let m=new wh(t,a,Number(l));return a.computeKernel(Number(u),m,c)},()=>a.captureBegin(),()=>a.captureEnd(),()=>a.replay()])}else{let s=new On(r);n("webnn",[s,()=>s.reserveTensorId(),a=>s.releaseTensorId(a),async(a,u,l,p,c)=>s.ensureTensor(a,u,l,p,c),(a,u)=>{s.uploadTensor(a,u)},async(a,u)=>s.downloadTensor(a,u),(a,u)=>s.registerMLContext(a,u),!!r.trace])}}}),_h,co,ho,Fr,vh,fo,Cs,mo,go,Kn,$h,Ti,xh,Sh,yo,wo,bo,_o,Eh=S(()=>{"use strict";st(),ga(),ya(),ce(),zt(),ui(),hi(),_h=(e,t)=>{ue()._OrtInit(e,t)!==0&&se("Can't initialize onnxruntime.")},co=async e=>{_h(e.wasm.numThreads,di(e.logLevel))},ho=async(e,t)=>{ue().asyncInit?.();let r=e.webgpu.adapter;if(t==="webgpu"){if(typeof navigator>"u"||!navigator.gpu)throw new Error("WebGPU is not supported in current environment");if(r){if(typeof r.limits!="object"||typeof r.features!="object"||typeof r.requestDevice!="function")throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.")}else{let i=e.webgpu.powerPreference;if(i!==void 0&&i!=="low-power"&&i!=="high-performance")throw new Error(`Invalid powerPreference setting: "${i}"`);let n=e.webgpu.forceFallbackAdapter;if(n!==void 0&&typeof n!="boolean")throw new Error(`Invalid forceFallbackAdapter setting: "${n}"`);if(r=await navigator.gpu.requestAdapter({powerPreference:i,forceFallbackAdapter:n}),!r)throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.')}}if(t==="webnn"&&(typeof navigator>"u"||!navigator.ml))throw new Error("WebNN is not supported in current environment");{let i=(rg(),L(yh)).init;t==="webgpu"&&await i("webgpu",ue(),e,r),t==="webnn"&&await i("webnn",ue(),e)}},Fr=new Map,vh=e=>{let t=ue(),r=t.stackSave();try{let i=t.PTR_SIZE,n=t.stackAlloc(2*i);t._OrtGetInputOutputCount(e,n,n+i)!==0&&se("Can't get session input/output count.");let s=i===4?"i32":"i64";return[Number(t.getValue(n,s)),Number(t.getValue(n+i,s))]}finally{t.stackRestore(r)}},fo=(e,t)=>{let r=ue(),i=r.stackSave(),n=0;try{let s=r.PTR_SIZE,a=r.stackAlloc(2*s);r._OrtGetInputOutputMetadata(e,t,a,a+s)!==0&&se("Can't get session input/output metadata.");let u=Number(r.getValue(a,"*"));n=Number(r.getValue(a+s,"*"));let l=r.HEAP32[n/4];if(l===0)return[u,0];let p=r.HEAPU32[n/4+1],c=[];for(let m=0;m<p;m++){let g=Number(r.getValue(n+8+m*s,"*"));c.push(g!==0?r.UTF8ToString(g):Number(r.getValue(n+8+(m+p)*s,"*")))}return[u,l,c]}finally{r.stackRestore(i),n!==0&&r._OrtFree(n)}},Cs=e=>{let t=ue(),r=t._malloc(e.byteLength);if(r===0)throw new Error(`Can't create a session. failed to allocate a buffer of size ${e.byteLength}.`);return t.HEAPU8.set(e,r),[r,e.byteLength]},mo=async(e,t)=>{let r,i,n=ue();Array.isArray(e)?[r,i]=e:e.buffer===n.HEAPU8.buffer?[r,i]=[e.byteOffset,e.byteLength]:[r,i]=Cs(e);let s=0,a=0,u=0,l=[],p=[],c=[];try{if([a,l]=await Tn(t),t?.externalData&&n.mountExternalData){let A=[];for(let O of t.externalData){let z=typeof O=="string"?O:O.path,P=typeof O=="string"?O:O.data;A.push(_r(P).then(V=>{n.mountExternalData(z,V)}))}await Promise.all(A)}for(let A of t?.executionProviders??[])if((typeof A=="string"?A:A.name)==="webnn"){if(n.shouldTransferToMLTensor=!1,typeof A!="string"){let O=A,z=O?.context,P=O?.gpuDevice,V=O?.deviceType,Q=O?.powerPreference;z?n.currentContext=z:P?n.currentContext=await n.webnnCreateMLContext(P):n.currentContext=await n.webnnCreateMLContext({deviceType:V,powerPreference:Q})}else n.currentContext=await n.webnnCreateMLContext();break}s=await n._OrtCreateSession(r,i,a),n.webgpuOnCreateSession?.(s),s===0&&se("Can't create a session."),n.jsepOnCreateSession?.(),n.currentContext&&(n.webnnRegisterMLContext(s,n.currentContext),n.currentContext=void 0,n.shouldTransferToMLTensor=!0);let[m,g]=vh(s),b=!!t?.enableGraphCapture,y=[],E=[],I=[],$=[],_=[];for(let A=0;A<m;A++){let[O,z,P]=fo(s,A);O===0&&se("Can't get an input name."),p.push(O);let V=n.UTF8ToString(O);y.push(V),I.push(z===0?{name:V,isTensor:!1}:{name:V,isTensor:!0,type:Pt(z),shape:P})}for(let A=0;A<g;A++){let[O,z,P]=fo(s,A+m);O===0&&se("Can't get an output name."),c.push(O);let V=n.UTF8ToString(O);E.push(V),$.push(z===0?{name:V,isTensor:!1}:{name:V,isTensor:!0,type:Pt(z),shape:P});{if(b&&t?.preferredOutputLocation===void 0){_.push("gpu-buffer");continue}let Q=typeof t?.preferredOutputLocation=="string"?t.preferredOutputLocation:t?.preferredOutputLocation?.[V]??"cpu",re=n.webnnIsGraphOutput;if(Q==="cpu"&&re&&re(s,V)){_.push("ml-tensor-cpu-output");continue}if(Q!=="cpu"&&Q!=="cpu-pinned"&&Q!=="gpu-buffer"&&Q!=="ml-tensor")throw new Error(`Not supported preferred output location: ${Q}.`);if(b&&Q!=="gpu-buffer")throw new Error(`Not supported preferred output location: ${Q}. Only 'gpu-buffer' location is supported when enableGraphCapture is true.`);_.push(Q)}}let C=null;return _.some(A=>A==="gpu-buffer"||A==="ml-tensor"||A==="ml-tensor-cpu-output")&&(u=n._OrtCreateBinding(s),u===0&&se("Can't create IO binding."),C={handle:u,outputPreferredLocations:_,outputPreferredLocationsEncoded:_.map(A=>A==="ml-tensor-cpu-output"?"ml-tensor":A).map(A=>Ri(A))}),Fr.set(s,[s,p,c,C,b,!1]),[s,y,E,I,$]}catch(m){throw p.forEach(g=>n._OrtFree(g)),c.forEach(g=>n._OrtFree(g)),u!==0&&n._OrtReleaseBinding(u)!==0&&se("Can't release IO binding."),s!==0&&n._OrtReleaseSession(s)!==0&&se("Can't release session."),m}finally{n._free(r),a!==0&&n._OrtReleaseSessionOptions(a)!==0&&se("Can't release session options."),l.forEach(m=>n._free(m)),n.unmountExternalData?.()}},go=e=>{let t=ue(),r=Fr.get(e);if(!r)throw new Error(`cannot release session. invalid session id: ${e}`);let[i,n,s,a,u]=r;a&&(u&&t._OrtClearBoundOutputs(a.handle)!==0&&se("Can't clear bound outputs."),t._OrtReleaseBinding(a.handle)!==0&&se("Can't release IO binding.")),t.jsepOnReleaseSession?.(e),t.webnnOnReleaseSession?.(e),t.webgpuOnReleaseSession?.(e),n.forEach(l=>t._OrtFree(l)),s.forEach(l=>t._OrtFree(l)),t._OrtReleaseSession(i)!==0&&se("Can't release session."),Fr.delete(e)},Kn=new Map,$h=1,Ti=new Map,xh=e=>{let t=ue(),r=t._malloc(e.byteLength);if(r===0)throw new Error(`Can't create a LoRA adapter. failed to allocate a buffer of size ${e.byteLength}.`);try{t.HEAPU8.set(e,r);let i=t._OrtCreateLoraAdapter(r,e.byteLength);i===0&&se("Can't create a LoRA adapter.");let n=$h++;return Kn.set(n,i),n}finally{t._free(r)}},Sh=e=>{let t=ue(),r=Kn.get(e);if(r===void 0)throw new Error(`cannot release LoRA adapter. invalid adapter id: ${e}`);if(Ti.has(e))throw new Error(`cannot release LoRA adapter. the adapter is used by a run in progress. adapter id: ${e}`);t._OrtReleaseLoraAdapter(r)!==0&&se("Can't release LoRA adapter."),Kn.delete(e)},yo=async(e,t,r,i,n,s,a=!1)=>{if(!e){t.push(0);return}let u=ue(),l=u.PTR_SIZE,p=e[0],c=e[1],m=e[3],g=m,b,y;if(p==="string"&&(m==="gpu-buffer"||m==="ml-tensor"))throw new Error("String tensor is not supported on GPU.");if(a&&m!=="gpu-buffer")throw new Error(`External buffer must be provided for input/output index ${s} when enableGraphCapture is true.`);if(m==="gpu-buffer"){let $=e[2].gpuBuffer;y=Dt(Mt(p),c);{let _=u.jsepRegisterBuffer;if(!_)throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');b=_(i,s,$,y)}}else if(m==="ml-tensor"){let $=e[2].mlTensor;y=Dt(Mt(p),c);let _=u.webnnRegisterMLTensor;if(!_)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');b=_(i,$,Mt(p),c)}else{let $=e[2];if(Array.isArray($)){y=l*$.length,b=u._malloc(y),r.push(b);for(let _=0;_<$.length;_++){if(typeof $[_]!="string")throw new TypeError(`tensor data at index ${_} is not a string`);u.setValue(b+_*l,et($[_],r),"*")}}else{let _=u.webnnIsGraphInput,C=u.webnnIsGraphOutput;if(p!=="string"&&_&&C){let A=u.UTF8ToString(n);if(_(i,A)||C(i,A)){let O=Mt(p);y=Dt(O,c),g="ml-tensor";let z=u.webnnCreateTemporaryTensor,P=u.webnnUploadTensor;if(!z||!P)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');let V=await z(i,O,c);P(V,new Uint8Array($.buffer,$.byteOffset,$.byteLength)),b=V}else y=$.byteLength,b=u._malloc(y),r.push(b),u.HEAPU8.set(new Uint8Array($.buffer,$.byteOffset,y),b)}else y=$.byteLength,b=u._malloc(y),r.push(b),u.HEAPU8.set(new Uint8Array($.buffer,$.byteOffset,y),b)}}let E=u.stackSave(),I=u.stackAlloc(4*c.length);try{c.forEach((_,C)=>u.setValue(I+C*l,_,l===4?"i32":"i64"));let $=u._OrtCreateTensor(Mt(p),b,y,I,c.length,Ri(g));$===0&&se(`Can't create tensor for input/output. session=${i}, index=${s}.`),t.push($)}finally{u.stackRestore(E)}},wo=async(e,t,r,i,n,s,a=[])=>{let u=ue(),l=u.PTR_SIZE,p=Fr.get(e);if(!p)throw new Error(`cannot run inference. invalid session id: ${e}`);let c=p[0],m=p[1],g=p[2],b=p[3],y=p[4],E=p[5],I=[];if(a.length>0){if(b)throw new Error("LoRA adapters are not supported for a session that uses IO binding, e.g. when an output is preferred to be on GPU, or when the WebNN execution provider produces an output.");for(let ve of a){let xe=Kn.get(ve);if(xe===void 0)throw new Error(`cannot run inference. invalid LoRA adapter id: ${ve}`);I.push(xe)}}let $=t.length,_=i.length,C=0,A=[],O=[],z=[],P=[],V=[],Q=u.stackSave(),re=u.stackAlloc($*l),ke=u.stackAlloc($*l),fe=u.stackAlloc(_*l),_e=u.stackAlloc(_*l);try{for(let ee of a)Ti.set(ee,(Ti.get(ee)??0)+1);[C,A]=vn(s,I),yt("wasm prepareInputOutputTensor");for(let ee=0;ee<$;ee++)await yo(r[ee],O,P,e,m[t[ee]],t[ee],y);for(let ee=0;ee<_;ee++)await yo(n[ee],z,P,e,g[i[ee]],$+i[ee],y);wt("wasm prepareInputOutputTensor");for(let ee=0;ee<$;ee++)u.setValue(re+ee*l,O[ee],"*"),u.setValue(ke+ee*l,m[t[ee]],"*");for(let ee=0;ee<_;ee++)u.setValue(fe+ee*l,z[ee],"*"),u.setValue(_e+ee*l,g[i[ee]],"*");if(b&&!E){let{handle:ee,outputPreferredLocations:Le,outputPreferredLocationsEncoded:Ae}=b;if(m.length!==$)throw new Error(`input count from feeds (${$}) is expected to be always equal to model's input count (${m.length}).`);yt("wasm bindInputsOutputs");for(let Ee=0;Ee<$;Ee++){let J=t[Ee];await u._OrtBindInput(ee,m[J],O[Ee])!==0&&se(`Can't bind input[${Ee}] for session=${e}.`)}for(let Ee=0;Ee<_;Ee++){let J=i[Ee];n[Ee]?.[3]?(V.push(z[Ee]),u._OrtBindOutput(ee,g[J],z[Ee],0)!==0&&se(`Can't bind pre-allocated output[${Ee}] for session=${e}.`)):u._OrtBindOutput(ee,g[J],0,Ae[J])!==0&&se(`Can't bind output[${Ee}] to ${Le[Ee]} for session=${e}.`)}wt("wasm bindInputsOutputs"),Fr.set(e,[c,m,g,b,y,!0])}u.jsepOnRunStart?.(c),u.webnnOnRunStart?.(c);let ve;b?ve=await u._OrtRunWithBinding(c,b.handle,_,fe,C):ve=await u._OrtRun(c,ke,re,$,_e,_,fe,C),ve!==0&&se("failed to call OrtRun().");let xe=[],me=[];yt("wasm ProcessOutputTensor");for(let ee=0;ee<_;ee++){let Le=Number(u.getValue(fe+ee*l,"*"));if(Le===z[ee]||V.includes(z[ee])){xe.push(n[ee]),Le!==z[ee]&&u._OrtReleaseTensor(Le)!==0&&se("Can't release tensor.");continue}let Ae=u.stackSave(),Ee=u.stackAlloc(4*l),J=!1,ae,ie=0;try{u._OrtGetTensorData(Le,Ee,Ee+l,Ee+2*l,Ee+3*l)!==0&&se(`Can't access output tensor data on index ${ee}.`);let le=l===4?"i32":"i64",ft=Number(u.getValue(Ee,le));ie=u.getValue(Ee+l,"*");let Lr=u.getValue(Ee+l*2,"*"),Ut=Number(u.getValue(Ee+l*3,le)),kt=[];for(let St=0;St<Ut;St++)kt.push(Number(u.getValue(Lr+St*l,le)));u._OrtFree(Lr)!==0&&se("Can't free memory for tensor dims.");let xt=kt.reduce((St,ct)=>St*ct,1);ae=Pt(ft);let Xn=b?.outputPreferredLocations[i[ee]];if(ae==="string"){if(Xn==="gpu-buffer"||Xn==="ml-tensor")throw new Error("String tensor is not supported on GPU.");let St=[];for(let ct=0;ct<xt;ct++){let kr=u.getValue(ie+ct*l,"*"),ug=u.getValue(ie+(ct+1)*l,"*"),lg=ct===xt-1?void 0:ug-kr;St.push(u.UTF8ToString(kr,lg))}xe.push([ae,kt,St,"cpu"])}else if(Xn==="gpu-buffer"&&xt>0){let St=u.jsepGetBuffer;if(!St)throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');let ct=St(ie),kr=Dt(ft,xt);if(kr===void 0||!pi(ae))throw new Error(`Unsupported data type: ${ae}`);J=!0,xe.push([ae,kt,{gpuBuffer:ct,download:u.jsepCreateDownloader(ct,kr,ae),dispose:()=>{u._OrtReleaseTensor(Le)!==0&&se("Can't release tensor.")}},"gpu-buffer"])}else if(Xn==="ml-tensor"&&xt>0){let St=u.webnnEnsureTensor,ct=u.webnnIsGraphInputOutputTypeSupported;if(!St||!ct)throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');if(Dt(ft,xt)===void 0||!ci(ae))throw new Error(`Unsupported data type: ${ae}`);if(!ct(e,ae,!1))throw new Error(`preferredLocation "ml-tensor" for ${ae} output is not supported by current WebNN Context.`);let kr=await St(e,ie,ft,kt,!1);J=!0,xe.push([ae,kt,{mlTensor:kr,download:u.webnnCreateMLTensorDownloader(ie,ae),dispose:()=>{u.webnnReleaseTensorId(ie),u._OrtReleaseTensor(Le)}},"ml-tensor"])}else if(Xn==="ml-tensor-cpu-output"&&xt>0){let St=u.webnnCreateMLTensorDownloader(ie,ae)(),ct=xe.length;J=!0,me.push((async()=>{let kr=[ct,await St];return u.webnnReleaseTensorId(ie),u._OrtReleaseTensor(Le),kr})()),xe.push([ae,kt,[],"cpu"])}else{let St=li(ae),ct=new St(xt);new Uint8Array(ct.buffer,ct.byteOffset,ct.byteLength).set(u.HEAPU8.subarray(ie,ie+ct.byteLength)),xe.push([ae,kt,ct,"cpu"])}}finally{u.stackRestore(Ae),ae==="string"&&ie&&u._free(ie),J||u._OrtReleaseTensor(Le)}}b&&!y&&(u._OrtClearBoundOutputs(b.handle)!==0&&se("Can't clear bound outputs."),Fr.set(e,[c,m,g,b,y,!1]));for(let[ee,Le]of await Promise.all(me))xe[ee][2]=Le;return wt("wasm ProcessOutputTensor"),xe}finally{u.webnnOnRunEnd?.(c),u.stackRestore(Q),O.forEach(ve=>u._OrtReleaseTensor(ve)),z.forEach(ve=>u._OrtReleaseTensor(ve)),P.forEach(ve=>u._free(ve)),C!==0&&u._OrtReleaseRunOptions(C),A.forEach(ve=>u._free(ve));for(let ve of a){let xe=Ti.get(ve)-1;xe===0?Ti.delete(ve):Ti.set(ve,xe)}}},bo=e=>{let t=ue(),r=Fr.get(e);if(!r)throw new Error("invalid session id");let i=r[0],n=t._OrtEndProfiling(i);n===0&&se("Can't get an profile file name."),t._OrtFree(n)},_o=e=>{let t=[];for(let r of e){let i=r[2];!Array.isArray(i)&&"buffer"in i&&t.push(i.buffer)}return t}}),pr,Xt,Qi,Qn,Zn,As,vo,Os,ki,Ii,Th,kh,Ih,Ch,Ah,Oh,Rh,zh,Mh,Ph,$o=S(()=>{"use strict";st(),Eh(),zt(),ni(),hi(),pr=()=>!!ne.wasm.proxy&&typeof document<"u",Qi=!1,Qn=!1,Zn=!1,Os=new Map,ki=(e,t)=>{let r=Os.get(e);r?r.push(t):Os.set(e,[t])},Ii=()=>{if(Qi||!Qn||Zn||!Xt)throw new Error("worker not ready")},Th=e=>{switch(e.data.type){case"init-wasm":Qi=!1,e.data.err?(Zn=!0,vo[1](e.data.err)):(Qn=!0,vo[0]()),As&&(URL.revokeObjectURL(As),As=void 0);break;case"init-ep":case"copy-from":case"create":case"release":case"run":case"end-profiling":{let t=Os.get(e.data.type);e.data.err?t.shift()[1](e.data.err):t.shift()[0](e.data.out);break}default:}},kh=async()=>{if(!Qn){if(Qi)throw new Error("multiple calls to 'initWasm()' detected.");if(Zn)throw new Error("previous call to 'initWasm()' failed.");if(Qi=!0,pr())return new Promise((e,t)=>{Xt?.terminate(),gn().then(([r,i])=>{try{Xt=i,Xt.onerror=s=>t(s),Xt.onmessage=Th,vo=[e,t];let n={type:"init-wasm",in:ne};if(!n.in.wasm.wasmPaths&&r){let s=ei();s&&(n.in.wasm.wasmPaths=s)}Xt.postMessage(n),As=r}catch(n){t(n)}},t)});try{await oi(ne.wasm),await co(ne),Qn=!0}catch(e){throw Zn=!0,e}finally{Qi=!1}}},Ih=async e=>{if(pr())return Ii(),new Promise((t,r)=>{ki("init-ep",[t,r]);let i={type:"init-ep",in:{epName:e,env:ne}};Xt.postMessage(i)});await ho(ne,e)},Ch=async e=>pr()?(Ii(),new Promise((t,r)=>{ki("copy-from",[t,r]);let i={type:"copy-from",in:{buffer:e}};Xt.postMessage(i,[e.buffer])})):Cs(e),Ah=async(e,t)=>{if(pr()){if(t?.preferredOutputLocation)throw new Error('session option "preferredOutputLocation" is not supported for proxy.');return Ii(),new Promise((r,i)=>{ki("create",[r,i]);let n={type:"create",in:{model:e,options:{...t}}},s=[];e instanceof Uint8Array&&s.push(e.buffer),Xt.postMessage(n,s)})}else return mo(e,t)},Oh=async e=>{if(pr())return Ii(),new Promise((t,r)=>{ki("release",[t,r]);let i={type:"release",in:e};Xt.postMessage(i)});go(e)},Rh=async e=>{if(pr())throw new Error("LoRA adapter is not supported for proxy.");let t=typeof e=="string"?await _r(e):e;return xh(t)},zh=async e=>{if(pr())throw new Error("LoRA adapter is not supported for proxy.");Sh(e)},Mh=async(e,t,r,i,n,s,a)=>{if(pr()){if(a.length>0)throw new Error("LoRA adapter is not supported for proxy.");if(r.some(u=>u[3]!=="cpu"))throw new Error("input tensor on GPU is not supported for proxy.");if(n.some(u=>u))throw new Error("pre-allocated output tensor is not supported for proxy.");return Ii(),new Promise((u,l)=>{ki("run",[u,l]);let p=r,c={type:"run",in:{sessionId:e,inputIndices:t,inputs:p,outputIndices:i,options:s}};Xt.postMessage(c,_o(p))})}else return wo(e,t,r,i,n,s,a)},Ph=async e=>{if(pr())return Ii(),new Promise((t,r)=>{ki("end-profiling",[t,r]);let i={type:"end-profiling",in:e};Xt.postMessage(i)});bo(e)}}),xo,Dh=S(()=>{"use strict";st(),$o(),xo=class{async loadAdapter(e){Ze(),this.adapterId=await Rh(e),Ke()}async dispose(){return zh(this.adapterId)}}}),So,Bh,Uh,ig=S(()=>{"use strict";st(),Dh(),$o(),ce(),Xr(),hi(),So=(e,t)=>{switch(e.location){case"cpu":return[e.type,e.dims,e.data,"cpu"];case"gpu-buffer":return[e.type,e.dims,{gpuBuffer:e.gpuBuffer},"gpu-buffer"];case"ml-tensor":return[e.type,e.dims,{mlTensor:e.mlTensor},"ml-tensor"];default:throw new Error(`invalid data location: ${e.location} for ${t()}`)}},Bh=e=>{switch(e[3]){case"cpu":return new Je(e[0],e[2],e[1]);case"gpu-buffer":{let t=e[0];if(!pi(t))throw new Error(`not supported data type: ${t} for deserializing GPU tensor`);let{gpuBuffer:r,download:i,dispose:n}=e[2];return Je.fromGpuBuffer(r,{dataType:t,dims:e[1],download:i,dispose:n})}case"ml-tensor":{let t=e[0];if(!ci(t))throw new Error(`not supported data type: ${t} for deserializing MLTensor tensor`);let{mlTensor:r,download:i,dispose:n}=e[2];return Je.fromMLTensor(r,{dataType:t,dims:e[1],download:i,dispose:n})}default:throw new Error(`invalid data location: ${e[3]}`)}},Uh=class{async fetchModelAndCopyToWasmMemory(e){return Ch(await _r(e))}async loadModel(e,t){Ze();let r;typeof e=="string"?r=await this.fetchModelAndCopyToWasmMemory(e):r=e,[this.sessionId,this.inputNames,this.outputNames,this.inputMetadata,this.outputMetadata]=await Ah(r,t),Ke()}async dispose(){return Oh(this.sessionId)}async run(e,t,r,i=[]){Ze();let n=i.map(b=>{if(!(b instanceof xo))throw new Error("LoRA adapter was not created by the WebAssembly backend.");return b.adapterId}),s=[],a=[];Object.entries(e).forEach(b=>{let y=b[0],E=b[1],I=this.inputNames.indexOf(y);if(I===-1)throw new Error(`invalid input '${y}'`);s.push(E),a.push(I)});let u=[],l=[];Object.entries(t).forEach(b=>{let y=b[0],E=b[1],I=this.outputNames.indexOf(y);if(I===-1)throw new Error(`invalid output '${y}'`);u.push(E),l.push(I)});let p=s.map((b,y)=>So(b,()=>`input "${this.inputNames[a[y]]}"`)),c=u.map((b,y)=>b?So(b,()=>`output "${this.outputNames[l[y]]}"`):null),m=await Mh(this.sessionId,a,p,l,c,r,n),g={};for(let b=0;b<m.length;b++)g[this.outputNames[l[b]]]=u[b]??Bh(m[b]);return Ke(),g}startProfiling(){}endProfiling(){Ph(this.sessionId)}}}),Fh,ng=S(()=>{"use strict";Fh=e=>{if(e?.epContextDataRead)throw new Error('session option "epContextDataRead" is not supported by ONNX Runtime Web')}}),Lh={};D(Lh,{OnnxruntimeWebAssemblyBackend:()=>To,initializeFlags:()=>Eo,wasmBackend:()=>Nh});var Eo,To,Nh,sg=S(()=>{"use strict";st(),Dh(),$o(),ig(),ng(),Eo=()=>{(typeof ne.wasm.initTimeout!="number"||ne.wasm.initTimeout<0)&&(ne.wasm.initTimeout=0);let e=ne.wasm.simd;if(typeof e!="boolean"&&e!==void 0&&e!=="fixed"&&e!=="relaxed"&&(console.warn(`Property "env.wasm.simd" is set to unknown value "${e}". Reset it to \`false\` and ignore SIMD feature checking.`),ne.wasm.simd=!1),typeof ne.wasm.proxy!="boolean"&&(ne.wasm.proxy=!1),typeof ne.wasm.trace!="boolean"&&(ne.wasm.trace=!1),typeof ne.wasm.numThreads!="number"||!Number.isInteger(ne.wasm.numThreads)||ne.wasm.numThreads<=0)if(typeof self<"u"&&!self.crossOriginIsolated)ne.wasm.numThreads=1;else{let t=typeof navigator>"u"?R("node:os").cpus().length:navigator.hardwareConcurrency;ne.wasm.numThreads=Math.min(4,Math.ceil((t||1)/2))}},To=class{async init(e){Eo(),await kh(),await Ih(e)}async createInferenceSessionHandler(e,t){Fh(t);let r=new Uh;return await r.loadModel(e,t),r}async createLoraAdapterHandler(e){let t=new xo;return await t.loadAdapter(e),t}},Nh=new To}),qh={};D(qh,{InferenceSession:()=>Qr,LoraAdapter:()=>Zr,TRACE:()=>Ht,TRACE_EVENT_BEGIN:()=>yt,TRACE_EVENT_END:()=>wt,TRACE_FUNC_BEGIN:()=>Ze,TRACE_FUNC_END:()=>Ke,Tensor:()=>Je,default:()=>og,env:()=>ne,registerBackend:()=>de}),st(),st(),st();var ag="1.31.1",og=un;{let e=(sg(),L(Lh)).wasmBackend;de("webgpu",e,5),de("webnn",e,5),de("cpu",e,10),de("wasm",e,10)}return Object.defineProperty(ne.versions,"web",{value:ag,enumerable:!0}),L(qh)})();typeof If=="object"&&typeof Vo=="object"&&(Vo.exports=jg)});var Of=At(Af=>{"use strict";Object.defineProperty(Af,"__esModule",{value:!0})});var Mf=At(Ys=>{"use strict";var zf;Object.defineProperty(Ys,"__esModule",{value:!0});Ys.SileroLegacy=void 0;var Rf=en(),ss=class{constructor(d,h,x,R,S){this.ortInstance=d,this._session=h,this._h=x,this._c=R,this._sr=S,this.reset_state=()=>{let D=Array(128).fill(0);this._h=new this.ortInstance.Tensor("float32",D,[2,1,64]),this._c=new this.ortInstance.Tensor("float32",D,[2,1,64])},this.process=async D=>{let L={input:new this.ortInstance.Tensor("float32",D,[1,D.length]),h:this._h,c:this._c,sr:this._sr},q=await this._session.run(L);this._h=q.hn,this._c=q.cn;let[G]=q.output?.data;return{notSpeech:1-G,isSpeech:G}},this.release=async()=>{await this._session.release(),this._h.dispose(),this._c.dispose(),this._sr.dispose()}}};Ys.SileroLegacy=ss;zf=ss;ss.new=async(o,d)=>{Rf.log.debug("initializing vad");let h=await d(),x=await o.InferenceSession.create(h),R=new o.Tensor("int64",[16000n]),S=Array(128).fill(0),D=new o.Tensor("float32",S,[2,1,64]),W=new o.Tensor("float32",S,[2,1,64]);return Rf.log.debug("vad is initialized"),new zf(o,x,D,W,R)}});var Uf=At(Js=>{"use strict";var Df;Object.defineProperty(Js,"__esModule",{value:!0});Js.Silero=void 0;var Pf=en(),as=64;function Bf(o){let d=Array(256).fill(0);return new o.Tensor("float32",d,[2,1,128])}var os=class{constructor(d,h,x,R){this._session=d,this._state=h,this._sr=x,this.ortInstance=R,this._context=new Float32Array(as),this.reset_state=()=>{this._state=Bf(this.ortInstance),this._context=new Float32Array(as)},this.process=async S=>{let D=new Float32Array(as+S.length);D.set(this._context,0),D.set(S,as),this._context=S.slice(-as);let L={input:new this.ortInstance.Tensor("float32",D,[1,D.length]),state:this._state,sr:this._sr},q=await this._session.run(L);if(!q.stateN)throw new Error("No state from model");if(this._state=q.stateN,!q.output?.data)throw new Error("No output from model");let G=q.output.data[0];if(typeof G!="number")throw new Error("Weird output data");return{notSpeech:1-G,isSpeech:G}},this.release=async()=>{await this._session.release(),this._state.dispose(),this._sr.dispose()}}};Js.Silero=os;Df=os;os.new=async(o,d)=>{Pf.log.debug("Loading VAD...");let h=await d(),x=await o.InferenceSession.create(h),R=new o.Tensor("int64",[16000n]),S=Bf(o);return Pf.log.debug("...finished loading VAD"),new Df(x,S,R,o)}});var Wo=At(nr=>{"use strict";var Kg=nr&&nr.__createBinding||(Object.create?(function(o,d,h,x){x===void 0&&(x=h);var R=Object.getOwnPropertyDescriptor(d,h);(!R||("get"in R?!d.__esModule:R.writable||R.configurable))&&(R={enumerable:!0,get:function(){return d[h]}}),Object.defineProperty(o,x,R)}):(function(o,d,h,x){x===void 0&&(x=h),o[x]=d[h]})),Qg=nr&&nr.__exportStar||function(o,d){for(var h in o)h!=="default"&&!Object.prototype.hasOwnProperty.call(d,h)&&Kg(d,o,h)};Object.defineProperty(nr,"__esModule",{value:!0});nr.Silero=nr.SileroLegacy=void 0;Qg(Of(),nr);var Zg=Mf();Object.defineProperty(nr,"SileroLegacy",{enumerable:!0,get:function(){return Zg.SileroLegacy}});var Xg=Uf();Object.defineProperty(nr,"Silero",{enumerable:!0,get:function(){return Xg.Silero}})});var Ho=At(ea=>{"use strict";Object.defineProperty(ea,"__esModule",{value:!0});ea.Resampler=void 0;var Yg=en(),Go=class{constructor(d){this.options=d,this.process=h=>{let x=[];for(let R of h)for(this.inputBuffer.push(R);this.hasEnoughDataForFrame();){let S=this.generateOutputFrame();x.push(S)}return x},d.nativeSampleRate<16e3&&Yg.log.error("nativeSampleRate is too low. Should have 16000 = targetSampleRate <= nativeSampleRate"),this.inputBuffer=[]}async*stream(d){for(let h of d)for(this.inputBuffer.push(h);this.hasEnoughDataForFrame();)yield this.generateOutputFrame()}hasEnoughDataForFrame(){return this.inputBuffer.length*this.options.targetSampleRate/this.options.nativeSampleRate>=this.options.targetFrameSize}generateOutputFrame(){let d=new Float32Array(this.options.targetFrameSize),h=0,x=0;for(;h<this.options.targetFrameSize;){let R=0,S=0;for(;x<Math.min(this.inputBuffer.length,(h+1)*this.options.nativeSampleRate/this.options.targetSampleRate);){let D=this.inputBuffer[x];D!==void 0&&(R+=D,S++),x++}d[h]=R/S,h++}return this.inputBuffer=this.inputBuffer.slice(x),d}};ea.Resampler=Go});var Ff=At(Gt=>{"use strict";var Jg=Gt&&Gt.__createBinding||(Object.create?(function(o,d,h,x){x===void 0&&(x=h);var R=Object.getOwnPropertyDescriptor(d,h);(!R||("get"in R?!d.__esModule:R.writable||R.configurable))&&(R={enumerable:!0,get:function(){return d[h]}}),Object.defineProperty(o,x,R)}):(function(o,d,h,x){x===void 0&&(x=h),o[x]=d[h]})),ey=Gt&&Gt.__setModuleDefault||(Object.create?(function(o,d){Object.defineProperty(o,"default",{enumerable:!0,value:d})}):function(o,d){o.default=d}),ty=Gt&&Gt.__importStar||function(o){if(o&&o.__esModule)return o;var d={};if(o!=null)for(var h in o)h!=="default"&&Object.prototype.hasOwnProperty.call(o,h)&&Jg(d,o,h);return ey(d,o),d};Object.defineProperty(Gt,"__esModule",{value:!0});Gt.NonRealTimeVAD=Gt.defaultNonRealTimeVADOptions=void 0;var jo=ty(Cf()),ry=Lo(),iy=js(),Qo=Zs(),Ko=is(),ny=Wo(),sy=Ho();Gt.defaultNonRealTimeVADOptions={...Qo.defaultFrameProcessorOptions,modelURL:ry.baseAssetPath+"silero_vad_legacy.onnx",modelFetcher:iy.defaultModelFetcher};var Zo=class{static async new(d={}){let h={...Gt.defaultNonRealTimeVADOptions,...d};(0,Qo.validateOptions)(h),h.ortConfig!==void 0&&h.ortConfig(jo);let x=()=>h.modelFetcher(h.modelURL),R=await ny.SileroLegacy.new(jo,x),S=new Qo.FrameProcessor(R.process,R.reset_state,{positiveSpeechThreshold:h.positiveSpeechThreshold,negativeSpeechThreshold:h.negativeSpeechThreshold,redemptionMs:h.redemptionMs,preSpeechPadMs:h.preSpeechPadMs,minSpeechMs:h.minSpeechMs,submitUserSpeechOnPause:h.submitUserSpeechOnPause},1536/16);return S.resume(),new this(x,jo,h,S)}constructor(d,h,x,R){this.modelFetcher=d,this.ort=h,this.options=x,this.frameProcessor=R,this.frameSamples=1536}async*run(d,h){let x={nativeSampleRate:h,targetSampleRate:16e3,targetFrameSize:this.frameSamples},R=new sy.Resampler(x),S=0,D=0,W=0;for await(let q of R.stream(d)){let G=[];await this.frameProcessor.process(q,Z=>{G.push(Z)});for(let Z of G)switch(Z.msg){case Ko.Message.SpeechStart:S=W*this.frameSamples/16;break;case Ko.Message.SpeechEnd:D=(W+1)*this.frameSamples/16,yield{audio:Z.audio,start:S,end:D};break;default:break}W++}let L=[];this.frameProcessor.endSegment(q=>{L.push(q)});for(let q of L)switch(q.msg){case Ko.Message.SpeechEnd:yield{audio:q.audio,start:S,end:W*this.frameSamples/16}}}};Gt.NonRealTimeVAD=Zo});var Lf=At(fr=>{"use strict";Object.defineProperty(fr,"__esModule",{value:!0});fr.audioFileToArray=fr.encodeWAV=fr.arrayBufferToBase64=fr.minFramesForTargetMS=void 0;function ay(o,d,h=16e3){return Math.ceil(o*h/1e3/d)}fr.minFramesForTargetMS=ay;function oy(o){let d=new Uint8Array(o),h=d.byteLength,x=new Array(h);for(let R=0;R<h;R++){let S=d[R];if(S===void 0)break;x[R]=String.fromCharCode(S)}return btoa(x.join(""))}fr.arrayBufferToBase64=oy;function uy(o,d=3,h=16e3,x=1,R=32){let S=R/8,D=x*S,W=new ArrayBuffer(44+o.length*S),L=new DataView(W);return ta(L,0,"RIFF"),L.setUint32(4,36+o.length*S,!0),ta(L,8,"WAVE"),ta(L,12,"fmt "),L.setUint32(16,16,!0),L.setUint16(20,d,!0),L.setUint16(22,x,!0),L.setUint32(24,h,!0),L.setUint32(28,h*D,!0),L.setUint16(32,D,!0),L.setUint16(34,R,!0),ta(L,36,"data"),L.setUint32(40,o.length*S,!0),d===1?dy(L,44,o):ly(L,44,o),W}fr.encodeWAV=uy;function ly(o,d,h){for(let x=0;x<h.length;x++,d+=4)o.setFloat32(d,h[x],!0)}function dy(o,d,h){for(let x=0;x<h.length;x++,d+=2){let R=Math.max(-1,Math.min(1,h[x]));o.setInt16(d,R<0?R*32768:R*32767,!0)}}function ta(o,d,h){for(let x=0;x<h.length;x++)o.setUint8(d+x,h.charCodeAt(x))}async function py(o){let d=new OfflineAudioContext(1,1,44100),h=new FileReader,x=null;if(await new Promise(D=>{h.addEventListener("loadend",()=>{let W=h.result;d.decodeAudioData(W,L=>{x=L,d.startRendering().then(()=>{console.log("Rendering completed successfully"),D()}).catch(q=>{console.error("Rendering failed: ",q)})},L=>{console.log("Error with decoding audio data: ",L)})}),h.readAsArrayBuffer(o)}),x===null)throw Error("some shit");let R=x,S=new Float32Array(R.length);for(let D=0;D<R.length;D++)for(let W=0;W<R.numberOfChannels;W++){let L=R.getChannelData(W)[D],q=S[D];if(L===void 0||q===void 0)throw new Error("sample or out[i] is undefined");S[D]=q+L}return{audio:S,sampleRate:R.sampleRate}}fr.audioFileToArray=py});var Wf=At((Vf,Xo)=>{"use strict";var cy=(()=>{var o=Object.defineProperty,d=Object.getOwnPropertyDescriptor,h=Object.getOwnPropertyNames,x=Object.prototype.hasOwnProperty,R=(f=>typeof Ft<"u"?Ft:typeof Proxy<"u"?new Proxy(f,{get:(w,k)=>(typeof Ft<"u"?Ft:w)[k]}):f)(function(f){if(typeof Ft<"u")return Ft.apply(this,arguments);throw Error('Dynamic require of "'+f+'" is not supported')}),S=(f,w,k)=>()=>{if(k)throw k[0];try{return f&&(w=f(f=0)),w}catch(v){throw k=[v],v}},D=(f,w)=>{for(var k in w)o(f,k,{get:w[k],enumerable:!0})},W=(f,w,k,v)=>{if(w&&typeof w=="object"||typeof w=="function")for(let T of h(w))!x.call(f,T)&&T!==k&&o(f,T,{get:()=>w[T],enumerable:!(v=d(w,T))||v.enumerable});return f},L=f=>W(o({},"__esModule",{value:!0}),f),q,G,Z,de,Oe,oe,Te,Pe=S(()=>{"use strict";q=new Map,G=[],Z=new WeakMap,de=(f,w,k)=>{if(w&&typeof w.init=="function"&&typeof w.createInferenceSessionHandler=="function"){let v=q.get(f);if(v===void 0)q.set(f,{backend:w,priority:k});else{if(v.priority>k)return;if(v.priority===k&&v.backend!==w)throw new Error(`cannot register backend "${f}" using priority ${k}`)}if(k>=0){let T=G.indexOf(f);T!==-1&&G.splice(T,1);for(let U=0;U<G.length;U++)if(q.get(G[U]).priority<=k){G.splice(U,0,f);return}G.push(f)}return}throw new TypeError("not a valid backend")},Oe=async f=>{let w=q.get(f);if(!w)return"backend not found.";if(w.initialized)return w.backend;if(w.aborted)return w.error;{let k=!!w.initPromise;try{if(!k){let v=w.backend,T=Z.get(v);w.initPromise=T?T.then(async()=>v.init(f),async()=>v.init(f)):v.init(f),Z.set(v,w.initPromise)}return await w.initPromise,w.initialized=!0,w.backend}catch(v){return k||(w.error=`${v}`,w.aborted=!0),w.error}finally{delete w.initPromise}}},oe=async f=>{let w=f.executionProviders||[],k=w.map(B=>typeof B=="string"?B:B.name),v=k.length===0?G:k,T,U=[],H=new Set;for(let B of v){let N=await Oe(B);typeof N=="string"?U.push({name:B,err:N}):(T||(T=N),T===N&&H.add(B))}if(!T)throw new Error(`no available backend found. ERR: ${U.map(B=>`[${B.name}] ${B.err}`).join(", ")}`);for(let{name:B,err:N}of U)k.includes(B)&&console.warn(`removing requested execution provider "${B}" from session options because it is not available: ${N}`);let M=w.filter(B=>H.has(typeof B=="string"?B:B.name));return[T,new Proxy(f,{get:(B,N)=>N==="executionProviders"?M:Reflect.get(B,N)})]},Te=async()=>{let f=[];for(let k of G){if(typeof q.get(k).backend.createLoraAdapterHandler!="function")continue;let v=await Oe(k);if(typeof v!="string")return v;f.push({name:k,err:v})}let w=f.length===0?"":` ERR: ${f.map(k=>`[${k.name}] ${k.err}`).join(", ")}`;throw new Error(`no available backend supports LoRA adapters.${w}`)}}),Ie=S(()=>{"use strict";Pe()}),Fe,Ye=S(()=>{"use strict";Fe="1.31.1"}),$e,X,Me=S(()=>{"use strict";Ye(),$e="warning",X={wasm:{},webgl:{},webgpu:{},versions:{common:Fe},set logLevel(f){if(f!==void 0){if(typeof f!="string"||["verbose","info","warning","error","fatal"].indexOf(f)===-1)throw new Error(`Unsupported logging level: ${f}`);$e=f}},get logLevel(){return $e}},Object.defineProperty(X,"logLevel",{enumerable:!0})}),ne,mr=S(()=>{"use strict";Me(),ne=X}),Ht,gr,Ze,Ke,yt,wt,sr=S(()=>{"use strict";Me(),Ht=(f,w)=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.timeStamp(`${f}::ORT::${w}`)},gr=(f,w)=>{let k=new Error().stack?.split(/\r\n|\r|\n/g)||[],v=!1;for(let T=0;T<k.length;T++){if(v&&!k[T].includes("TRACE_FUNC")){let U=`FUNC_${f}::${k[T].trim().split(" ")[1]}`;w&&(U+=`::${w}`),Ht("CPU",U);return}k[T].includes("TRACE_FUNC")&&(v=!0)}},Ze=f=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||gr("BEGIN",f)},Ke=f=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||gr("END",f)},yt=f=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.time(`ORT::${f}`)},wt=f=>{(typeof X.trace>"u"?!X.wasm.trace:!X.trace)||console.timeEnd(`ORT::${f}`)}}),ar,Gr=S(()=>{"use strict";Pe(),sr(),ar=class Nf{constructor(w,k){this.backend=w,this.handler=k}static async create(w){if(Ze(),typeof w!="string"&&!(w instanceof Uint8Array))throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let k=await Te(),v=await k.createLoraAdapterHandler(w);return Ke(),new Nf(k,v)}async release(){return this.handler.dispose()}}}),Ar,ge,Ve=S(()=>{"use strict";Ar=(f,w)=>{let k=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1);k.width=f.dims[3],k.height=f.dims[2];let v=k.getContext("2d");if(v!=null){let T,U;w?.tensorLayout!==void 0&&w.tensorLayout==="NHWC"?(T=f.dims[2],U=f.dims[3]):(T=f.dims[3],U=f.dims[2]);let H=w?.format!==void 0?w.format:"RGB",M=w?.norm,B,N;M===void 0||M.mean===void 0?B=[255,255,255,255]:typeof M.mean=="number"?B=[M.mean,M.mean,M.mean,M.mean]:(B=[M.mean[0],M.mean[1],M.mean[2],0],M.mean[3]!==void 0&&(B[3]=M.mean[3])),M===void 0||M.bias===void 0?N=[0,0,0,0]:typeof M.bias=="number"?N=[M.bias,M.bias,M.bias,M.bias]:(N=[M.bias[0],M.bias[1],M.bias[2],0],M.bias[3]!==void 0&&(N[3]=M.bias[3]));let j=U*T,Y=0,K=j,te=j*2,he=-1;H==="RGBA"?(Y=0,K=j,te=j*2,he=j*3):H==="RGB"?(Y=0,K=j,te=j*2):H==="RBG"&&(Y=0,te=j,K=j*2);for(let Ne=0;Ne<U;Ne++)for(let ze=0;ze<T;ze++){let we=(f.data[Y++]-N[0])*B[0],be=(f.data[K++]-N[1])*B[1],Se=(f.data[te++]-N[2])*B[2],Be=he===-1?255:(f.data[he++]-N[3])*B[3];v.fillStyle="rgba("+we+","+be+","+Se+","+Be+")",v.fillRect(ze,Ne,1,1)}if("toDataURL"in k)return k.toDataURL();throw new Error("toDataURL is not supported")}else throw new Error("Can not access image data")},ge=(f,w)=>{let k=typeof document<"u"?document.createElement("canvas").getContext("2d"):new OffscreenCanvas(1,1).getContext("2d"),v;if(k!=null){let T,U,H;w?.tensorLayout!==void 0&&w.tensorLayout==="NHWC"?(T=f.dims[2],U=f.dims[1],H=f.dims[3]):(T=f.dims[3],U=f.dims[2],H=f.dims[1]);let M=w!==void 0&&w.format!==void 0?w.format:"RGB",B=w?.norm,N,j;B===void 0||B.mean===void 0?N=[255,255,255,255]:typeof B.mean=="number"?N=[B.mean,B.mean,B.mean,B.mean]:(N=[B.mean[0],B.mean[1],B.mean[2],255],B.mean[3]!==void 0&&(N[3]=B.mean[3])),B===void 0||B.bias===void 0?j=[0,0,0,0]:typeof B.bias=="number"?j=[B.bias,B.bias,B.bias,B.bias]:(j=[B.bias[0],B.bias[1],B.bias[2],0],B.bias[3]!==void 0&&(j[3]=B.bias[3]));let Y=U*T;if(w!==void 0&&(w.format!==void 0&&H===4&&w.format!=="RGBA"||H===3&&w.format!=="RGB"&&w.format!=="BGR"))throw new Error("Tensor format doesn't match input tensor dims");let K=4,te=0,he=1,Ne=2,ze=3,we=0,be=Y,Se=Y*2,Be=-1;M==="RGBA"?(we=0,be=Y,Se=Y*2,Be=Y*3):M==="RGB"?(we=0,be=Y,Se=Y*2):M==="RBG"&&(we=0,Se=Y,be=Y*2),v=k.createImageData(T,U);for(let rt=0;rt<U*T;te+=K,he+=K,Ne+=K,ze+=K,rt++)v.data[te]=(f.data[we++]-j[0])*N[0],v.data[he]=(f.data[be++]-j[1])*N[1],v.data[Ne]=(f.data[Se++]-j[2])*N[2],v.data[ze]=Be===-1?255:(f.data[Be++]-j[3])*N[3]}else throw new Error("Can not access image data");return v}}),bt,_t,Lt,Or,Et,Hr,tn=S(()=>{"use strict";Kr(),bt=(f,w)=>{if(f===void 0)throw new Error("Image buffer must be defined");if(w.height===void 0||w.width===void 0)throw new Error("Image height and width must be defined");if(w.tensorLayout==="NHWC")throw new Error("NHWC Tensor layout is not supported yet");let{height:k,width:v}=w,T=w.norm??{mean:255,bias:0},U,H;typeof T.mean=="number"?U=[T.mean,T.mean,T.mean,T.mean]:U=[T.mean[0],T.mean[1],T.mean[2],T.mean[3]??255],typeof T.bias=="number"?H=[T.bias,T.bias,T.bias,T.bias]:H=[T.bias[0],T.bias[1],T.bias[2],T.bias[3]??0];let M=w.format!==void 0?w.format:"RGBA",B=w.tensorFormat!==void 0&&w.tensorFormat!==void 0?w.tensorFormat:"RGB",N=k*v,j=B==="RGBA"?new Float32Array(N*4):new Float32Array(N*3),Y=4,K=0,te=1,he=2,Ne=3,ze=0,we=N,be=N*2,Se=-1;M==="RGB"&&(Y=3,K=0,te=1,he=2,Ne=-1),B==="RGBA"?Se=N*3:B==="RBG"?(ze=0,be=N,we=N*2):B==="BGR"&&(be=0,we=N,ze=N*2);for(let Be=0;Be<N;Be++,K+=Y,he+=Y,te+=Y,Ne+=Y)j[ze++]=(f[K]+H[0])/U[0],j[we++]=(f[te]+H[1])/U[1],j[be++]=(f[he]+H[2])/U[2],Se!==-1&&Ne!==-1&&(j[Se++]=(f[Ne]+H[3])/U[3]);return B==="RGBA"?new We("float32",j,[1,4,k,v]):new We("float32",j,[1,3,k,v])},_t=async(f,w)=>{let k=typeof HTMLImageElement<"u"&&f instanceof HTMLImageElement,v=typeof ImageData<"u"&&f instanceof ImageData,T=typeof ImageBitmap<"u"&&f instanceof ImageBitmap,U=typeof f=="string",H,M=w??{},B=()=>{if(typeof document<"u")return document.createElement("canvas");if(typeof OffscreenCanvas<"u")return new OffscreenCanvas(1,1);throw new Error("Canvas is not supported")},N=j=>typeof HTMLCanvasElement<"u"&&j instanceof HTMLCanvasElement||j instanceof OffscreenCanvas?j.getContext("2d"):null;if(k){let j=B();j.width=f.width,j.height=f.height;let Y=N(j);if(Y!=null){let K=f.height,te=f.width;if(w!==void 0&&w.resizedHeight!==void 0&&w.resizedWidth!==void 0&&(K=w.resizedHeight,te=w.resizedWidth),w!==void 0){if(M=w,w.tensorFormat!==void 0)throw new Error("Image input config format must be RGBA for HTMLImageElement");M.tensorFormat="RGBA",M.height=K,M.width=te}else M.tensorFormat="RGBA",M.height=K,M.width=te;Y.drawImage(f,0,0),H=Y.getImageData(0,0,te,K).data}else throw new Error("Can not access image data")}else if(v){let j,Y;if(w!==void 0&&w.resizedWidth!==void 0&&w.resizedHeight!==void 0?(j=w.resizedHeight,Y=w.resizedWidth):(j=f.height,Y=f.width),w!==void 0&&(M=w),M.format="RGBA",M.height=j,M.width=Y,w!==void 0){let K=B();K.width=Y,K.height=j;let te=N(K);if(te!=null)te.putImageData(f,0,0),H=te.getImageData(0,0,Y,j).data;else throw new Error("Can not access image data")}else H=f.data}else if(T){if(w===void 0)throw new Error("Please provide image config with format for Imagebitmap");let j=B();j.width=f.width,j.height=f.height;let Y=N(j);if(Y!=null){let K=f.height,te=f.width;return Y.drawImage(f,0,0,te,K),H=Y.getImageData(0,0,te,K).data,M.height=K,M.width=te,bt(H,M)}else throw new Error("Can not access image data")}else{if(U)return new Promise((j,Y)=>{let K=B(),te=N(K);if(!f||!te)return Y();let he=new Image;he.crossOrigin="Anonymous",he.src=f,he.onload=()=>{K.width=he.width,K.height=he.height,te.drawImage(he,0,0,K.width,K.height);let Ne=te.getImageData(0,0,K.width,K.height);M.height=K.height,M.width=K.width,j(bt(Ne.data,M))}});throw new Error("Input data provided is not supported - aborted tensor creation")}if(H!==void 0)return bt(H,M);throw new Error("Input data provided is not supported - aborted tensor creation")},Lt=(f,w)=>{let{width:k,height:v,download:T,dispose:U}=w,H=[1,v,k,4];return new We({location:"texture",type:"float32",texture:f,dims:H,download:T,dispose:U})},Or=(f,w)=>{let{dataType:k,dims:v,download:T,dispose:U}=w;return new We({location:"gpu-buffer",type:k??"float32",gpuBuffer:f,dims:v,download:T,dispose:U})},Et=(f,w)=>{let{dataType:k,dims:v,download:T,dispose:U}=w;return new We({location:"ml-tensor",type:k??"float32",mlTensor:f,dims:v,download:T,dispose:U})},Hr=(f,w,k)=>new We({location:"cpu-pinned",type:f,data:w,dims:k??[w.length]})}),nt,Jt,jr,rn,aa=S(()=>{"use strict";nt=new Map([["float32",Float32Array],["uint8",Uint8Array],["int8",Int8Array],["uint16",Uint16Array],["int16",Int16Array],["int32",Int32Array],["bool",Uint8Array],["float64",Float64Array],["uint32",Uint32Array],["int4",Uint8Array],["uint4",Uint8Array]]),Jt=new Map([[Float32Array,"float32"],[Uint8Array,"uint8"],[Int8Array,"int8"],[Uint16Array,"uint16"],[Int16Array,"int16"],[Int32Array,"int32"],[Float64Array,"float64"],[Uint32Array,"uint32"]]),jr=!1,rn=()=>{if(!jr){jr=!0;let f=typeof BigInt64Array<"u"&&BigInt64Array.from,w=typeof BigUint64Array<"u"&&BigUint64Array.from,k=globalThis.Float16Array,v=typeof k<"u"&&k.from;f&&(nt.set("int64",BigInt64Array),Jt.set(BigInt64Array,"int64")),w&&(nt.set("uint64",BigUint64Array),Jt.set(BigUint64Array,"uint64")),v?(nt.set("float16",k),Jt.set(k,"float16")):nt.set("float16",Uint16Array)}}}),nn,sn,oa=S(()=>{"use strict";Kr(),nn=f=>{let w=1;for(let k=0;k<f.length;k++){let v=f[k];if(typeof v!="number"||!Number.isSafeInteger(v))throw new TypeError(`dims[${k}] must be an integer, got: ${v}`);if(v<0)throw new RangeError(`dims[${k}] must be a non-negative integer, got: ${v}`);w*=v}return w},sn=(f,w)=>{switch(f.location){case"cpu":return new We(f.type,f.data,w);case"cpu-pinned":return new We({location:"cpu-pinned",data:f.data,type:f.type,dims:w});case"texture":return new We({location:"texture",texture:f.texture,type:f.type,dims:w});case"gpu-buffer":return new We({location:"gpu-buffer",gpuBuffer:f.gpuBuffer,type:f.type,dims:w});case"ml-tensor":return new We({location:"ml-tensor",mlTensor:f.mlTensor,type:f.type,dims:w});default:throw new Error(`tensorReshape: tensor location ${f.location} is not supported`)}}}),We,Kr=S(()=>{"use strict";Ve(),tn(),aa(),oa(),We=class{constructor(f,w,k){rn();let v,T;if(typeof f=="object"&&"location"in f)switch(this.dataLocation=f.location,v=f.type,T=f.dims,f.location){case"cpu-pinned":{let H=nt.get(v);if(!H)throw new TypeError(`unsupported type "${v}" to create tensor from pinned buffer`);if(!(f.data instanceof H))throw new TypeError(`buffer should be of type ${H.name}`);this.cpuData=f.data;break}case"texture":{if(v!=="float32")throw new TypeError(`unsupported type "${v}" to create tensor from texture`);this.gpuTextureData=f.texture,this.downloader=f.download,this.disposer=f.dispose;break}case"gpu-buffer":{if(v!=="float32"&&v!=="float16"&&v!=="int32"&&v!=="int64"&&v!=="uint32"&&v!=="uint8"&&v!=="bool"&&v!=="uint4"&&v!=="int4")throw new TypeError(`unsupported type "${v}" to create tensor from gpu buffer`);this.gpuBufferData=f.gpuBuffer,this.downloader=f.download,this.disposer=f.dispose;break}case"ml-tensor":{if(v!=="float32"&&v!=="float16"&&v!=="int32"&&v!=="int64"&&v!=="uint32"&&v!=="uint64"&&v!=="int8"&&v!=="uint8"&&v!=="bool"&&v!=="uint4"&&v!=="int4")throw new TypeError(`unsupported type "${v}" to create tensor from MLTensor`);this.mlTensorData=f.mlTensor,this.downloader=f.download,this.disposer=f.dispose;break}default:throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`)}else{let H,M;if(typeof f=="string")if(v=f,M=k,f==="string"){if(!Array.isArray(w))throw new TypeError("A string tensor's data must be a string array.");H=w}else{let B=nt.get(f);if(B===void 0)throw new TypeError(`Unsupported tensor type: ${f}.`);if(Array.isArray(w)){if(f==="float16"&&B===Uint16Array||f==="uint4"||f==="int4")throw new TypeError(`Creating a ${f} tensor from number array is not supported. Please use ${B.name} as data.`);f==="uint64"||f==="int64"?H=B.from(w,BigInt):H=B.from(w)}else if(w instanceof B)H=w;else if(w instanceof Uint8ClampedArray)if(f==="uint8")H=Uint8Array.from(w);else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");else if(f==="float16"&&w instanceof Uint16Array&&B!==Uint16Array)H=new globalThis.Float16Array(w.buffer,w.byteOffset,w.length);else throw new TypeError(`A ${v} tensor's data must be type of ${B}`)}else if(M=w,Array.isArray(f)){if(f.length===0)throw new TypeError("Tensor type cannot be inferred from an empty array.");let B=typeof f[0];if(B==="string")v="string",H=f;else if(B==="boolean")v="bool",H=Uint8Array.from(f);else throw new TypeError(`Invalid element type of data array: ${B}.`)}else if(f instanceof Uint8ClampedArray)v="uint8",H=Uint8Array.from(f);else{let B=Jt.get(f.constructor);if(B===void 0)throw new TypeError(`Unsupported type for tensor data: ${f.constructor}.`);v=B,H=f}if(M===void 0)M=[H.length];else if(!Array.isArray(M))throw new TypeError("A tensor's dims must be a number array");T=M,this.cpuData=H,this.dataLocation="cpu"}let U=nn(T);if(this.cpuData&&U!==this.cpuData.length&&!((v==="uint4"||v==="int4")&&Math.ceil(U/2)===this.cpuData.length))throw new Error(`Tensor's size(${U}) does not match data length(${this.cpuData.length}).`);this.type=v,this.dims=T,this.size=U}static async fromImage(f,w){return _t(f,w)}static fromTexture(f,w){return Lt(f,w)}static fromGpuBuffer(f,w){return Or(f,w)}static fromMLTensor(f,w){return Et(f,w)}static fromPinnedBuffer(f,w,k){return Hr(f,w,k)}toDataURL(f){return Ar(this,f)}toImageData(f){return ge(this,f)}get data(){if(this.ensureValid(),!this.cpuData)throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");return this.cpuData}get location(){return this.dataLocation}get texture(){if(this.ensureValid(),!this.gpuTextureData)throw new Error("The data is not stored as a WebGL texture.");return this.gpuTextureData}get gpuBuffer(){if(this.ensureValid(),!this.gpuBufferData)throw new Error("The data is not stored as a WebGPU buffer.");return this.gpuBufferData}get mlTensor(){if(this.ensureValid(),!this.mlTensorData)throw new Error("The data is not stored as a WebNN MLTensor.");return this.mlTensorData}async getData(f){switch(this.ensureValid(),this.dataLocation){case"cpu":case"cpu-pinned":return this.data;case"texture":case"gpu-buffer":case"ml-tensor":{if(!this.downloader)throw new Error("The current tensor is not created with a specified data downloader.");if(this.isDownloading)throw new Error("The current tensor is being downloaded.");try{this.isDownloading=!0;let w=await this.downloader();return this.downloader=void 0,this.dataLocation="cpu",this.cpuData=w,f&&this.disposer&&(this.disposer(),this.disposer=void 0),w}finally{this.isDownloading=!1}}default:throw new Error(`cannot get data from location: ${this.dataLocation}`)}}dispose(){if(this.isDownloading)throw new Error("The current tensor is being downloaded.");this.disposer&&(this.disposer(),this.disposer=void 0),this.cpuData=void 0,this.gpuTextureData=void 0,this.gpuBufferData=void 0,this.mlTensorData=void 0,this.downloader=void 0,this.isDownloading=void 0,this.dataLocation="none"}ensureValid(){if(this.dataLocation==="none")throw new Error("The tensor is disposed.")}reshape(f){if(this.ensureValid(),this.downloader||this.disposer)throw new Error("Cannot reshape a tensor that owns GPU resource.");return sn(this,f)}}}),Je,an=S(()=>{"use strict";Kr(),Je=We}),on,ua=S(()=>{"use strict";Pe(),Gr(),an(),sr(),on=class qf{constructor(w,k){this.handler=w,this.backend=k}async run(w,k,v){Ze(),yt("InferenceSession.run");let T={},U={};if(typeof w!="object"||w===null||w instanceof Je||Array.isArray(w))throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");let H=!0;if(typeof k=="object"){if(k===null)throw new TypeError("Unexpected argument[1]: cannot be null.");if(k instanceof Je)throw new TypeError("'fetches' cannot be a Tensor");if(Array.isArray(k)){if(k.length===0)throw new TypeError("'fetches' cannot be an empty array.");H=!1;for(let j of k){if(typeof j!="string")throw new TypeError("'fetches' must be a string array or an object.");if(this.outputNames.indexOf(j)===-1)throw new RangeError(`'fetches' contains invalid output name: ${j}.`);T[j]=null}if(typeof v=="object"&&v!==null)U=v;else if(typeof v<"u")throw new TypeError("'options' must be an object.")}else{let j=!1,Y=Object.getOwnPropertyNames(k);for(let K of this.outputNames)if(Y.indexOf(K)!==-1){let te=k[K];(te===null||te instanceof Je)&&(j=!0,H=!1,T[K]=te)}if(j){if(typeof v=="object"&&v!==null)U=v;else if(typeof v<"u")throw new TypeError("'options' must be an object.")}else U=k}}else if(typeof k<"u")throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");for(let j of this.inputNames)if(typeof w[j]>"u")throw new Error(`input '${j}' is missing in 'feeds'.`);if(H)for(let j of this.outputNames)T[j]=null;let M;if(U.activeLoraAdapters!==void 0){if(!Array.isArray(U.activeLoraAdapters))throw new TypeError("'activeLoraAdapters' must be an array.");M=U.activeLoraAdapters.map(j=>{if(!(j instanceof ar))throw new TypeError("'activeLoraAdapters' must be an array of LoraAdapter objects.");if(j.backend!==this.backend)throw new Error("LoRA adapter was created by a different backend than the session.");return j.handler})}let B=await this.handler.run(w,T,U,M),N={};for(let j in B)if(Object.hasOwnProperty.call(B,j)){let Y=B[j];Y instanceof Je?N[j]=Y:N[j]=new Je(Y.type,Y.data,Y.dims)}return wt("InferenceSession.run"),Ke(),N}async release(){return this.handler.dispose()}static async create(w,k,v,T){Ze(),yt("InferenceSession.create");let U,H={};if(typeof w=="string"){if(U=w,typeof k=="object"&&k!==null)H=k;else if(typeof k<"u")throw new TypeError("'options' must be an object.")}else if(w instanceof Uint8Array){if(U=w,typeof k=="object"&&k!==null)H=k;else if(typeof k<"u")throw new TypeError("'options' must be an object.")}else if(w instanceof ArrayBuffer||typeof SharedArrayBuffer<"u"&&w instanceof SharedArrayBuffer){let j=w,Y=0,K=w.byteLength;if(typeof k=="object"&&k!==null)H=k;else if(typeof k=="number"){if(Y=k,!Number.isSafeInteger(Y))throw new RangeError("'byteOffset' must be an integer.");if(Y<0||Y>=j.byteLength)throw new RangeError(`'byteOffset' is out of range [0, ${j.byteLength}).`);if(K=w.byteLength-Y,typeof v=="number"){if(K=v,!Number.isSafeInteger(K))throw new RangeError("'byteLength' must be an integer.");if(K<=0||Y+K>j.byteLength)throw new RangeError(`'byteLength' is out of range (0, ${j.byteLength-Y}].`);if(typeof T=="object"&&T!==null)H=T;else if(typeof T<"u")throw new TypeError("'options' must be an object.")}else if(typeof v<"u")throw new TypeError("'byteLength' must be a number.")}else if(typeof k<"u")throw new TypeError("'options' must be an object.");U=new Uint8Array(j,Y,K)}else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let[M,B]=await oe(H),N=await M.createInferenceSessionHandler(U,B);return wt("InferenceSession.create"),Ke(),new qf(N,M)}startProfiling(){this.handler.startProfiling()}endProfiling(){this.handler.endProfiling()}get inputNames(){return this.handler.inputNames}get outputNames(){return this.handler.outputNames}get inputMetadata(){return this.handler.inputMetadata}get outputMetadata(){return this.handler.outputMetadata}}}),Qr,la=S(()=>{"use strict";ua(),Qr=on}),Zr,da=S(()=>{"use strict";Gr(),Zr=ar}),pa=S(()=>{"use strict"}),ca=S(()=>{"use strict"}),ha=S(()=>{"use strict"}),fa=S(()=>{"use strict"}),un={};D(un,{InferenceSession:()=>Qr,LoraAdapter:()=>Zr,TRACE:()=>Ht,TRACE_EVENT_BEGIN:()=>yt,TRACE_EVENT_END:()=>wt,TRACE_FUNC_BEGIN:()=>Ze,TRACE_FUNC_END:()=>Ke,Tensor:()=>Je,env:()=>ne,registerBackend:()=>de});var st=S(()=>{"use strict";Ie(),mr(),la(),da(),an(),pa(),ca(),sr(),ha(),fa()}),Xr=S(()=>{"use strict"}),ln={};D(ln,{default:()=>dn});var Yr,Jr,dn,ma=S(()=>{"use strict";Li(),zt(),ni(),Yr="ort-wasm-proxy-worker",Jr=globalThis.self?.name===Yr,Jr&&(self.onmessage=f=>{let{type:w,in:k}=f.data;try{switch(w){case"init-wasm":oi(k.wasm).then(()=>{zi(k).then(()=>{postMessage({type:w})},v=>{postMessage({type:w,err:v})})},v=>{postMessage({type:w,err:v})});break;case"init-ep":{let{epName:v,env:T}=k;Mi(T,v).then(()=>{postMessage({type:w})},U=>{postMessage({type:w,err:U})});break}case"copy-from":{let{buffer:v}=k,T=Re(v);postMessage({type:w,out:T});break}case"create":{let{model:v,options:T}=k;Nt(v,T).then(U=>{postMessage({type:w,out:U})},U=>{postMessage({type:w,err:U})});break}case"release":Bi(k),postMessage({type:w});break;case"run":{let{sessionId:v,inputIndices:T,inputs:U,outputIndices:H,options:M}=k;ye(v,T,U,H,new Array(H.length).fill(null),M).then(B=>{B.some(N=>N[3]!=="cpu")?postMessage({type:w,err:"Proxy does not support non-cpu tensor location."}):postMessage({type:w,out:B},Fi([...U,...B]))},B=>{postMessage({type:w,err:B})});break}case"end-profiling":fi(k),postMessage({type:w});break;default:}}catch(v){postMessage({type:w,err:v})}}),dn=Jr?null:f=>new Worker(f??Ge,{type:"classic",name:Yr})}),pn,cn,Ge,ei,yr,hn,fn,ti,mn,ri,gn,ii,yn,ni=S(()=>{"use strict";Xr(),pn=typeof location>"u"?void 0:location.origin,cn=()=>typeof document<"u"?document.currentScript?.src:typeof self<"u"?self.location?.href:void 0,Ge=cn(),ei=()=>{if(Ge&&!Ge.startsWith("blob:"))return Ge.substring(0,Ge.lastIndexOf("/")+1)},yr=(f,w)=>{try{let k=w??Ge;return(k?new URL(f,k):new URL(f)).origin===pn}catch{return!1}},hn=(f,w)=>{let k=w??Ge;try{return(k?new URL(f,k):new URL(f)).href}catch{return}},fn=(f,w)=>`${w??"./"}${f}`,ti=async f=>{let w=await(await fetch(f,{credentials:"same-origin"})).blob();return URL.createObjectURL(w)},mn=async f=>(await import(f)).default,ri=(ma(),L(ln)).default,gn=async()=>{if(!Ge)throw new Error("Failed to load proxy worker: cannot determine the script source URL.");if(yr(Ge))return[void 0,ri()];let f=await ti(Ge);return[f,ri(f)]},ii=void 0,yn=async(f,w,k,v)=>{let T=ii&&!(f||w);if(T)if(Ge)T=yr(Ge)||v&&!k;else if(v&&!k)T=!0;else throw new Error("cannot determine the script source URL.");if(T)return[void 0,ii];{let U="ort-wasm-simd-threaded.mjs",H=f??hn(U,w),M=k&&H&&!yr(H,w),B=M?await ti(H):H??fn(U,w);return[M?B:void 0,await mn(B)]}}}),si,wr,er,ai,wn,bn,_n,oi,ue,zt=S(()=>{"use strict";ni(),wr=!1,er=!1,ai=!1,wn=()=>{if(typeof SharedArrayBuffer>"u")return!1;try{return typeof MessageChannel<"u"&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11]))}catch{return!1}},bn=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11]))}catch{return!1}},_n=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,19,1,17,0,65,1,253,15,65,2,253,15,65,3,253,15,253,147,2,11]))}catch{return!1}},oi=async f=>{if(wr)return Promise.resolve();if(er)throw new Error("multiple calls to 'initializeWebAssembly()' detected.");if(ai)throw new Error("previous call to 'initializeWebAssembly()' failed.");er=!0;let w=f.initTimeout,k=f.numThreads;if(f.simd!==!1){if(f.simd==="relaxed"){if(!_n())throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.")}else if(!bn())throw new Error("WebAssembly SIMD is not supported in the current environment.")}let v=wn();k>1&&!v&&(typeof self<"u"&&!self.crossOriginIsolated&&console.warn("env.wasm.numThreads is set to "+k+", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."),console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."),f.numThreads=k=1);let T=f.wasmPaths,U=typeof T=="string"?T:void 0,H=T?.mjs,M=H?.href??H,B=T?.wasm,N=B?.href??B,j=f.wasmBinary,[Y,K]=await yn(M,U,k>1,!!j||!!N),te=!1,he=[];if(w>0&&he.push(new Promise(Ne=>{setTimeout(()=>{te=!0,Ne()},w)})),he.push(new Promise((Ne,ze)=>{let we={numThreads:k};if(j)we.wasmBinary=j,we.locateFile=be=>be;else if(N||U)we.locateFile=be=>N??U+be;else if(M&&M.indexOf("blob:")!==0)we.locateFile=be=>new URL(be,M).href;else if(Y){let be=ei();be&&(we.locateFile=Se=>be+Se)}K(we).then(be=>{er=!1,wr=!0,si=be,Ne(),Y&&URL.revokeObjectURL(Y)},be=>{er=!1,ai=!0,ze(be)})})),await Promise.race(he),te)throw new Error(`WebAssembly backend initializing failed due to timeout: ${w}ms`)},ue=()=>{if(wr&&si)return si;throw new Error("WebAssembly is not initialized yet.")}}),et,br,se,ui=S(()=>{"use strict";zt(),et=(f,w)=>{let k=ue(),v=k.lengthBytesUTF8(f)+1,T=k._malloc(v);return k.stringToUTF8(f,T,v),w.push(T),T},br=(f,w,k,v)=>{if(typeof f=="object"&&f!==null){if(k.has(f))throw new Error("Circular reference in options");k.add(f)}Object.entries(f).forEach(([T,U])=>{let H=w?w+T:T;if(typeof U=="object")br(U,H+".",k,v);else if(typeof U=="string"||typeof U=="number")v(H,U.toString());else if(typeof U=="boolean")v(H,U?"1":"0");else throw new Error(`Can't handle extra config type: ${typeof U}`)})},se=f=>{let w=ue(),k=w.stackSave();try{let v=w.PTR_SIZE,T=w.stackAlloc(2*v);w._OrtGetLastError(T,T+v);let U=Number(w.getValue(T,v===4?"i32":"i64")),H=w.getValue(T+v,"*"),M=H?w.UTF8ToString(H):"";throw new Error(`${f} ERROR_CODE: ${U}, ERROR_MESSAGE: ${M}`)}finally{w.stackRestore(k)}}}),vn,ga=S(()=>{"use strict";zt(),ui(),vn=(f,w)=>{let k=ue(),v=0,T=[],U=f||{};try{if(f?.logSeverityLevel===void 0)U.logSeverityLevel=2;else if(typeof f.logSeverityLevel!="number"||!Number.isInteger(f.logSeverityLevel)||f.logSeverityLevel<0||f.logSeverityLevel>4)throw new Error(`log severity level is not valid: ${f.logSeverityLevel}`);if(f?.logVerbosityLevel===void 0)U.logVerbosityLevel=0;else if(typeof f.logVerbosityLevel!="number"||!Number.isInteger(f.logVerbosityLevel))throw new Error(`log verbosity level is not valid: ${f.logVerbosityLevel}`);f?.terminate===void 0&&(U.terminate=!1);let H=0;f?.tag!==void 0&&(H=et(f.tag,T)),v=k._OrtCreateRunOptions(U.logSeverityLevel,U.logVerbosityLevel,!!U.terminate,H),v===0&&se("Can't create run options."),f?.extra!==void 0&&br(f.extra,"",new WeakSet,(M,B)=>{let N=et(M,T),j=et(B,T);k._OrtAddRunConfigEntry(v,N,j)!==0&&se(`Can't set a run config entry: ${M} - ${B}.`)});for(let M of w)k._OrtRunOptionsAddActiveLoraAdapter(v,M)!==0&&se("Can't add an active LoRA adapter.");return[v,T]}catch(H){throw v!==0&&k._OrtReleaseRunOptions(v),T.forEach(M=>k._free(M)),H}}}),$n,xn,Sn,Ot,En,Tn,ya=S(()=>{"use strict";zt(),ui(),$n=f=>{switch(f){case"disabled":return 0;case"basic":return 1;case"extended":return 2;case"layout":return 3;case"all":return 99;default:throw new Error(`unsupported graph optimization level: ${f}`)}},xn=f=>{switch(f){case"sequential":return 0;case"parallel":return 1;default:throw new Error(`unsupported execution mode: ${f}`)}},Sn=f=>{f.extra||(f.extra={}),f.extra.session||(f.extra.session={});let w=f.extra.session;w.use_ort_model_bytes_directly||(w.use_ort_model_bytes_directly="1"),f.executionProviders&&f.executionProviders.some(k=>(typeof k=="string"?k:k.name)==="webgpu")&&(f.enableMemPattern=!1)},Ot=(f,w,k,v)=>{let T=et(w,v),U=et(k,v);ue()._OrtAddSessionConfigEntry(f,T,U)!==0&&se(`Can't set a session config entry: ${w} - ${k}.`)},En=async(f,w,k)=>{let v=w.executionProviders;for(let T of v){let U=typeof T=="string"?T:T.name,H=[],M;switch(U){case"webnn":if(U="WEBNN",Ot(f,"session.disable_quant_qdq","1",k),Ot(f,"session.disable_qdq_constant_folding","1",k),typeof T!="string"){let K=T?.deviceType;K&&Ot(f,"deviceType",K,k)}break;case"webgpu":if(U="JS",typeof T!="string"){let K=T;if(K?.preferredLayout){if(K.preferredLayout!=="NCHW"&&K.preferredLayout!=="NHWC")throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${K.preferredLayout}`);Ot(f,"preferredLayout",K.preferredLayout,k)}}break;case"wasm":case"cpu":continue;default:throw new Error(`not supported execution provider: ${U}`)}let B=H.length,N=0,j=0;if(B>0){N=ue()._malloc(B*ue().PTR_SIZE),k.push(N),j=ue()._malloc(B*ue().PTR_SIZE),k.push(j);for(let K=0;K<B;K++)ue().setValue(N+K*ue().PTR_SIZE,H[K][0],"*"),ue().setValue(j+K*ue().PTR_SIZE,H[K][1],"*")}let Y;if(M!==void 0){let K=ue()._malloc(ue().PTR_SIZE);k.push(K),ue().setValue(K,M[0],"*"),Y=await ue()._OrtAppendExecutionProviderV2(f,K,1,N,j,B)}else{let K=et(U,k);Y=await ue()._OrtAppendExecutionProvider(f,K,N,j,B)}Y!==0&&se(`Can't append execution provider: ${U}.`)}},Tn=async f=>{let w=ue(),k=0,v=[],T=f||{};Sn(T);try{let U=$n(T.graphOptimizationLevel??"all"),H=xn(T.executionMode??"sequential"),M=typeof T.logId=="string"?et(T.logId,v):0,B=T.logSeverityLevel??2;if(!Number.isInteger(B)||B<0||B>4)throw new Error(`log severity level is not valid: ${B}`);let N=T.logVerbosityLevel??0;if(!Number.isInteger(N)||N<0||N>4)throw new Error(`log verbosity level is not valid: ${N}`);let j=typeof T.optimizedModelFilePath=="string"?et(T.optimizedModelFilePath,v):0;if(k=w._OrtCreateSessionOptions(U,!!T.enableCpuMemArena,!!T.enableMemPattern,H,!!T.enableProfiling,0,M,B,N,j),k===0&&se("Can't create session options."),T.executionProviders&&await En(k,T,v),T.enableGraphCapture!==void 0){if(typeof T.enableGraphCapture!="boolean")throw new Error(`enableGraphCapture must be a boolean value: ${T.enableGraphCapture}`);Ot(k,"enableGraphCapture",T.enableGraphCapture.toString(),v)}if(T.freeDimensionOverrides)for(let[Y,K]of Object.entries(T.freeDimensionOverrides)){if(typeof Y!="string")throw new Error(`free dimension override name must be a string: ${Y}`);if(typeof K!="number"||!Number.isInteger(K)||K<0)throw new Error(`free dimension override value must be a non-negative integer: ${K}`);let te=et(Y,v);w._OrtAddFreeDimensionOverride(k,te,K)!==0&&se(`Can't set a free dimension override: ${Y} - ${K}.`)}return T.extra!==void 0&&br(T.extra,"",new WeakSet,(Y,K)=>{Ot(k,Y,K,v)}),[k,v]}catch(U){throw k!==0&&w._OrtReleaseSessionOptions(k)!==0&&se("Can't release session options."),v.forEach(H=>w._free(H)),U}}}),Mt,Pt,Dt,li,di,pi,ci,Ri,ce=S(()=>{"use strict";Mt=f=>{switch(f){case"int8":return 3;case"uint8":return 2;case"bool":return 9;case"int16":return 5;case"uint16":return 4;case"int32":return 6;case"uint32":return 12;case"float16":return 10;case"float32":return 1;case"float64":return 11;case"string":return 8;case"int64":return 7;case"uint64":return 13;case"int4":return 22;case"uint4":return 21;default:throw new Error(`unsupported data type: ${f}`)}},Pt=f=>{switch(f){case 3:return"int8";case 2:return"uint8";case 9:return"bool";case 5:return"int16";case 4:return"uint16";case 6:return"int32";case 12:return"uint32";case 10:return"float16";case 1:return"float32";case 11:return"float64";case 8:return"string";case 7:return"int64";case 13:return"uint64";case 22:return"int4";case 21:return"uint4";default:throw new Error(`unsupported data type: ${f}`)}},Dt=(f,w)=>{let k=[-1,4,1,1,2,2,4,8,-1,1,2,8,4,8,-1,-1,-1,-1,-1,-1,-1,.5,.5][f],v=typeof w=="number"?w:w.reduce((T,U)=>T*U,1);return k>0?Math.ceil(v*k):void 0},li=f=>{switch(f){case"float16":return typeof Float16Array<"u"?Float16Array:Uint16Array;case"float32":return Float32Array;case"uint8":return Uint8Array;case"int8":return Int8Array;case"uint16":return Uint16Array;case"int16":return Int16Array;case"int32":return Int32Array;case"bool":return Uint8Array;case"float64":return Float64Array;case"uint32":return Uint32Array;case"int64":return BigInt64Array;case"uint64":return BigUint64Array;default:throw new Error(`unsupported type: ${f}`)}},di=f=>{switch(f){case"verbose":return 0;case"info":return 1;case"warning":return 2;case"error":return 3;case"fatal":return 4;default:throw new Error(`unsupported logging level: ${f}`)}},pi=f=>f==="float32"||f==="float16"||f==="int32"||f==="int64"||f==="uint32"||f==="uint8"||f==="bool"||f==="uint4"||f==="int4",ci=f=>f==="float32"||f==="float16"||f==="int32"||f==="int64"||f==="uint32"||f==="uint64"||f==="int8"||f==="uint8"||f==="bool"||f==="uint4"||f==="int4",Ri=f=>{switch(f){case"none":return 0;case"cpu":return 1;case"cpu-pinned":return 2;case"texture":return 3;case"gpu-buffer":return 4;case"ml-tensor":return 5;default:throw new Error(`unsupported data location: ${f}`)}}}),_r,hi=S(()=>{"use strict";Xr(),_r=async f=>{if(typeof f=="string"){let w=await fetch(f);if(!w.ok)throw new Error(`failed to load external data file: ${f}`);let k=w.headers.get("Content-Length"),v=k?parseInt(k,10):0;if(v<1073741824)return new Uint8Array(await w.arrayBuffer());{if(!w.body)throw new Error(`failed to load external data file: ${f}, no response body.`);let T=w.body.getReader(),U;try{U=new ArrayBuffer(v)}catch(M){if(M instanceof RangeError){let B=Math.ceil(v/65536);U=new WebAssembly.Memory({initial:B,maximum:B}).buffer}else throw M}let H=0;for(;;){let{done:M,value:B}=await T.read();if(M)break;let N=B.byteLength;new Uint8Array(U,H,N).set(B),H+=N}return new Uint8Array(U,0,v)}}else return f instanceof Blob?new Uint8Array(await f.arrayBuffer()):f instanceof Uint8Array?f:new Uint8Array(f)}}),kn,zi,Mi,or,Pi,Di,Re,Nt,Bi,jt,F,Kt,In,Cn,Ui,ye,fi,Fi,Li=S(()=>{"use strict";st(),ga(),ya(),ce(),zt(),ui(),hi(),kn=(f,w)=>{ue()._OrtInit(f,w)!==0&&se("Can't initialize onnxruntime.")},zi=async f=>{kn(f.wasm.numThreads,di(f.logLevel))},Mi=async(f,w)=>{ue().asyncInit?.();let k=f.webgpu.adapter;if(w==="webgpu"){if(typeof navigator>"u"||!navigator.gpu)throw new Error("WebGPU is not supported in current environment");if(k){if(typeof k.limits!="object"||typeof k.features!="object"||typeof k.requestDevice!="function")throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.")}else{let v=f.webgpu.powerPreference;if(v!==void 0&&v!=="low-power"&&v!=="high-performance")throw new Error(`Invalid powerPreference setting: "${v}"`);let T=f.webgpu.forceFallbackAdapter;if(T!==void 0&&typeof T!="boolean")throw new Error(`Invalid forceFallbackAdapter setting: "${T}"`);if(k=await navigator.gpu.requestAdapter({powerPreference:v,forceFallbackAdapter:T}),!k)throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.')}}if(w==="webnn"&&(typeof navigator>"u"||!navigator.ml))throw new Error("WebNN is not supported in current environment")},or=new Map,Pi=f=>{let w=ue(),k=w.stackSave();try{let v=w.PTR_SIZE,T=w.stackAlloc(2*v);w._OrtGetInputOutputCount(f,T,T+v)!==0&&se("Can't get session input/output count.");let U=v===4?"i32":"i64";return[Number(w.getValue(T,U)),Number(w.getValue(T+v,U))]}finally{w.stackRestore(k)}},Di=(f,w)=>{let k=ue(),v=k.stackSave(),T=0;try{let U=k.PTR_SIZE,H=k.stackAlloc(2*U);k._OrtGetInputOutputMetadata(f,w,H,H+U)!==0&&se("Can't get session input/output metadata.");let M=Number(k.getValue(H,"*"));T=Number(k.getValue(H+U,"*"));let B=k.HEAP32[T/4];if(B===0)return[M,0];let N=k.HEAPU32[T/4+1],j=[];for(let Y=0;Y<N;Y++){let K=Number(k.getValue(T+8+Y*U,"*"));j.push(K!==0?k.UTF8ToString(K):Number(k.getValue(T+8+(Y+N)*U,"*")))}return[M,B,j]}finally{k.stackRestore(v),T!==0&&k._OrtFree(T)}},Re=f=>{let w=ue(),k=w._malloc(f.byteLength);if(k===0)throw new Error(`Can't create a session. failed to allocate a buffer of size ${f.byteLength}.`);return w.HEAPU8.set(f,k),[k,f.byteLength]},Nt=async(f,w)=>{let k,v,T=ue();Array.isArray(f)?[k,v]=f:f.buffer===T.HEAPU8.buffer?[k,v]=[f.byteOffset,f.byteLength]:[k,v]=Re(f);let U=0,H=0,M=0,B=[],N=[],j=[];try{if([H,B]=await Tn(w),w?.externalData&&T.mountExternalData){let Se=[];for(let Be of w.externalData){let rt=typeof Be=="string"?Be:Be.path,ut=typeof Be=="string"?Be:Be.data;Se.push(_r(ut).then(lt=>{T.mountExternalData(rt,lt)}))}await Promise.all(Se)}for(let Se of w?.executionProviders??[])if((typeof Se=="string"?Se:Se.name)==="webnn"){if(T.shouldTransferToMLTensor=!1,typeof Se!="string"){let Be=Se,rt=Be?.context,ut=Be?.gpuDevice,lt=Be?.deviceType,Sr=Be?.powerPreference;rt?T.currentContext=rt:ut?T.currentContext=await T.webnnCreateMLContext(ut):T.currentContext=await T.webnnCreateMLContext({deviceType:lt,powerPreference:Sr})}else T.currentContext=await T.webnnCreateMLContext();break}U=await T._OrtCreateSession(k,v,H),T.webgpuOnCreateSession?.(U),U===0&&se("Can't create a session."),T.jsepOnCreateSession?.(),T.currentContext&&(T.webnnRegisterMLContext(U,T.currentContext),T.currentContext=void 0,T.shouldTransferToMLTensor=!0);let[Y,K]=Pi(U),te=!!w?.enableGraphCapture,he=[],Ne=[],ze=[],we=[],be=[];for(let Se=0;Se<Y;Se++){let[Be,rt,ut]=Di(U,Se);Be===0&&se("Can't get an input name."),N.push(Be);let lt=T.UTF8ToString(Be);he.push(lt),ze.push(rt===0?{name:lt,isTensor:!1}:{name:lt,isTensor:!0,type:Pt(rt),shape:ut})}for(let Se=0;Se<K;Se++){let[Be,rt,ut]=Di(U,Se+Y);Be===0&&se("Can't get an output name."),j.push(Be);let lt=T.UTF8ToString(Be);Ne.push(lt),we.push(rt===0?{name:lt,isTensor:!1}:{name:lt,isTensor:!0,type:Pt(rt),shape:ut})}return or.set(U,[U,N,j,null,te,!1]),[U,he,Ne,ze,we]}catch(Y){throw N.forEach(K=>T._OrtFree(K)),j.forEach(K=>T._OrtFree(K)),M!==0&&T._OrtReleaseBinding(M)!==0&&se("Can't release IO binding."),U!==0&&T._OrtReleaseSession(U)!==0&&se("Can't release session."),Y}finally{T._free(k),H!==0&&T._OrtReleaseSessionOptions(H)!==0&&se("Can't release session options."),B.forEach(Y=>T._free(Y)),T.unmountExternalData?.()}},Bi=f=>{let w=ue(),k=or.get(f);if(!k)throw new Error(`cannot release session. invalid session id: ${f}`);let[v,T,U,H,M]=k;H&&(M&&w._OrtClearBoundOutputs(H.handle)!==0&&se("Can't clear bound outputs."),w._OrtReleaseBinding(H.handle)!==0&&se("Can't release IO binding.")),w.jsepOnReleaseSession?.(f),w.webnnOnReleaseSession?.(f),w.webgpuOnReleaseSession?.(f),T.forEach(B=>w._OrtFree(B)),U.forEach(B=>w._OrtFree(B)),w._OrtReleaseSession(v)!==0&&se("Can't release session."),or.delete(f)},jt=new Map,F=1,Kt=new Map,In=f=>{let w=ue(),k=w._malloc(f.byteLength);if(k===0)throw new Error(`Can't create a LoRA adapter. failed to allocate a buffer of size ${f.byteLength}.`);try{w.HEAPU8.set(f,k);let v=w._OrtCreateLoraAdapter(k,f.byteLength);v===0&&se("Can't create a LoRA adapter.");let T=F++;return jt.set(T,v),T}finally{w._free(k)}},Cn=f=>{let w=ue(),k=jt.get(f);if(k===void 0)throw new Error(`cannot release LoRA adapter. invalid adapter id: ${f}`);if(Kt.has(f))throw new Error(`cannot release LoRA adapter. the adapter is used by a run in progress. adapter id: ${f}`);w._OrtReleaseLoraAdapter(k)!==0&&se("Can't release LoRA adapter."),jt.delete(f)},Ui=async(f,w,k,v,T,U,H=!1)=>{if(!f){w.push(0);return}let M=ue(),B=M.PTR_SIZE,N=f[0],j=f[1],Y=f[3],K=Y,te,he;if(N==="string"&&(Y==="gpu-buffer"||Y==="ml-tensor"))throw new Error("String tensor is not supported on GPU.");if(H&&Y!=="gpu-buffer")throw new Error(`External buffer must be provided for input/output index ${U} when enableGraphCapture is true.`);if(Y==="gpu-buffer"){let we=f[2].gpuBuffer;he=Dt(Mt(N),j);{let be=M.jsepRegisterBuffer;if(!be)throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');te=be(v,U,we,he)}}else if(Y==="ml-tensor"){let we=f[2].mlTensor;he=Dt(Mt(N),j);let be=M.webnnRegisterMLTensor;if(!be)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');te=be(v,we,Mt(N),j)}else{let we=f[2];if(Array.isArray(we)){he=B*we.length,te=M._malloc(he),k.push(te);for(let be=0;be<we.length;be++){if(typeof we[be]!="string")throw new TypeError(`tensor data at index ${be} is not a string`);M.setValue(te+be*B,et(we[be],k),"*")}}else{let be=M.webnnIsGraphInput,Se=M.webnnIsGraphOutput;if(N!=="string"&&be&&Se){let Be=M.UTF8ToString(T);if(be(v,Be)||Se(v,Be)){let rt=Mt(N);he=Dt(rt,j),K="ml-tensor";let ut=M.webnnCreateTemporaryTensor,lt=M.webnnUploadTensor;if(!ut||!lt)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');let Sr=await ut(v,rt,j);lt(Sr,new Uint8Array(we.buffer,we.byteOffset,we.byteLength)),te=Sr}else he=we.byteLength,te=M._malloc(he),k.push(te),M.HEAPU8.set(new Uint8Array(we.buffer,we.byteOffset,he),te)}else he=we.byteLength,te=M._malloc(he),k.push(te),M.HEAPU8.set(new Uint8Array(we.buffer,we.byteOffset,he),te)}}let Ne=M.stackSave(),ze=M.stackAlloc(4*j.length);try{j.forEach((be,Se)=>M.setValue(ze+Se*B,be,B===4?"i32":"i64"));let we=M._OrtCreateTensor(Mt(N),te,he,ze,j.length,Ri(K));we===0&&se(`Can't create tensor for input/output. session=${v}, index=${U}.`),w.push(we)}finally{M.stackRestore(Ne)}},ye=async(f,w,k,v,T,U,H=[])=>{let M=ue(),B=M.PTR_SIZE,N=or.get(f);if(!N)throw new Error(`cannot run inference. invalid session id: ${f}`);let j=N[0],Y=N[1],K=N[2],te=N[3],he=N[4],Ne=N[5],ze=[];if(H.length>0){if(te)throw new Error("LoRA adapters are not supported for a session that uses IO binding, e.g. when an output is preferred to be on GPU, or when the WebNN execution provider produces an output.");for(let qe of H){let vt=jt.get(qe);if(vt===void 0)throw new Error(`cannot run inference. invalid LoRA adapter id: ${qe}`);ze.push(vt)}}let we=w.length,be=v.length,Se=0,Be=[],rt=[],ut=[],lt=[],Sr=[],ms=M.stackSave(),Pn=M.stackAlloc(we*B),Dn=M.stackAlloc(we*B),Hi=M.stackAlloc(be*B),Bn=M.stackAlloc(be*B);try{for(let Ce of H)Kt.set(Ce,(Kt.get(Ce)??0)+1);[Se,Be]=vn(U,ze),yt("wasm prepareInputOutputTensor");for(let Ce=0;Ce<we;Ce++)await Ui(k[Ce],rt,lt,f,Y[w[Ce]],w[Ce],he);for(let Ce=0;Ce<be;Ce++)await Ui(T[Ce],ut,lt,f,K[v[Ce]],we+v[Ce],he);wt("wasm prepareInputOutputTensor");for(let Ce=0;Ce<we;Ce++)M.setValue(Pn+Ce*B,rt[Ce],"*"),M.setValue(Dn+Ce*B,Y[w[Ce]],"*");for(let Ce=0;Ce<be;Ce++)M.setValue(Hi+Ce*B,ut[Ce],"*"),M.setValue(Bn+Ce*B,K[v[Ce]],"*");M.jsepOnRunStart?.(j),M.webnnOnRunStart?.(j);let qe;qe=await M._OrtRun(j,Dn,Pn,we,Bn,be,Hi,Se),qe!==0&&se("failed to call OrtRun().");let vt=[],Un=[];yt("wasm ProcessOutputTensor");for(let Ce=0;Ce<be;Ce++){let Vt=Number(M.getValue(Hi+Ce*B,"*"));if(Vt===ut[Ce]||Sr.includes(ut[Ce])){vt.push(T[Ce]),Vt!==ut[Ce]&&M._OrtReleaseTensor(Vt)!==0&&se("Can't release tensor.");continue}let gs=M.stackSave(),tr=M.stackAlloc(4*B),bi=!1,dt,Ct=0;try{M._OrtGetTensorData(Vt,tr,tr+B,tr+2*B,tr+3*B)!==0&&se(`Can't access output tensor data on index ${Ce}.`);let ji=B===4?"i32":"i64",Ki=Number(M.getValue(tr,ji));Ct=M.getValue(tr+B,"*");let Bt=M.getValue(tr+B*2,"*"),ys=Number(M.getValue(tr+B*3,ji)),Wt=[];for(let pt=0;pt<ys;pt++)Wt.push(Number(M.getValue(Bt+pt*B,ji)));M._OrtFree(Bt)!==0&&se("Can't free memory for tensor dims.");let Qt=Wt.reduce((pt,Xe)=>pt*Xe,1);dt=Pt(Ki);let Tt=te?.outputPreferredLocations[v[Ce]];if(dt==="string"){if(Tt==="gpu-buffer"||Tt==="ml-tensor")throw new Error("String tensor is not supported on GPU.");let pt=[];for(let Xe=0;Xe<Qt;Xe++){let Zt=M.getValue(Ct+Xe*B,"*"),ws=M.getValue(Ct+(Xe+1)*B,"*"),bs=Xe===Qt-1?void 0:ws-Zt;pt.push(M.UTF8ToString(Zt,bs))}vt.push([dt,Wt,pt,"cpu"])}else if(Tt==="gpu-buffer"&&Qt>0){let pt=M.jsepGetBuffer;if(!pt)throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');let Xe=pt(Ct),Zt=Dt(Ki,Qt);if(Zt===void 0||!pi(dt))throw new Error(`Unsupported data type: ${dt}`);bi=!0,vt.push([dt,Wt,{gpuBuffer:Xe,download:M.jsepCreateDownloader(Xe,Zt,dt),dispose:()=>{M._OrtReleaseTensor(Vt)!==0&&se("Can't release tensor.")}},"gpu-buffer"])}else if(Tt==="ml-tensor"&&Qt>0){let pt=M.webnnEnsureTensor,Xe=M.webnnIsGraphInputOutputTypeSupported;if(!pt||!Xe)throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');if(Dt(Ki,Qt)===void 0||!ci(dt))throw new Error(`Unsupported data type: ${dt}`);if(!Xe(f,dt,!1))throw new Error(`preferredLocation "ml-tensor" for ${dt} output is not supported by current WebNN Context.`);let Zt=await pt(f,Ct,Ki,Wt,!1);bi=!0,vt.push([dt,Wt,{mlTensor:Zt,download:M.webnnCreateMLTensorDownloader(Ct,dt),dispose:()=>{M.webnnReleaseTensorId(Ct),M._OrtReleaseTensor(Vt)}},"ml-tensor"])}else if(Tt==="ml-tensor-cpu-output"&&Qt>0){let pt=M.webnnCreateMLTensorDownloader(Ct,dt)(),Xe=vt.length;bi=!0,Un.push((async()=>{let Zt=[Xe,await pt];return M.webnnReleaseTensorId(Ct),M._OrtReleaseTensor(Vt),Zt})()),vt.push([dt,Wt,[],"cpu"])}else{let pt=li(dt),Xe=new pt(Qt);new Uint8Array(Xe.buffer,Xe.byteOffset,Xe.byteLength).set(M.HEAPU8.subarray(Ct,Ct+Xe.byteLength)),vt.push([dt,Wt,Xe,"cpu"])}}finally{M.stackRestore(gs),dt==="string"&&Ct&&M._free(Ct),bi||M._OrtReleaseTensor(Vt)}}te&&!he&&(M._OrtClearBoundOutputs(te.handle)!==0&&se("Can't clear bound outputs."),or.set(f,[j,Y,K,te,he,!1]));for(let[Ce,Vt]of await Promise.all(Un))vt[Ce][2]=Vt;return wt("wasm ProcessOutputTensor"),vt}finally{M.webnnOnRunEnd?.(j),M.stackRestore(ms),rt.forEach(qe=>M._OrtReleaseTensor(qe)),ut.forEach(qe=>M._OrtReleaseTensor(qe)),lt.forEach(qe=>M._free(qe)),Se!==0&&M._OrtReleaseRunOptions(Se),Be.forEach(qe=>M._free(qe));for(let qe of H){let vt=Kt.get(qe)-1;vt===0?Kt.delete(qe):Kt.set(qe,vt)}}},fi=f=>{let w=ue(),k=or.get(f);if(!k)throw new Error("invalid session id");let v=k[0],T=w._OrtEndProfiling(v);T===0&&se("Can't get an profile file name."),w._OrtFree(T)},Fi=f=>{let w=[];for(let k of f){let v=k[2];!Array.isArray(v)&&"buffer"in v&&w.push(v.buffer)}return w}}),qt,It,vr,$r,Rr,zr,mi,Mr,ur,lr,ps,Pr,An,On,cs,Ni,qi,gi,yi,Rn,Vi=S(()=>{"use strict";st(),Li(),zt(),ni(),hi(),qt=()=>!!ne.wasm.proxy&&typeof document<"u",vr=!1,$r=!1,Rr=!1,Mr=new Map,ur=(f,w)=>{let k=Mr.get(f);k?k.push(w):Mr.set(f,[w])},lr=()=>{if(vr||!$r||Rr||!It)throw new Error("worker not ready")},ps=f=>{switch(f.data.type){case"init-wasm":vr=!1,f.data.err?(Rr=!0,mi[1](f.data.err)):($r=!0,mi[0]()),zr&&(URL.revokeObjectURL(zr),zr=void 0);break;case"init-ep":case"copy-from":case"create":case"release":case"run":case"end-profiling":{let w=Mr.get(f.data.type);f.data.err?w.shift()[1](f.data.err):w.shift()[0](f.data.out);break}default:}},Pr=async()=>{if(!$r){if(vr)throw new Error("multiple calls to 'initWasm()' detected.");if(Rr)throw new Error("previous call to 'initWasm()' failed.");if(vr=!0,qt())return new Promise((f,w)=>{It?.terminate(),gn().then(([k,v])=>{try{It=v,It.onerror=U=>w(U),It.onmessage=ps,mi=[f,w];let T={type:"init-wasm",in:ne};if(!T.in.wasm.wasmPaths&&k){let U=ei();U&&(T.in.wasm.wasmPaths=U)}It.postMessage(T),zr=k}catch(T){w(T)}},w)});try{await oi(ne.wasm),await zi(ne),$r=!0}catch(f){throw Rr=!0,f}finally{vr=!1}}},An=async f=>{if(qt())return lr(),new Promise((w,k)=>{ur("init-ep",[w,k]);let v={type:"init-ep",in:{epName:f,env:ne}};It.postMessage(v)});await Mi(ne,f)},On=async f=>qt()?(lr(),new Promise((w,k)=>{ur("copy-from",[w,k]);let v={type:"copy-from",in:{buffer:f}};It.postMessage(v,[f.buffer])})):Re(f),cs=async(f,w)=>{if(qt()){if(w?.preferredOutputLocation)throw new Error('session option "preferredOutputLocation" is not supported for proxy.');return lr(),new Promise((k,v)=>{ur("create",[k,v]);let T={type:"create",in:{model:f,options:{...w}}},U=[];f instanceof Uint8Array&&U.push(f.buffer),It.postMessage(T,U)})}else return Nt(f,w)},Ni=async f=>{if(qt())return lr(),new Promise((w,k)=>{ur("release",[w,k]);let v={type:"release",in:f};It.postMessage(v)});Bi(f)},qi=async f=>{if(qt())throw new Error("LoRA adapter is not supported for proxy.");let w=typeof f=="string"?await _r(f):f;return In(w)},gi=async f=>{if(qt())throw new Error("LoRA adapter is not supported for proxy.");Cn(f)},yi=async(f,w,k,v,T,U,H)=>{if(qt()){if(H.length>0)throw new Error("LoRA adapter is not supported for proxy.");if(k.some(M=>M[3]!=="cpu"))throw new Error("input tensor on GPU is not supported for proxy.");if(T.some(M=>M))throw new Error("pre-allocated output tensor is not supported for proxy.");return lr(),new Promise((M,B)=>{ur("run",[M,B]);let N=k,j={type:"run",in:{sessionId:f,inputIndices:w,inputs:N,outputIndices:v,options:U}};It.postMessage(j,Fi(N))})}else return ye(f,w,k,v,T,U,H)},Rn=async f=>{if(qt())return lr(),new Promise((w,k)=>{ur("end-profiling",[w,k]);let v={type:"end-profiling",in:f};It.postMessage(v)});fi(f)}}),wi,Wi=S(()=>{"use strict";st(),Vi(),wi=class{async loadAdapter(f){Ze(),this.adapterId=await qi(f),Ke()}async dispose(){return gi(this.adapterId)}}}),Gi,zn,hs,fs=S(()=>{"use strict";st(),Wi(),Vi(),ce(),Xr(),hi(),Gi=(f,w)=>{switch(f.location){case"cpu":return[f.type,f.dims,f.data,"cpu"];case"gpu-buffer":return[f.type,f.dims,{gpuBuffer:f.gpuBuffer},"gpu-buffer"];case"ml-tensor":return[f.type,f.dims,{mlTensor:f.mlTensor},"ml-tensor"];default:throw new Error(`invalid data location: ${f.location} for ${w()}`)}},zn=f=>{switch(f[3]){case"cpu":return new Je(f[0],f[2],f[1]);case"gpu-buffer":{let w=f[0];if(!pi(w))throw new Error(`not supported data type: ${w} for deserializing GPU tensor`);let{gpuBuffer:k,download:v,dispose:T}=f[2];return Je.fromGpuBuffer(k,{dataType:w,dims:f[1],download:v,dispose:T})}case"ml-tensor":{let w=f[0];if(!ci(w))throw new Error(`not supported data type: ${w} for deserializing MLTensor tensor`);let{mlTensor:k,download:v,dispose:T}=f[2];return Je.fromMLTensor(k,{dataType:w,dims:f[1],download:v,dispose:T})}default:throw new Error(`invalid data location: ${f[3]}`)}},hs=class{async fetchModelAndCopyToWasmMemory(f){return On(await _r(f))}async loadModel(f,w){Ze();let k;typeof f=="string"?k=await this.fetchModelAndCopyToWasmMemory(f):k=f,[this.sessionId,this.inputNames,this.outputNames,this.inputMetadata,this.outputMetadata]=await cs(k,w),Ke()}async dispose(){return Ni(this.sessionId)}async run(f,w,k,v=[]){Ze();let T=v.map(te=>{if(!(te instanceof wi))throw new Error("LoRA adapter was not created by the WebAssembly backend.");return te.adapterId}),U=[],H=[];Object.entries(f).forEach(te=>{let he=te[0],Ne=te[1],ze=this.inputNames.indexOf(he);if(ze===-1)throw new Error(`invalid input '${he}'`);U.push(Ne),H.push(ze)});let M=[],B=[];Object.entries(w).forEach(te=>{let he=te[0],Ne=te[1],ze=this.outputNames.indexOf(he);if(ze===-1)throw new Error(`invalid output '${he}'`);M.push(Ne),B.push(ze)});let N=U.map((te,he)=>Gi(te,()=>`input "${this.inputNames[H[he]]}"`)),j=M.map((te,he)=>te?Gi(te,()=>`output "${this.outputNames[B[he]]}"`):null),Y=await yi(this.sessionId,H,N,B,j,k,T),K={};for(let te=0;te<Y.length;te++)K[this.outputNames[B[te]]]=M[te]??zn(Y[te]);return Ke(),K}startProfiling(){}endProfiling(){Rn(this.sessionId)}}}),De,Qe=S(()=>{"use strict";De=f=>{if(f?.epContextDataRead)throw new Error('session option "epContextDataRead" is not supported by ONNX Runtime Web')}}),xr={};D(xr,{OnnxruntimeWebAssemblyBackend:()=>tt,initializeFlags:()=>Dr,wasmBackend:()=>at});var Dr,tt,at,pe=S(()=>{"use strict";st(),Wi(),Vi(),fs(),Qe(),Dr=()=>{(typeof ne.wasm.initTimeout!="number"||ne.wasm.initTimeout<0)&&(ne.wasm.initTimeout=0);let f=ne.wasm.simd;if(typeof f!="boolean"&&f!==void 0&&f!=="fixed"&&f!=="relaxed"&&(console.warn(`Property "env.wasm.simd" is set to unknown value "${f}". Reset it to \`false\` and ignore SIMD feature checking.`),ne.wasm.simd=!1),typeof ne.wasm.proxy!="boolean"&&(ne.wasm.proxy=!1),typeof ne.wasm.trace!="boolean"&&(ne.wasm.trace=!1),typeof ne.wasm.numThreads!="number"||!Number.isInteger(ne.wasm.numThreads)||ne.wasm.numThreads<=0)if(typeof self<"u"&&!self.crossOriginIsolated)ne.wasm.numThreads=1;else{let w=typeof navigator>"u"?R("node:os").cpus().length:navigator.hardwareConcurrency;ne.wasm.numThreads=Math.min(4,Math.ceil((w||1)/2))}},tt=class{async init(f){Dr(),await Pr(),await An(f)}async createInferenceSessionHandler(f,w){De(w);let k=new hs;return await k.loadModel(f,w),k}async createLoraAdapterHandler(f){let w=new wi;return await w.loadAdapter(f),w}},at=new tt}),He={};D(He,{InferenceSession:()=>Qr,LoraAdapter:()=>Zr,TRACE:()=>Ht,TRACE_EVENT_BEGIN:()=>yt,TRACE_EVENT_END:()=>wt,TRACE_FUNC_BEGIN:()=>Ze,TRACE_FUNC_END:()=>Ke,Tensor:()=>Je,default:()=>Br,env:()=>ne,registerBackend:()=>de}),st(),st(),st();var Mn="1.31.1",Br=un;{let f=(pe(),L(xr)).wasmBackend;de("cpu",f,10),de("wasm",f,10)}return Object.defineProperty(ne.versions,"web",{value:Mn,enumerable:!0}),L(He)})();typeof Vf=="object"&&typeof Xo=="object"&&(Xo.exports=cy)});var Hf=At(ht=>{"use strict";var hy=ht&&ht.__createBinding||(Object.create?(function(o,d,h,x){x===void 0&&(x=h);var R=Object.getOwnPropertyDescriptor(d,h);(!R||("get"in R?!d.__esModule:R.writable||R.configurable))&&(R={enumerable:!0,get:function(){return d[h]}}),Object.defineProperty(o,x,R)}):(function(o,d,h,x){x===void 0&&(x=h),o[x]=d[h]})),fy=ht&&ht.__setModuleDefault||(Object.create?(function(o,d){Object.defineProperty(o,"default",{enumerable:!0,value:d})}):function(o,d){o.default=d}),my=ht&&ht.__importStar||function(o){if(o&&o.__esModule)return o;var d={};if(o!=null)for(var h in o)h!=="default"&&Object.prototype.hasOwnProperty.call(o,h)&&hy(d,o,h);return fy(d,o),d};Object.defineProperty(ht,"__esModule",{value:!0});ht.MicVAD=ht.getDefaultRealTimeVADOptions=ht.ort=ht.DEFAULT_MODEL=void 0;var gy=my(Wf()),yy=js(),Yo=Zs(),Yt=en(),Oi=is(),Gf=Wo(),wy=Ho();ht.DEFAULT_MODEL="legacy";ht.ort=gy;var by="vad.worklet.bundle.min.js",_y={legacy:"silero_vad_legacy.onnx",v5:"silero_vad_v5.onnx",v6:"silero_vad_v6.onnx"},vy=o=>({...Yo.defaultFrameProcessorOptions,onFrameProcessed:()=>{},onVADMisfire:()=>{Yt.log.debug("VAD misfire")},onSpeechStart:()=>{Yt.log.debug("Detected speech start")},onSpeechEnd:()=>{Yt.log.debug("Detected speech end")},onSpeechRealStart:()=>{Yt.log.debug("Detected real speech start")},baseAssetPath:"./",onnxWASMBasePath:"./",model:o,workletOptions:{},getStream:async()=>await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!0,autoGainControl:!0,noiseSuppression:!0}}),pauseStream:async d=>{d.getTracks().forEach(h=>{h.stop()})},resumeStream:async()=>await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:!0,autoGainControl:!0,noiseSuppression:!0}}),ortConfig:d=>{d.env.logLevel="error"},startOnLoad:!0,processorType:"auto"});ht.getDefaultRealTimeVADOptions=vy;var $y=o=>"audioWorklet"in o&&typeof AudioWorkletNode=="function"?"AudioWorklet":"ScriptProcessor";async function xy(o,d,h,x,R){await h.audioWorklet.addModule(o),d.processorOptions={...d.processorOptions??{},frameSamples:x};let S=new AudioWorkletNode(h,"vad-helper-worklet",d);return S.port.onmessage=async D=>{let W=D.data;if(!(typeof W=="object"&&W&&"message"in W)){console.error("Invalid message event",W);return}switch(W.message){case Oi.Message.AudioFrame:{if(!("data"in W&&W.data instanceof ArrayBuffer)){console.log("Audio frame message has no data");return}let L=new Float32Array(W.data);await R(L);break}}},S}async function Sy(o,d,h){let x=new wy.Resampler({nativeSampleRate:o.sampleRate,targetSampleRate:16e3,targetFrameSize:d});Yt.log.debug("using script processor");let S=o.createScriptProcessor(4096,1,1),D=!1;return S.onaudioprocess=async W=>{if(!D){D=!0;try{let L=W.inputBuffer.getChannelData(0);W.outputBuffer.getChannelData(0).fill(0);let G=x.process(L);for(let Z of G)await h(Z)}catch(L){console.error("Error processing audio:",L)}finally{D=!1}}},S.connect(o.destination),S}var Jo=class o{constructor(d,h,x,R,S=!1,D=null,W=null,L=null,q=null,G=null,Z=null,de="uninitialized",Oe=!1){this.options=d,this.frameProcessor=h,this.model=x,this.frameSamples=R,this.listening=S,this.errored=D,this._stream=W,this._audioContext=L,this._vadNode=q,this._mediaStreamAudioSourceNode=G,this._audioProcessorAdapterType=Z,this.initializationState=de,this.ownsAudioContext=Oe,this.getAudioInstances=()=>{if(this._stream===null||this._audioContext===null||this._vadNode==null||this._mediaStreamAudioSourceNode==null)throw new Error("MicVAD has null stream, audio context, or processor adapter");return{stream:this._stream,audioContext:this._audioContext,vadNode:this._vadNode,mediaStreamAudioSourceNode:this._mediaStreamAudioSourceNode}},this.setErrored=oe=>{this.initializationState="errored",this.errored=oe},this.start=async()=>{switch(this.initializationState){case"uninitialized":{Yt.log.debug("initializing micVAD"),this.initializationState="initializing",this.frameProcessor.resume();try{this._stream=await this.options.getStream()}catch(oe){throw oe instanceof Error?this.setErrored(oe.message):this.setErrored(String(oe)),oe}if(this.options.audioContext?(console.log("using custom audio context"),this._audioContext=this.options.audioContext):(console.log("using default audio context"),this._audioContext=new AudioContext,this.ownsAudioContext=!0),!this._audioContext)throw this.setErrored("Audio context is null"),Error("Audio context is null");switch(this._audioProcessorAdapterType=this.options.processorType=="auto"?$y(this._audioContext):this.options.processorType,this._audioProcessorAdapterType){case"AudioWorklet":this._vadNode=await xy(this.options.baseAssetPath+by,this.options.workletOptions,this._audioContext,this.frameSamples,this.processFrame);break;case"ScriptProcessor":this._vadNode=await Sy(this._audioContext,this.frameSamples,this.processFrame);break;default:throw new Error(`Unsupported audio processor adapter type: ${this._audioProcessorAdapterType}`)}this._mediaStreamAudioSourceNode=new MediaStreamAudioSourceNode(this._audioContext,{mediaStream:this._stream}),this._mediaStreamAudioSourceNode.connect(this._vadNode),Yt.log.debug("started micVAD"),this.listening=!0,this.initializationState="initialized";break}case"initializing":{Yt.log.warn("start called while initializing");break}case"initialized":{if(this.listening)return;this.listening=!0,this.frameProcessor.resume();let{stream:oe,audioContext:Te,vadNode:Pe}=this.getAudioInstances();this._stream=await this.options.resumeStream(oe);let Ie=new MediaStreamAudioSourceNode(Te,{mediaStream:this._stream});this._mediaStreamAudioSourceNode=Ie,Ie.connect(Pe);break}case"destroyed":{Yt.log.warn("start called after destroyed");break}case"errored":{Yt.log.error("start called after errored");break}default:{Yt.log.warn("weird initialization state");break}}},this.pause=async()=>{if(!this.listening)return;this.listening=!1;let{stream:oe,mediaStreamAudioSourceNode:Te}=this.getAudioInstances();await this.options.pauseStream(oe),Te.disconnect(),this.frameProcessor.pause(this.handleFrameProcessorEvent)},this.destroy=async()=>{Yt.log.debug("destroy called"),this.initializationState="destroyed";let{vadNode:oe}=this.getAudioInstances();oe instanceof AudioWorkletNode&&oe.port.postMessage(Oi.Message.SpeechStop),this.listening&&await this.pause(),await this.model.release(),this.ownsAudioContext&&await this._audioContext?.close()},this.setOptions=oe=>{this.frameProcessor.setOptions(oe)},this.processFrame=async oe=>{await this.frameProcessor.process(oe,this.handleFrameProcessorEvent)},this.handleFrameProcessorEvent=oe=>{switch(oe.msg){case Oi.Message.FrameProcessed:this.options.onFrameProcessed(oe.probs,oe.frame);break;case Oi.Message.SpeechStart:this.options.onSpeechStart();break;case Oi.Message.SpeechRealStart:this.options.onSpeechRealStart();break;case Oi.Message.VADMisfire:this.options.onVADMisfire();break;case Oi.Message.SpeechEnd:this.options.onSpeechEnd(oe.audio);break}}}static async new(d={}){let h={...(0,ht.getDefaultRealTimeVADOptions)(d.model??ht.DEFAULT_MODEL),...d};(0,Yo.validateOptions)(h),ht.ort.env.wasm.wasmPaths=h.onnxWASMBasePath,h.ortConfig!==void 0&&h.ortConfig(ht.ort);let x=h.baseAssetPath+_y[h.model],R=h.model==="legacy"?Gf.SileroLegacy.new:Gf.Silero.new,S;try{S=await R(ht.ort,()=>(0,yy.defaultModelFetcher)(x))}catch(G){throw console.error(`Encountered an error while loading model file ${x}`),G}let D=h.model==="legacy"?1536:512,W=D/16,L=new Yo.FrameProcessor(S.process,S.reset_state,{positiveSpeechThreshold:h.positiveSpeechThreshold,negativeSpeechThreshold:h.negativeSpeechThreshold,redemptionMs:h.redemptionMs,preSpeechPadMs:h.preSpeechPadMs,minSpeechMs:h.minSpeechMs,submitUserSpeechOnPause:h.submitUserSpeechOnPause},W),q=new o(h,L,S,D);if(h.startOnLoad)try{await q.start()}catch(G){throw console.error("Error starting micVad",G),G}return q}};ht.MicVAD=Jo});var jf=At(mt=>{"use strict";Object.defineProperty(mt,"__esModule",{value:!0});mt.getDefaultRealTimeVADOptions=mt.MicVAD=mt.DEFAULT_MODEL=mt.utils=mt.NonRealTimeVAD=mt.Message=mt.FrameProcessor=mt.defaultModelFetcher=mt.baseAssetPath=void 0;var Ey=Lo();Object.defineProperty(mt,"baseAssetPath",{enumerable:!0,get:function(){return Ey.baseAssetPath}});var Ty=js();Object.defineProperty(mt,"defaultModelFetcher",{enumerable:!0,get:function(){return Ty.defaultModelFetcher}});var ky=Zs();Object.defineProperty(mt,"FrameProcessor",{enumerable:!0,get:function(){return ky.FrameProcessor}});var Iy=is();Object.defineProperty(mt,"Message",{enumerable:!0,get:function(){return Iy.Message}});var Cy=Ff();Object.defineProperty(mt,"NonRealTimeVAD",{enumerable:!0,get:function(){return Cy.NonRealTimeVAD}});var ra=Lf();mt.utils={audioFileToArray:ra.audioFileToArray,minFramesForTargetMS:ra.minFramesForTargetMS,arrayBufferToBase64:ra.arrayBufferToBase64,encodeWAV:ra.encodeWAV};var eu=Hf();Object.defineProperty(mt,"DEFAULT_MODEL",{enumerable:!0,get:function(){return eu.DEFAULT_MODEL}});Object.defineProperty(mt,"MicVAD",{enumerable:!0,get:function(){return eu.MicVAD}});Object.defineProperty(mt,"getDefaultRealTimeVADOptions",{enumerable:!0,get:function(){return eu.getDefaultRealTimeVADOptions}})});var yg={setTimeout:(o,d)=>setTimeout(o,d),clearTimeout:o=>clearTimeout(o),setInterval:(o,d)=>setInterval(o,d),clearInterval:o=>clearInterval(o)},wg=class{#e=yg;#t=!1;setTimeoutProvider(o){this.#e=o}setTimeout(o,d){return this.#e.setTimeout(o,d)}clearTimeout(o){this.#e.clearTimeout(o)}setInterval(o,d){return this.#e.setInterval(o,d)}clearInterval(o){this.#e.clearInterval(o)}},cr=new wg;function Wh(o){setTimeout(o,0)}var Io=typeof window>"u"||"Deno"in globalThis;function gt(){}function jh(o,d){return typeof o=="function"?o(d):o}function Rs(o){return typeof o=="number"&&o>=0&&o!==1/0}function zs(o,d){return Math.max(o+(d||0)-Date.now(),0)}function je(o,d){return typeof o=="function"?o(d):o}function Ms(o,d){let{type:h="all",exact:x,fetchStatus:R,predicate:S,queryKey:D,stale:W}=o;if(D){if(x){if(d.queryHash!==Yn(D,d.options))return!1}else if(!Nr(d.queryKey,D))return!1}if(h!=="all"){let L=d.isActive();if(h==="active"&&!L||h==="inactive"&&L)return!1}return!(typeof W=="boolean"&&d.isStale()!==W||R&&R!==d.state.fetchStatus||S&&!S(d))}function Ps(o,d){let{exact:h,status:x,predicate:R,mutationKey:S}=o;if(S){if(!d.options.mutationKey)return!1;if(h){if(Ci(d.options.mutationKey)!==Ci(S))return!1}else if(!Nr(d.options.mutationKey,S))return!1}return!(x&&d.state.status!==x||R&&!R(d))}function Yn(o,d){return(d?.queryKeyHashFn||Ci)(o)}function Ci(o){return JSON.stringify(o,(d,h)=>ko(h)?Object.keys(h).sort().reduce((x,R)=>(x[R]=h[R],x),{}):h)}function Nr(o,d){if(o===d)return!0;if(typeof o!=typeof d)return!1;if(o&&d&&typeof o=="object"&&typeof d=="object"){if(Array.isArray(o)&&Array.isArray(d)){if(d.length>o.length)return!1;for(let x=0;x<d.length;x++)if(!Nr(o[x],d[x]))return!1;return!0}let h=Object.keys(d);for(let x of h)if(!Nr(o[x],d[x]))return!1;return!0}return!1}var Kh=Object.prototype.hasOwnProperty;function Co(o,d,h=0){if(o===d)return o;if(h>500)return d;let x=Gh(o)&&Gh(d);if(!x&&!(ko(o)&&ko(d)))return d;let R=(x?o:Object.keys(o)).length,S=x?d:Object.keys(d),D=S.length,W=x?new Array(D):{},L=0;for(let q=0;q<D;q++){let G=x?q:S[q],Z=o[G],de=d[G];if(Z===de){W[G]=Z,(x?q<R:Kh.call(o,G))&&L++;continue}if(Z===null||de===null||typeof Z!="object"||typeof de!="object"){W[G]=de;continue}let Oe=Co(Z,de,h+1);W[G]=Oe,Oe===Z&&L++}return R===D&&L===R?o:W}function Ds(o,d){if(!d||Object.keys(o).length!==Object.keys(d).length)return!1;for(let h of Object.keys(o))if(!Kh.call(d,h)||o[h]!==d[h])return!1;return!0}function Gh(o){return Array.isArray(o)&&o.length===Object.keys(o).length}function ko(o){if(!Hh(o))return!1;let d=Object.getPrototypeOf(o),h=d?.constructor;if(h===void 0)return!0;if(typeof h!="function")return!1;let x=h.prototype;return!(!Hh(x)||!x.hasOwnProperty("isPrototypeOf")||d!==Object.prototype)}function Hh(o){return Object.prototype.toString.call(o)==="[object Object]"}function Qh(o){return new Promise(d=>{cr.setTimeout(d,o)})}function Jn(o,d,h){return typeof h.structuralSharing=="function"?h.structuralSharing(o,d):h.structuralSharing!==!1?Co(o,d):d}function Zh(o,d,h=0){let x=[...o,d];return h&&x.length>h?x.slice(-h):x}function Xh(o,d,h=0){let x=[d,...o];return h&&x.length>h?x.slice(0,h):x}var qr=Symbol();function Bs(o,d){return!o.queryFn&&d?.initialPromise?()=>d.initialPromise:!o.queryFn||o.queryFn===qr?()=>Promise.reject(new Error(`Missing queryFn: '${o.queryHash}'`)):o.queryFn}var es=Symbol();function Yh(o,d,h,x){let R=!1,S;return Object.defineProperties(o,{[es]:{value:x},signal:{enumerable:!0,get:()=>(S??=d(),R||(R=!0,S.aborted?h():S.addEventListener("abort",h,{once:!0})),S)}}),o}var bg=()=>Io,Zi=()=>bg();var hr=class{constructor(){this.listeners=new Set,this.subscribe=this.subscribe.bind(this)}subscribe(o){return this.listeners.add(o),this.onSubscribe(),()=>{this.listeners.delete(o),this.onUnsubscribe()}}hasListeners(){return this.listeners.size>0}onSubscribe(){}onUnsubscribe(){}};var _g=class extends hr{#e;#t;#r;constructor(){super(),this.#r=o=>{if(typeof window<"u"&&window.addEventListener){let d=()=>o();return window.addEventListener("visibilitychange",d,!1),()=>{window.removeEventListener("visibilitychange",d)}}}}onSubscribe(){this.#t||this.setEventListener(this.#r)}onUnsubscribe(){this.hasListeners()||(this.#t?.(),this.#t=void 0)}setEventListener(o){this.#r=o,this.#t?.(),this.#t=o(d=>{typeof d=="boolean"?this.setFocused(d):this.onFocus()})}setFocused(o){this.#e!==o&&(this.#e=o,this.onFocus())}onFocus(){let o=this.isFocused();this.listeners.forEach(d=>{d(o)})}isFocused(){return typeof this.#e=="boolean"?this.#e:globalThis.document?.visibilityState!=="hidden"}},Xi=new _g;var vg=Wh;function $g(){let o=[],d=0,h=W=>{W()},x=W=>{W()},R=vg,S=W=>{d?o.push(W):R(()=>{h(W)})},D=()=>{let W=o;o=[],W.length&&R(()=>{x(()=>{W.forEach(L=>{h(L)})})})};return{batch:W=>{let L;d++;try{L=W()}finally{d--,d||D()}return L},batchCalls:W=>(...L)=>{S(()=>{W(...L)})},schedule:S,setNotifyFunction:W=>{h=W},setBatchNotifyFunction:W=>{x=W},setScheduler:W=>{R=W}}}var ot=$g();var xg=class extends hr{#e=!0;#t;#r;constructor(){super(),this.#r=o=>{if(typeof window<"u"&&window.addEventListener){let d=()=>o(!0),h=()=>o(!1);return window.addEventListener("online",d,!1),window.addEventListener("offline",h,!1),()=>{window.removeEventListener("online",d),window.removeEventListener("offline",h)}}}}onSubscribe(){this.#t||this.setEventListener(this.#r)}onUnsubscribe(){this.hasListeners()||(this.#t?.(),this.#t=void 0)}setEventListener(o){this.#r=o,this.#t?.(),this.#t=o(this.setOnline.bind(this))}setOnline(o){this.#e!==o&&(this.#e=o,this.listeners.forEach(d=>{d(o)}))}isOnline(){return this.#e}},Yi=new xg;function Sg(o){return Math.min(1e3*2**o,3e4)}function Ao(o){return(o??"online")==="online"?Yi.isOnline():!0}var Us=class extends Error{constructor(o){super("CancelledError"),this.revert=o?.revert,this.silent=o?.silent}};function Fs(o){let d=!1,h=0,x,R="pending",S,D,W=new Promise((Fe,Ye)=>{S=Fe,D=Ye});W.catch(gt);let L=()=>R!=="pending",q=Fe=>{if(!L()){let Ye=new Us(Fe);Te(Ye),o.onCancel?.(Ye)}},G=()=>{d=!0},Z=()=>{d=!1},de=()=>Xi.isFocused()&&(o.networkMode==="always"||Yi.isOnline())&&o.canRun(),Oe=()=>Ao(o.networkMode)&&o.canRun(),oe=Fe=>{L()||(x?.(),R="resolved",S(Fe))},Te=Fe=>{L()||(x?.(),R="rejected",D(Fe))},Pe=Fe=>new Promise(Ye=>{x=$e=>{(L()||Fe())&&Ye($e)},o.onPause?.()}).then(()=>{x=void 0,L()||o.onContinue?.()}),Ie=()=>{if(L())return;let Fe,Ye=h===0?o.initialPromise:void 0;try{Fe=Ye??o.fn()}catch($e){Fe=Promise.reject($e)}Promise.resolve(Fe).then(oe).catch($e=>{if(L())return;let X=o.retry??(Zi()?0:3),Me=o.retryDelay??Sg,ne=typeof Me=="function"?Me(h,$e):Me,mr=X===!0||typeof X=="number"&&h<X||typeof X=="function"&&X(h,$e);if(d||!mr){Te($e);return}h++,o.onFail?.(h,$e),Qh(ne).then(()=>L()||de()?void 0:Pe(de)).then(()=>{d?Te($e):Ie()})})};return{promise:W,status:()=>R,cancel:q,continue:()=>(x?.(),W),cancelRetry:G,continueRetry:Z,canStart:Oe,start:()=>(Oe()?Ie():Pe(Oe).then(Ie),W)}}var Ls=class{#e;destroy(){this.clearGcTimeout()}scheduleGc(){this.clearGcTimeout(),Rs(this.gcTime)&&(this.#e=cr.setTimeout(()=>{this.optionalRemove()},this.gcTime))}updateGcTime(o){this.gcTime=Math.max(this.gcTime||0,o??(Zi()?1/0:3e5))}clearGcTimeout(){this.#e!==void 0&&(cr.clearTimeout(this.#e),this.#e=void 0)}};function ef(o){return{onFetch:(d,h)=>{let x=d.options,R=d.fetchOptions?.meta?.fetchMore?.direction,S=d.state.data?.pages||[],D=d.state.data?.pageParams||[],W={pages:[],pageParams:[]},L=0,q=async()=>{let G=!1,Z=d,de=Te=>{Yh(Te,()=>d.signal,()=>G=!0,Z[es])},Oe=Bs(d.options,d.fetchOptions),oe=async(Te,Pe,Ie)=>{if(G)return Promise.reject(d.signal.reason);if(Pe==null&&Te.pages.length)return Promise.resolve(Te);let Ye=(()=>{let ne={client:d.client,queryKey:d.queryKey,pageParam:Pe,direction:Ie?"backward":"forward",meta:d.options.meta};return de(ne),ne})(),$e=await Oe(Ye),{maxPages:X}=d.options,Me=Ie?Xh:Zh;return{pages:Me(Te.pages,$e,X),pageParams:Me(Te.pageParams,Pe,X)}};if(R&&S.length){let Te=R==="backward",Pe=Te?Eg:Jh,Ie={pages:S,pageParams:D};W=await oe(Ie,Pe(x,Ie),Te)}else{let Te=o??S.length;do{let Pe=L===0?D[0]===void 0?x.initialPageParam:D[0]:Jh(x,W);if(L>0&&Pe==null)break;W=await oe(W,Pe),L++}while(L<Te)}return W};d.options.persister?d.fetchFn=()=>d.options.persister?.(q,{client:d.client,queryKey:d.queryKey,meta:d.options.meta,signal:d.signal},h):d.fetchFn=q}}}function Jh(o,{pages:d,pageParams:h}){let x=d.length-1;return d.length>0?o.getNextPageParam(d[x],d,h[x],h):void 0}function Eg(o,{pages:d,pageParams:h}){return d.length>0?o.getPreviousPageParam?.(d[0],d,h[0],h):void 0}var nf=class extends Ls{#e;#t;#r;#i;#s;#n;#a;#u;#l;constructor(o){super(),this.#l=!1,this.#u=o.defaultOptions,this.setOptions(o.options),this.observers=[],this.#s=o.client,this.#i=this.#s.getQueryCache(),this.queryKey=o.queryKey,this.queryHash=o.queryHash,this.#t=rf(this.options),this.state=o.state??this.#t,this.scheduleGc()}get meta(){return this.options.meta}get queryType(){return this.#e}get promise(){return this.#n?.promise}setOptions(o){if(this.options={...this.#u,...o},o?._type&&(this.#e=o._type),this.updateGcTime(this.options.gcTime),this.state&&this.state.data===void 0){let d=rf(this.options);d.data!==void 0&&(this.setState(tf(d.data,d.dataUpdatedAt)),this.#t=d)}}optionalRemove(){!this.observers.length&&this.state.fetchStatus==="idle"&&this.#i.remove(this)}setData(o,d){let h=Jn(this.state.data,o,this.options);return this.#o({data:h,type:"success",dataUpdatedAt:d?.updatedAt,manual:d?.manual}),h}setState(o){this.#o({type:"setState",state:o})}cancel(o){let d=this.#n?.promise;return this.#n?.cancel(o),d?d.then(gt).catch(gt):Promise.resolve()}destroy(){super.destroy(),this.cancel({silent:!0})}get resetState(){return this.#t}reset(){this.destroy(),this.setState(this.resetState)}isActive(){return this.observers.some(o=>je(o.options.enabled,this)!==!1)}isDisabled(){return this.getObserversCount()>0?!this.isActive():this.options.queryFn===qr||!this.isFetched()}isFetched(){return this.state.dataUpdateCount+this.state.errorUpdateCount>0}isStatic(){return this.state.data===void 0?!1:this.getObserversCount()>0?this.observers.some(o=>je(o.options.staleTime,this)==="static"):!1}isStale(){return this.getObserversCount()>0?this.observers.some(o=>o.getCurrentResult().isStale):this.state.data===void 0||this.state.isInvalidated}isStaleByTime(o=0){return this.state.data===void 0?!0:o==="static"?!1:this.state.isInvalidated?!0:!zs(this.state.dataUpdatedAt,o)}onFocus(){this.observers.find(o=>o.shouldFetchOnWindowFocus())?.refetch({cancelRefetch:!1}),this.#n?.continue()}onOnline(){this.observers.find(o=>o.shouldFetchOnReconnect())?.refetch({cancelRefetch:!1}),this.#n?.continue()}addObserver(o){this.observers.includes(o)||(this.observers.push(o),this.clearGcTimeout(),this.#i.notify({type:"observerAdded",query:this,observer:o}))}removeObserver(o){let d=this.observers.indexOf(o);d!==-1&&(this.observers.splice(d,1),this.observers.length||(this.#n&&(this.#l||this.state.fetchStatus==="paused"&&this.state.status==="pending"?this.#n.cancel({revert:!0}):this.#n.cancelRetry()),this.scheduleGc()),this.#i.notify({type:"observerRemoved",query:this,observer:o}))}getObserversCount(){return this.observers.length}invalidate(){this.state.isInvalidated||this.#o({type:"invalidate"})}async fetch(o,d){if(this.state.fetchStatus!=="idle"&&this.#n?.status()!=="rejected"){if(this.state.data!==void 0&&d?.cancelRefetch)this.cancel({silent:!0});else if(this.#n&&this.#a)return this.#n.continueRetry(),this.#a}if(o&&this.setOptions(o),!this.options.queryFn){let q=this.observers.find(G=>G.options.queryFn);q&&this.setOptions(q.options)}let h=new AbortController,x=q=>{Object.defineProperties(q,{[es]:{value:h.signal,enumerable:!0},signal:{enumerable:!0,get:()=>(this.#l=!0,h.signal)}})},R=()=>{let q=Bs(this.options,d),Z=(()=>{let de={client:this.#s,queryKey:this.queryKey,meta:this.meta};return x(de),de})();return this.#l=!1,this.options.persister?this.options.persister(q,Z,this):q(Z)},D=(()=>{let q={fetchOptions:d,options:this.options,queryKey:this.queryKey,client:this.#s,state:this.state,fetchFn:R};return x(q),q})();(this.#e==="infinite"?ef(this.options.pages):this.options.behavior)?.onFetch(D,this),this.#r=this.state,(this.state.fetchStatus==="idle"||this.state.fetchMeta!==D.fetchOptions?.meta)&&this.#o({type:"fetch",meta:D.fetchOptions?.meta});let W=this.#n=Fs({initialPromise:d?.initialPromise,fn:D.fetchFn,onCancel:q=>{q instanceof Us&&q.revert&&this.setState({...this.#r,fetchStatus:"idle"}),h.abort()},onFail:(q,G)=>{this.#o({type:"failed",failureCount:q,error:G})},onPause:()=>{this.#o({type:"pause"})},onContinue:()=>{this.#o({type:"continue"})},retry:D.options.retry,retryDelay:D.options.retryDelay,networkMode:D.options.networkMode,canRun:()=>!0}),L=(async()=>{try{let q=await W.promise;if(q===void 0)throw new Error(`${this.queryHash} data is undefined`);return this.setData(q),this.#i.config.onSuccess?.(q,this),this.#i.config.onSettled?.(q,this.state.error,this),q}catch(q){if(q instanceof Us){if(q.silent){if(this.#n!==W&&this.#a)return this.#a;throw q}else if(q.revert){if(this.state.data===void 0)throw q;return this.state.data}}throw this.#o({type:"error",error:q}),this.#i.config.onError?.(q,this),this.#i.config.onSettled?.(this.state.data,q,this),q}finally{this.#n===W&&(this.#n=void 0,this.#a=void 0),this.scheduleGc()}})();return this.#a=L,W.start(),L}#o(o){let d=h=>{switch(o.type){case"failed":return{...h,fetchFailureCount:o.failureCount,fetchFailureReason:o.error};case"pause":return{...h,fetchStatus:"paused"};case"continue":return{...h,fetchStatus:"fetching"};case"fetch":return{...h,...Oo(h.data,this.options),fetchMeta:o.meta??null};case"success":let x={...h,...tf(o.data,o.dataUpdatedAt),dataUpdateCount:h.dataUpdateCount+1,...!o.manual&&{fetchStatus:"idle",fetchFailureCount:0,fetchFailureReason:null}};return this.#r=o.manual?x:void 0,x;case"error":let R=o.error;return{...h,error:R,errorUpdateCount:h.errorUpdateCount+1,errorUpdatedAt:Date.now(),fetchFailureCount:h.fetchFailureCount+1,fetchFailureReason:R,fetchStatus:"idle",status:"error",isInvalidated:!0};case"invalidate":return{...h,isInvalidated:!0};case"setState":return{...h,...o.state}}};this.state=d(this.state),ot.batch(()=>{this.observers.slice().forEach(h=>{h.onQueryUpdate()}),this.#i.notify({query:this,type:"updated",action:o})})}};function Oo(o,d){return{fetchFailureCount:0,fetchFailureReason:null,fetchStatus:Ao(d.networkMode)?"fetching":"paused",...o===void 0&&{error:null,status:"pending"}}}function tf(o,d){return{data:o,dataUpdatedAt:d??Date.now(),error:null,isInvalidated:!1,status:"success"}}function rf(o){let d=typeof o.initialData=="function"?o.initialData():o.initialData,h=d!==void 0,x=h?typeof o.initialDataUpdatedAt=="function"?o.initialDataUpdatedAt():o.initialDataUpdatedAt:0;return{data:d,dataUpdateCount:0,dataUpdatedAt:h?x??Date.now():0,error:null,errorUpdateCount:0,errorUpdatedAt:0,fetchFailureCount:0,fetchFailureReason:null,fetchMeta:null,isInvalidated:!1,status:h?"success":"pending",fetchStatus:"idle"}}var zo=class extends hr{#e;#t=void 0;#r=void 0;#i=void 0;#s;#n;#a;#u;#l;#o;#p;#c;#d;#f=new Set;constructor(o,d){super(),this.options=d,this.#e=o,this.#a=null,this.bindMethods(),this.setOptions(d)}bindMethods(){this.refetch=this.refetch.bind(this)}onSubscribe(){this.listeners.size===1&&(this.#t.addObserver(this),sf(this.#t,this.options)?this.#h():this.updateResult(),this.#b())}onUnsubscribe(){this.hasListeners()||this.destroy()}shouldFetchOnReconnect(){return Ro(this.#t,this.options,this.options.refetchOnReconnect)}shouldFetchOnWindowFocus(){return Ro(this.#t,this.options,this.options.refetchOnWindowFocus)}destroy(){this.listeners=new Set,this.#_(),this.#v(),this.#t.removeObserver(this)}setOptions(o){let d=this.options,h=this.#t;if(this.options=this.#e.defaultQueryOptions(o),this.options.enabled!==void 0&&typeof this.options.enabled!="boolean"&&typeof this.options.enabled!="function"&&typeof je(this.options.enabled,this.#t)!="boolean")throw new Error("Expected enabled to be a boolean or a callback that returns a boolean");this.#$(),this.#t.setOptions(this.options),d._defaulted&&!Ds(this.options,d)&&this.#e.getQueryCache().notify({type:"observerOptionsUpdated",query:this.#t,observer:this});let x=this.hasListeners();x&&af(this.#t,h,this.options,d)&&this.#h(),this.updateResult(),x&&(this.#t!==h||je(this.options.enabled,this.#t)!==je(d.enabled,this.#t)||je(this.options.staleTime,this.#t)!==je(d.staleTime,this.#t))&&this.#g();let R=this.#y();x&&(this.#t!==h||je(this.options.enabled,this.#t)!==je(d.enabled,this.#t)||R!==this.#d)&&this.#w(R)}getOptimisticResult(o){let d=this.#e.getQueryCache().build(this.#e,o),h=this.createResult(d,o);return Ds(this.getCurrentResult(),h)||(this.#i=h,this.#n=this.options,this.#s=this.#t.state),h}getCurrentResult(){return this.#i}trackResult(o,d){return new Proxy(o,{get:(h,x)=>(this.trackProp(x),d?.(x),Reflect.get(h,x))})}trackProp(o){this.#f.add(o)}getCurrentQuery(){return this.#t}refetch({...o}={}){return this.fetch({...o})}fetchOptimistic(o){let d=this.#e.defaultQueryOptions(o),h=this.#e.getQueryCache().build(this.#e,d),x=()=>{},R,S=new Promise(D=>{R=D,x=this.#e.getQueryCache().subscribe(W=>{W.type==="updated"&&W.query.queryHash===h.queryHash&&h.state.data!==void 0&&(x(),D(this.createResult(h,d)))})});return Promise.race([h.fetch(d).then(()=>{let D=this.createResult(h,d);return R?.(D),D}).finally(()=>{x()}),S])}fetch(o){return this.#h({...o,cancelRefetch:o.cancelRefetch??!0}).then(()=>(this.updateResult(),this.#i))}#h(o){this.#$();let d=this.#t.fetch(this.options,o);return o?.throwOnError||(d=d.catch(gt)),d}#m(o){return!Zi()&&je(this.options.enabled,this.#t)!==!1&&Rs(o)}#g(){this.#_();let o=je(this.options.staleTime,this.#t);if(this.#i.isStale||!this.#m(o))return;let d=zs(this.#i.dataUpdatedAt,o)+1;this.#p=cr.setTimeout(()=>{this.#i.isStale||this.updateResult()},d)}#y(){return je(this.options.refetchInterval,this.#t)??!1}#w(o){this.#v(),this.#d=o,!(this.#d===0||!this.#m(this.#d))&&(this.#c=cr.setInterval(()=>{(this.options.refetchIntervalInBackground||Xi.isFocused())&&this.#h()},this.#d))}#b(){this.#g(),this.#w(this.#y())}#_(){this.#p!==void 0&&(cr.clearTimeout(this.#p),this.#p=void 0)}#v(){this.#c!==void 0&&(cr.clearInterval(this.#c),this.#c=void 0)}createResult(o,d){let h=this.#t,x=this.options,R=this.#i,S=this.#s,D=this.#n,W=o!==h?o.state:this.#r,{state:L}=o,q={...L},G=!1,Z;if(d._optimisticResults){let X=this.hasListeners(),Me=!X&&sf(o,d),ne=X&&af(o,h,d,x);(Me||ne)&&(q={...q,...Oo(L.data,o.options)}),d._optimisticResults==="isRestoring"&&(q.fetchStatus="idle")}let{error:de,errorUpdatedAt:Oe,status:oe}=q;Z=q.data;let Te=!1;if(d.placeholderData!==void 0&&Z===void 0&&oe==="pending"){let X;R?.isPlaceholderData&&d.placeholderData===D?.placeholderData?(X=R.data,Te=!0):X=typeof d.placeholderData=="function"?d.placeholderData(this.#o?.state.data,this.#o):d.placeholderData,X!==void 0&&(oe="success",Z=Jn(R?.data,X,d),G=!0)}if(d.select&&Z!==void 0&&!Te)if(R&&Z===S?.data&&d.select===this.#u)Z=this.#l;else try{this.#u=d.select,Z=d.select(Z),Z=Jn(R?.data,Z,d),this.#l=Z,this.#a=null}catch(X){this.#a=X}else Z===void 0&&(this.#a=null);this.#a&&(de=this.#a,Z=this.#l,Oe=R?.error===de?R.errorUpdatedAt:Date.now(),oe="error",G=!1);let Pe=q.fetchStatus==="fetching",Ie=oe==="pending",Fe=oe==="error",Ye=Ie&&Pe,$e=Z!==void 0;return{status:oe,fetchStatus:q.fetchStatus,isPending:Ie,isSuccess:oe==="success",isError:Fe,isInitialLoading:Ye,isLoading:Ye,data:Z,dataUpdatedAt:q.dataUpdatedAt,error:de,errorUpdatedAt:Oe,failureCount:q.fetchFailureCount,failureReason:q.fetchFailureReason,errorUpdateCount:q.errorUpdateCount,isFetched:o.isFetched(),isFetchedAfterMount:q.dataUpdateCount>W.dataUpdateCount||q.errorUpdateCount>W.errorUpdateCount,isFetching:Pe,isRefetching:Pe&&!Ie,isLoadingError:Fe&&!$e,isPaused:q.fetchStatus==="paused",isPlaceholderData:G,isRefetchError:Fe&&$e,isStale:Mo(o,d),refetch:this.refetch,isEnabled:je(d.enabled,o)!==!1}}updateResult(){let o=this.#i,d=this.createResult(this.#t,this.options);if(this.#s=this.#t.state,this.#n=this.options,this.#s.data!==void 0&&(this.#o=this.#t),Ds(d,o))return;this.#i=d;let x=(()=>{if(!o)return!0;let{notifyOnChangeProps:R}=this.options,S=typeof R=="function"?R():R;if(S==="all"||!S&&!this.#f.size||this.options.throwOnError&&this.#i.error!==o.error)return!0;for(let D of S??this.#f)if(this.#i[D]!==o[D])return!0;return!1})();ot.batch(()=>{x&&this.listeners.forEach(R=>{R(this.#i)}),this.#e.getQueryCache().notify({query:this.#t,type:"observerResultsUpdated"})})}#$(){let o=this.#e.getQueryCache().build(this.#e,this.options);if(o===this.#t)return;let d=this.#t;this.#t=o,this.#r=o.state,this.hasListeners()&&(d?.removeObserver(this),o.addObserver(this))}onQueryUpdate(){this.updateResult(),this.hasListeners()&&this.#b()}};function Tg(o,d){return je(d.enabled,o)!==!1&&o.state.data===void 0&&!(o.state.status==="error"&&je(d.retryOnMount,o)===!1)}function sf(o,d){return Tg(o,d)||o.state.data!==void 0&&Ro(o,d,d.refetchOnMount)}function Ro(o,d,h){if(je(d.enabled,o)!==!1&&je(d.staleTime,o)!=="static"){let x=je(h,o);return x==="always"||x!==!1&&Mo(o,d)}return!1}function af(o,d,h,x){return(o!==d||je(x.enabled,o)===!1)&&(!h.suspense||o.state.status!=="error")&&Mo(o,h)}function Mo(o,d){return je(d.enabled,o)!==!1&&o.isStaleByTime(je(d.staleTime,o))}var of=class extends Ls{#e;#t;#r;#i;constructor(o){super(),this.#e=o.client,this.mutationId=o.mutationId,this.#r=o.mutationCache,this.#t=[],this.state=o.state||kg(),this.setOptions(o.options),this.scheduleGc()}setOptions(o){this.options=o,this.updateGcTime(this.options.gcTime)}get meta(){return this.options.meta}addObserver(o){this.#t.includes(o)||(this.#t.push(o),this.clearGcTimeout(),this.#r.notify({type:"observerAdded",mutation:this,observer:o}))}removeObserver(o){this.#t=this.#t.filter(d=>d!==o),this.scheduleGc(),this.#r.notify({type:"observerRemoved",mutation:this,observer:o})}optionalRemove(){this.#t.length||(this.state.status==="pending"?this.scheduleGc():this.#r.remove(this))}continue(){return this.#i?.continue()??(this.state.status==="pending"?this.execute(this.state.variables):Promise.resolve())}async execute(o){let d=()=>{this.#s({type:"continue"})},h={client:this.#e,meta:this.options.meta,mutationKey:this.options.mutationKey},x=this.#i=Fs({fn:()=>this.options.mutationFn?this.options.mutationFn(o,h):Promise.reject(new Error("No mutationFn found")),onFail:(D,W)=>{this.#s({type:"failed",failureCount:D,error:W})},onPause:()=>{this.#s({type:"pause"})},onContinue:d,retry:this.options.retry??0,retryDelay:this.options.retryDelay,networkMode:this.options.networkMode,canRun:()=>this.#r.canRun(this)}),R=this.state.status==="pending",S=!x.canStart();try{if(R)d();else{this.#s({type:"pending",variables:o,isPaused:S}),this.#r.config.onMutate&&await this.#r.config.onMutate(o,this,h);let W=await this.options.onMutate?.(o,h);W!==this.state.context&&this.#s({type:"pending",context:W,variables:o,isPaused:S})}this.state.isPaused&&x.canStart()&&d();let D=await x.start();return await this.#r.config.onSuccess?.(D,o,this.state.context,this,h),await this.options.onSuccess?.(D,o,this.state.context,h),await this.#r.config.onSettled?.(D,null,this.state.variables,this.state.context,this,h),await this.options.onSettled?.(D,null,o,this.state.context,h),this.#s({type:"success",data:D}),D}catch(D){try{await this.#r.config.onError?.(D,o,this.state.context,this,h)}catch(W){Promise.reject(W)}try{await this.options.onError?.(D,o,this.state.context,h)}catch(W){Promise.reject(W)}try{await this.#r.config.onSettled?.(void 0,D,this.state.variables,this.state.context,this,h)}catch(W){Promise.reject(W)}try{await this.options.onSettled?.(void 0,D,o,this.state.context,h)}catch(W){Promise.reject(W)}throw this.#s({type:"error",error:D}),D}finally{this.#i===x&&(this.#i=void 0),this.#r.runNext(this)}}#s(o){let d=h=>{switch(o.type){case"failed":return{...h,failureCount:o.failureCount,failureReason:o.error};case"pause":return{...h,isPaused:!0};case"continue":return{...h,isPaused:!1};case"pending":return{...h,context:o.context,data:void 0,failureCount:0,failureReason:null,error:null,isPaused:o.isPaused,status:"pending",variables:o.variables,submittedAt:Date.now()};case"success":return{...h,data:o.data,failureCount:0,failureReason:null,error:null,status:"success",isPaused:!1};case"error":return{...h,data:void 0,error:o.error,failureCount:h.failureCount+1,failureReason:o.error,isPaused:!1,status:"error"}}};this.state=d(this.state),ot.batch(()=>{this.#t.forEach(h=>{h.onMutationUpdate(o)}),this.#r.notify({mutation:this,type:"updated",action:o})})}};function kg(){return{context:void 0,data:void 0,error:null,failureCount:0,failureReason:null,isPaused:!1,status:"idle",variables:void 0,submittedAt:0}}var uf=class extends hr{#e;#t;#r;constructor(o={}){super(),this.config=o,this.#e=new Set,this.#t=new Map,this.#r=0}build(o,d,h){let x=new of({client:o,mutationCache:this,mutationId:++this.#r,options:o.defaultMutationOptions(d),state:h});return this.add(x),x}add(o){this.#e.add(o);let d=Ns(o);if(typeof d=="string"){let h=this.#t.get(d);h?h.push(o):this.#t.set(d,[o])}this.notify({type:"added",mutation:o})}remove(o){if(this.#e.delete(o)){let d=Ns(o);if(typeof d=="string"){let h=this.#t.get(d);if(h)if(h.length>1){let x=h.indexOf(o);x!==-1&&h.splice(x,1)}else h[0]===o&&this.#t.delete(d)}}this.notify({type:"removed",mutation:o})}canRun(o){let d=Ns(o);if(typeof d=="string"){let h=this.#t.get(d)?.find(x=>x.state.status==="pending");return!h||h===o}else return!0}runNext(o){let d=Ns(o);return typeof d=="string"?this.#t.get(d)?.find(h=>h!==o&&h.state.isPaused)?.continue()??Promise.resolve():Promise.resolve()}clear(){ot.batch(()=>{let o=this.getAll();this.#e.clear(),this.#t.clear(),o.forEach(d=>{this.notify({type:"removed",mutation:d})})})}getAll(){return Array.from(this.#e)}find(o){let d={exact:!0,...o};return this.getAll().find(h=>Ps(d,h))}findAll(o={}){return this.getAll().filter(d=>Ps(o,d))}notify(o){ot.batch(()=>{this.listeners.forEach(d=>{d(o)})})}resumePausedMutations(){let o=this.getAll().filter(d=>d.state.isPaused);return ot.batch(()=>Promise.all(o.map(d=>d.continue().catch(gt))))}};function Ns(o){return o.options.scope?.id}var lf=class extends hr{#e;constructor(o={}){super(),this.config=o,this.#e=new Map}build(o,d,h){let x=d.queryKey,R=d.queryHash??Yn(x,d),S=this.get(R);return S||(S=new nf({client:o,queryKey:x,queryHash:R,options:o.defaultQueryOptions(d),state:h,defaultOptions:o.getQueryDefaults(x)}),this.add(S)),S}add(o){this.#e.has(o.queryHash)||(this.#e.set(o.queryHash,o),this.notify({type:"added",query:o}))}remove(o){this.#e.get(o.queryHash)===o&&(o.destroy(),this.#e.delete(o.queryHash),this.notify({type:"removed",query:o}))}clear(){ot.batch(()=>{this.getAll().forEach(o=>{this.remove(o)})})}get(o){return this.#e.get(o)}getAll(){return[...this.#e.values()]}find(o){let d={exact:!0,...o};return this.getAll().find(h=>Ms(d,h))}findAll(o={}){let d=this.getAll();return Object.keys(o).length>0?d.filter(h=>Ms(o,h)):d}notify(o){ot.batch(()=>{this.listeners.forEach(d=>{d(o)})})}onFocus(){ot.batch(()=>{this.getAll().forEach(o=>{o.onFocus()})})}onOnline(){ot.batch(()=>{this.getAll().forEach(o=>{o.onOnline()})})}};var Po=class{#e;#t;#r;#i;#s;#n;#a;#u;constructor(o={}){this.#e=o.queryCache||new lf,this.#t=o.mutationCache||new uf,this.#r=o.defaultOptions||{},this.#i=new Map,this.#s=new Map,this.#n=0}mount(){this.#n++,this.#n===1&&(this.#a=Xi.subscribe(async o=>{o&&(await this.resumePausedMutations(),this.#e.onFocus())}),this.#u=Yi.subscribe(async o=>{o&&(await this.resumePausedMutations(),this.#e.onOnline())}))}unmount(){this.#n--,this.#n===0&&(this.#a?.(),this.#a=void 0,this.#u?.(),this.#u=void 0)}isFetching(o){return this.#e.findAll({...o,fetchStatus:"fetching"}).length}isMutating(o){return this.#t.findAll({...o,status:"pending"}).length}getQueryData(o){let d=this.defaultQueryOptions({queryKey:o});return this.#e.get(d.queryHash)?.state.data}ensureQueryData(o){let d=this.defaultQueryOptions(o),h=this.#e.build(this,d),x=h.state.data;return x===void 0?this.fetchQuery(o):(o.revalidateIfStale&&h.isStaleByTime(je(d.staleTime,h))&&this.prefetchQuery(d),Promise.resolve(x))}getQueriesData(o){return this.#e.findAll(o).map(({queryKey:d,state:h})=>[d,h.data])}setQueryData(o,d,h){let x=this.defaultQueryOptions({queryKey:o}),R=this.#e.get(x.queryHash)?.state.data,S=jh(d,R);if(S!==void 0)return this.#e.build(this,x).setData(S,{...h,manual:!0})}setQueriesData(o,d,h){return ot.batch(()=>this.#e.findAll(o).map(({queryKey:x})=>[x,this.setQueryData(x,d,h)]))}getQueryState(o){let d=this.defaultQueryOptions({queryKey:o});return this.#e.get(d.queryHash)?.state}removeQueries(o){let d=this.#e;ot.batch(()=>{d.findAll(o).forEach(h=>{d.remove(h)})})}resetQueries(o,d){let h=this.#e;return ot.batch(()=>{let x=h.findAll(o),R=new Set(x);return x.forEach(S=>{S.reset()}),this.refetchQueries({type:"active",predicate:S=>R.has(S)},d)})}cancelQueries(o,d={}){let h={revert:!0,...d},x=ot.batch(()=>this.#e.findAll(o).map(R=>R.cancel(h)));return Promise.all(x).then(gt).catch(gt)}invalidateQueries(o,d={}){return ot.batch(()=>(this.#e.findAll(o).forEach(h=>{h.invalidate()}),o?.refetchType==="none"?Promise.resolve():this.refetchQueries({...o,type:o?.refetchType??o?.type??"active"},d)))}refetchQueries(o,d={}){let h={...d,cancelRefetch:d.cancelRefetch??!0},x=ot.batch(()=>this.#e.findAll(o).filter(R=>!R.isDisabled()&&!R.isStatic()).map(R=>{let S=R.fetch(void 0,h),D=R.state.fetchStatus==="paused";return(!h.throwOnError||D)&&(S=S.catch(gt)),D?Promise.resolve():S}));return Promise.all(x).then(gt)}async query(o){let d=this.defaultQueryOptions(o);d.retry===void 0&&(d.retry=!1);let h=this.#e.build(this,d),x=h.isStaleByTime(je(d.staleTime,h))?await h.fetch(d):h.state.data,R=d.select;return R?R(x):x}fetchQuery(o){let d=this.defaultQueryOptions(o);d.retry===void 0&&(d.retry=!1);let h=this.#e.build(this,d);return h.isStaleByTime(je(d.staleTime,h))?h.fetch(d):Promise.resolve(h.state.data)}prefetchQuery(o){return this.fetchQuery(o).then(gt).catch(gt)}infiniteQuery(o){return o._type="infinite",this.query(o)}fetchInfiniteQuery(o){return o._type="infinite",this.fetchQuery(o)}prefetchInfiniteQuery(o){return this.fetchInfiniteQuery(o).then(gt).catch(gt)}ensureInfiniteQueryData(o){return o._type="infinite",this.ensureQueryData(o)}resumePausedMutations(){return Yi.isOnline()?this.#t.resumePausedMutations():Promise.resolve()}getQueryCache(){return this.#e}getMutationCache(){return this.#t}getDefaultOptions(){return this.#r}setDefaultOptions(o){this.#r=o}setQueryDefaults(o,d){this.#i.set(Ci(o),{queryKey:o,defaultOptions:d})}getQueryDefaults(o){let d=[...this.#i.values()],h={};return d.forEach(x=>{Nr(o,x.queryKey)&&Object.assign(h,x.defaultOptions)}),h}setMutationDefaults(o,d){this.#s.set(Ci(o),{mutationKey:o,defaultOptions:d})}getMutationDefaults(o){let d=[...this.#s.values()],h={};return d.forEach(x=>{Nr(o,x.mutationKey)&&Object.assign(h,x.defaultOptions)}),h}defaultQueryOptions(o){if(o._defaulted)return o;let d={...this.#r.queries,...this.getQueryDefaults(o.queryKey),...o,_defaulted:!0};return d.queryHash||(d.queryHash=Yn(d.queryKey,d)),d.refetchOnReconnect===void 0&&(d.refetchOnReconnect=d.networkMode!=="always"),d.throwOnError===void 0&&(d.throwOnError=!!d.suspense),!d.networkMode&&d.persister&&(d.networkMode="offlineFirst"),d.queryFn===qr&&(d.enabled=!1),d}defaultMutationOptions(o){return o?._defaulted?o:{...this.#r.mutations,...o?.mutationKey&&this.getMutationDefaults(o.mutationKey),...o,_defaulted:!0}}clear(){this.#e.clear(),this.#t.clear()}};var df={defaults:{desktop:"moonshine-base",touch:"moonshine-tiny"},engines:[{id:"moonshine-base",displayName:"Moonshine Base",runtime:"transformers-js",repo:"onnx-community/moonshine-base-ONNX",commit:"b1e9b6aae3c3c7298f10c3798393fdf38e8fbbad",maxSecondsPerCall:30,emitsWordTimestamps:!1,maxTokensPerSecond:6.5,licence:{name:"MIT",attribution:"Moonshine Base by Useful Sensors, as exported to ONNX by the onnx-community"},devices:["desktop","touch"],sharedFiles:[{path:"config.json",sha256:"fab7241d1e9fc6c2370c4c6dfb5da79bb54d67ed9ab6b507ac51d29d2abe01d1",bytes:922},{path:"generation_config.json",sha256:"f9b3f711b57be7def2e50a8942f64f36ee0a55fad5b84ff93a687b6c5bcc1d44",bytes:147},{path:"tokenizer.json",sha256:"7b913404bdd039af4756783218af4440bc07fb7d6d8258d677e34f95b3ec416f",bytes:3761754},{path:"tokenizer_config.json",sha256:"edaee394565d428ea98a663ae7209cdcfeefc5585c42d7a570ff7c986df2cd15",bytes:135735},{path:"preprocessor_config.json",sha256:"fa43a7017ef85cd1d0fba0d9aae77c8adb16990ae6f11115631f41ec5d8aa679",bytes:128}],variants:[{device:"webgpu",dtype:"fp32",files:[{path:"onnx/encoder_model.onnx",sha256:"153e128e7abd64a74ee47f2c3f585c3171c4d46cbb368b032827934c4e01e779",bytes:80818781},{path:"onnx/decoder_model_merged.onnx",sha256:"58778763ca8438963190244d6b26572bdca2cedec56a4b91e828f3f2d69ef3c5",bytes:166211345}]},{device:"wasm",dtype:"q8",files:[{path:"onnx/encoder_model_quantized.onnx",sha256:"1dd9ab0a7f987113d30affcba5a068d11c8f90fa0223caa3e491ade431ad9751",bytes:20513063},{path:"onnx/decoder_model_merged_quantized.onnx",sha256:"cc9f3cd6698a369c6008b41aa60aa3fb3322e7f03c9bdf19d8e6b7200afca4f3",bytes:42498870}]}]},{id:"moonshine-tiny",displayName:"Moonshine Tiny",runtime:"transformers-js",repo:"onnx-community/moonshine-tiny-ONNX",commit:"a6da1241cd305dcd64eab1edbd615f2bb9aabb95",maxSecondsPerCall:30,emitsWordTimestamps:!1,maxTokensPerSecond:6.5,licence:{name:"MIT",attribution:"Moonshine Tiny by Useful Sensors, as exported to ONNX by the onnx-community"},devices:["desktop","touch"],sharedFiles:[{path:"config.json",sha256:"558e1e02069137c796ace1e50c48d8fe451f04a295929138e6bea885517f0edb",bytes:921},{path:"generation_config.json",sha256:"f9b3f711b57be7def2e50a8942f64f36ee0a55fad5b84ff93a687b6c5bcc1d44",bytes:147},{path:"tokenizer.json",sha256:"7b913404bdd039af4756783218af4440bc07fb7d6d8258d677e34f95b3ec416f",bytes:3761754},{path:"tokenizer_config.json",sha256:"edaee394565d428ea98a663ae7209cdcfeefc5585c42d7a570ff7c986df2cd15",bytes:135735},{path:"preprocessor_config.json",sha256:"fa43a7017ef85cd1d0fba0d9aae77c8adb16990ae6f11115631f41ec5d8aa679",bytes:128}],variants:[{device:"webgpu",dtype:"fp32",files:[{path:"onnx/encoder_model.onnx",sha256:"cbbf580f703b2af2137e0f6d14cd87f31cc67bd858bfd8715403a9489982d1a5",bytes:30882331},{path:"onnx/decoder_model_merged.onnx",sha256:"4131cef00b62942e9cdef691101f2cc7dbbcd828d71eee8c6c46c28fd051d6cb",bytes:78227550}]},{device:"wasm",dtype:"q8",files:[{path:"onnx/encoder_model_quantized.onnx",sha256:"c6fc4b7bc5af75c0591fd157a1f3829b533d18e9769a888fd95a62e470dd4f4a",bytes:7937661},{path:"onnx/decoder_model_merged_quantized.onnx",sha256:"eed87831c3a6103534aae7d47a5d485025c659a1323901513961c39fe8a1a367",bytes:20243286}]}]}]};var Cg=/^[0-9a-f]{64}$/,Ag=/^[0-9a-f]{40}$/,Og=["webgpu","wasm"],Rg=["fp32","fp16","q8","int8","uint8","q4","q4f16","bnb4"],zg=["desktop","touch"],Mg=["transformers-js"],it=class extends Error{};function Ji(o){return typeof o=="object"&&o!==null&&!Array.isArray(o)}function Ir(o,d){if(typeof o!="string"||o==="")throw new it(`${d} must be a non-empty string`);return o}function Do(o,d){if(typeof o!="number"||!Number.isFinite(o)||o<=0)throw new it(`${d} must be a positive number`);return o}function qs(o,d,h){let x=d.find(R=>R===o);if(x===void 0)throw new it(`${h} must be one of ${d.join(", ")}`);return x}function Pg(o,d){if(!Ji(o))throw new it(`${d} must be a table`);let h=Ir(o.sha256,`${d}.sha256`);if(!Cg.test(h))throw new it(`${d}.sha256 must be 64 lowercase hex digits`);let x=Do(o.bytes,`${d}.bytes`);if(!Number.isInteger(x))throw new it(`${d}.bytes must be an integer`);return{path:Ir(o.path,`${d}.path`),sha256:h,bytes:x}}function pf(o,d){if(!Array.isArray(o))throw new it(`${d} must be an array`);return o.map((h,x)=>Pg(h,`${d}[${x}]`))}function Dg(o,d){if(!Ji(o))throw new it(`${d} must be a table`);let h=Ir(o.id,`${d}.id`),x=Ir(o.commit,`${d}.commit`);if(!Ag.test(x))throw new it(`${d}.commit must be a full commit hash`);if(!Array.isArray(o.variants)||o.variants.length===0)throw new it(`${d}.variants must name at least one variant`);let R=pf(o.sharedFiles,`${d}.sharedFiles`),S=o.variants.map((L,q)=>{let G=`${d}.variants[${q}]`;if(!Ji(L))throw new it(`${G} must be a table`);return{device:qs(L.device,Og,`${G}.device`),dtype:qs(L.dtype,Rg,`${G}.dtype`),files:pf(L.files,`${G}.files`)}}),D=S.map(L=>L.device);if(new Set(D).size!==D.length)throw new it(`${d} declares two variants for one device`);for(let L of S){let q=[...R,...L.files].map(G=>G.path);if(new Set(q).size!==q.length)throw new it(`${d} names one file twice for ${L.device}`)}if(!Ji(o.licence))throw new it(`${d}.licence must be a table`);if(!Array.isArray(o.devices)||o.devices.length===0)throw new it(`${d}.devices must name at least one kind of device`);let W=o.maxTokensPerSecond;return{id:h,displayName:Ir(o.displayName,`${d}.displayName`),runtime:qs(o.runtime,Mg,`${d}.runtime`),repo:Ir(o.repo,`${d}.repo`),commit:x,sharedFiles:R,variants:S,maxSecondsPerCall:Do(o.maxSecondsPerCall,`${d}.maxSecondsPerCall`),emitsWordTimestamps:o.emitsWordTimestamps===!0,maxTokensPerSecond:W===null?null:Do(W,`${d}.maxTokensPerSecond`),licence:{name:Ir(o.licence.name,`${d}.licence.name`),attribution:o.licence.attribution===null?null:Ir(o.licence.attribution,`${d}.licence.attribution`)},devices:o.devices.map((L,q)=>qs(L,zg,`${d}.devices[${q}]`))}}function cf(o,d,h){let x=Ir(o[h],`defaults.${h}`),R=d.find(S=>S.id===x);if(R===void 0)throw new it(`defaults.${h} names ${JSON.stringify(x)}, which is not a registered engine`);if(!R.devices.includes(h))throw new it(`defaults.${h} names ${R.displayName}, which is not offered on ${h} devices`);return x}function Bg(o){if(!Ji(o)||!Array.isArray(o.engines))throw new it("the registry must list engines");let d=o.engines.map((x,R)=>Dg(x,`engines[${R}]`)),h=d.map(x=>x.id);if(new Set(h).size!==h.length)throw new it("two engines share an id");if(!Ji(o.defaults))throw new it("the registry's defaults must name an engine for each kind of device");return{engines:d,defaults:{desktop:cf(o.defaults,d,"desktop"),touch:cf(o.defaults,d,"touch")}}}var hf=Bg(df),Bo=hf.engines;function ff(o){return hf.defaults[o]}function Vs(o){let d=Bo.find(h=>h.id===o);if(d===void 0)throw new it(`no engine is registered as ${JSON.stringify(o)}`);return d}function ts(o,d){return o.variants.find(h=>h.device===d)??null}function Uo(o,d){return[...o.sharedFiles,...d.files]}function mf(o,d){return Uo(o,d).reduce((h,x)=>h+x.bytes,0)}function Ug(o){return`https://huggingface.co/${o.repo}/`}function Fo(o,d){return`${Ug(o)}resolve/${o.commit}/${d.path}`}function gf(o){return{softCapSeconds:Math.max(1,o.maxSecondsPerCall-10),hardCapSeconds:o.maxSecondsPerCall}}var yf={audio:{channelCount:1,echoCancellation:!0,autoGainControl:!0,noiseSuppression:!0}},Fg=new Set(["NotAllowedError","PermissionDeniedError","SecurityError"]),Lg=new Set(["NotFoundError","DevicesNotFoundError","OverconstrainedError"]),Ng=new Set(["NotReadableError","TrackStartError","AbortError"]);function qg(o){return typeof o=="object"&&o!==null&&"name"in o&&typeof o.name=="string"?o.name:""}function Vg(o){return o instanceof Error&&o.message!==""?o.message:typeof o=="string"&&o!==""?o:"unknown error"}function wf(o,d){let h=qg(o);return Fg.has(h)?d===!1?{kind:"frame_blocked",message:"This page hasn't been given the microphone by the window around it, so it can't listen here.",canRetry:!1}:{kind:"blocked",message:"The microphone is blocked. Allow it for this page in your browser's site settings (and, on a Mac, for this app in System Settings > Privacy & Security > Microphone), then try again.",canRetry:!1}:Lg.has(h)?{kind:"missing",message:"No microphone was found. Plug one in or choose one in your system's sound settings, then try again.",canRetry:!0}:Ng.has(h)?{kind:"busy",message:"The microphone is in use by another app. Close it or stop its recording, then try again.",canRetry:!0}:{kind:"failed",message:`The microphone couldn't be started: ${Vg(o)}.`,canRetry:!0}}function bf(o){let d=o.featurePolicy;if(d===void 0)return null;try{return d.allowsFeature("microphone")}catch{return null}}var rs=class extends Error{constructor(){super("The dictation's unfinished words were discarded"),this.name="CommitDiscardedError"}},Ws=class{constructor(d,h={}){this.commits=[];this.parkedPreview=null;this.isRunning=!1;this.isHeldOnFailure=!1;this.transcribe=d,this.commitAttempts=h.commitAttempts??3,this.onHeld=h.onHeld??(()=>{})}commit(d){return new Promise((h,x)=>{this.commits.push({kind:"commit",audio:d,attempts:0,resolve:h,reject:x}),this.pump()})}preview(d){return new Promise(h=>{this.parkedPreview?.resolve(null),this.parkedPreview={kind:"preview",audio:d,resolve:h},this.pump()})}get pendingCommitCount(){return this.commits.length}get isHeld(){return this.isHeldOnFailure}get heldChunks(){return this.isHeldOnFailure?this.commits.map(d=>d.audio):[]}retryHeld(){this.isHeldOnFailure&&(this.isHeldOnFailure=!1,this.commits.length>0&&(this.commits[0].attempts=0),this.pump())}discardHeld(){this.isHeldOnFailure&&(this.isHeldOnFailure=!1,this.rejectQueuedCommits(),this.pump())}clear(){this.isHeldOnFailure=!1,this.rejectQueuedCommits(),this.parkedPreview?.resolve(null),this.parkedPreview=null}rejectQueuedCommits(){let d=this.commits.splice(0);for(let h of d)h.reject(new rs)}pump(){if(this.isRunning||this.isHeldOnFailure)return;let d=this.commits[0];if(d!==void 0){this.runCommit(d);return}let h=this.parkedPreview;h!==null&&(this.parkedPreview=null,this.runPreview(h))}runCommit(d){this.isRunning=!0,d.attempts+=1,this.transcribe(d.audio).then(h=>{this.isRunning=!1,this.commits[0]===d&&(this.commits.shift(),d.resolve(h)),this.pump()},h=>{this.isRunning=!1,this.commits[0]===d&&d.attempts>=this.commitAttempts&&(this.isHeldOnFailure=!0,this.onHeld(h instanceof Error?h:new Error(String(h)))),this.pump()})}runPreview(d){this.isRunning=!0,this.transcribe(d.audio).then(h=>{this.isRunning=!1,d.resolve(h),this.pump()},()=>{this.isRunning=!1,d.resolve(null),this.pump()})}};var Ay={positiveSpeechThreshold:.5,negativeSpeechThreshold:.35,redemptionMs:800,preSpeechPadMs:300,minSpeechMs:200};var Kf=32;async function Oy(o){let{MicVAD:d}=await Promise.resolve().then(()=>gg(jf(),1));return d.new(o)}function Ry(){return{createVad:Oy,createAudioContext:()=>new AudioContext}}async function Qf(o,d=Ry()){let h=d.createAudioContext(),x=async S=>{for(let D of S.getTracks())D.stop()},R;try{R=await d.createVad({...Ay,model:"v5",baseAssetPath:`${o.assetBase}vad/`,onnxWASMBasePath:`${o.assetBase}vad-ort/`,audioContext:h,startOnLoad:!1,processorType:"AudioWorklet",getStream:o.getStream,pauseStream:x,resumeStream:o.getStream,ortConfig:S=>{S.env.wasm.numThreads=1},onFrameProcessed:(S,D)=>o.onFrame(D,S.isSpeech),onSpeechStart:o.onSpeechStart,onSpeechEnd:()=>o.onSpeechEnd(),onVADMisfire:o.onMisfire})}catch(S){throw await h.close().catch(()=>{}),S}return{async start(){await R.start(),h.state==="suspended"&&await h.resume()},async release(){await R.destroy().catch(()=>{}),await h.close().catch(()=>{})}}}var Cr=class extends Error{constructor(d){super(d),this.name="EngineWorkerLostError"}},us=class extends Error{constructor(d,h){super(d),this.name="EngineLoadError",this.filePath=h}},zy=12e4,My=18e4;function Zf(o,d,h,x={}){let R=x.transcribeTimeoutMs??zy,S=x.loadStallTimeoutMs??My,D=h(o),W=new Map,L=[],q=[],G=[],Z=[],de=null,Oe=0,oe=!1,Te=()=>{de!==null&&clearTimeout(de),de=null},Pe=$e=>{if(!oe){oe=!0,Te();for(let X of W.values())clearTimeout(X.timer),X.reject($e);W.clear();for(let X of Z)X.reject($e);Z=[],D.onmessage=null}},Ie=$e=>{if(!oe){Pe(new Cr($e));for(let X of G)X()}},Fe=()=>{Te(),Z.length!==0&&(de=setTimeout(()=>Ie("The speech engine stopped answering"),S))},Ye=$e=>{let X=Z;Z=[],Te();for(let Me of X)$e(Me)};return D.onmessage=$e=>{let X=$e.data;switch(X.type){case"progress":Fe();for(let Me of Z)Me.onProgress(X.loadedBytes,X.totalBytes);break;case"loading":Fe();break;case"ready":Ye(Me=>Me.resolve(X.device));break;case"load-error":Ye(Me=>Me.reject(new us(X.message,X.filePath)));break;case"unloaded":for(let Me of L)Me();break;case"result":{let Me=W.get(X.id);if(Me===void 0)break;W.delete(X.id),clearTimeout(Me.timer),Me.resolve({text:X.text,words:X.words});break}case"transcribe-error":{let Me=W.get(X.id);if(Me===void 0)break;W.delete(X.id),clearTimeout(Me.timer),Me.reject(new Error(X.message));break}}for(let Me of q)Me(X)},D.onmessageerror=()=>Ie("The speech engine sent something unreadable"),D.onerror=$e=>Ie($e.message||"The speech engine worker failed"),{engineId:o,get isDead(){return oe},load($e,X){return oe?Promise.reject(new Cr("The speech engine worker is gone")):new Promise((Me,ne)=>{Z.push({resolve:Me,reject:ne,onProgress:X}),Fe(),D.postMessage({type:"load",engineId:o,preferredDevice:$e,assetBase:d})})},transcribe($e){if(oe)return Promise.reject(new Cr("The speech engine worker is gone"));Oe+=1;let X=Oe;return new Promise((Me,ne)=>{let mr=setTimeout(()=>{W.delete(X),ne(new Cr("The speech engine stopped answering")),Ie("The speech engine stopped answering")},R);W.set(X,{resolve:Me,reject:ne,timer:mr}),D.postMessage({type:"transcribe",id:X,audio:$e.buffer},[$e.buffer])})},onUnloaded($e){L.push($e)},onMessage($e){q.push($e)},onLost($e){G.push($e)},dispose(){Pe(new Cr("The page let go of the speech engine"))}}}function Py(o){return`workspace-voice:${o}`}function tu(){return typeof SharedWorker=="function"}function Xf(o){if(tu()){let d=new SharedWorker(new URL("./engine-worker.js",import.meta.url),{type:"module",name:Py(o)}),h={postMessage:(x,R)=>d.port.postMessage(x,R??[]),onmessage:null,onmessageerror:null,onerror:null};return d.port.onmessage=x=>h.onmessage?.(x),d.port.onmessageerror=x=>h.onmessageerror?.(x),d.onerror=x=>h.onerror?.(x),d.port.start(),h}return new Worker(new URL("./engine-worker.js",import.meta.url),{type:"module"})}function Dy(){return new Po({defaultOptions:{queries:{networkMode:"always",retry:!1,refetchOnWindowFocus:!1,refetchOnReconnect:!1,staleTime:1/0,gcTime:1/0}}})}var Yf=null;function ia(){return Yf??=Dy(),Yf}var By="workspace-voice:speech-model";function Uy(){return{queryClient:ia(),connect:(o,d)=>Zf(o,d,Xf),isWorkerShared:tu,createChannel:()=>typeof BroadcastChannel=="function"?new BroadcastChannel(By):null}}function Jf(o){return["speech-model",o.engineId,o.preferredDevice]}function em(o){return["speech-model-progress",o.engineId,o.preferredDevice]}function Fy(o){let{queryClient:d}=o,h=new Map,x=new Map,R=null,S=(G,Z)=>{let de=Jf(Z),Oe=em(Z),oe=Ie=>{d.setQueryData(Oe,Ie)},Te=Ie=>{d.setQueryData(de,{device:Ie}),oe(null)},Pe=()=>{d.resetQueries({queryKey:de,exact:!0,fetchStatus:"idle"}),oe(null)};G.onMessage(Ie=>{switch(Ie.type){case"hello":Ie.loaded!==null&&Te(Ie.loaded.device);break;case"ready":Te(Ie.device);break;case"progress":oe({loadedBytes:Ie.loadedBytes,totalBytes:Ie.totalBytes});break;case"load-error":oe(null);break;case"unloaded":Pe();break}}),G.onLost(Pe)},D=G=>new Promise(Z=>{G.onMessage(de=>{de.type==="hello"&&Z()}),G.onLost(Z)}),W=G=>{let Z=h.get(G.engineId);if(Z!==void 0&&!Z.client.isDead)return Z;let de=o.connect(G.engineId,G.assetBase);S(de,G);let Oe={client:de,greeted:D(de)};return h.set(G.engineId,Oe),Oe},L=()=>R!==null?R:(R=o.createChannel(),R===null?null:(R.onmessage=G=>{let Z=G.data;if(typeof Z!="object"||Z===null)return;let{type:de,engineId:Oe}=Z;if(de!=="speech-model-requested"||typeof Oe!="string")return;let oe=x.get(Oe);oe!==void 0&&W(oe)},R)),q=G=>({queryKey:Jf(G),queryFn:()=>W(G).client.load(G.preferredDevice,()=>{}).then(Z=>({device:Z}))});return{loadQueryOptions:q,progressQueryKey:em,request(G){return o.isWorkerShared()&&L()?.postMessage({type:"speech-model-requested",engineId:G.engineId}),d.query(q(G))},async discover(G,Z){o.isWorkerShared()&&(x.set(G.engineId,G),L(),Z&&await W(G).greeted)},engine:G=>W(G).client}}var tm=null;function ls(){return tm??=Fy(Uy()),tm}var Ly=/[.,!?;:"'’]/g;function iu(o){return o.replace(Ly,"").toLowerCase()}var Ny=30,qy=3,Vy=4;function Wy(o,d,h,x){for(let R=0;R<x;R+=1)if(o[d+R]!==o[h+R])return!1;return!0}function Gy(o){let d=o.split(/\s+/).filter(Boolean),h=d.length;if(h<2)return o.trim();let x=d.map(iu),R=[],S=0;for(;S<h;){let D=!1,W=Math.min(Ny,Math.floor((h-S)/2));for(let L=1;L<=W;L+=1){let q=1,G=S+L;for(;G+L<=h&&Wy(x,S,G,L);)q+=1,G+=L;if(q>=(L===1?Vy:qy)){for(let de=S;de<S+L;de+=1)R.push(d[de]);S=G,D=!0;break}}D||(R.push(d[S]),S+=1)}return R.join(" ")}function rm(o){let d=o.replace(/\[[^\]]*\]|\([^)]*\)/g," ");return/[a-z0-9]/i.test(d)?Gy(d.replace(/\s+/g," ").trim()):""}var Hy=6;function jy(o,d){let h=Math.min(Hy,o.length,d.length);for(let x=h;x>=1;x-=1){let R=!0;for(let S=0;S<x;S+=1)if(iu(o[o.length-x+S])!==iu(d[S])){R=!1;break}if(R)return d.slice(x)}return[...d]}function nu(o){let d=0;for(let h=0;h<o.length;h+=1)d+=o[h]*o[h];return Math.sqrt(d/Math.max(1,o.length))}function ru(o){let d=0;for(let R of o)d+=R.length;let h=new Float32Array(d),x=0;for(let R of o)h.set(R,x),x+=R.length;return h}var Ky={sampleRate:16e3,softCapSeconds:20,hardCapSeconds:30,minPauseMs:200,minHeadSeconds:1,forcedCutSearchSeconds:4,quietAbsoluteRms:.006,quietPeakFraction:.08},na=class{constructor(d){this.committed=[];this.frames=[];this.frameLevels=[];this.samples=0;this.peakRms=0;this.turnEpoch=0;this.hypothesis=[];let h={...Ky,...d};this.softCap=Math.round(h.softCapSeconds*h.sampleRate),this.hardCap=Math.round(h.hardCapSeconds*h.sampleRate),this.minPauseSamples=Math.round(h.minPauseMs/1e3*h.sampleRate),this.minHead=Math.round(h.minHeadSeconds*h.sampleRate),this.forcedSearch=Math.round(h.forcedCutSearchSeconds*h.sampleRate),this.quietAbs=h.quietAbsoluteRms,this.quietFraction=h.quietPeakFraction}addFrame(d){let h=nu(d);this.frames.push(d),this.frameLevels.push(h),this.samples+=d.length,h>this.peakRms&&(this.peakRms=h)}get bufferedSamples(){return this.samples}get epoch(){return this.turnEpoch}get committedText(){return this.committed.join(" ")}windowAudio(){return{audio:ru(this.frames),epoch:this.turnEpoch}}applyHypothesis(d,h){h===this.turnEpoch&&(this.hypothesis=rm(d).split(" ").filter(Boolean))}get tentativeText(){return this.hypothesis.join(" ")}get liveText(){return[this.committedText,this.tentativeText].filter(Boolean).join(" ")}commitText(d){let h=rm(d);if(!h)return"";let x=jy(this.committed,h.split(" "));for(let R of x)this.committed.push(R);return x.join(" ")}takeHeadSlice(){if(this.samples<=this.softCap)return null;let d=this.findPauseCutFrame();if(d===null){if(this.samples<this.hardCap)return null;d=this.forcedCutFrame()}return this.sliceAt(d)}drainChunks(){let d=[];for(;this.samples>this.softCap;){let h=this.findPauseCutFrame();h===null&&(h=this.forcedCutFrame());let x=this.sliceAt(h);if(x===null)break;d.push(x)}return this.samples>0&&(d.push(ru(this.frames)),this.dropWindow(this.frames.length)),d}quietThreshold(){return Math.max(this.quietAbs,this.quietFraction*this.peakRms)}frameOffsets(){let d=new Array(this.frames.length+1),h=0;for(let x=0;x<this.frames.length;x+=1)d[x]=h,h+=this.frames[x].length;return d[this.frames.length]=h,d}findPauseCutFrame(){let d=this.quietThreshold(),h=this.frameOffsets(),x=this.frames.length,R=null,S=-1;for(let D=0;D<=x;D+=1){if(D<x&&this.frameLevels[D]<=d){S<0&&(S=D);continue}if(S>=0){let L=D;if(h[L]-h[S]>=this.minPauseSamples){let q=S+Math.floor((L-S)/2);for(;q>S&&h[q]>this.softCap;)q-=1;let G=h[q];G>=this.minHead&&G<=this.softCap&&(R=q)}S=-1}}return R}forcedCutFrame(){let d=this.frameOffsets(),h=Math.max(this.minHead,this.softCap-this.forcedSearch),x=null,R=1/0,S=null;for(let D=0;D<this.frames.length;D+=1){let W=d[D];if(W>this.softCap)break;W>=this.minHead&&(S=D),W>=h&&this.frameLevels[D]<R&&(R=this.frameLevels[D],x=D)}return x!==null?x:S}sliceAt(d){if(d===null||d<=0)return null;let h=ru(this.frames.slice(0,d));return this.dropWindow(d),h}dropWindow(d){this.frames=this.frames.slice(d),this.frameLevels=this.frameLevels.slice(d),this.samples=0;for(let h of this.frames)this.samples+=h.length;this.turnEpoch+=1,this.hypothesis=[]}};var Qy="workspace-voice:dictation",Zy=500,Xy=4800,Yy=10,Jy=4,ew=25,tw=140,rw={kind:"held",message:"Some of your words couldn't be turned into text. Retry them, or discard them and keep what's in the box.",canRetry:!0};function iw(o,d,h){let x=d>o?ew:tw;return o+(d-o)*(1-Math.exp(-h/x))}function nw(){return{connect:o=>ls().engine(o),createDetector:o=>Qf(o),getStream:()=>navigator.mediaDevices.getUserMedia(yf),isMicrophoneAllowedByFrame:()=>bf(document),now:()=>performance.now(),createChannel:()=>typeof BroadcastChannel=="function"?new BroadcastChannel(Qy):null}}function im(o){return o instanceof us&&o.filePath!==null?{kind:"download",message:`The speech model couldn't be downloaded (${o.filePath}). Check your internet connection and try again.`,canRetry:!0}:o instanceof Cr?{kind:"lost",message:"The speech engine stopped responding. Try again.",canRetry:!0}:{kind:"engine",message:`The speech model couldn't be loaded: ${o instanceof Error?o.message:String(o)}`,canRetry:!0}}function nm(o,d,h=nw()){let x=Vs(o.engineId),R=gf(x),S=`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,D="idle",W=null,L=null,q=null,G=null,Z=0,de=0,Oe=0,oe=0,Te=[],Pe=null,Ie=ge=>{D!==ge&&(D=ge,d.onStateChange(ge))},Fe=async()=>{let ge=W;W=null,ge!==null&&await ge.release()},Ye=(ge,Ve)=>{q=Ve===""?null:ge,d.onTentativeWords(Ve)},$e=ge=>{q===ge&&(q=null,d.onTentativeWords(""))},X=new Ws(ge=>h.connect(o).transcribe(ge),{onHeld:()=>{Fe(),L=null,Ie("idle"),d.onProblem(rw)}}),Me=(ge,Ve,bt)=>X.commit(Ve).then(_t=>{if(Z!==bt)return;let Lt=ge.commitText(_t.text);ge===L?Ye(ge,ge.tentativeText):$e(ge),Lt!==""&&d.onFinalWords(Lt)},()=>{}),ne=async(ge,Ve)=>{for(let bt of ge.drainChunks())try{let _t=await X.commit(bt);if(Z!==Ve)return;let Lt=ge.commitText(_t.text);$e(ge),Lt!==""&&d.onFinalWords(Lt)}catch(_t){return Z!==Ve||_t instanceof rs,void 0}Z===Ve&&($e(ge),L===null&&d.onUtteranceEnd())},mr=()=>{if(D!=="listening")return;let ge=new na(R);for(let Ve of Te)ge.addFrame(Ve);Te=[],L=ge,de=h.now()},Ht=()=>{let ge=L;L=null,ge!==null&&(G=ne(ge,Z))},gr=()=>{let ge=L;L=null,ge!==null&&$e(ge)},Ze=(ge,Ve)=>{if(D!=="listening")return;let bt=Z,_t=h.now(),Lt=oe===0?Kf:Math.min(200,Math.max(1,_t-oe));oe=_t,Oe=iw(Oe,Math.min(1,nu(ge)*Jy),Lt),d.onLevel(Oe);let Or=new Float32Array(ge),Et=L;if(Et===null){Te.push(Or),Te.length>Yy&&Te.shift();return}Et.addFrame(Or);for(let nt=Et.takeHeadSlice();nt!==null;nt=Et.takeHeadSlice())Me(Et,nt,bt);if(Et.bufferedSamples<Xy||_t-de<Zy)return;de=_t;let{audio:Hr,epoch:tn}=Et.windowAudio();X.preview(Hr).then(nt=>{nt===null||Z!==bt||Et!==L||(Et.applyHypothesis(nt.text,tn),Ye(Et,Et.tentativeText))})},Ke=()=>{Pe===null&&(Pe=h.createChannel(),Pe!==null&&(Pe.onmessage=ge=>{let Ve=ge.data;if(typeof Ve!="object"||Ve===null)return;let{type:bt,token:_t}=Ve;bt!=="dictation-started"||_t===S||(D==="listening"?sr():D==="starting"&&ar())}))},yt=ge=>{Ie("idle"),d.onProblem(ge)},wt=async()=>{if(D!=="idle")return;X.isHeld&&Ar(),d.onProblem(null),Z+=1;let ge=Z;Ie("starting");try{let Ve=await h.createDetector({assetBase:o.assetBase,getStream:h.getStream,onFrame:Ze,onSpeechStart:mr,onSpeechEnd:Ht,onMisfire:gr});if(Z!==ge){await Ve.release();return}W=Ve,await Ve.start()}catch(Ve){await Fe(),Z===ge&&yt(wf(Ve,h.isMicrophoneAllowedByFrame()));return}Z===ge&&(Ke(),Pe?.postMessage({type:"dictation-started",token:S}),Oe=0,oe=0,Te=[],Ie("listening"))},sr=async()=>{if(D!=="listening")return;let ge=Z;Ie("stopping");let Ve=L;L=null,await Fe(),Ve!==null&&(G=ne(Ve,ge)),G!==null&&await G,Z===ge&&Ie("idle")},ar=async()=>{Z+=1,L=null,G=null,X.clear(),q=null,await Fe(),d.onTentativeWords(""),d.onUtteranceEnd(),Ie("idle")},Gr=()=>{X.isHeld&&(d.onProblem(null),X.retryHeld())},Ar=()=>{X.isHeld&&(d.onProblem(null),X.discardHeld(),d.onTentativeWords(""),d.onUtteranceEnd())};return{get state(){return D},get isHeld(){return X.isHeld},start:wt,stop:sr,cancel:ar,retryHeld:Gr,discardHeld:Ar,dispose(){Z+=1,L=null,G=null,X.clear(),Fe(),Pe?.close(),Pe=null,D="idle"}}}async function sm(o,d,h){if(d!==null&&ts(o,d)!==null)return d;let x=h.gpu;if(x!==void 0&&ts(o,"webgpu")!==null)try{if(await x.requestAdapter()!==null)return"webgpu"}catch{}return"wasm"}function ds(o){return o instanceof Error?o.message:typeof o=="string"?o:"unknown error"}var sw="workspace-voice",aw={has:async()=>!1,read:async()=>null,write:async()=>{},prune:async()=>{}};function ow(o){let d=()=>o.open(sw);return{async has(h){try{return await(await d()).match(h)!==void 0}catch(x){return console.warn(`The kept speech model files could not be read: ${ds(x)}`),!1}},async read(h){try{let x=await(await d()).match(h);return x===void 0?null:await x.arrayBuffer()}catch(x){return console.warn(`The kept speech model files could not be read: ${ds(x)}`),null}},async write(h,x){try{await(await d()).put(h,new Response(x))}catch(R){console.warn(`A speech model file could not be kept for next time: ${ds(R)}`)}},async prune(h,x){try{let R=await d();for(let S of await R.keys())S.url.startsWith(h)&&!x.has(S.url)&&await R.delete(S.url)}catch(R){console.warn(`The kept speech model files could not be pruned: ${ds(R)}`)}}}}function am(){let o=globalThis.caches;return o===void 0?aw:ow(o)}function uw(){return{store:am(),navigator}}async function om(o,d=uw()){let h=Vs(o.engineId),x=await sm(h,o.preferredDevice,d.navigator),R=ts(h,x);if(R===null)throw new Error(`${h.displayName} has no ${x} variant; the device pick must offer one it has`);return{isDownloaded:(await Promise.all(Uo(h,R).map(D=>d.store.has(Fo(h,D))))).every(D=>D),totalBytes:mf(h,R),device:x}}var lw="assets/voice/",dw="workspace-voice:engine",pw="workspace-voice:device";function um(o=globalThis){return{isSecureContext:o.isSecureContext===!0,hasMicrophoneApi:typeof o.navigator?.mediaDevices?.getUserMedia=="function",hasAudioWorklet:typeof o.AudioContext=="function"&&typeof o.AudioWorkletNode=="function",hasWebAssembly:typeof o.WebAssembly=="object",hasWorkers:typeof o.Worker=="function"}}function lm(o,d,h,x){let R=o.getItem(dw),S=Bo.some(L=>L.id===R)?R:ff(x),D=o.getItem(pw);return{engineId:S,preferredDevice:D==="webgpu"||D==="wasm"?D:x==="touch"?"wasm":null,assetBase:new URL(`${d}/${lw}`,h).href}}function dm(o){return o.isSecureContext&&o.hasMicrophoneApi&&o.hasAudioWorklet&&o.hasWebAssembly&&o.hasWorkers}var cw="/voice";function su(){return lm(localStorage,cw,location.href,"desktop")}function uv(){return dm(um())}function hw(){return ia().getQueryData(ls().loadQueryOptions(su()).queryKey)!==void 0}var sa=class extends Error{},fw=["transformers-ort/ort-wasm-simd-threaded.jsep.mjs","transformers-ort/ort-wasm-simd-threaded.jsep.wasm","vad-ort/ort-wasm-simd-threaded.mjs","vad-ort/ort-wasm-simd-threaded.wasm","vad/vad.worklet.bundle.min.js","vad/silero_vad_v5.onnx"],mw="Talking on this computer needs the workspace's speech files, which aren't there. Restart the workspace, or talk from your phone.";async function gw(o){if((await Promise.all(fw.map(h=>fetch(`${o}${h}`,{method:"HEAD",cache:"no-store"}).then(x=>x.ok,()=>!1)))).includes(!1))throw new sa(mw)}function pm(o){return`${Math.max(1,Math.round(o/1e6))} MB`}async function lv(o){let d=su(),h=ls();if(hw())return;await gw(d.assetBase);let x=null;try{let L=await om(d);L.isDownloaded||(x=L.totalBytes)}catch{}let R=x===null?"Getting talking ready on this computer...":`Downloading the speech model (${pm(x)}, first time only)...`;o(R);let S=new zo(ia(),{queryKey:h.progressQueryKey(d),queryFn:qr}),D=-1,W=S.subscribe(L=>{let q=L.data;if(q==null||q.totalBytes<=0)return;let G=Math.min(100,Math.floor(q.loadedBytes/q.totalBytes*100));G!==D&&(D=G,o(G>=100?"Starting the speech model...":`Downloading the speech model (${pm(q.totalBytes)}, first time only)... ${G}%`))});try{await h.request(d)}catch(L){throw new sa(im(L).message)}finally{W(),o(null)}}function dv(o){let d=nm(su(),{onStateChange:o.onState,onLevel:()=>{},onFinalWords:o.onFinalWords,onTentativeWords:o.onTentativeWords,onUtteranceEnd:()=>o.onTentativeWords(""),onProblem:h=>{h!==null&&o.onProblem(h.kind==="held"?"Some of what you said couldn't be turned into text, so it was left out.":h.message)}});return{get state(){return d.state},start:()=>d.start(),stop:()=>d.stop(),cancel:()=>d.cancel(),dispose:()=>d.dispose()}}export{mw as MISSING_RUNTIME_MESSAGE,sa as VoiceSetupError,dv as createSession,hw as isReady,uv as isSupported,lv as prepare};
