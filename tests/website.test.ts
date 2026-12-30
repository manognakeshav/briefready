import {it, expect,describe} from "vitest";
import {startDemo,nextDemo,resolveChange,addMessage,newProject,currentText,type Project} from "../lib/project";
import {assess,prompts,vagueWords} from "../lib/checklist";
import { POST } from "../app/api/analyze/route";
const count=(p:Project)=>assess(p.items,p.messages).filter(c=>c.answered).length;
describe("Website review",()=>{
 it("counts the five decisions and keeps the exclusion separate",()=>{
  const one=startDemo(), two=nextDemo(one), three=nextDemo(two);
  expect(count(one)).toBe(1);
  expect(count(two)).toBe(4);
  expect(count(three)).toBe(3);
  expect(prompts(two.items,two.messages)).toEqual(["What will you check before approving the website?"]);
  const accepted=resolveChange(three,three.items.find(i=>i.reopened)!.id,true);
  expect(count(accepted)).toBe(4);
  const four=nextDemo(accepted);
  expect(count(four)).toBe(5);
  expect(currentText(four)).toContain("No online payments.");
  expect(currentText(four)).not.toContain("15 January");
 });
 it("never resurrects a rejected date in the final brief",()=>{
  const p=nextDemo(nextDemo(startDemo()));
  const kept=nextDemo(resolveChange(p,p.items.find(i=>i.reopened)!.id,false));
  expect(currentText(kept)).not.toContain("20 January");
 });
 it("offers the five questions for manual website entry",()=>{
   const p=addMessage(newProject(),"I need a simple café site by Friday. No online payments.");
   expect(prompts(p.items,p.messages)).toHaveLength(5);
   expect(count(p)).toBe(0);
   expect(vagueWords("simple and MODERN, simple ASAP")).toEqual(["simple","modern","asap"]);
 });
 it("ignores non-site work and prevents approvable decisions without a quote",()=>{
   expect(assess([],["Create a poster."])).toHaveLength(0);
   const p=startDemo();
   p.items[0].quote="made up";
   expect(count(p)).toBe(0);
 });
 it("blocks a cross-origin form submission before using Gemini",async()=>{
   const r=await POST(new Request("https://briefready.example/api/analyze",{method:"POST",headers:{origin:"https://other.example"},body:"{}"}));
   expect(r.status).toBe(403);
 });
});
