// Run on a local test copy only. No credentials or external provider calls.
// Uses the installed Playwright Chromium browser and a development or production server.
const {chromium}=require("playwright");
const fs=require('node:fs');
const path=require("node:path");
const assert=require("node:assert/strict");
const host=process.env.TEST_URL||'http://127.0.0.1:3001';
const dir=process.env.TEST_EVIDENCE||'qa-output';
fs.mkdirSync(dir,{recursive:true});
if(!['localhost','127.0.0.1'].includes(new URL(host).hostname)) throw new Error('Test on a local copy.');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,headless:true});
 const context=await browser.newContext({viewport:{width:1360,height:870},deviceScaleFactor:1,acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage();
 const bad=[];
 page.on("pageerror",e=>bad.push(e.message));
 page.setDefaultTimeout(10000);
 const b=(name)=>page.getByRole('button',{name,exact:true});
 const click=async name=>name==='View final brief'?page.locator('button.primary').filter({hasText:name}).click():b(name).click();
 const msg=page.locator('.input-area textarea');
 const snap=async (file,full=false)=>{
   await page.evaluate(()=>document.fonts.ready);
   await page.locator('.toast').waitFor({state:'hidden'});
   await page.mouse.move(2,2);
   await page.screenshot({path:path.join(dir,file+'.png'),fullPage:full,animations:'disabled'});
 };
 const top=()=>page.evaluate(()=>window.scrollTo(0,0));
 const view=loc=>loc.evaluate(el=>el.scrollIntoView({block:"center"}));
 let network=0, fixture=false;
 await page.route("**/api/analyze",async route=>{
   network++;
   if(!fixture) return route.abort();
   const {message}=route.request().postDataJSON();
   const respond=(v,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(v)});
   if(message==='I need an urgent website.')return respond({error:"Gemini is temporarily unavailable (503). Please wait and try again, or use Save without AI."},503);
   if(message==='I need an urgent menu.')return respond({error:"The AI reply was not in the expected format (invalid JSON). Your message is still here. Try Analyse again or use Save without AI."},502);
   const obj={topic:"Project timeline",status:"confirmed",value:"12 February 2027",quote:"12 February 2027",question:"",criteria:"Site live by 12 February 2027",priority:1,deliverable:"Launch"};
   const pageScope={...obj,topic:"Page scope",value:"Home and Cakes",quote:"Home + Cakes",criteria:"Two pages",deliverable:"Home and Cakes pages"};
   if(message==="Launch by 20 January 2027.")return respond({overview:"Launch by 20 January 2027.",items:[{...obj,quote:message,criteria:message,value:"20 January 2027"}]});
   if(message.startsWith('I need a bakery website'))return respond({overview:"Two pages for a bakery",items:[{...pageScope,value:"Home and Menu",quote:"Just two pages, Home and Menu.",deliverable:"Home and Menu pages"}]});
   if(message.startsWith("Use WhatsApp"))return respond({overview:"Launch by 15 January 2027.",items:[{...obj,quote:"Launch by 15 January 2027.",value:"15 January 2027",criteria:"Ready by 15 January 2027."}]});
   return respond({overview:"Bakery website",items:[obj,pageScope,{...obj,topic:"Online payments",value:"No digital checkout",quote:"no online payment",status:"excluded",criteria:"",deliverable:""}]});
 });
 try{
  await page.goto(host,{waitUntil:"networkidle"});
  await snap('01-workspace');
  await click("Start demo");
  await page.getByText("1 of 5",{exact:true}).waitFor();
  await snap('02-bakery',true);
  const req=page.locator('article.requirement');
  await req.first().locator('.evidence').click();
  assert.equal(await page.locator('mark').first().innerText(),'Just two pages, Home and Menu.');
  await view(req.nth(1));await snap('03-source');
  await page.getByText('Compare two options').click();
  await click('Static menu');await click('Pickup form');await click('Request pickup');await click("Record choice A");
  await view(page.locator('.mini-build').first());await snap("04-options");
  assert.equal(await page.locator('.coverage b').innerText(),"1 of 5");
  await click("Copy top 3");
  assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).split('\n').length,3);
  await click("Apply sample reply");
  assert.equal(await page.locator('.coverage b').innerText(),"4 of 5");
  assert.equal(await page.locator('.questions li').count(),1);
  await top();await snap('05-follow-up',true);
  await click('Apply deadline change');await snap('06-review');
  assert((await page.locator('.review').innerText()).includes('15 January 2027'));
  await click("Final brief");await page.getByText("Resolve the proposed changes before exporting your brief.").waitFor();
  await page.getByRole("navigation").getByRole("button",{name:"Workspace",exact:true}).click();
  await click('Keep previous');
  await click('Apply approval criteria');
  await click('View final brief');
  assert(!(await page.locator('textarea.brief').inputValue()).includes("20 January"));
  await page.locator('nav button').first().click();await click('Restart demo');await click("Restart");await click('Apply sample reply');
  await click('Apply deadline change'); await click('Accept new');
  await click('Apply approval criteria');
  assert.equal(await page.locator('.coverage b').innerText(),"5 of 5");
  await req.nth(1).locator("summary").first().click();
  for(const box of await page.locator('article.requirement input[type=checkbox]').all()){if(!await box.isChecked())await box.check()}
  await view(req.nth(1));await snap('07-history');
  await top();await snap('08-checked',true);
  await page.locator('nav button').nth(1).click();await snap('09-messages');
  await click("Final brief");
  await snap('10-final-brief',true);
  const content=await page.locator('textarea.brief').inputValue();
  assert(content.includes("20 January 2027")&&!content.includes("15 January 2027")&&content.includes('WhatsApp')&&content.includes('No online payments.'));
  await click("Copy brief");await page.getByText("Brief copied",{exact:true}).waitFor();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),content);
  const file=page.waitForEvent("download");await click("Download .txt");
  const download=await file;await download.saveAs(path.join(dir,"Bakery-brief.txt"));
  assert.equal(fs.readFileSync(path.join(dir,"Bakery-brief.txt"),'utf8'),content);
  console.log('PASS — Prewritten demo, source, options, priority, both deadline choices, history, 5 decisions, copy and file.');
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('.coverage b').innerText(),'5 of 5');
  await click("Exit demo");
  await msg.fill("I need a simple café site by Friday. No online payments.");
  await click('Save without AI');assert.equal(await page.locator('.questions li').count(),5);
  await click('Add requirement');
  await page.getByLabel('Requirement',{exact:true}).fill("Online payments");
  await page.getByLabel('Interpretation',{exact:true}).fill("No online checkout");
  await page.getByRole('combobox',{name:'Status'}).selectOption('excluded');
  await page.getByLabel('Client quote (exact)').fill('Do not accept payments.');
  await page.getByText('Without an exact client quote, this will appear under Unclear.').waitFor();
  await snap('11a-unmatched-quote');
  await page.getByLabel('Client quote (exact)').fill('No online payments.');
  await snap('11-manual-entry');
  await click("Save requirement");
  assert.equal(await page.locator("article.excluded").count(),1);
  await click("Edit Online payments");
  await page.getByLabel("Interpretation",{exact:true}).fill("No payment gateway");
  await click("Save requirement");
  await snap('12-manual-result',true);assert.equal(network,0);
  console.log('PASS — Local refresh, manual project, five prompts, exact evidence, editing and zero cloud requests.');
  await click("New project");await click("Start new project");
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>sessionStorage.clear());await page.reload({waitUntil:"networkidle"});
  for(const [i,step] of ["","Start demo","Apply sample reply","Apply deadline change","Accept new","Apply approval criteria","View final brief"].entries()){
    if(step)await click(step);
    const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(extra<=1,"Mobile overflow on "+step+" "+extra);
    if(i===0||i===3||i===6)await snap("13-mobile-"+i);
  }
  console.log("PASS — Seven states at phone viewport width 390px.");
  await click("Exit demo");await page.setViewportSize({width:1360,height:870});fixture=true;
  await click("Use sample request");await click("Analyse");await page.getByText(/Message 1 analysed/).waitFor();
  await click('Use sample reply');await click('Analyse');await page.getByText(/Message 2 analysed/).waitFor();
  await click('Use sample reply');await click('Analyse');await click('Accept new');
  await click('New project');await click('Start new project');
  await msg.fill("hii, small bakery website asap... just Home + Cakes. launch 12 February 2027. no online payment. Maybe pickup? waiting for photos.");
  await click("Analyse");await page.getByText(/Message 1 analysed/).waitFor();
  await snap('14-simulated-messy',true);
  for(const [i,draft] of ["I need an urgent website.","I need an urgent menu."].entries()){
    await msg.fill(draft);await click('Analyse');await page.locator('.feedback.warn').waitFor();
    assert.equal(await msg.inputValue(),draft);
    assert.equal(await req.count(),3);
    await snap(i?"16-simulated-format-error":"15-simulated-503");
  }
  assert.deepEqual(bad,[]);
  console.log("PASS — Simulated input, reply, changed date, messy request and two error states. No live Gemini calls.");
 }catch(e){console.error("UI validation failed",e.message,bad);await snap('diagnostic');process.exitCode=1;}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
