'use strict';
// Test-only receipt verification, not a runtime document engine.
const fs=require('node:fs'),path=require('node:path'),{sha256}=require('./foundation.cjs');
// The sourced checklist ships with the skill's plan player; this file only verifies test receipts.
const {checklist}=require('../../skills/targeted-cv/scripts/wordcraft-letter.cjs');
function verify(receipt){
 if(!receipt)throw Error('Explicit live receipt path required; offline tests are not live acceptance');
 const r=JSON.parse(fs.readFileSync(receipt,'utf8')),issues=[];
 if(r.kind!=='actual_desktop_germany_letters'||r.error||r.stages.length!==2)issues.push('Incomplete live run');
 for(const lang of ['en','de']){const s=r.stages.find(x=>x.language===lang);if(!s){issues.push(lang+' missing');continue;}
 if(!s.reopened||!s.textExact||s.text.text!==s.expected||!s.artifactStable||sha256(fs.readFileSync(s.artifact))!==s.sha256)issues.push(lang+' revision/text/persistence');
 if(s.snapshotSha256!==sha256(JSON.stringify({text:s.text,structure:s.structure,paragraphs:s.paragraphs})))issues.push(lang+' snapshot');
 if(s.visualReview!=='passed'||s.rendered.length!==s.structure.pages||!s.rendered.every((v,i)=>v.page===i+1&&sha256(fs.readFileSync(v.path))===v.sha256))issues.push(lang+' all-page review');
 s.checklist=checklist(s);if(s.checklist.some(x=>x.status!=='passed'))issues.push(lang+' checklist '+s.checklist.filter(x=>x.status!=='passed').map(x=>x.rule_id));
 }
 const result={status:issues.length?'failed':'passed',issues,claim:issues.length?'Draft: checks incomplete':'Passed the sourced project checklist; full DIN conformity not assessed',receipt_sha256:sha256(fs.readFileSync(receipt)),documents:r.stages.map(s=>({language:s.language,artifact:s.artifact,sha256:s.sha256,checklist:s.checklist}))};
 fs.writeFileSync(path.join(path.dirname(receipt),'checklist.json'),JSON.stringify(result,null,2));return result;
}
module.exports={checklist,verify};
if(require.main===module){try{const r=verify(process.argv[2]);console.log(JSON.stringify({status:r.status,issues:r.issues,claim:r.claim}));if(r.status!=='passed')process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}}
