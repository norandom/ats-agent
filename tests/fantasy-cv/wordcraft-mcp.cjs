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
(async()=>{const log=[];try{await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'fictional-cv-demo',version:'1.0'}});child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
const plan=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
for(const step of plan){const r=await rpc('tools/call',{name:step.tool,arguments:step.args||{}});if(r.isError)throw new Error(JSON.stringify(r));const safe=[];for(const c of r.content||[]){if(c.type==='image'){const dest=path.join(root,step.image||'preview.png');fs.writeFileSync(dest,Buffer.from(c.data,'base64'));safe.push({image:dest});}else safe.push(c);}log.push({tool:step.tool,result:safe});}
fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(log,null,2));console.log(JSON.stringify({steps:log.length,images:log.flatMap(x=>x.result.filter(c=>c.image))}));
}catch(e){console.error(e);process.exitCode=1;}finally{clearTimeout(timeout);child.stdin.end();child.kill();}})();
}

// Live mode: play the plan in the visible desktop window through `wordcraft-cli mcp --connect`.
// No automation roots; sequential calls only (McpClient); the first MCP error stops the run and
// nothing is replayed. Success requires the get_text read-back and every saved file on disk.
function playLive(endpoint){
const {McpClient,requireTool}=require('../wordcraft-document-session/foundation.cjs');
const log=[],images=[];let client;
const parsed=r=>{const t=(r.content||[]).find(c=>c.type==='text');if(!t)return null;try{return JSON.parse(t.text);}catch{return t.text;}};
const inside=p=>{const rel=path.relative(root,path.resolve(p));return !!rel&&!rel.startsWith('..')&&!path.isAbsolute(rel);};
async function call(tool,args={},image){const r=await client.rpc('tools/call',{name:tool,arguments:args});if(r.isError)throw new Error(tool+': '+JSON.stringify(r.content));const safe=[];for(const c of r.content||[]){if(c.type==='image'){const dest=path.join(root,image||'preview.png');fs.writeFileSync(dest,Buffer.from(c.data,'base64'));images.push(dest);safe.push({image:dest});}else safe.push(c);}log.push({tool,result:safe});return r;}
(async()=>{try{
 const plan=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
 // The desktop app is not confined by automation roots, so keep every file path beside the plan.
 for(const step of plan)if(['save_document','open_document'].includes(step.tool)&&!inside(step.args?.path||''))throw new Error(step.tool+' path outside the plan folder');
 const saves=plan.filter(s=>s.tool==='save_document').map(s=>path.resolve(s.args.path));
 client=McpClient.connect(process.env.WORDCRAFT_CLI||'wordcraft-cli',endpoint);
 await client.rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'fictional-cv-live',version:'1.0'}});client.notify('notifications/initialized');
 const {tools}=await client.rpc('tools/list',{});
 for(const name of new Set(['ui_inspect','get_text','inspect_document',...plan.map(s=>s.tool==='batch'?'execute':s.tool)]))requireTool(tools,name);
 // Never discard unsaved work in the open window: save a backup beside the plan first.
 const ui=parsed(await call('ui_inspect'));
 if(typeof ui?.dirty!=='boolean')throw new Error('Cannot confirm that the open document is saved');
 if(ui.dirty){const backup=path.join(root,'previous-document-backup.docx');if(fs.existsSync(backup))throw new Error('Backup already exists: '+backup);await call('save_document',{path:backup});if(!fs.existsSync(backup))throw new Error('Backup not saved');}
 for(const step of plan){
  if(step.tool==='render_page')continue;
  if(step.tool==='batch'){for(const cmd of step.args.commands)await call('execute',cmd);}else await call(step.tool,step.args||{});
 }
 const actual=parsed(await call('get_text'))?.text;
 if(typeof actual!=='string')throw new Error('Live read-back unavailable');
 const expectedFile=path.join(root,'expected-text.json');let readback='not compared (no expected-text.json)';
 if(fs.existsSync(expectedFile)){const expected=JSON.parse(fs.readFileSync(expectedFile,'utf8').replace(/^\uFEFF/,'')).join('\n');if(actual.trimEnd()!==expected.trimEnd())throw new Error('Live read-back differs from expected-text.json');readback='exact';}
 const missing=saves.filter(p=>!fs.existsSync(p)||!fs.statSync(p).size);
 if(missing.length)throw new Error('Saved file missing: '+missing.join(', '));
 const inspect=parsed(await call('inspect_document'));
 const pages=typeof inspect?.pages==='number'?inspect.pages:inspect?.pages?.length;
 if(!pages)throw new Error('Page count unavailable');
 const scale=plan.find(s=>s.tool==='render_page')?.args?.scale||1.3;
 for(let page=1;page<=pages;page++)await call('render_page',{page,scale},`page-${page}.png`);
 console.log(JSON.stringify({mode:'live',endpoint,calls:log.length,readback,saved:saves,pages,images}));
}catch(e){console.error(e.message);process.exitCode=1;}finally{if(fs.existsSync(root))fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(log,null,2));if(client)client.close();}})();
}
