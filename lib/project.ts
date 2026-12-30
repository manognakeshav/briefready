import {assess, prompts} from "./checklist";
import { briefText, merge, revert, type Item, type Incoming, effective } from "./brief";

export type Project = {
  name: string;
  messages: string[];
  items: Item[];
  overview: string;
  edited: boolean;
  draft: string;
  priorOverview?: string;
  proposedOverview?: string;
  rejectedChange?: boolean;
  customBrief?: string;
  customSource?: string;
};
export type State = { live: Project; demo?: Project; showingDemo: boolean };
export type Status = Item["status"];
export const statuses: Status[] = ["confirmed", "unclear", "missing", "excluded"];
export const labels = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing", excluded: "Excluded" };

export function newProject(name = "New project brief"): Project {
  return { name, messages: [], items: [], overview: "", edited: false, draft: "" };
}
export function makeItem(): Item {
  return { id: crypto.randomUUID(), topic: "", status: "missing", value: "", quote: "", priority: 2, question: "", deliverable: "", criteria: "", history: [] };
}
export function updateItem(p: Project, id: string, fields: Partial<Item>): Project {
  return { ...p, items: p.items.map(i => i.id === id ? { ...i, ...fields } : i) };
}

export function addMessage(p: Project, message: string, analysis?: { overview: string; items: Incoming[] }): Project {
  const text = message.trim();
  if (!text || p.items.some(i => i.reopened)) return p;
  const items = analysis ? merge(p.items, analysis.items, text) : p.items;
  const pending = items.some(i => i.reopened);
  const changed = items.some((item, k) => item !== p.items[k]);
  const summary = !p.edited && changed && analysis?.overview?.trim() ? analysis.overview : p.overview;
  return { ...p, messages: [...p.messages, text], draft: "", items,
    overview: pending ? p.overview : summary,
    priorOverview: pending ? p.overview : undefined, proposedOverview: pending ? summary : undefined, rejectedChange: false };
}

export function resolveChange(p: Project, id: string, accept: boolean): Project {
  if (!p.items.some(i => i.id === id && i.reopened)) return p;
  const items = p.items.map(i => i.id !== id ? i : accept ? { ...i, reopened: false, reviewed: true } : revert(i));
  const pending = items.some(i => i.reopened);
  const rejected = p.rejectedChange || !accept;
  const overview = pending || p.edited ? p.overview : rejected ? p.priorOverview : p.proposedOverview;
  return { ...p, items, rejectedChange: !!rejected, overview: overview ?? p.overview,
    priorOverview: pending ? p.priorOverview : undefined, proposedOverview: pending ? p.proposedOverview : undefined };
}

export function documentText(p: Project) {
  const name = p.name === "New project brief" ? "Project brief" : p.name;
  const open=assess(p.items,p.messages).filter(c=>!c.answered);
  const head = "# " + name + briefText(p.overview,p.items,p.messages,prompts(p.items,p.messages)).slice("# Project brief".length);
  const unreviewed=p.items.filter(i=>!i.reviewed && ["confirmed","excluded"].includes(effective(i,p.messages)));
  return head + (open.length ? "\n## To be confirmed\n"+open.map(c=>"- "+c.name).join("\n")+"\n":"")
    + (unreviewed.length ? "\n## Awaiting freelancer review\n"+unreviewed.map(i=>"- "+i.topic).join("\n")+"\n":"");
}
export function currentText(p: Project) {
  const source = documentText(p);
  return p.customSource === source && p.customBrief !== undefined ? p.customBrief : source;
}
export function decisionContext(p: Project) {
  return { message: p.draft.trim(), existing: p.items.map(i => ({ topic: i.topic, value: i.value, status: effective(i, p.messages) })),
    previousOverview: !p.edited && p.overview ? p.overview.slice(0, 2000) : undefined };
}

export const examples = [
  "I need a bakery website quickly. Just two pages, Home and Menu. No online payments.",
  "Use WhatsApp for orders. Launch by 15 January 2027. I'll send all site content.",
  "Launch by 20 January 2027.",
  "I’ll approve the site when both pages open on my phone and the order button opens WhatsApp."
];
function exampleItem(topic: string, status: Status, value: string, quote: string, deliverable: string, criteria: string, extra: Partial<Incoming> = {}): Incoming {
  return { topic, status, value, quote, deliverable, criteria, priority: 2, question: "", ...extra };
}
const timeline = (date: string) => exampleItem("Project timeline", "confirmed", "Launch by " + date, "Launch by " + date + ".", "Launch schedule", "The website is live by " + date + ".");
const overview = (date: string) => "Launch a two-page bakery website by " + date + ". The client will supply the content. Customers can order through WhatsApp. The website will not process payments.";

// Prewritten examples only. The live workflow never substitutes these for API results.
const script: { overview: string; items: Incoming[] }[] = [
  {
    overview: "Build a bakery website with Home and Menu pages. The client wants a quick launch and excludes online payments.",
    items: [
      exampleItem("Page scope", "confirmed", "Two pages, Home and Menu", "Just two pages, Home and Menu.", "Home and Menu pages", "The site contains exactly two pages, Home and Menu."),
      exampleItem("Project timeline", "unclear", "An exact launch date is needed", "quickly", "Launch schedule", "", { priority: 1, question: "What date should the website go live?" }),
      exampleItem("Menu functionality", "unclear", "How should customers order from the menu?", "Menu", "Menu layout and ordering flow", "", {
        question: "Should the menu only list products or also let customers place orders?",
        builds: { a: { screens: ["Home", "Static menu"], action: "View menu" }, b: { screens: ["Home", "Pickup form"], action: "Request pickup" } }
      }),
      exampleItem("Site content", "missing", "Who will supply the text and photos?", "", "Website text and photos", "", { priority: 3, question: "Who will supply the website content?" }),
      exampleItem("Client acceptance", "missing", "The client has not defined how they will approve the site.", "", "Client sign-off", "", {priority:3,question:"What will you check before approving the website?"}),
      exampleItem("Online payments", "excluded", "No online payment processing", "No online payments.", "", "There is no payment gateway on the site.")
    ]
  },
  {
    overview: overview("15 January 2027"),
    items: [
      timeline("15 January 2027"),
      exampleItem("Menu functionality", "confirmed", "Take orders through WhatsApp", "Use WhatsApp for orders.", "Menu with a WhatsApp order link", "The order button opens a WhatsApp chat with the bakery."),
      exampleItem("Site content", "confirmed", "The client supplies all website content", "I'll send all site content.", "Add the client’s content to both pages", "Both pages use content supplied by the client.")
    ]
  },
  { overview: overview("20 January 2027"), items: [timeline("20 January 2027")] },
  { overview:"", items:[exampleItem("Client acceptance","confirmed","Both pages open on mobile and the order button opens WhatsApp.",examples[3],"Client sign-off","The client can open both pages on a phone and start a WhatsApp chat from the order button.")] }
];

export function nextDemo(p: Project): Project {
  const index = p.messages.length;
  return index >= script.length ? p : addMessage(p, examples[index], script[index]);
}
export function startDemo() { return nextDemo(newProject("Bakery website")); }

