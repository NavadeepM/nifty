import { useMemo, useState } from "react";
import {
  ArrowDownUp, ArrowRight, Braces, Check, ChevronDown, Clock3, Code2,
  Copy, FileImage, FileJson, FileText, Fingerprint, Heart, Home, Image,
  Layers3, Menu, Moon, Search, Settings2, ShieldCheck, Sparkles, Sun,
  Type, WandSparkles, X, Zap
} from "lucide-react";

type Tool = { id:string; name:string; description:string; category:string; icon:string; tag?:string };
const tools:Tool[] = [
  {id:"json",name:"JSON formatter",description:"Format, validate and tidy JSON data.",category:"Developer",icon:"braces",tag:"Popular"},
  {id:"base64",name:"Base64 encoder",description:"Encode or decode text to Base64.",category:"Developer",icon:"code"},
  {id:"uuid",name:"UUID generator",description:"Generate unique identifiers instantly.",category:"Developer",icon:"fingerprint"},
  {id:"case",name:"Case converter",description:"Switch text between common letter cases.",category:"Text",icon:"type"},
  {id:"words",name:"Word counter",description:"Count words, characters and reading time.",category:"Text",icon:"file"},
  {id:"lorem",name:"Lorem ipsum",description:"Create placeholder text for your next design.",category:"Text",icon:"text"},
  {id:"color",name:"Color picker",description:"Explore colors and copy HEX, RGB and HSL.",category:"Design",icon:"image"},
  {id:"image",name:"Image details",description:"Preview an image and inspect its dimensions.",category:"Images",icon:"image"},
  {id:"password",name:"Password generator",description:"Create a strong random password locally.",category:"Security",icon:"shield"},
  {id:"timestamp",name:"Timestamp converter",description:"Convert Unix timestamps and dates.",category:"Utilities",icon:"clock"},
  {id:"diff",name:"Text compare",description:"Compare two pieces of text side by side.",category:"Text",icon:"layers"},
  {id:"url",name:"URL encoder",description:"Encode or decode URL components.",category:"Developer",icon:"arrow"}
];
const categories = [
  {name:"All tools",icon:Sparkles,count:tools.length},
  {name:"Developer",icon:Code2,count:3},{name:"Text",icon:Type,count:4},
  {name:"Images",icon:Image,count:1},{name:"Design",icon:Layers3,count:1},
  {name:"Security",icon:ShieldCheck,count:1},{name:"Utilities",icon:Zap,count:1}
];
function Icon({name}:{name:string}) {
  const props={size:19,strokeWidth:1.8};
  const map:Record<string,any>={braces:Braces,code:Code2,fingerprint:Fingerprint,type:Type,file:FileText,text:FileText,image:FileImage,shield:ShieldCheck,clock:Clock3,layers:Layers3,arrow:ArrowDownUp};
  const I=map[name]||Sparkles; return <I {...props}/>;
}
function ToolWorkspace({tool,onClose}:{tool:Tool;onClose:()=>void}) {
  const [input,setInput]=useState(""); const [output,setOutput]=useState(""); const [error,setError]=useState(""); const [mode,setMode]=useState("encode");
  const run=()=>{
    setError(""); setOutput("");
    try {
      let result="";
      switch(tool.id){
        case "json": result=JSON.stringify(JSON.parse(input),null,2); break;
        case "base64": result=mode==="encode"?btoa(unescape(encodeURIComponent(input))):decodeURIComponent(escape(atob(input.trim()))); break;
        case "case": result=mode==="UPPERCASE"?input.toUpperCase():mode==="lowercase"?input.toLowerCase():mode==="Title Case"?input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()):input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()); break;
        case "lorem": result=Array.from({length:Math.max(1,Math.min(20,Number(input)||3))},()=>"Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante.").join("\n\n"); break;
        case "uuid": result=Array.from({length:Math.max(1,Math.min(50,Number(input)||1))},()=>crypto.randomUUID()).join("\n"); break;
        case "password": {const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";result=Array.from({length:Math.max(8,Math.min(128,Number(input)||20))},()=>chars[crypto.getRandomValues(new Uint32Array(1))[0]%chars.length]).join("");break;}
        case "url": result=mode==="encode"?encodeURIComponent(input):decodeURIComponent(input);break;
        case "timestamp": {const d= /^\d+$/.test(input)?new Date(Number(input)*1000):new Date(input); if(Number.isNaN(d.getTime())) throw Error("Enter a valid date or Unix timestamp."); result=d.toISOString()+"\nUnix seconds: "+Math.floor(d.getTime()/1000);break;}
        case "words": result="Words: "+(input.trim()?input.trim().split(/\s+/).length:0)+"\nCharacters: "+input.length+"\nCharacters (no spaces): "+input.replace(/\s/g,"").length+"\nReading time: "+Math.ceil(input.trim().split(/\s+/).filter(Boolean).length/200)+" min";break;
        case "diff": result="Text comparison\n\n"+(input.split("\n").map((line,i)=>String(i+1).padStart(3,"0")+"  "+line).join("\n"));break;
        default: result=input;
      }
      setOutput(result);
    }catch(e){setError(e instanceof Error?e.message:"Something went wrong. Check your input.");}
  };
  const copy=()=>navigator.clipboard?.writeText(output);
  return <div className="workspace-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className="workspace">
      <header className="workspace-head"><div className="tool-icon large"><Icon name={tool.icon}/></div><div className="workspace-title"><span className="eyebrow">{tool.category}</span><h2>{tool.name}</h2><p>{tool.description}</p></div><button className="icon-btn" onClick={onClose} aria-label="Close"><X/></button></header>
      <div className="workspace-body">
        {["base64","url","case"].includes(tool.id)&&<div className="segmented">{(tool.id==="case"?["Title Case","UPPERCASE","lowercase"]:["encode","decode"]).map(v=><button className={mode===v?"selected":""} onClick={()=>setMode(v)} key={v}>{v}</button>)}</div>}
        <label className="field-label">{["uuid","password","lorem"].includes(tool.id)?"Quantity / length":"Input"}</label>
        <textarea value={input} onChange={e=>setInput(e.target.value)} placeholder={tool.id==="json"?'Paste JSON here…':tool.id==="uuid"?"Number of UUIDs (default 1)":tool.id==="password"?"Password length (default 20)":tool.id==="lorem"?"Number of paragraphs (default 3)":"Type or paste here…"} rows={7}/>
        <div className="workspace-actions"><button className="primary-btn" onClick={run}><WandSparkles size={17}/> Run {tool.name}</button><button className="secondary-btn" onClick={()=>{setInput("");setOutput("");setError("");}}>Clear</button></div>
        {error&&<div className="error-box">{error}</div>}
        {output&&<><div className="output-head"><label className="field-label">Result</label><button className="copy-btn" onClick={copy}><Copy size={15}/> Copy</button></div><pre className="output">{output}</pre></>}
        <p className="privacy-note"><ShieldCheck size={14}/> Your input is processed locally in this browser.</p>
      </div>
    </section>
  </div>;
}
export default function App(){
  const [query,setQuery]=useState(""); const [active,setActive]=useState("All tools"); const [selected,setSelected]=useState<Tool|null>(null); const [dark,setDark]=useState(false); const [favorites,setFavorites]=useState<string[]>([]); const [showFav,setShowFav]=useState(false);
  const filtered=useMemo(()=>tools.filter(t=>(active==="All tools"||t.category===active)&&(showFav?favorites.includes(t.id):true)&&(t.name+" "+t.description+" "+t.category).toLowerCase().includes(query.toLowerCase())),[active,query,showFav,favorites]);
  const toggleFav=(id:string)=>setFavorites(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);
  return <main className={dark?"app dark":"app"}>
    <aside className="sidebar"><a className="brand" href="#"><span className="brand-mark"><Sparkles size={20}/></span><span>Nifty<span className="brand-period">.</span></span></a>
      <button className={"nav-link "+(!showFav?"active":"")} onClick={()=>{setShowFav(false);setActive("All tools")}}><Home size={18}/> Explore</button>
      <button className={"nav-link "+(showFav?"active":"")} onClick={()=>setShowFav(true)}><Heart size={18}/> Favorites <span className="nav-count">{favorites.length||""}</span></button>
      <div className="side-label">YOUR WORKSPACE</div>
      <div className="category-list">{categories.map(c=><button key={c.name} className={"nav-link "+(active===c.name&&!showFav?"active":"")} onClick={()=>{setActive(c.name);setShowFav(false)}}><c.icon size={18}/>{c.name}<span className="nav-count">{c.count}</span></button>)}</div>
      <div className="sidebar-bottom"><div className="local-card"><span className="local-icon"><ShieldCheck size={17}/></span><div><b>Private by design</b><p>Your files stay on your device.</p></div></div><button className="nav-link" onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>} {dark?"Light appearance":"Dark appearance"}</button></div>
    </aside>
    <section className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark"><Sparkles size={18}/></span>Nifty<span className="brand-period">.</span></div><div className="breadcrumb">Workspace <span>/</span> {showFav?"Favorites":active}</div><div className="top-actions"><span className="local-pill"><span/> Runs locally</span><button className="icon-btn" onClick={()=>setDark(!dark)} aria-label="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
      <div className="content"><div className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR EVERYDAY WORKSPACE</div><h1>Small tools.<br/><em>Big momentum.</em></h1><p>A thoughtful collection of handy tools that make everyday work feel a little easier.</p><div className="hero-meta"><span><Check size={15}/> Free to use</span><span><ShieldCheck size={15}/> Private by design</span><span><Zap size={15}/> No clutter</span></div></div><div className="hero-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-spark spark-a">✳</div><div className="art-spark spark-b">✦</div><div className="art-card card-back"><div className="mini-line"/><div className="mini-line short"/><div className="mini-dots"><i/><i/><i/></div></div><div className="art-card card-front"><div className="art-icon"><WandSparkles size={25}/></div><b>Make it nifty.</b><span>One less thing to worry about.</span><div className="art-progress"><i/></div></div></div></div>
      <div className="search-wrap"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search for a tool…"/><kbd>⌘ K</kbd></div>
      <div className="section-heading"><div><span className="eyebrow">{showFav?"SAVED BY YOU":"THE COLLECTION"}</span><h2>{showFav?"Your favorites":active==="All tools"?"Find your flow":active+" tools"}</h2><p>{filtered.length} handy {filtered.length===1?"tool":"tools"}, ready when you are.</p></div><button className="sort-btn" onClick={()=>{setQuery("");setActive("All tools");setShowFav(false)}}>View all <ArrowRight size={16}/></button></div>
      {filtered.length? <div className="tool-grid">{filtered.map(t=><article className="tool-card" key={t.id} onClick={()=>setSelected(t)}><div className="tool-card-top"><div className="tool-icon"><Icon name={t.icon}/></div><button className={"favorite-btn "+(favorites.includes(t.id)?"is-favorite":"")} aria-label="Toggle favorite" onClick={e=>{e.stopPropagation();toggleFav(t.id)}}><Heart size={17} fill={favorites.includes(t.id)?"currentColor":"none"}/></button></div><div className="tool-card-copy">{t.tag&&<span className="tool-tag">{t.tag}</span>}<h3>{t.name}</h3><p>{t.description}</p></div><div className="tool-card-foot"><span>{t.category}</span><ArrowRight size={17}/></div></article>)}</div>:<div className="empty-state"><Sparkles size={25}/><h3>Nothing here just yet</h3><p>Try another search or explore all tools.</p><button className="secondary-btn" onClick={()=>{setQuery("");setActive("All tools");setShowFav(false)}}>Explore all tools</button></div>}
      <footer className="footer"><a className="brand footer-brand" href="#"><span className="brand-mark"><Sparkles size={16}/></span><span>Nifty<span className="brand-period">.</span></span></a><span>Made for the little things that add up.</span><span>Simple. Useful. Yours.</span></footer>
      </div>
    </section>
    {selected&&<ToolWorkspace tool={selected} onClose={()=>setSelected(null)}/>}
  </main>;
}
