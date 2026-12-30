import { describe, expect, it } from "vitest";
import { startDemo, nextDemo, resolveChange, currentText, newProject, addMessage } from "../lib/project";
import { questions, effective } from "../lib/brief";
describe("Offline bakery presentation",()=>{
 it("starts with real source evidence and questions",()=>{
  const p=startDemo();
  expect(p.messages.length).toBe(1);
  expect(questions(p.items,p.messages).length).toBe(4);
  expect(currentText(p)).toContain("No online payments.");
 });
 it("uses all three replies and updates the deadline only after review",()=>{
  const p=nextDemo(startDemo());
  expect(p.items.filter(i=>effective(i,p.messages)==="confirmed")).toHaveLength(4);
  expect(questions(p.items,p.messages)).toHaveLength(1);
  const q=nextDemo(p);
  const id=q.items.find(i=>i.reopened)!.id;
  const approved=resolveChange(q,id,true);
  expect(currentText(approved)).toContain("20 January 2027");
  expect(currentText(approved)).not.toContain("15 January 2027");
  expect(currentText(approved)).toContain("WhatsApp");
  expect(approved.items.find(i=>i.id===id)?.history.at(-1)?.value).toContain("15 January");
  const kept=resolveChange(q,id,false);
  expect(currentText(kept)).toContain("15 January 2027");
  expect(currentText(kept)).not.toContain("20 January 2027");
 });
 it("supports independent manual entry",()=>{
  const live=addMessage(newProject(),"Only home");
  nextDemo(startDemo());
  expect(live.items).toHaveLength(0);
  expect(live.messages).toEqual(["Only home"]);
 });
});
