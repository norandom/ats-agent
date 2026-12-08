// Offline checks of the shipped letter composition and of the live player's refusals that need no window.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const scripts=path.join(__dirname,'../../skills/targeted-cv/scripts');
const out=path.resolve('outputs/composition-tests/plan-player');fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const node=(...args)=>spawnSync(process.execPath,args,{encoding:'utf8'});
const fp=path.join(out,'facts.json');fs.copyFileSync(path.join(__dirname,'facts.json'),fp);
const sha=crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
const line=(kind,text,sources=[])=>({kind,template:text,sources});
const letter={document:'letter',facts_sha256:sha,expected_pages:1,blocks:[line('sender','{{candidate.name}}',['candidate']),line('sender','{{candidate.email}}',['candidate']),line('return','{{candidate.name}} · Sample Street 1',['candidate']),line('recipient','Fictional Employer'),line('recipient','2 Sample Lane'),line('recipient','00000 Exampletown'),line('date','7 December 2026'),line('subject','Application'),line('salutation','Dear Hiring Team,'),line('body','Fictional body text.'),line('closing','Kind regards,'),line('signer','{{candidate.name}}',['candidate']),line('enclosures','Enclosure: CV')]};
function compose(edit,dir){const ep=path.join(out,dir+'.json');fs.writeFileSync(ep,JSON.stringify(edit));return node(path.join(scripts,'compile-composition.cjs'),fp,ep,'en',path.join(out,dir));}
test('a letter plan types the reviewed lines and leaves measured placement to the player',()=>{
 assert.equal(compose(letter,'letter').status,0);
 const plan=JSON.parse(fs.readFileSync(path.join(out,'letter/mcp-plan.json'),'utf8')),step=plan.find(s=>s.tool==='letter_layout');
 assert.deepEqual(plan.map(s=>s.tool).slice(0,3),['new_document','type_text','letter_layout']);
 assert.deepEqual(step.args.paragraphs.map(p=>p.kind),letter.blocks.map(b=>b.kind));
 assert.ok(plan.some(s=>s.tool==='save_document'&&s.args.path.endsWith('letter-en.docx')));
 assert.equal(JSON.parse(fs.readFileSync(path.join(out,'letter/expected-text.json'),'utf8')).length,letter.blocks.length);
});
test('a letter without the profile reading order is rejected before any plan is written',()=>{
 const broken=structuredClone(letter);broken.blocks=broken.blocks.filter(b=>b.kind!=='return');
 const r=compose(broken,'letter-broken');assert.notEqual(r.status,0);assert.match(r.stderr,/Letter paragraphs must be/);
 assert.ok(!fs.existsSync(path.join(out,'letter-broken/mcp-plan.json')));
});
test('the live player refuses unverifiable edit plans before connecting',()=>{
 const dir=path.join(out,'edit');fs.mkdirSync(dir);const doc=path.join(dir,'doc.docx'),plan=path.join(dir,'plan.json');
 const play=steps=>{fs.writeFileSync(plan,JSON.stringify(steps));return node(path.join(scripts,'wordcraft-mcp.cjs'),plan,'--connect','127.0.0.1:1');};
 const edit=[{tool:'select_text',args:{text:'old'}},{tool:'type_text',args:{text:'new'}},{tool:'save_document',args:{path:doc}},{tool:'open_document',args:{path:doc}}];
 assert.match(play(edit).stderr,/needs expected-text\.json/);
 fs.writeFileSync(path.join(dir,'expected-text.json'),'["new"]');
 assert.match(play(edit).stderr,/needs baseline-text\.json/);
 fs.writeFileSync(path.join(dir,'baseline-text.json'),'["old"]');
 assert.match(play(edit.slice(0,3)).stderr,/save the document and then reopen/);
 assert.match(play([{tool:'open_document',args:{path:path.join(out,'elsewhere.docx')}}]).stderr,/outside the plan folder/);
});
