"use client";
import {useEffect,useState} from "react";
import {ArrowRight, BookOpen, Check, CircleHelp, Copy, Download, FileText, LayoutGrid, MessageSquareText, MessagesSquare, Pencil, Play, Plus, Sparkles, X, Bolt, ShieldCheck} from "lucide-react";
import {Brand,Bakery} from "./art";
import {ChangeReview,Requirements,Modal} from "./workspace";
import {type State,type Project,newProject,addMessage,decisionContext,resolveChange,examples,nextDemo,startDemo,documentText,currentText} from "../lib/project";
import {assess,vagueWords} from "../lib/checklist";
import {AI} from "../lib/analysis";

const storage = "briefready.tab.v2";
const tabs = ["Workspace","Messages","Final brief"];
const icons = [LayoutGrid, MessagesSquare, FileText];

export default function Page(){
 const [state,set]=useState<State>({live:newProject(),showingDemo:false});
 const [ready,init]=useState(false), [saved,stored]=useState(true);
 const [tab,setTab]=useState(0),[dialog,open]=useState(""),[busy,wait]=useState(false);
 const [note,say]=useState(""),[error,report]=useState(""),[toast,pop]=useState("");
 const demo=state.showingDemo, p=demo?state.demo!:state.live;
 const checks=assess(p.items,p.messages);
 const n=p.messages.length, pending=p.items.some(i=>i.reopened);
 const change=(v:Project)=>set(s=>s.showingDemo?{...s,demo:v}:{...s,live:v});
 useEffect(()=>{
   try {const raw=sessionStorage.getItem(storage); if(raw){const data=JSON.parse(raw); if(data.live?.items&&(!data.showingDemo||data.demo?.items))set(data);}}
   catch{stored(false)} init(true);
 },[]);
 useEffect(()=>{if(ready)try{sessionStorage.setItem(storage,JSON.stringify(state));stored(true)}catch{stored(false)}},[ready,state]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>pop(""),3100);return()=>clearTimeout(t)},[toast]);
 function clear(){say("");report("");}
 function go(i:number){open("");setTab(i);window.scrollTo(0,0)}
 function toggleDemo(){
   if(busy)return;
   clear();set({...state,showingDemo:!demo,demo:state.demo??startDemo()});go(0);
 }
 async function copy(s:string,title:string){
   try{await navigator.clipboard.writeText(s);pop(title+" copied");}catch{pop("Select the text and press Ctrl+C to copy.")}
 }
 function download(){
   const url=URL.createObjectURL(new Blob([currentText(p)],{type:"text/plain;charset=utf-8"}));
   const a=document.createElement("a");a.href=url;a.download="BriefReady.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function sample(){
   const text=examples[Math.min(n,3)];
   change({...p,draft:text});report("");say(p.messages.includes(text)?"This sample is already in Messages. Edit it to try another reply.":"Sample loaded. Click Analyse to continue.");
 }
 async function analyse(){
   if(busy||!p.draft.trim()||demo||pending)return;
   wait(true);clear();
   try{
     const res=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(decisionContext(p))});
     const raw=await res.json().catch(()=>null);
     if(!res.ok){report(raw?.error||"The analysis failed. Your draft is still here.");return}
     const result=AI.safeParse(raw);
     if(!result.success){report("The analysis was incomplete. Retry or save without AI.");return}
     change(addMessage(p,p.draft,result.data));
     say("Message "+(n+1)+" analysed. "+(result.data.items.length?"Review the results below.":"No new requirements found."));
   }catch{report("Could not reach the server. Your draft is still here.")}finally{wait(false)}
 }
 function resolve(id:string,yes:boolean){
   change(resolveChange(p,id,yes));say(yes?"New decision accepted. Your brief is updated.":"Previous decision kept. Check your project overview.");report("");
 }
 const action=()=>go(pending?0:2);
 const brief=currentText(p);
 const frame=()=> <aside className="bakery-panel">
   <div className="demo-label"><Play/>Offline demo</div>
   <h2>Try the bakery project</h2>
   <p>See a brief take shape across four sample messages.</p>
   <button disabled={busy} className="btn demo-start" onClick={toggleDemo}>{state.demo?"Resume demo":"Start demo"} <ArrowRight/></button>
   <Bakery/>
 </aside>;
 return <>
 <header><div className="shell top">
   <button className="brand" onClick={()=>go(0)}><Brand/>Brief<span>Ready</span></button>
   <nav>{tabs.map((t,i)=>{const Icon=icons[i];return <button key={t} aria-current={tab===i?"page":undefined} disabled={busy} onClick={()=>go(i)}><Icon/>{t}{i===1&&n>0&&<small>{n}</small>}</button>})}</nav>
   <div className="row tools">
   <button className="icon-btn" aria-label="Quick guide" title="Quick guide" onClick={()=>open("guide")}><CircleHelp/></button>
   {demo?<button className="btn small" onClick={toggleDemo}><X/>Exit demo</button>:<button className="btn small" disabled={busy} onClick={()=>open("new")}><Plus/>New project</button>}</div>
 </div></header>
 <main className="shell">
   <div className="intro row">
     <div><div className="row"><h1>{p.name}</h1><button className="icon-btn" disabled={busy} aria-label="Rename project" onClick={()=>open("rename")}><Pencil/></button></div>
     <p>{demo?"Offline demo · These examples run without Gemini.":!tab?"Turn client messages into a clear, actionable project brief.":tab===1?"The original messages behind your requirements.":"Review your decisions, then copy or download the brief."}</p></div>
     <span className="save-indicator"><ShieldCheck/>{saved?"Saved in this tab":"Session storage unavailable"}</span>
   </div>
   {tab===0&&<>
    {pending&&<ChangeReview p={p} resolve={resolve}/>}
    <div className="main-grid">
      <section className="card input-panel">
       <div className="row panel-title">
         <h2><MessageSquareText/>{demo?"Bakery demo":n?"Client reply":"Client request"}</h2>
         {demo?<span className="tag">{n} of 4 messages</span>:<button className="text-btn" onClick={sample} disabled={busy||pending}><Bolt/>Use sample {n?"reply":"request"}</button>}
       </div>
       {demo?<>
         <div className="script"><small>{pending?"Review the date change above":n===4?"Final client message":"Next client reply"}</small>
         <p>“{examples[pending?n-1:Math.min(n,3)]}”</p></div>
         <div className="row wrap">
           {n<4?<button disabled={pending} className="btn primary" onClick={()=>{change(nextDemo(p));say(n===1?"Reply applied. Check the confirmed requirements below.":"");window.scrollTo(0,0)}}><Play/>{n===1?"Apply sample reply":n===2?"Apply deadline change":"Apply approval criteria"}</button>:
           <button className="btn primary" disabled={pending} onClick={action}><FileText/>View final brief</button>}
           <button className="btn" onClick={()=>open("restart")}>Restart demo</button>
         </div>
       </>:<>
         <div className="input-area"><textarea aria-label={n?"Client reply":"Client request"} disabled={!ready||busy||pending} value={p.draft} maxLength={8000}
           onChange={e=>{clear();change({...p,draft:e.target.value})}}
           placeholder={pending?"Resolve the proposed changes above first.":n?"Paste your client’s next reply here…":"Paste an email, chat message or project request here…"}/>
           <div className="count">{p.draft.length.toLocaleString("en-US")} / 8,000</div></div>
         <div className="row wrap">
           <button className="btn primary" disabled={busy||pending||!p.draft.trim()} onClick={analyse}><Sparkles/>{busy?"Analysing…":"Analyse"}</button>
           <button className="btn" disabled={busy||pending||!p.draft.trim()} onClick={()=>{change(addMessage(p,p.draft));clear();say("Message saved. Add or edit requirements below.")}}>Save without AI</button>
         </div>
         <p className="privacy">Analyse sends the message and decision summaries to Gemini. Remove private details first.</p>
       </>}
       {(error||note||busy)&&<div role="status" className={error?"feedback warn":"feedback"}>{busy?"Checking your message with Gemini…":error||note}</div>}
      </section>
      {!demo&&n===0?frame():<aside className="card progress">
        <div className="row panel-title"><h2><BookOpen/>Project summary</h2><button className="text-btn" onClick={()=>go(1)}>Messages <ArrowRight/></button></div>
        <p>{p.overview||"Your saved messages are available in this tab."}</p>
        {checks.length>0&&<div className="coverage">
          <b>{checks.filter(c=>c.answered).length} of 5</b> website decisions answered
          <div>{checks.map(c=><span key={c.name} className={c.answered?"settled":""}>{c.answered?"✓ ":"○ "}{c.name}</span>)}</div>
        </div>}
        <p className="hint">{p.items.filter(i=>i.reviewed).length} of {p.items.length} requirements reviewed</p>
        <progress max={p.items.length||1} value={p.items.filter(i=>i.reviewed).length}/>
        <div className="row wrap"><button className="text-btn" disabled={pending||busy} onClick={action}>View final brief <ArrowRight/></button>
        {!demo&&<button className="text-btn" disabled={busy} onClick={toggleDemo}><Play/>Offline demo</button>}</div>
      </aside>}
    </div>
    <Requirements key={demo?"demo":"live"} p={p} change={change} copy={copy} busy={busy||pending}/>
   </>}
   {tab===1&&<section className="card">
     <div className="row panel-title"><h2><MessagesSquare/>Client messages <small>{n}</small></h2><button className="text-btn" onClick={()=>go(0)}>Workspace <ArrowRight/></button></div>
     {n===0&&<p className="hint">Analyse or save your first message to see it here.</p>}
     {p.messages.map((s,i)=><article className="message" key={i}><small>Message {i+1} · {i?"Reply":"Request"}</small><p>{s}</p>
       {vagueWords(s).length>0&&<p className="hint">Vague wording in this message · {vagueWords(s).join(", ")}</p>}
     </article>)}
   </section>}
   {tab===2&&<section className="card output">
     <div className="row panel-title"><h2><FileText/>Final brief</h2><button className="text-btn" onClick={()=>go(0)}>Workspace <ArrowRight/></button></div>
     {pending||!p.items.length?<div className="blank"><p>{pending?"Resolve the proposed changes before exporting your brief.":"Add a requirement or analyse a client request to start your brief."}</p><button className="btn primary" onClick={()=>go(0)}>Go to workspace</button></div>:<>
       {checks.some(c=>!c.answered)&&<p className="warn">Draft · Still to confirm — {checks.filter(c=>!c.answered).map(c=>c.name).join(", ")}</p>}
       <label>Project overview<textarea rows={3} value={p.overview} onChange={e=>change({...p,overview:e.target.value,edited:true})}/></label>
       <div className="row wrap">
         <button className="btn primary" onClick={()=>copy(brief,"Brief")}><Copy/>Copy brief</button>
         <button className="btn" onClick={download}><Download/>Download .txt</button>
         <button className="text-btn" onClick={()=>open("reset")}>Regenerate from decisions</button>
       </div>
       <p className="hint">This draft follows your decisions. Download any custom edits before changing requirements or the overview.</p>
       <textarea className="brief" aria-label="Final brief" value={brief} onChange={e=>change({...p,customBrief:e.target.value,customSource:documentText(p)})}/>
     </>}
   </section>}
   <footer>BriefReady <span>·</span> {demo?"Offline demo":"Project workspace"} <span>·</span> Download your brief before closing this tab.</footer>
 </main>
 {toast&&<div role="status" className="toast"><Check/>{toast}</div>}
 {dialog&&<Modal title={dialog==="guide"?"Quick guide":dialog==="rename"?"Rename project":dialog==="restart"?"Restart bakery demo?":dialog==="reset"?"Regenerate brief?":"Start a new project?"} close={()=>open("")}>
   {dialog==="guide"?<div className="guide"><p><b>1. Add a request.</b> Analyse sends your message and decision summaries to Gemini. Save without AI keeps the message in this tab for manual review.</p>
   <p><b>2. Check the evidence.</b> Review each quote, add follow-up replies and resolve any changes. The offline demo uses prepared examples and keeps your live project separate.</p>
   <p><b>3. Export your work.</b> Open Final brief to edit, copy or download. This browser tab keeps a temporary draft during refreshes. Save a file before leaving.</p>
   <button className="btn primary" onClick={()=>open("")}>Got it</button></div>:
   dialog==="rename"?<form onSubmit={e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get("name")).trim();if(name){change({...p,name});open("")}}}><label>Project name<input type="text" name="name" defaultValue={p.name} required maxLength={80}/></label><button className="btn primary">Save name</button></form>:
   <><p>{dialog==="reset"?"This will replace manual edits to the brief with the current decisions.":dialog==="restart"?"The demo will return to the first message. Your live project stays separate.":"This clears the current project in this tab. Download your brief first if you need it."}</p>
   <div className="row"><button className="btn" onClick={()=>open("")}>Cancel</button><button className="btn primary" onClick={()=>{
     if(dialog==="reset"){change({...p,customBrief:undefined,customSource:undefined});open("");return}
     if(dialog==="restart")set({...state,demo:startDemo()});else set({...state,live:newProject()});
     clear();go(0);
   }}>{dialog==="reset"?"Regenerate":dialog==="restart"?"Restart":"Start new project"}</button></div></>}
 </Modal>}
 </>;
}
