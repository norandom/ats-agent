// Plays a WordCraft MCP plan: mcp-plan.json from compile-composition.cjs (CV or letter), or a short
// host-written inspection or edit plan (references/application-documents.md#inspect-and-edit-with-the-bundled-scripts).
// Usage: node wordcraft-mcp.cjs PLAN --connect 127.0.0.1:PORT   (live, visible desktop window)
//        node wordcraft-mcp.cjs PLAN                            (headless regression only)
// WORDCRAFT_CLI selects the wordcraft-cli executable when it is not on PATH.
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const path = require('node:path');
const root = path.dirname(path.resolve(process.argv[2]));
const connectAt = process.argv.indexOf('--connect', 3);
if (connectAt > 0) playLive(process.argv[connectAt + 1]); else {
const child = spawn(process.env.WORDCRAFT_CLI || 'wordcraft-cli', ['mcp','--automation-read-root',root,'--automation-write-root',root], {windowsHide:true,stdio:['pipe','pipe','pipe']});
let id=0, buffer=''; const pending=new Map();
child.stdout.on('data',chunk=>{buffer+=chunk; let n; while((n=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,n);buffer=buffer.slice(n+1);if(!line.trim())continue;let msg;try{msg=JSON.parse(line);}catch{continue;}const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.reject(new Error(JSON.stringify(msg.error))):p.resolve(msg.result);}}});
child.stderr.on('data',x=>process.stderr.write(x));
function rpc(method,params){return new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:i,method,params})+'\n');});}
const timeout=setTimeout(()=>{child.kill();process.exitCode=1;console.error('MCP timeout; no automatic replay');},90000);
(async()=>{const log=[];try{await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'targeted-cv-plan-player',version:'1.0'}});child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
const plan=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
for(const step of plan){const r=await rpc('tools/call',{name:step.tool,arguments:step.args||{}});if(r.isError)throw new Error(JSON.stringify(r));const safe=[];for(const c of r.content||[]){if(c.type==='image'){const dest=path.join(root,step.image||'preview.png');fs.writeFileSync(dest,Buffer.from(c.data,'base64'));safe.push({image:dest});}else safe.push(c);}log.push({tool:step.tool,result:safe});}
fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(log,null,2));console.log(JSON.stringify({steps:log.length,images:log.flatMap(x=>x.result.filter(c=>c.image))}));
}catch(e){console.error(e);process.exitCode=1;}finally{clearTimeout(timeout);child.stdin.end();child.kill();}})();
}

