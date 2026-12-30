# BriefReady

**Team ForkProof** · Manogna C, Bhavana V and Impana V

BriefReady helps freelancers turn client messages into an editable project brief. Check the original words, ask the client about gaps, and review changes before exporting.

## Start on Windows

1. Extract the ZIP into a new folder. In VS Code choose **File → Open Folder** and select the folder that contains **package.json**. Leave your previous project intact.
2. Open **Terminal → New Terminal**. Use a current Node.js LTS installation. Run these commands one at a time.

```powershell
npm.cmd ci
npm.cmd run dev -- --port 3001
```

3. When the terminal says **Ready**, open http://127.0.0.1:3001 on the same laptop. Leave the terminal running. The new home page has a purple bakery illustration and a **Start demo** button. Port 3001 keeps this copy separate from an earlier server on port 3000.
4. Click **Start demo**. It uses four prewritten messages with prepared results, so the walkthrough needs no key. Live messages are kept separate. Click **Exit demo** to return to the live workspace.

## Show the bakery example

1. Open **View source** beneath Page scope. The app highlights “Just two pages, Home and Menu.” One of the five decisions has an answer. The exclusion of payments is tracked separately.
2. Under Menu functionality open **Compare two options**. Try the static menu and pickup request. Recording a preference leaves the decision open. **Copy top 3** copies the highest-priority questions.
3. Click **Apply sample reply**. The client specifies WhatsApp orders, a 15 January 2027 launch and who supplies the content. Four decisions have answers. Client acceptance is still open.
4. Click **Apply deadline change**. Compare 15 and 20 January. Choose **Accept new** for the 20th, or **Keep previous** for the 15th. Check **History** under Project timeline.
5. **Apply approval criteria** adds the final fictional client message. Both pages must open on a phone, and the order button must open WhatsApp. Five decisions now have answers.
6. Verify the evidence and mark **Reviewed by me** on each correct item. The separate deliverable boxes track work actually completed. Open **Final brief**, then **Copy brief** or **Download .txt**. The checklist stays open until the work is delivered.

## Use live Gemini

Create a private file named `.env.local` beside package.json on your laptop only. Type the variable name `GEMINI_API_KEY=` followed by your own key on the same line. Restart the server after changing the file. The optional GEMINI_MODEL setting selects a model available to your account that supports JSON Schema. The default is recorded in .env.example.

Exit the demo. **Use sample request** fills the input. **Analyse** sends it. After a success the label changes to **Use sample reply**. Click that button and then **Analyse** for each follow-up. You can also type any reply yourself. Resolve pending changes before sending another message. AI results vary, so review the wording. The two interactive previews appear only when an unclear item has two usable alternatives.

**Data handling.** Analyse sends the new message, existing decision summaries and the previous automatic overview, if present, to the server and Gemini. Use fictional messages for demos. Never send sensitive client details. The app reads its key on the server. Keep keys out of GitHub, screenshots, chat and browser code.

## Manual entry and recovery

If a temporary service error or an invalid response occurs, the server can retry once. A persistent error leaves the draft available. For a 429, check usage limits before trying again. For a 404, check GEMINI_MODEL. For a missing key, check the environment and restart the server or redeploy.

To continue manually, paste “I need a simple café site by Friday. No online payments.” Choose **Save without AI → Add requirement**. Enter **Online payments** as the requirement, **No payment gateway** as the interpretation, **Excluded** as the status and **No online payments.** as the exact quote. Save the requirement. To edit it, use the pencil icon. These actions do not call Gemini.

**Session limits.** The app uses browser session storage when available. It can restore a draft on refresh in the same tab. Download before closing that tab, starting a new project or changing decisions after editing the final text. Recheck a hand-edited overview after a change.

## How it works

- Next.js, React and TypeScript provide one workspace and the /api/analyze route. The endpoint validates input, requests structured JSON and checks the response with Zod. It allows up to 8,000 message characters and one retry within a 45-second budget for selected failures.
- A confirmed or excluded requirement without a matching quote appears as unclear. Exact, case-sensitive substring matching proves that the words occur. A person must verify their meaning. Repeated text links to the first matching message.
- An update to the same topic needs a quote in the new message. Topic matching trims spaces and ignores letter case. A different label may need manual reconciliation. Changes to settled items pause export until the reviewer decides.
- English website topics map to pages, visitor actions, launch date, content owner and acceptance using simple rules. The progress count tracks answers. The review count tracks human checks. Other types of projects may need additional prompts.
- The app keeps no project database. The production endpoint has a shared 30-request limit per process per minute. Multiple server instances can each accept traffic. Set provider usage limits and add a shared limiter and monitoring before a wider rollout.

## Verify the project

Stop the development server with **Ctrl+C** before making a production build in the same folder.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd start -- --port 3001
```

The Vitest suites use simulated provider responses. For the optional local browser checks, leave that production server running. In a second terminal in this folder, run the following on a development copy.

```powershell
npm.cmd install --no-save --package-lock=false playwright
npx.cmd playwright install chromium
node qa/walkthrough.cjs
```

The browser script captures the local demo and manual entry. It intercepts analysis requests for simulated tests. Screenshots and text go into qa-output. It does not validate your live key.

## Publish the project

1. Use a fresh extraction of the source ZIP for the repository. Upload its contents so package.json appears at the top level next to app, lib, tests and qa. Keep the original ZIP, .env.local, node_modules, .next and personal files out of the repository. The supplied .env.example contains a blank key.
2. Create a GitHub repository at https://github.com/new and use **uploading an existing file** or **Add file → Upload files**. Drag in the extracted files and folders. Check the list before committing. Use the visibility required by the organiser. Grant judges access if it stays private.
3. At https://vercel.com/new import the repository, leave the framework as Next.js and the root at the folder containing package.json. In **Environment Variables**, set **GEMINI_API_KEY** privately for Production. Deploy. A later key change requires a new deployment.
4. Open the production URL in a private window while signed out and on a phone. Test **Start demo** and separately **Exit demo → Use sample request → Analyse**. Verify a real reply before claiming a live integration. Share only the public app URL and the repository URL. A localhost or dashboard link will not work for judges.

Guides: [GitHub file uploads](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) · [Vercel Git deployments](https://vercel.com/docs/git) · [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key)
