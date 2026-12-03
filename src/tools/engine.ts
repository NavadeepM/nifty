import { PDFDocument, degrees } from "pdf-lib";
import JSZip from "jszip";
import QRCode from "qrcode";
import type { Tool } from "./catalog";
export type ToolResult = { text?: string; blob?: Blob; filename?: string };
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const hex=(s:string)=>{let h=s.replace("#","").trim();if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(h))throw Error("Enter a valid HEX color.");if(h.length===3)h=h.split("").map(x=>x+x).join("");return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16)}};
const hsl=(r:number,g:number,b:number)=>{r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0,l=(max+min)/2;if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);if(max===r)h=(g-b)/d+(g<b?6:0);else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h/=6;}return [Math.round(h*360),Math.round(s*100),Math.round(l*100)]};
const lum=(c:{r:number;g:number;b:number})=>{const f=(v:number)=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
const fileResult=(blob:Blob,filename:string):ToolResult=>({blob,filename,text:"Your file is ready."});
async function imageAction(id:string,file:File,arg:string):Promise<ToolResult>{
 const bmp=await createImageBitmap(file);const canvas=document.createElement("canvas");let w=bmp.width,h=bmp.height;
 if(id==="image-resize"){const p=arg.toLowerCase().split(/[x, ]+/).map(Number);if(!p[0]||!p[1])throw Error("Enter dimensions like 1200 x 800.");w=Math.round(p[0]);h=Math.round(p[1]);if(w>8000||h>8000||w<1||h<1)throw Error("Dimensions must be 1–8000 pixels.");}
 canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas is unavailable.");
 if(id==="image-info"){const result="Name: "+file.name+"\nType: "+file.type+"\nSize: "+(file.size/1024).toFixed(1)+" KB\nDimensions: "+bmp.width+" × "+bmp.height+" px";bmp.close();return {text:result};}
 if(id==="image-base64"){ctx.drawImage(bmp,0,0,w,h);const result=canvas.toDataURL(file.type||"image/png");bmp.close();return {text:result};}
 if(id==="image-flip"){const vertical=arg.toLowerCase().includes("vertical");ctx.translate(vertical?0:w,vertical?h:0);ctx.scale(vertical?1:-1,vertical?-1:1);}
 ctx.drawImage(bmp,0,0,w,h);
 if(id==="image-grayscale"){const d=ctx.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const y=.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=y;}ctx.putImageData(d,0,0);}
 let type=file.type||"image/png",quality=.82,ext=type.split("/")[1]||"png";
 if(id==="image-compress"){if(!/image\/(png|jpeg|webp)/.test(type))type="image/jpeg";quality=clamp(Number(arg)||.75,.1,1);ext=type.split("/")[1];}
 if(id==="image-convert"){const v=arg.toLowerCase();type=v==="jpg"||v==="jpeg"?"image/jpeg":v==="webp"?"image/webp":"image/png";ext=type.split("/")[1];}
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Could not export image.")),type,quality));bmp.close();return fileResult(blob,file.name.replace(/\.[^.]+$/,"")+"-nifty."+ext);
}
async function pdfAction(id:string,files:File[],arg:string):Promise<ToolResult>{
 const bytes=await Promise.all(files.map(f=>f.arrayBuffer()));
 if(id==="pdf-merge"){if(files.length<2)throw Error("Select at least two PDF files.");const out=await PDFDocument.create();for(const b of bytes){const doc=await PDFDocument.load(b);(await out.copyPages(doc,doc.getPageIndices())).forEach(p=>out.addPage(p));}return fileResult(new Blob([new Uint8Array(await out.save()).buffer as ArrayBuffer],{type:"application/pdf"}),"nifty-merged.pdf");}
 const doc=await PDFDocument.load(bytes[0]);const pages=doc.getPages();
 if(id==="pdf-info")return {text:"File: "+files[0].name+"\nPages: "+pages.length+"\nTitle: "+(doc.getTitle()||"Not set")+"\nAuthor: "+(doc.getAuthor()||"Not set")};
 if(id==="pdf-rotate"){const a=Number(arg)||90;if(![90,180,270].includes(a))throw Error("Enter 90, 180 or 270.");pages.forEach(p=>p.setRotation(degrees((p.getRotation().angle+a)%360)));return fileResult(new Blob([new Uint8Array(await doc.save()).buffer as ArrayBuffer],{type:"application/pdf"}),"nifty-rotated.pdf");}
 if(id==="pdf-split"){let ids=doc.getPageIndices();if(arg.trim()){const s=new Set<number>();for(const part of arg.split(",")){const m=part.trim().match(/^(\d+)(?:-(\d+))?$/);if(!m)throw Error("Use page numbers like 1,3,5-7.");const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b>pages.length||a>b)throw Error("Page range outside this PDF.");for(let n=a;n<=b;n++)s.add(n-1);}ids=[...s].sort((a,b)=>a-b);}const out=await PDFDocument.create();(await out.copyPages(doc,ids)).forEach(p=>out.addPage(p));return fileResult(new Blob([new Uint8Array(await out.save()).buffer as ArrayBuffer],{type:"application/pdf"}),"nifty-pages.pdf");}
 throw Error("Unsupported PDF action.");
}
export async function runTool(tool:Tool,input:string,files:File[]):Promise<ToolResult>{
 const f=files[0];
 if(tool.id.startsWith("image-")){if(!f)throw Error("Choose an image file.");return imageAction(tool.id,f,input);}
 if(tool.id.startsWith("pdf-")){if(!f)throw Error("Choose a PDF file.");return pdfAction(tool.id,files,input);}
 if(tool.id==="zip-create"){if(!files.length)throw Error("Choose files to archive.");const zip=new JSZip();files.forEach(file=>zip.file(file.name,file));return fileResult(await zip.generateAsync({type:"blob"}),"nifty-archive.zip");}
 if(tool.id==="zip-extract"){if(!f)throw Error("Choose a ZIP file.");const zip=await JSZip.loadAsync(f),out=new JSZip();const names=Object.keys(zip.files).filter(n=>!zip.files[n].dir);for(const n of names)out.file(n,await zip.files[n].async("uint8array"));return fileResult(await out.generateAsync({type:"blob"}),"nifty-extracted.zip");}
 if(["file-info","audio-info","video-info"].includes(tool.id)){if(!f)throw Error("Choose a file.");return {text:"Name: "+f.name+"\nType: "+(f.type||"Unknown")+"\nSize: "+(f.size/1024).toFixed(2)+" KB\nLast modified: "+new Date(f.lastModified).toLocaleString()};}
 if(tool.id==="data-url"){const m=input.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);if(!m)throw Error("Paste a valid data URL.");const mime=m[1]||"application/octet-stream",data=m[2]?Uint8Array.from(atob(m[3]),c=>c.charCodeAt(0)):new TextEncoder().encode(decodeURIComponent(m[3]));return fileResult(new Blob([data],{type:mime}),"nifty-download.bin");}
 let result="";
 switch(tool.id){
 case "json-format":result=JSON.stringify(JSON.parse(input),null,2);break;
 case "json-validate":JSON.parse(input);result="Valid JSON ✓";break;
 case "json-to-csv":{const a=JSON.parse(input);if(!Array.isArray(a)||!a.length||typeof a[0]!=="object")throw Error("Provide a non-empty JSON array of objects.");const keys=[...new Set(a.flatMap((o:any)=>Object.keys(o)))];const cell=(v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"';result=[keys.map(cell).join(","),...a.map((o:any)=>keys.map(k=>cell(o[k])).join(","))].join("\n");break;}
 case "csv-to-json":{const lines=input.trim().split(/\r?\n/);if(lines.length<2)throw Error("Provide CSV with a header and data row.");const parse=(line:string)=>{const a:string[]=[];let s="",q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'){s+='"';i++;}else if(c==='"')q=!q;else if(c===","&&!q){a.push(s);s="";}else s+=c;}a.push(s);return a;};const keys=parse(lines[0]);result=JSON.stringify(lines.slice(1).filter(Boolean).map(line=>{const vals=parse(line);return Object.fromEntries(keys.map((k,i)=>[k,vals[i]??""]));}),null,2);break;}
 case "base64":result=input.startsWith("decode:")?decodeURIComponent(escape(atob(input.slice(7).trim()))):btoa(unescape(encodeURIComponent(input)));break;
 case "url":result=input.startsWith("decode:")?decodeURIComponent(input.slice(7)):encodeURIComponent(input);break;
 case "uuid":result=Array.from({length:clamp(Number(input)||1,1,100)},()=>crypto.randomUUID()).join("\n");break;
 case "password":{const n=clamp(Number(input)||20,8,128),chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-",bytes=crypto.getRandomValues(new Uint32Array(n));result=Array.from(bytes,b=>chars[b%chars.length]).join("");break;}
 case "hash":result=[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(input)))].map(b=>b.toString(16).padStart(2,"0")).join("");break;
 case "jwt":{const p=input.trim().split(".");if(p.length!==3)throw Error("A JWT must have three parts.");const dec=(s:string)=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));result=JSON.stringify({header:dec(p[0]),payload:dec(p[1]),signature:"Not verified. This tool only decodes."},null,2);break;}
 case "regex":{const [pattern,...rest]=input.split("\n"),body=rest.join("\n"),m=pattern.match(/^\/(.*)\/([gimsuy]*)$/),re=new RegExp(m?m[1]:pattern,m?(m[2].includes("g")?m[2]:m[2]+"g"):"g");result=[...body.matchAll(re)].map(x=>"Match: "+x[0]+" at "+x.index).join("\n")||"No matches found.";break;}
 case "html-escape":result=input.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");break;
 case "xml-format":{const raw=input.replace(/>\s*</g,"><").replace(/></g,">\n<");let depth=0;result=raw.split("\n").map(line=>{const t=line.trim();if(/^<\//.test(t))depth=Math.max(0,depth-1);const out="  ".repeat(depth)+t;if(/^<[^!?/][^>]*[^/]?>$/.test(t)&&!/<\//.test(t))depth++;return out;}).join("\n");break;}
 case "slug":result=input.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");break;
 case "color-palette":{const c=hex(input);const rgb=(r:number,g:number,b:number)=>"#"+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,"0")).join("").toUpperCase();const base=[c.r,c.g,c.b];result=[0,.18,.36,.54,.72].map((t,i)=>{const vals=base.map(v=>v+(255-v)*t);return "Tint "+(i+1)+": "+rgb(vals[0],vals[1],vals[2]);}).concat(["Base: "+rgb(c.r,c.g,c.b)]).join("\n");break;}
 case "qr-code":{if(!input.trim())throw Error("Enter text or a URL to encode.");const data=await QRCode.toDataURL(input,{width:900,margin:2});const response=await fetch(data);return fileResult(await response.blob(),"nifty-qr-code.png");}
 case "css-minify":result=input.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,])\s*/g,"$1").trim();break;
 case "sql-format":result=input.replace(/\s+/g," ").replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|ON|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM)\b/gi,"\n$1").trim();break;
 case "case":result=input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());break;
 case "word-count":result="Words: "+(input.trim()?input.trim().split(/\s+/).length:0)+"\nCharacters: "+input.length+"\nNo spaces: "+input.replace(/\s/g,"").length+"\nLines: "+(input?input.split("\n").length:0)+"\nReading time: "+Math.ceil(input.trim().split(/\s+/).filter(Boolean).length/200)+" min";break;
 case "lorem":result=Array.from({length:clamp(Number(input)||3,1,30)},()=>"Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.").join("\n\n");break;
 case "remove-duplicates":result=[...new Set(input.split(/\r?\n/))].join("\n");break;
 case "sort-lines":result=input.split(/\r?\n/).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"})).join("\n");break;
 case "reverse-text":result=[...input].reverse().join("");break;
 case "markdown-clean":result=input.replace(/\x60{3}[\s\S]*?\x60{3}/g,"").replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/[#>*_~]/g,"").replace(/\n{3,}/g,"\n\n");break;
 case "text-diff":{const [a,b]=input.split(/\n---\s*\n/);if(b===undefined)throw Error("Separate versions with a line containing ---");const aa=a.split("\n"),bb=b.split("\n");result="CHANGES (− removed, + added)\n"+aa.filter(x=>!bb.includes(x)).map(x=>"− "+x).concat(bb.filter(x=>!aa.includes(x)).map(x=>"+ "+x)).join("\n");break;}
 case "color-convert":{const c=hex(input);result="HEX: #"+[c.r,c.g,c.b].map(v=>v.toString(16).padStart(2,"0")).join("").toUpperCase()+"\nRGB: "+c.r+", "+c.g+", "+c.b+"\nHSL: "+hsl(c.r,c.g,c.b).join(", ")+"%";break;}
 case "gradient":{const p=input.split(",").map(x=>x.trim());if(p.length!==2)throw Error("Enter two HEX colors separated by a comma.");hex(p[0]);hex(p[1]);result="background: linear-gradient(135deg, "+p[0]+", "+p[1]+");";break;}
 case "contrast":{const p=input.split(/[\s,]+/).filter(Boolean);if(p.length!==2)throw Error("Enter foreground and background HEX colors separated by a comma.");const a=lum(hex(p[0])),b=lum(hex(p[1])),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);result="Contrast ratio: "+ratio.toFixed(2)+":1\nWCAG AA normal text: "+(ratio>=4.5?"Pass":"Fail")+"\nWCAG AA large text: "+(ratio>=3?"Pass":"Fail")+"\nWCAG AAA normal text: "+(ratio>=7?"Pass":"Fail");break;}
 case "timestamp":{const d=/^\d+$/.test(input.trim())?new Date(Number(input)*1000):new Date(input);if(Number.isNaN(d.getTime()))throw Error("Enter a valid timestamp or ISO date.");result="ISO: "+d.toISOString()+"\nLocal: "+d.toLocaleString()+"\nUnix seconds: "+Math.floor(d.getTime()/1000)+"\nMilliseconds: "+d.getTime();break;}
 case "unit":{const m=input.trim().match(/^([\d.]+)\s*(km|mi|m|ft|cm|in|kg|lb|g|c|f)\s+to\s+(km|mi|m|ft|cm|in|kg|lb|g|c|f)$/i);if(!m)throw Error("Examples: 10 km to mi, 72 kg to lb, 25 c to f.");const n=Number(m[1]),a=m[2].toLowerCase(),b=m[3].toLowerCase(),factor:Record<string,number>={km:1000,mi:1609.344,m:1,ft:.3048,cm:.01,in:.0254,kg:1,lb:.45359237,g:.001};if(a==="c"&&b==="f")result=(n*9/5+32).toFixed(2)+" °F";else if(a==="f"&&b==="c")result=((n-32)*5/9).toFixed(2)+" °C";else if(factor[a]&&factor[b])result=String(n*factor[a]/factor[b])+" "+b;else throw Error("Those units cannot be converted together.");break;}
 case "percentage":{const m=input.match(/^([\d.]+)%\s*of\s*([\d.]+)$/i);if(!m)throw Error("Use this format: 15% of 240");result=String(Number(m[1])*Number(m[2])/100);break;}
 case "number-base":{const n=Number(input.trim());if(!Number.isSafeInteger(n))throw Error("Enter a safe whole number. Use 0b, 0o or 0x prefixes when needed.");result="Decimal: "+n+"\nBinary: "+n.toString(2)+"\nOctal: "+n.toString(8)+"\nHex: "+n.toString(16).toUpperCase();break;}
 default:throw Error("This tool is not implemented yet.");
 }
 return {text:result};
}
