"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronDown, CircleDashed, CircleHelp, Copy, Edit3, FileCheck2, History, ListChecks, MinusCircle, Pencil, Plus, Quote, Trash2, X, AlertCircle, SlidersHorizontal, MessageSquareText } from "lucide-react";
import { prompts } from "../lib/checklist";
import { effective, sourceOf, type Item } from "../lib/brief";
import { type Project, type Status, labels, statuses, updateItem, makeItem } from "../lib/project";

export type WorkspaceProps = {
  p: Project;
  change: (next: Project) => void;
  copy: (s: string, title: string) => void;
  busy: boolean;
};

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if(e.target === e.currentTarget) close(); }}>
    <div className="dialog-content">
      <div className="row dialog-title"><h2 id="dialog-title">{title}</h2><button className="icon-btn" aria-label="Close" onClick={close}><X/></button></div>
      {children}
    </div>
  </dialog>;
}

const badgeIcons = { confirmed: CheckCircle2, unclear: CircleHelp, missing: CircleDashed, excluded: MinusCircle };
export function Badge({status}: { status: Status }) {
  const Icon = badgeIcons[status];
  return <span className={"badge " + status}><Icon/>{labels[status]}</span>;
}

export function EditCard({item, p, save, close}: {item: Item; p: Project; save: (v: Item) => void; close: () => void}) {
  const [entry, set] = useState(item);
  const [confirm, setConfirm] = useState(false);
  const n = sourceOf(entry.quote, p.messages);
  const hasDuplicate = p.items.some(i=>i.id!==entry.id && i.topic.toLowerCase().trim()===entry.topic.toLowerCase().trim());
  const old = p.items.some(i=>i.id===entry.id);
  const field = (key: "topic" | "value" | "quote" | "question" | "deliverable" | "criteria", label: string, hint = "") =>
    <label>{label}<input type="text" placeholder={hint} value={entry[key]} onChange={e=>set({...entry, [key]:e.target.value})}/></label>;
  return <Modal title={old ? "Edit requirement":"Add requirement"} close={close}>
    <form onSubmit={e=>{ e.preventDefault(); if(entry.topic.trim()&&!hasDuplicate) save({...entry, topic:entry.topic.trim(), reviewed:false}); }}>
      {field("topic","Requirement","e.g. Project timeline")}
      {hasDuplicate && <p className="hint warn">That title is already in use. Edit the existing requirement or choose a new title.</p>}
      {field("value","Interpretation","What does the client need?")}
      <div className="fields">
        <label>Status<select value={entry.status} onChange={e=>set({...entry, status:e.target.value as Status})}>
          {statuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}
        </select></label>
        <label>Priority<select value={entry.priority} onChange={e=>set({...entry, priority:Number(e.target.value)})}>
          <option value="1">High</option><option value="2">Medium</option><option value="3">Low</option>
        </select></label>
      </div>
      {field("quote","Client quote (exact)","Copy a phrase from the original message")}
      {n>0 ? <p className="hint ok">Matches message {n}</p> : (entry.status==="confirmed" || entry.status==="excluded") &&
        <p className="hint warn">Without an exact client quote, this will appear under Unclear.</p>}
      {!!p.messages.length && <details className="edit-messages"><summary>Show client messages</summary>{p.messages.map((s,i)=><p key={i}><b>Message {i+1}</b> · {s}</p>)}</details>}
      {field("question","Question for the client")}
      {field("deliverable","Deliverable")}{field("criteria","Acceptance criteria")}
      <div className="row modal-actions">
        {old && <button type="button" className="text-btn danger" onClick={()=>setConfirm(true)}><Trash2/>Remove</button>}
        <span className="spacer"/>
        <button className="btn" type="button" onClick={close}>Cancel</button>
        <button className="btn primary" disabled={!entry.topic.trim()||hasDuplicate||confirm} type="submit">Save requirement</button>
      </div>
      {confirm && <div className="warn remove-confirm">Remove this requirement and its history?
        <div className="row"><button type="button" className="btn small" onClick={()=>setConfirm(false)}>Keep</button>
        <button type="button" className="btn small danger" onClick={()=>{save({...entry,topic:""});}}>Remove requirement</button></div></div>}
    </form>
  </Modal>;
}

