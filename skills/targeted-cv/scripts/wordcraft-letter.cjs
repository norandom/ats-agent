'use strict';
// Germany letter profile de-letter-b-1 (references/germany-cover-letter.md): measured live layout
// and the sourced project checklist. Used by the plan player and by the letter test drivers.
// `exec(command, params)` runs one WordCraft `execute` command and returns its parsed result.
const mm=n=>n*72/25.4,near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<0.15;
// Reading order of the body paragraphs; the layout and checklist locate regions by these kinds.
const ORDER=/^(sender,)+return,(recipient,)+date,subject,salutation,(body,)+closing,signer,enclosures$/;
function validateLetter(p){
 if(!Array.isArray(p)||!ORDER.test(p.map(x=>x?.kind).join(','))||!p.every(x=>typeof x.text==='string'&&x.text&&!x.text.includes('\n')))throw Error('Letter paragraphs must be sender+, return, recipient+, date, subject, salutation, body+, closing, signer, enclosures; one non-empty line each');
 return p;
}
const BASE=[['para.style',{style:'Normal'}],['layout.size',{name:'A4'}],['layout.margins',{top:mm(10),bottom:mm(20),left:mm(25),right:mm(20)}],['format.font',{name:'Arial'}],['format.size',{size:11}],['format.color',{color:'202020'}],['para.spacing',{before:0,after:0}],['para.lineSpacing',{value:1}],['para.alignLeft',{}],['para.keepNext',{value:false}],['para.keepLines',{value:true}]];
async function at(exec,i,off=0){const p={story:'body',path:[i],off};await exec('select.range',{anchor:p,focus:p});}
async function measure(exec,i,off=0){await at(exec,i,off);return (await exec('document.layout')).caret;}
const selectParagraph=(exec,p,i)=>exec('select.range',{anchor:{story:'body',path:[i],off:0},focus:{story:'body',path:[i],off:Buffer.byteLength(p[i].text,'utf8')}});
// Formats the already typed paragraphs p ([{kind,text}], one per body paragraph) and places the
// regions from measured caret line tops. `select(i)` selects paragraph i completely. Returns the line height.
async function layoutLetter(exec,p,select=i=>selectParagraph(exec,p,i)){
 validateLetter(p);const find=k=>p.findIndex(x=>x.kind===k);
 await exec('select.all');for(const [cmd,params] of BASE)await exec(cmd,params);
 await select(0);await exec('format.color',{color:'1F4E79'});
 const returnIndex=find('return');await select(returnIndex);await exec('format.size',{size:8});
 // Place regions from observed line tops, never from guessed baselines.
 for(const [i,target] of [[returnIndex,45],[find('recipient'),62.7],[find('date'),95],[find('subject'),105]]){const caret=await measure(exec,i);if(caret.y>mm(target)+0.1)throw Error('Content already exceeds intended region');await exec('para.spacing',{before:mm(target)-caret.y,after:0});}
 const subject=find('subject');await select(subject);await exec('format.bold',{value:true});await exec('para.keepNext',{value:true});
 const line=(await measure(exec,find('salutation'))).h;
 for(let i=0;i<p.length;i++)if(['salutation','body','closing','signer','enclosures'].includes(p[i].kind)){await at(exec,i);await exec('para.spacing',{before:line*(p[i].kind==='salutation'?2:p[i].kind==='signer'?3:1),after:0});}
 return line;
}
// Read-only observations per paragraph: line box at start and end, and the paragraph's properties.
async function measureParagraphs(exec,p){const out=[];for(let i=0;i<p.length;i++)out.push({kind:p[i].kind,text:p[i].text,start:await measure(exec,i),end:await measure(exec,i,Buffer.byteLength(p[i].text,'utf8')),observed:await exec('document.paragraph',{path:[i]})});return out;}
const sources={K:{source_url:'https://www.klett.de/inhalt/media_fast_path/32/DO01_3-12-007172_Onlinematerialien_DIN5008.pdf',edition:'2020 guidance referring to DIN 5008:2020-03; full standard/corrigendum 2020-07 not inspected',authority:'publisher_guidance'},W:{source_url:'https://c.wgr.de/d/25aef4740c0c03f859bd05b3db0a3c333bcf16cdf9baef604a1e104b803a5b35.pdf/978-3-8045-4780-3_28.pdf',edition:'Extract edition not established',authority:'publisher_guidance'},P:{source_url:'skills/targeted-cv/references/germany-cover-letter.md',edition:'de-letter-b-1',authority:'project_choice'}};
// s: {language, sha256, snapshotSha256, structure (inspect_document), paragraphs (measureParagraphs),
// lineHeight, visualReview ('passed' only after the host reviewed every rendered page), evidenceReference?}
function checklist(s){
 const p=s.paragraphs||[],find=k=>p.find(x=>x.kind===k),rec=p.filter(x=>x.kind==='recipient'),ret=find('return'),sec=s.structure?.sections?.[0]?.props,rows=[],senders=p.filter(x=>x.kind==='sender');
 const add=(rule_id,source,expected,pass,measured)=>rows.push({rule_id,...sources[source],expected,status:pass==='not_assessed'?pass:pass?'passed':'failed',measured,evidence_reference:s.evidenceReference||`receipt.json#/stages/${s.language==='en'?0:1}/paragraphs`,artifact_sha256:s.sha256,snapshot_sha256:s.snapshotSha256});
 if(!sec||!ret||!rec.length||!senders.length||!find('enclosures'))return [{rule_id:'observations',status:'not_assessed',reason:'Required observed structure missing'}];
 const senderBottom=senders.at(-1).end.y+senders.at(-1).end.h;
 add('page','K','A4; margins left25/right20 mm; sender above45 mm',near(sec.pageW,mm(210))&&near(sec.pageH,mm(297))&&near(sec.marginLeft,mm(25))&&near(sec.marginRight,mm(20))&&senders.every(x=>x.end.y+x.end.h<mm(45)),{section:sec,senderBottom});
 add('field','W','Conceptual field x20/y45/w85/h45 mm, textx25; observed text contained',near(ret.start.y,mm(45))&&[ret,...rec].every(x=>near(x.start.x,mm(25))&&x.end.x<=mm(105)&&x.end.page===0&&near(x.start.y,x.end.y)),{conceptualMm:[20,45,85,45],text:[ret,...rec].map(x=>({start:x.start,end:x.end}))});
 add('zones','K','Supplemental17.7/recipient27.3 mm; recipient contiguous within62.7..90 mm',ret.end.y+ret.end.h<=mm(62.7)&&near(rec[0].start.y,mm(62.7))&&rec.at(-1).end.y+rec.at(-1).end.h<=mm(90)&&rec.slice(1).every((x,i)=>near(x.start.y,rec[i].end.y+rec[i].end.h)),{supplementalEnd:ret.end.y+ret.end.h,recipientEnd:rec.at(-1).end.y+rec.at(-1).end.h});
 add('return','K','One line 8pt',near(ret.start.y,ret.end.y)&&ret.observed.paragraph.runs.every(x=>x.props.size===8),ret.observed.paragraph.runs);
 const gaps=p.map((x,i)=>({kind:x.kind,gap:i?x.start.y-p[i-1].end.y-p[i-1].end.h:0}));
 add('spacing','K','Two line gaps after subject; one after greeting/between body/before closing; enclosures after signer',gaps.filter(x=>['salutation','body','closing'].includes(x.kind)).every(x=>near(x.gap,s.lineHeight*(x.kind==='salutation'?2:1)))&&p.findIndex(x=>x.kind==='enclosures')>p.findIndex(x=>x.kind==='signer'),gaps);
 // Measured typography decides failure; the row passes only once the host has reviewed every rendered page.
 const typography=near(sec.marginBottom,mm(20))&&p.every(x=>x.observed.resolved.lineSpacing.value===1&&x.observed.paragraph.runs.every(run=>run.props.font==='Arial'&&run.props.size===(x.kind==='return'?8:11)))&&JSON.stringify(p[0].observed.paragraph.runs[0].props.color.Rgb)==='[31,78,121]'&&near(gaps.find(x=>x.kind==='signer').gap,3*s.lineHeight);
 add('typography','P','Arial11 body, single spacing, bottom20, blue sender, no photo, three-line signature gap',typography&&(s.visualReview==='passed'||'not_assessed'), {bottom:sec.marginBottom,signatureGap:gaps.find(x=>x.kind==='signer').gap,visualReview:s.visualReview});
 add('placement','P','Sender10/date95/subject105 mm; subject bold',near(p[0].start.y,mm(10))&&near(find('date').start.y,mm(95))&&near(find('subject').start.y,mm(105))&&find('subject').observed.paragraph.runs.every(x=>x.props.bold===true),{sender:p[0].start,date:find('date').start,subject:find('subject').start});
 return rows;
}
module.exports={mm,validateLetter,layoutLetter,measureParagraphs,checklist};
