import { useEffect, useMemo, useState } from "react";
import * as Lucide from "lucide-react";
import { tools, categories, type Tool } from "./tools/catalog";
import { runTool, type ToolResult } from "./tools/engine";

const icon=(name:string,size=18)=>{const C=(Lucide as any)[name.split("-").map(x=>x[0].toUpperCase()+x.slice(1)).join("")]||Lucide.Sparkles;return <C size={size} strokeWidth={1.8}/>};
const categoryIcons:Record<string,string>={"All tools":"Sparkles","Developer":"Code2","Text":"Type","Images":"Image","PDF":"FileText","Data":"Database","Design":"Palette","Security":"ShieldCheck","Utilities":"Calculator","Files":"Folder","Media":"Clapperboard"};
const examples:Record<string,string>={"image-resize":"1200 x 800","image-compress":"0.75 (quality 0.1–1)","image-convert":"webp, png or jpg","image-flip":"horizontal or vertical","pdf-split":"1,3,5-7 (blank exports all pages)","pdf-rotate":"90, 180 or 270","base64":"Prefix with decode: to decode Base64","url":"Prefix with decode: to decode URL text","text-diff":"Paste original, then a line with --- , then revised text","regex":"Pattern on first line, test text below","zip-extract":"Choose a ZIP file"};
function ToolDialog({tool,onClose,onUsed}:{tool:Tool;onClose:()=>void;onUsed:()=>void}){
 const [value,setValue]=useState("");const [files,setFiles]=useState<File[]>([]);const [result,setResult]=useState<ToolResult|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const run=async()=>{setBusy(true);setError("");setResult(null);try{const r=await runTool(tool,value,files);setResult(r);onUsed();}catch(e){setError(e instanceof Error?e.message:"Something went wrong.");}finally{setBusy(false);}};
 const save=()=>{if(!result?.blob||!result.filename)return;const url=URL.createObjectURL(result.blob);const a=document.createElement("a");a.href=url;a.download=result.filename;a.click();URL.revokeObjectURL(url);};
 const copy=async()=>{if(result?.text)await navigator.clipboard.writeText(result.text);};
 const fileMode=tool.kind!=="text";
 return <div className="modal-shade" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={tool.name}>
  <header className="dialog-head"><div className="dialog-icon">{icon(tool.icon,21)}</div><div className="dialog-title"><span>{tool.category}</span><h2>{tool.name}</h2><p>{tool.description}</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><Lucide.X/></button></header>
  <div className="dialog-content">
   {fileMode&&<div className="file-drop"><Lucide.UploadCloud size={25}/><b>{tool.kind==="multi"?"Choose one or more files":"Choose a file"}</b><span>{tool.accept||"Any file"} · Processed in this browser</span><input type="file" multiple={tool.kind==="multi"} accept={tool.accept} onChange={e=>setFiles(Array.from(e.target.files||[]))}/>{files.length>0&&<div className="file-selected">{files.map(f=>f.name).join(" · ")}</div>}</div>}
   {(tool.kind==="text"||examples[tool.id])&&<><label className="field-label">{tool.kind==="text"?"Input":"Options"}</label><textarea className="tool-input" rows={tool.kind==="text"?8:2} value={value} onChange={e=>setValue(e.target.value)} placeholder={examples[tool.id]||tool.placeholder||"Paste or type here…"}/></>}
   <div className="dialog-actions"><button className="primary-button" onClick={run} disabled={busy}>{busy?<Lucide.LoaderCircle className="spin" size={17}/>:<Lucide.Sparkles size={17}/>} {busy?"Working…":"Run "+tool.name}</button><button className="quiet-button" onClick={()=>{setValue("");setFiles([]);setResult(null);setError("");}}>Reset</button></div>
   {error&&<div className="error-message"><Lucide.AlertCircle size={16}/>{error}</div>}
   {result?.text&&<div className="result-wrap"><div className="result-heading"><label className="field-label">Result</label><button className="copy-button" onClick={copy}><Lucide.Copy size={14}/> Copy</button></div><pre className="result-output">{result.text}</pre>{result.blob&&<button className="download-button" onClick={save}><Lucide.Download size={16}/> Download {result.filename}</button>}</div>}
   {result?.blob&&!result.text&&<div className="result-wrap"><p className="success-message"><Lucide.CheckCircle2 size={17}/>{result.filename} is ready.</p><button className="download-button" onClick={save}><Lucide.Download size={16}/> Download file</button></div>}
   <p className="privacy-note"><Lucide.ShieldCheck size={14}/> Files and text are processed locally in your browser for this tool.</p>
  </div>
 </section></div>;
}
export default function App(){
 const [query,setQuery]=useState("");const [active,setActive]=useState("All tools");const [selected,setSelected]=useState<Tool|null>(null);
 const [dark,setDark]=useState(()=>localStorage.getItem("nifty-theme")==="dark");
 const [favorites,setFavorites]=useState<string[]>(()=>JSON.parse(localStorage.getItem("nifty-favorites")||"[]"));
 const [recent,setRecent]=useState<string[]>(()=>JSON.parse(localStorage.getItem("nifty-recent")||"[]"));
 const [view,setView]=useState<"explore"|"favorites"|"recent">("explore");
 useEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light";localStorage.setItem("nifty-theme",dark?"dark":"light");},[dark]);
 useEffect(()=>{localStorage.setItem("nifty-favorites",JSON.stringify(favorites));},[favorites]);
 useEffect(()=>{localStorage.setItem("nifty-recent",JSON.stringify(recent));},[recent]);
 useEffect(()=>{const fn=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();document.getElementById("nifty-search")?.focus();}if(e.key==="Escape")setSelected(null);};window.addEventListener("keydown",fn);return()=>window.removeEventListener("keydown",fn);},[]);
 const visible=useMemo(()=>{let list=tools;if(view==="favorites")list=list.filter(t=>favorites.includes(t.id));if(view==="recent")list=list.filter(t=>recent.includes(t.id)).sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));if(active!=="All tools"&&view==="explore")list=list.filter(t=>t.category===active);return list.filter(t=>(t.name+" "+t.description+" "+t.category).toLowerCase().includes(query.toLowerCase()));},[active,query,view,favorites,recent]);
 const chooseView=(v:"explore"|"favorites"|"recent")=>{setView(v);setActive("All tools");};
 const used=()=>setRecent(v=>[selected!.id,...v.filter(x=>x!==selected!.id)].slice(0,12));
 const toggleFavorite=(id:string)=>setFavorites(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);
 const activeTitle=view==="favorites"?"Your favorites":view==="recent"?"Recently used":active==="All tools"?"Find your flow":active+" tools";
 return <main className={dark?"nifty-app dark":"nifty-app"}>
  <aside className="sidebar"><a className="brand" href="#" onClick={()=>chooseView("explore")}><span className="brand-symbol"><Lucide.Sparkles size={20}/></span><span>Nifty<span className="brand-dot">.</span></span></a>
   <nav className="primary-nav"><button className={"nav-item "+(view==="explore"?"active":"")} onClick={()=>chooseView("explore")}>{icon("house")}<span>Explore</span></button><button className={"nav-item "+(view==="favorites"?"active":"")} onClick={()=>chooseView("favorites")}>{icon("heart")}<span>Favorites</span><small>{favorites.length||""}</small></button><button className={"nav-item "+(view==="recent"?"active":"")} onClick={()=>chooseView("recent")}>{icon("clock-3")}<span>Recently used</span></button></nav>
   <div className="side-heading">DISCOVER</div><nav className="category-nav">{categories.map(c=><button key={c} className={"nav-item "+(active===c&&view==="explore"?"active":"")} onClick={()=>{setActive(c);setView("explore");}}>{icon(categoryIcons[c]||"shapes")}<span>{c}</span><small>{c==="All tools"?tools.length:tools.filter(t=>t.category===c).length||""}</small></button>)}</nav>
   <div className="sidebar-bottom"><div className="privacy-card"><span><Lucide.ShieldCheck size={17}/></span><div><b>Private by design</b><p>Local-first tools. Your files stay yours.</p></div></div><button className="nav-item" onClick={()=>setDark(!dark)}>{icon(dark?"sun":"moon")}<span>{dark?"Light appearance":"Dark appearance"}</span></button><div className="sidebar-foot">Nifty · Made for everyday work</div></div>
  </aside>
  <section className="main-panel"><header className="topbar"><div className="mobile-brand"><span className="brand-symbol"><Lucide.Sparkles size={17}/></span>Nifty<span className="brand-dot">.</span></div><div className="crumb">Workspace <span>/</span> {view==="explore"?active:view}</div><div className="topbar-right"><span className="local-indicator"><i/> Runs locally</span><button className="icon-button theme-button" onClick={()=>setDark(!dark)} aria-label="Toggle appearance">{icon(dark?"sun":"moon")}</button></div></header>
   <div className="page-content"><section className="hero-panel"><div className="hero-copy"><div className="overline"><i/> YOUR EVERYDAY WORKSPACE</div><h1>Make room for<br/><em>the good stuff.</em></h1><p>A little collection of useful things that make everyday work feel lighter, faster and simpler.</p><div className="hero-points"><span><Lucide.Check size={14}/> Free to use</span><span><Lucide.ShieldCheck size={14}/> Private by design</span><span><Lucide.Zap size={14}/> No clutter</span></div></div><div className="hero-visual"><div className="hero-ring ring-a"/><div className="hero-ring ring-b"/><div className="float-spark">✳</div><div className="mock-sheet"><div/><div/><div/><div className="mock-colors"><i/><i/><i/></div></div><div className="mock-note"><span><Lucide.WandSparkles size={23}/></span><b>Make it nifty.</b><small>One less thing to worry about.</small><i/></div></div></section>
    <div className="search-bar"><Lucide.Search size={19}/><input id="nifty-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tools, categories and more…"/>{query&&<button onClick={()=>setQuery("")}><Lucide.X size={16}/></button>}<kbd>⌘ K</kbd></div>
    <section className="collection-head"><div><div className="overline muted-overline">{view==="favorites"?"SAVED BY YOU":view==="recent"?"PICK UP WHERE YOU LEFT OFF":"THE COLLECTION"}</div><h2>{activeTitle}</h2><p>{visible.length} {visible.length===1?"tool":"tools"} to make things easier.</p></div><button className="view-all" onClick={()=>{setQuery("");chooseView("explore");}}>Explore all <Lucide.ArrowRight size={16}/></button></section>
    {visible.length?<div className="tools-grid">{visible.map(t=><article className="tool-card" key={t.id} onClick={()=>setSelected(t)}><div className="tool-card-top"><div className="tool-icon">{icon(t.icon,20)}</div><button className={"favorite-toggle "+(favorites.includes(t.id)?"saved":"")} aria-label="Toggle favorite" onClick={e=>{e.stopPropagation();toggleFavorite(t.id)}}>{icon("heart",17)}</button></div><div className="tool-card-body"><h3>{t.name}</h3><p>{t.description}</p></div><div className="tool-card-bottom"><span>{t.category}</span><Lucide.ArrowUpRight size={17}/></div></article>)}</div>:<div className="empty-state"><Lucide.Sparkles size={26}/><h3>Nothing here just yet</h3><p>Try another search or browse the full collection.</p><button className="quiet-button" onClick={()=>{setQuery("");chooseView("explore");}}>Explore all tools</button></div>}
    <footer className="page-footer"><a className="brand footer-brand" href="#"><span className="brand-symbol"><Lucide.Sparkles size={15}/></span>Nifty<span className="brand-dot">.</span></a><span>Made for the little things that add up.</span><span>Simple. Useful. Yours.</span></footer>
   </div>
  </section>
  {selected&&<ToolDialog tool={selected} onClose={()=>setSelected(null)} onUsed={used}/>}
 </main>;
}