function Preview({option,item,choose,busy}:{option:"A"|"B";item:Item;choose:()=>void;busy:boolean}) {
  const sample = option==="A"?item.builds!.a:item.builds!.b;
  const [page, setPage] = useState(0);
  const [tried, setTried] = useState(false);
  return <div className="mini-build">
    <b>Build {option}</b>
    <div className="row wrap">{sample.screens.map((s,k)=><button className="tab-btn" key={k} aria-pressed={page===k} onClick={()=>{setPage(k);setTried(false);}}>{s}</button>)}</div>
    <div className="mock-screen">
      <div className="mock-line"/><strong>{sample.screens[page]}</strong>
      {sample.action && <button className="btn small" onClick={()=>setTried(true)}>{sample.action}</button>}
      {tried&&<small>Preview only. Nothing was sent.</small>}
    </div>
    <button className="btn small" aria-pressed={item.choice===option} disabled={busy} onClick={choose}>{item.choice===option?<><Check/>Choice {option} recorded</>:"Record choice "+option}</button>
  </div>;
}

function Requirement({ i, p, change, busy, edit }: WorkspaceProps & {i:Item;edit:()=>void}) {
  const [details, setDetails] = useState(false);
  const [show,setShow]=useState(false);
  const status = effective(i,p.messages);
  const n = sourceOf(i.quote,p.messages);
  const patch = (v:Partial<Item>)=>change(updateItem(p,i.id,v));
  return <article className={"requirement "+status}>
    <div className="item-head">
      <div className="item-copy">
        <div className="row wrap"><h3>{i.topic}</h3><Badge status={status}/>{i.reopened&&<span className="tag warn">Change pending</span>}</div>
        <p>{i.value || "No interpretation yet"}</p>
        {n ? <><button type="button" className="source evidence" aria-expanded={show} onClick={()=>setShow(!show)}><Quote/><span>“{i.quote}”</span><small>Message {n} · {show?"Hide source":"View source"}</small></button>
        {show&&<p className="original">{p.messages[n-1].slice(0,p.messages[n-1].indexOf(i.quote))}<mark>{i.quote}</mark>{p.messages[n-1].slice(p.messages[n-1].indexOf(i.quote)+i.quote.length)}</p>}</> :
          status==="missing" ? <p className="source">No client statement yet</p> : <p className="source warn"><AlertCircle/>No matching quote. Check the source message.</p>}
      </div>
      <div className="item-actions">
        <label className="check"><input type="checkbox" checked={!!i.reviewed} disabled={busy||!!i.reopened} onChange={e=>patch({reviewed:e.target.checked})}/>Reviewed by me</label>
        <button className="icon-btn" disabled={busy||!!i.reopened} title="Edit requirement" aria-label={"Edit "+i.topic} onClick={edit}><Edit3/></button>
        <button className="icon-btn" aria-label={"Details for "+i.topic} title="Details and history" aria-expanded={details} onClick={()=>setDetails(!details)}><ChevronDown/></button>
      </div>
    </div>
    {i.history.length>0 && <details className="history">
      <summary><History/>History ({i.history.length})</summary>
      {i.history.map((h,k)=><p key={k}><b>{labels[h.status]}</b> · {h.value} {h.quote&&<span> “{h.quote}”</span>}</p>)}
    </details>}
    {details && <div className="extra">
      <div><b>Question for the client</b><p>{i.question||"None"}</p></div>
      <div><b>Acceptance criteria</b><p>{i.criteria||"None yet"}</p></div>
      <div><b>Deliverable</b><p>{i.deliverable||"None yet"}</p></div>
    </div>}
    {i.builds && status==="unclear" && <details className="history">
      <summary><SlidersHorizontal/>Compare two options</summary>
      <div className="fields">
        {(["A","B"] as const).map(opt=><Preview key={opt+i.quote} option={opt} item={i} choose={()=>patch({choice:i.choice===opt?undefined:opt})} busy={busy}/>)}
      </div>
      {i.choice && <p className="hint">Build {i.choice} is your preference. Wait for a client reply to confirm it.</p>}
    </details>}
  </article>;
}