// Live mode: play the plan in the visible desktop window through `wordcraft-cli mcp --connect`.
// No automation roots; sequential calls only (McpClient); the first MCP error stops the run and
// nothing is replayed. Success requires the get_text read-back and every saved file on disk.
// Files beside the plan: expected-text.json (required when the plan changes content; compared exactly),
// baseline-text.json (required to edit an existing document; compared before the first change).
// Every run writes verification.json, current-text.json and page-<n>.png beside the plan.
function playLive(endpoint){
const {McpClient,requireTool}=require('./wordcraft-bridge.cjs');
const {layoutLetter,measureParagraphs,checklist}=require('./wordcraft-letter.cjs');
const sha256=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const log=[],images=[];let client;
const parsed=r=>{const t=(r.content||[]).find(c=>c.type==='text');if(!t)return null;try{return JSON.parse(t.text);}catch{return t.text;}};
const inside=p=>{const rel=path.relative(root,path.resolve(p));return !!rel&&!rel.startsWith('..')&&!path.isAbsolute(rel);};
const readJson=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
// Tools that never change the document or the window; open_document changes the window, not content.
const READ=new Set(['get_text','inspect_document','ui_inspect','render_page','list_commands']);
const occurrences=(text,target)=>{let n=0;for(let i=text.indexOf(target);target&&i>=0;i=text.indexOf(target,i+1))n++;return n;};
async function call(tool,args={},image,keep=true){const r=await client.rpc('tools/call',{name:tool,arguments:args});if(r.isError)throw new Error(tool+': '+JSON.stringify(r.content));const safe=[];for(const c of r.content||[]){if(c.type==='image'){const dest=path.join(root,image||'preview.png');fs.writeFileSync(dest,Buffer.from(c.data,'base64'));images.push(dest);safe.push({image:dest});}else safe.push(c);}log.push(keep?{tool,result:safe}:{tool,args,result:'checked; not recorded'});return r;}
const exec=async(command,params={})=>parsed(await call('execute',{command,params}));
const liveText=async(keep=true)=>{const t=parsed(await call('get_text',{},undefined,keep))?.text;if(typeof t!=='string')throw new Error('Live read-back unavailable');return t;};
(async()=>{try{
 const plan=readJson(process.argv[2]);
 // The desktop app is not confined by automation roots, so keep every file path beside the plan.
 for(const step of plan)if(['save_document','open_document'].includes(step.tool)&&!inside(step.args?.path||''))throw new Error(step.tool+' path outside the plan folder');
 const saves=plan.filter(s=>s.tool==='save_document').map(s=>path.resolve(s.args.path));
 const changes=plan.some(s=>!READ.has(s.tool)&&s.tool!=='open_document'),creates=plan.some(s=>s.tool==='new_document');
 const expectedFile=path.join(root,'expected-text.json'),baselineFile=path.join(root,'baseline-text.json');
 if(changes){
  if(!fs.existsSync(expectedFile))throw new Error('A plan that changes a document needs expected-text.json beside it');
  if(!creates&&!fs.existsSync(baselineFile))throw new Error('Editing an existing document needs baseline-text.json from a fresh inspection beside the plan');
  const last=plan.findLastIndex(s=>s.tool==='save_document');
  if(last<0||!plan.slice(last+1).some(s=>s.tool==='open_document'&&path.resolve(s.args.path)===saves.at(-1)))throw new Error('The plan must save the document and then reopen that file for the read-back');
 }
 client=McpClient.connect(process.env.WORDCRAFT_CLI||'wordcraft-cli',endpoint);
 await client.rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'targeted-cv-plan-player',version:'1.0'}});client.notify('notifications/initialized');
 const {tools}=await client.rpc('tools/list',{});
 for(const name of new Set(['ui_inspect','get_text','inspect_document',...plan.map(s=>['batch','letter_layout'].includes(s.tool)?'execute':s.tool)]))requireTool(tools,name);
 const ui=parsed(await call('ui_inspect'));
 if(typeof ui?.dirty!=='boolean')throw new Error('Cannot confirm that the open document is saved');
 // Never discard unsaved work in the open window: save a backup beside the plan first.
 if(ui.dirty&&plan.some(s=>!READ.has(s.tool))){const backup=path.join(root,'previous-document-backup.docx');if(fs.existsSync(backup))throw new Error('Backup already exists: '+backup);await call('save_document',{path:backup});if(!fs.existsSync(backup))throw new Error('Backup not saved');}
 let baselineChecked=creates;
 for(const step of plan){
  if(step.tool==='render_page')continue;
  // Fresh inspection right before the first change: the document must still read as baseline-text.json.
  if(!baselineChecked&&!READ.has(step.tool)&&step.tool!=='open_document'){if((await liveText()).trimEnd()!==readJson(baselineFile).join('\n').trimEnd())throw new Error('Document differs from baseline-text.json; inspect again before editing. Nothing was changed.');baselineChecked=true;}
  // Editing an existing document: a text target must occur exactly once (overlapping matches count).
  // In every plan the selection must equal the target afterwards.
  if(step.tool==='select_text'&&!creates){const target=step.args?.text||'',n=occurrences(await liveText(false),target);if(n!==1)throw new Error(`select_text target occurs ${n} times; exactly one required. Nothing was selected.`);}
  if(step.tool==='batch'){for(const cmd of step.args.commands)await call('execute',cmd);}
  else if(step.tool==='letter_layout')await layoutLetter(exec,step.args.paragraphs);
  else await call(step.tool,step.args||{});
  if(step.tool==='select_text'&&parsed(await call('inspect_document',{},undefined,false))?.selection?.text!==step.args.text)throw new Error('Selection differs from the select_text target');
 }
 const actual=await liveText();
 fs.writeFileSync(path.join(root,'current-text.json'),JSON.stringify(actual.trimEnd().split('\n'),null,2));
 let readback='not compared (read-only plan)';
 if(fs.existsSync(expectedFile)){const expected=readJson(expectedFile).join('\n');if(actual.trimEnd()!==expected.trimEnd())throw new Error('Live read-back differs from expected-text.json');readback='exact';}
 const missing=saves.filter(p=>!fs.existsSync(p)||!fs.statSync(p).size);
 if(missing.length)throw new Error('Saved file missing: '+missing.join(', '));
 const inspect=parsed(await call('inspect_document'));
 const pages=typeof inspect?.pages==='number'?inspect.pages:inspect?.pages?.length;
 if(!pages)throw new Error('Page count unavailable');
 const scale=plan.find(s=>s.tool==='render_page')?.args?.scale||1.3;
 for(let page=1;page<=pages;page++)await call('render_page',{page,scale},`page-${page}.png`);
 const summary={mode:'live',endpoint,startDocument:ui.title,startUnsaved:ui.dirty,calls:log.length,readback,saved:saves,pages,images};
 const letter=plan.find(s=>s.tool==='letter_layout');
 if(letter){
  // Sourced checklist from read-only measurements of the reopened saved letter (germany-cover-letter.md).
  const file=saves.at(-1),before=sha256(fs.readFileSync(file)),paragraphs=await measureParagraphs(exec,letter.args.paragraphs);
  const s={language:letter.args.language,sha256:before,structure:inspect,paragraphs,lineHeight:paragraphs.find(x=>x.kind==='salutation').start.h,visualReview:'not_assessed',evidenceReference:'letter-checklist.json#/paragraphs'};
  s.snapshotSha256=sha256(JSON.stringify({text:actual,structure:inspect,paragraphs}));
  const rows=checklist(s);fs.writeFileSync(path.join(root,'letter-checklist.json'),JSON.stringify({artifact:file,sha256:before,rows,paragraphs},null,2));
  if(sha256(fs.readFileSync(file))!==before||parsed(await call('ui_inspect')).dirty!==false)throw new Error('Letter changed during inspection');
  // Typography also needs the host's review of every rendered page, so it stays not_assessed here.
  const open=rows.filter(r=>r.status==='failed'||(r.status!=='passed'&&r.rule_id!=='typography'));
  if(open.length)throw new Error('Letter checklist not passed: '+open.map(r=>r.rule_id+' '+r.status).join(', '));
  summary.letterChecks=Object.fromEntries(rows.map(r=>[r.rule_id,r.status]));
 }
 console.log(JSON.stringify(summary));
}catch(e){console.error(e.message);process.exitCode=1;}finally{if(fs.existsSync(root))fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(log,null,2));if(client)client.close();}})();
}