export function Requirements(props:WorkspaceProps) {
  const {p,change,copy,busy} = props;
  const [editing,setEditing]=useState<Item|null>(null);
  const [filter,setFilter]=useState<Status|"all">("all");
  const groups = statuses.map(status=>({ status, items:p.items.filter(i=>effective(i,p.messages)===status) }));
  const showing = groups.some(g=>g.status===filter && g.items.length)?filter:"all";
  const visible = showing==="all" ? p.items : groups.find(g=>g.status===showing)!.items;
  const qs=prompts(p.items,p.messages);
  const tasks=p.items.filter(i=>effective(i,p.messages)!=="excluded");
  const done=tasks.filter(i=>i.done&&i.deliverable.trim()).length;
  const save=(v:Item)=>{
    const was=p.items.some(i=>i.id===v.id);
    const items=!v.topic.trim()?p.items.filter(i=>i.id!==v.id):was?p.items.map(i=>i.id===v.id?v:i):[...p.items,v];
    change({...p,items});
    setFilter("all");setEditing(null);
  };
  return <>
    <section className="card requirements" id="requirements">
      <div className="row panel-title"><h2><ListChecks/>Requirements</h2>
        <button className="btn small" disabled={busy} onClick={()=>setEditing(makeItem())}><Plus/>Add requirement</button>
      </div>
      {!p.items.length ? <div className="empty-req">
        <div className="empty-art"><span/><FileCheck2/></div>
        <div><h3>No requirements yet</h3><p>Analyse a message or add your first requirement manually.</p></div>
        <div className="key">{statuses.map(s=><Badge status={s} key={s}/>)}</div>
      </div> : <>
        <div className="filters">
          <button aria-pressed={showing==="all"} onClick={()=>setFilter("all")}>All <b>{p.items.length}</b></button>
          {groups.map(g=><button key={g.status} disabled={!g.items.length} aria-pressed={g.status===showing} onClick={()=>setFilter(g.status)}>
            <i className={g.status}/>{labels[g.status]} <b>{g.items.length}</b>
          </button>)}
        </div>
        {visible.map(i=><Requirement key={i.id} i={i} {...props} edit={()=>setEditing(i)}/>)}
      </>}
    </section>
    {(p.items.length>0 || qs.length>0) && <div className="bottom-grid">
      <section className="card questions">
        <div className="row panel-title"><h2><MessageSquareText/>Questions <small>{qs.length}</small></h2>
          {qs.length>0&&<button className="text-btn" onClick={()=>copy(qs.slice(0,3).map((q,n)=>String(n+1)+". "+q).join("\n"),"Questions")}><Copy/>{qs.length>3?"Copy top 3":"Copy questions"}</button>}</div>
        {qs.length>0 ? <ol>{qs.map(q=><li key={q}>{q}</li>)}</ol> : <p className="hint"><CheckCircle2/>No open questions recorded</p>}
      </section>
      <section className="card deliverables">
        <div className="row panel-title"><h2><FileCheck2/>Deliverables</h2><span className="hint">{done} of {tasks.length} complete</span></div>
        {tasks.length>0?tasks.map(i=><div className="task" key={i.id}>
          <input disabled={busy||!i.deliverable.trim()||!!i.reopened} type="checkbox" checked={!!i.done} aria-label={"Complete "+i.topic} onChange={e=>change(updateItem(p,i.id,{done:e.target.checked}))}/>
          <input type="text" aria-label={"Deliverable for "+i.topic} value={i.deliverable} placeholder={"Add deliverable for "+i.topic} disabled={busy||!!i.reopened} onChange={e=>change(updateItem(p,i.id,{deliverable:e.target.value, done:false}))}/>
          <Pencil/>
        </div>) : <p className="hint">No deliverables yet</p>}
      </section>
    </div>}
    {editing&&<EditCard p={p} item={editing} save={save} close={()=>setEditing(null)}/>}
  </>;
}

export function ChangeReview({p, resolve}:{p:Project; resolve:(id:string,yes:boolean)=>void}) {
  return <section className="card review" aria-label="Change review">
    <h2><History/>Review the proposed changes</h2>
    {p.items.filter(i=>i.reopened).map(i=><div className="change" key={i.id}>
      <h3>{i.topic}</h3>
      <div className="diff"><div><small>Previous</small><strong>{i.history.at(-1)?.value}</strong></div><ArrowRight/><div><small>New request</small><strong>{i.value}</strong></div></div>
      <p className="source"><Quote/>“{i.quote}” <small>Message {sourceOf(i.quote,p.messages)}</small></p>
      <div className="row wrap"><button className="btn primary" onClick={()=>resolve(i.id,true)}><Check/>Accept new</button>
      <button className="btn" onClick={()=>resolve(i.id,false)}>Keep previous</button></div>
    </div>)}
  </section>;
}
