'use strict';
const $=id=>document.getElementById(id);
const endpoint='https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const base='(TITLE_ABS:"dental implant" OR TITLE_ABS:"dental implants" OR TITLE_ABS:"oral implant" OR TITLE_ABS:"oral implants" OR TITLE_ABS:"peri-implant" OR TITLE_ABS:periimplantitis OR TITLE_ABS:"implant dentistry" OR TITLE_ABS:"osseointegrated implant") AND SRC:MED';
const guide='(PUB_TYPE:"practice guideline" OR PUB_TYPE:guideline OR TITLE:consensus OR TITLE:guideline OR TITLE:guidelines OR TITLE:"position statement")';
const important=`(${guide} OR PUB_TYPE:"systematic review" OR PUB_TYPE:"meta-analysis" OR PUB_TYPE:"randomized controlled trial" OR TITLE:"systematic review" OR TITLE:"meta-analysis" OR TITLE:randomized OR TITLE:randomised)`;
const topics=[['すべて',''],['診断・治療計画','(TITLE_ABS:"treatment planning" OR TITLE_ABS:CBCT OR TITLE_ABS:"guided surgery")'],['骨造成・GBR','(TITLE_ABS:"bone augmentation" OR TITLE_ABS:"guided bone regeneration" OR TITLE_ABS:GBR)'],['サイナスリフト','(TITLE_ABS:"sinus lift" OR TITLE_ABS:"sinus floor elevation" OR TITLE_ABS:"sinus augmentation")'],['即時埋入・荷重','(TITLE_ABS:"immediate placement" OR TITLE_ABS:"immediate implant" OR TITLE_ABS:"immediate loading")'],['インプラント周囲炎','(TITLE_ABS:"peri-implantitis" OR TITLE_ABS:periimplantitis OR TITLE_ABS:"peri-implant mucositis")'],['補綴','(TITLE_ABS:prosthesis OR TITLE_ABS:prosthetic OR TITLE_ABS:abutment OR TITLE_ABS:overdenture)'],['全身疾患・薬剤','(TITLE_ABS:diabetes OR TITLE_ABS:antiresorptive OR TITLE_ABS:bisphosphonate OR TITLE_ABS:anticoagulant)'],['感染予防・抗菌薬','(TITLE_ABS:antibiotic OR TITLE_ABS:infection OR TITLE_ABS:prophylaxis)'],['長期予後・メインテナンス','(TITLE_ABS:survival OR TITLE_ABS:maintenance OR TITLE_ABS:"long-term")']];

// Ver 1.0.10: journal identifiers from NLM Catalog; print/electronic ISSN.
const journalTitles=[
 {id:'coir',name:'Clinical Oral Implants Research',abbr:'COIR',area:'インプラント',issn:['0905-7161','1600-0501'],nlm:'9105713'},
 {id:'cidrr',name:'Clinical Implant Dentistry and Related Research',abbr:'CIDRR',area:'インプラント',issn:['1523-0899','1708-8208'],nlm:'100888977'},
 {id:'jomi',name:'International Journal of Oral & Maxillofacial Implants',abbr:'JOMI',area:'インプラント',issn:['0882-2786','1942-4434'],nlm:'8611905'},
 {id:'ijoi',name:'International Journal of Oral Implantology（旧EJOI含む）',abbr:'IJOI / EJOI',area:'インプラント',issn:['2631-6420','2631-6439','1756-2406','1756-2414'],nlm:'101744702'},
 {id:'joi',name:'Journal of Oral Implantology',abbr:'JOI',area:'インプラント',issn:['0160-6972','1548-1336'],nlm:'78002202'},
 {id:'ijid',name:'International Journal of Implant Dentistry',abbr:'IJID',area:'インプラント',issn:['2198-4034'],nlm:'101676532'},
 {id:'jcp',name:'Journal of Clinical Periodontology',abbr:'JCP',area:'歯周病',issn:['0303-6979','1600-051X'],nlm:'0425123'},
 {id:'jop',name:'Journal of Periodontology',abbr:'JOP',area:'歯周病',issn:['0022-3492','1943-3670'],nlm:'8000345'},
 {id:'jpd',name:'Journal of Prosthetic Dentistry',abbr:'JPD',area:'補綴',issn:['0022-3913','1097-6841'],nlm:'0376364'},
 {id:'ijoms',name:'International Journal of Oral and Maxillofacial Surgery',abbr:'IJOMS',area:'口腔外科',issn:['0901-5027','1399-0020'],nlm:'8605826'},
 {id:'jdr',name:'Journal of Dental Research',abbr:'JDR',area:'歯科医学全般',issn:['0022-0345','1544-0591']},
 {id:'coi',name:'Clinical Oral Investigations',abbr:'COI',area:'歯科医学全般',issn:['1432-6981','1436-3771'],nlm:'9707115'}
];
const journalChoices=[{id:'all',name:'すべて（雑誌指定なし）'},{id:'major',name:'主要12誌まとめて'},...journalTitles];
function journalISSNs(id){return id==='major'?[...new Set(journalTitles.flatMap(j=>j.issn))]:journalTitles.find(j=>j.id===id)?.issn||[];}
function journalFilter(id){const ids=journalISSNs(id);return ids.length?'('+ids.map(v=>`ISSN:"${v}"`).join(' OR ')+')':'';}
function updateJournalDescription(){const id=$('journal').value||'all',j=journalTitles.find(x=>x.id===id);$('journal-description').textContent=tab==='saved'?'保存タブでは掲載誌の検索条件は適用しません。':id==='major'?'登録した主要12誌のインプラント関連文献をまとめて検索。':j?`${j.area}｜${j.abbr} のインプラント関連文献を検索（ISSN指定）。`:'掲載誌を限定せず検索します。';}

// Ver 1.0.9: publication types + conservative title signals, not a quality assessment.
const designs=[
 {id:'all',label:'すべて',desc:'文献の種類を限定せず検索します。',types:[],terms:[]},
 {id:'guideline',label:'診療ガイドライン',desc:'診療上の推奨・治療方針の候補。',types:['practice guideline','guideline'],terms:['clinical practice guideline','practice guidelines','clinical guideline','clinical guidelines','treatment guideline','treatment guidelines']},
 {id:'consensus',label:'コンセンサス・学会見解',desc:'専門家・学会の合意や見解の候補。',types:['consensus development conference','consensus development conference, nih'],terms:['consensus','position statement','position paper','expert recommendations']},
 {id:'sr',label:'システマティックレビュー',desc:'既存研究を体系的に収集・評価する文献。',types:['systematic review'],terms:['systematic review','systematic reviews']},
 {id:'meta',label:'メタ解析',desc:'複数研究の結果を統計学的に統合する文献。',types:['meta-analysis'],terms:['meta-analysis','meta analysis','meta-analyses','network meta-analysis']},
 {id:'rct',label:'ランダム化比較試験（RCT）',desc:'無作為割付による治療効果の比較研究。',types:['randomized controlled trial'],terms:['randomized controlled trial','randomised controlled trial','randomized clinical trial','randomised clinical trial','randomized trial','randomised trial','randomized controlled clinical trial','randomised controlled clinical trial','RCT']},
 {id:'cohort',label:'コホート研究',desc:'集団を追跡し、予後・リスク因子を調べる研究。',types:[],terms:['cohort','cohorts','longitudinal study','longitudinal studies']},
 {id:'casecontrol',label:'症例対照研究',desc:'疾患の有無などで分け、関連因子を比較する研究。',types:[],terms:['case-control','case control','case–control']},
 {id:'cross',label:'横断研究',desc:'ある時点で有病率や因子の関連を調べる研究。',types:[],terms:['cross-sectional','cross sectional','cross–sectional']},
 {id:'case',label:'症例報告・症例集積',desc:'個別症例・少数の症例集積から学ぶ文献。',types:['case reports'],terms:['case report','case reports','case series']},
 {id:'basic',label:'基礎・動物研究',desc:'材料・細胞・動物モデル等を用いた研究の候補。',types:[],terms:['in vitro','in-vitro','in silico','animal study','animal model','animal experiment','preclinical study','preclinical model','rat model','rabbit model','dog model','canine model','porcine model','murine model','cell culture','cell line','bench study']}
];
function getDesign(id){return designs.find(d=>d.id===id)||designs[0]}
function designFilter(id){const d=getDesign(id);return d.id==='all'?'':'('+[...d.types.map(v=>`PUB_TYPE:"${v}"`),...d.terms.map(v=>`TITLE:"${v}"`)].join(' OR ')+')';}
function designTitleExpression(id){const d=getDesign(id);return d.terms.length?'('+d.terms.map(v=>`"${v}"`).join(' OR ')+')':'';}
function normalizeDesignText(v){return String(v||'').toLowerCase().replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,' ').trim()}
function hasDesignTerm(title,term){const t=normalizeDesignText(term).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp('(?:^|[^a-z0-9])'+t+'(?:$|[^a-z0-9])','i').test(title);}
function detectDesign(p){
 const raw=p.pubTypeList?.pubType??p.pubType??[];
 const types=(Array.isArray(raw)?raw:[raw]).flatMap(v=>String(v||'').split(';')).map(normalizeDesignText);
 const title=normalizeDesignText(p.title), hits=[];
 const review=types.some(t=>['review','systematic review','meta-analysis'].includes(t))||/\b(systematic review|meta[- ]analys(?:is|es)|scoping review|narrative review|literature review|review of)\b/.test(title);
 const protocol=types.includes('clinical trial protocol')||/\b(study protocol|trial protocol|protocol for|protocol of|protocol:)\b/.test(title)||/\bprotocol\s*$/.test(title);
 for(const d of designs.slice(1)){
  const explicit=d.types.filter(t=>types.includes(t));
  const inferred=d.terms.filter(t=>hasDesignTerm(title,t));
  if(explicit.length)hits.push({id:d.id,label:d.label,why:'出版種別：'+explicit.join(' / ')});
  else if(inferred.length&&(!['rct','cohort','casecontrol','cross','case','basic'].includes(d.id)||(!review&&!protocol)))hits.push({id:d.id,label:d.label,why:'タイトル語：'+inferred.join(' / ')+'（推定）'});
 }
 return {hits,protocol,review};
}
function designCardText(p){const d=detectDesign(p);const label=d.hits.length?d.hits.map(x=>x.label).join('・'):'未分類';return {label:'文献・研究デザイン：'+label+(d.protocol?'（プロトコルの可能性）':''),why:'研究デザイン判定根拠：'+(d.hits.length?d.hits.map(x=>x.why).join('；'):'出版種別・タイトルに明確な手掛かりなし')};}
function updateDesignDescription(){const d=getDesign($('design').value);const n=$('design-description');n.textContent=tab==='saved'?'保存タブでは研究デザインの検索条件は適用しません。':d.desc+(d.id!=='all'?(isGlobalOrder()?'（全体ランキングはタイトル語による近似検索）':'（出版種別・タイトルによる候補検索）'):'');}

let tab='latest', records=[], cursor='*', busy=false, total=0, lastQuery='', generation=0;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let saved=read('sir.saved.v1',{});if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={};
function write(){try{localStorage.setItem('sir.saved.v1',JSON.stringify(saved));return true}catch{return false}}
function classify(p){const t=String(p.title||'').toLowerCase(), raw=p.pubTypeList?.pubType??p.pubType??[], types=(Array.isArray(raw)?raw.join(' '):String(raw)).toLowerCase();if(/retract|expression of concern|erratum|correction|corrected and republished/.test(types)||/^(retraction|correction|erratum|expression of concern)\b/.test(t))return {rank:0,label:'撤回・訂正等の確認',why:'出版種別またはタイトルに警告語'};if(/practice guideline|\bguideline\b/.test(types)||/\b(consensus|guidelines?|position statement)\b/.test(t))return {rank:4,label:'S 指針候補',why:'ガイドライン・コンセンサス関連の出版種別またはタイトル'};if(/systematic review|meta.analysis/.test(types+' '+t))return {rank:3,label:'A SR・メタ解析候補',why:'システマティックレビュー・メタ解析関連の表記'};if(/randomi[sz]ed controlled trial|clinical trial|cohort/.test(types+' '+t)||/\brandomi[sz]ed\b/.test(t))return {rank:2,label:'B 臨床研究候補',why:'臨床試験・ランダム化・コホート関連の表記'};return {rank:1,label:'C その他・未分類',why:'優先分類に該当する表記なし（重要性を否定しない）'}}
function key(p){return `${p.source||'MED'}:${p.id||p.pmid||p.doi}`}
function date(p){return p.firstPublicationDate||String(p.pubYear||'')}
// Ver 1.0.5: local Japanese search dictionary; optional on-device title translation.
const jaTerms={
 'インプラント周囲炎':['peri-implantitis','periimplantitis'],'周囲炎':['peri-implantitis','periimplantitis'],'インプラント周囲粘膜炎':['peri-implant mucositis'],'周囲粘膜炎':['peri-implant mucositis'],
 '歯科インプラント':['dental implant','dental implants'],'口腔インプラント':['dental implant','dental implants'],'インプラント':['dental implant','dental implants'],
 '骨誘導再生法':['guided bone regeneration','GBR'],'骨造成':['bone augmentation','guided bone regeneration'],'骨増生':['bone augmentation'],'骨移植':['bone graft','bone grafting'],'自家骨':['autogenous bone','autograft'],'骨補填材':['bone substitute','bone graft material'],'骨吸収':['bone resorption','bone loss'],'辺縁骨吸収':['marginal bone loss'],'辺縁骨':['marginal bone'],
 '上顎洞底挙上術':['sinus floor elevation','sinus lift'],'サイナスリフト':['sinus lift','sinus floor elevation','sinus augmentation'],'ソケットリフト':['transcrestal sinus lift','transcrestal sinus floor elevation'],'上顎洞':['maxillary sinus'],
 '抜歯即時埋入':['immediate implant placement','immediate placement'],'即時埋入':['immediate implant placement','immediate placement'],'即時荷重':['immediate loading'],'早期荷重':['early loading'],'遅延埋入':['delayed implant placement'],'抜歯窩':['extraction socket'],'ソケットプリザベーション':['socket preservation','ridge preservation'],'歯槽堤保存':['ridge preservation'],'埋入':['implant placement'],'初期固定':['primary stability'],'オッセオインテグレーション':['osseointegration'],'骨結合':['osseointegration'],
 '糖尿病':['diabetes','diabetes mellitus'],'喫煙':['smoking','tobacco'],'骨粗鬆症':['osteoporosis'],'骨吸収抑制薬':['antiresorptive'],'ビスホスホネート':['bisphosphonate','bisphosphonates'],'デノスマブ':['denosumab'],'抗凝固薬':['anticoagulant','anticoagulants'],'顎骨壊死':['osteonecrosis of the jaw','MRONJ'],'高齢者':['older adults','elderly','aged'],'歯周病':['periodontitis','periodontal disease'],'歯周炎':['periodontitis'],
 '抗菌薬':['antibiotic','antibiotics'],'抗生物質':['antibiotic','antibiotics'],'抗生剤':['antibiotic','antibiotics'],'感染予防':['infection prevention','antibiotic prophylaxis'],'感染':['infection'],'予防':['prevention','prophylaxis'],'治療':['treatment','therapy'],'非外科的治療':['non-surgical treatment','nonsurgical treatment'],'外科的治療':['surgical treatment'],'再生療法':['regenerative therapy','regenerative treatment'],'メインテナンス':['maintenance','supportive therapy'],'メンテナンス':['maintenance','supportive therapy'],
 '生存率':['survival rate','implant survival'],'成功率':['success rate','implant success'],'長期予後':['long-term outcome','long-term survival'],'予後':['prognosis','outcome'],'合併症':['complication','complications'],'偶発症':['complication','complications'],'危険因子':['risk factor','risk factors'],'リスク因子':['risk factor','risk factors'],
 '補綴':['prosthesis','prosthetic','prostheses'],'アバットメント':['abutment'],'オーバーデンチャー':['overdenture'],'咬合':['occlusion'],'セメント固定':['cement-retained'],'スクリュー固定':['screw-retained'],'ジルコニア':['zirconia'],'チタン':['titanium'],'表面処理':['surface treatment','surface modification'],
 '角化粘膜':['keratinized mucosa','keratinised mucosa'],'角化歯肉':['keratinized gingiva','keratinised gingiva'],'軟組織':['soft tissue'],'硬組織':['hard tissue'],'結合組織移植':['connective tissue graft'],'遊離歯肉移植':['free gingival graft'],'審美':['esthetic','aesthetic'],'前歯部':['anterior','esthetic zone'],'下顎':['mandible','mandibular'],'上顎':['maxilla','maxillary'],'下歯槽神経':['inferior alveolar nerve'],'神経損傷':['nerve injury'],
 '画像診断':['diagnostic imaging'],'ガイド手術':['guided surgery','computer guided surgery'],'サージカルガイド':['surgical guide','guided surgery'],'デジタル':['digital'],'口腔内スキャナー':['intraoral scanner'],'治療計画':['treatment planning'],'局所麻酔':['local anesthesia','local anaesthesia'],'鎮静':['sedation'],
 'ガイドライン':['guideline','guidelines'],'診療指針':['guideline','guidelines'],'コンセンサス':['consensus'],'システマティックレビュー':['systematic review'],'メタ解析':['meta-analysis'],'ランダム化比較試験':['randomized controlled trial','randomised controlled trial'],'比較':['comparison','comparative'],'長期':['long-term'],'短期':['short-term'],'即時':['immediate']
};
const jaKeys=Object.keys(jaTerms).sort((a,b)=>b.length-a.length);
const hasJP=s=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s);
function keywordPlan(input){
 const s=input.normalize('NFKC').trim().replace(/["\\\n\r]/g,' ').trim();
 if(!s)return {groups:[],unknown:[]};
 if(!hasJP(s))return {groups:[[s]],unknown:[]};
 const groups=[],unknown=[];
 for(let i=0;i<s.length;){
  const rest=s.slice(i),word=jaKeys.find(k=>rest.startsWith(k));
  if(word){groups.push(jaTerms[word]);i+=word.length;continue}
  const separator=rest.match(/^(?:[\s、。,，・／/＋+;；:：()（）]+|について|に対する|における|および|及び|ならびに|と|の|に|を|で|が|は|へ|及び)/u);
  if(separator){i+=separator[0].length;continue}
  const ascii=rest.match(/^[A-Za-z0-9][A-Za-z0-9.%-]*/);
  if(ascii){groups.push([ascii[0]]);i+=ascii[0].length;continue}
  const ch=Array.from(rest)[0];unknown.push(ch);i+=ch.length;
 }
 return {groups:groups.filter((g,i,a)=>a.findIndex(h=>h.join('|')===g.join('|'))===i),unknown};
}
function keywordFilter(plan){return plan.groups.map(g=>g.length===1?`TITLE_ABS:"${g[0]}"`:'('+g.map(v=>`TITLE_ABS:"${v}"`).join(' OR ')+')');}
// Ver 1.0.6: no separate translation button; only show guidance if needed.
function clearKeywordNotice(){const n=$('keyword-preview');n.hidden=true;n.textContent='';n.classList.remove('error');}
function keywordNotice(original,error){const n=$('keyword-preview');n.hidden=false;n.classList.add('error');n.textContent='日本語検索語を自動英訳できませんでした（'+(error?.message||String(error))+'）。別の日本語・英語で検索するか、';n.append(link('外部翻訳を開く（英訳をコピー）',externalTranslate(original,'ja','en')),document.createTextNode(' をご利用ください。'));}
const queryTranslationCache=new Map();
async function resolveKeywordPlan(original,report){
 const plan=keywordPlan(original);
 if(!plan.unknown.length&&(!hasJP(original)||plan.groups.length))return plan;
 if(queryTranslationCache.has(original))return queryTranslationCache.get(original);
 let translator;
 try{
  report('未登録の日本語検索語を自動英訳中…');
  translator=await openTranslator('ja','en',report);
  const translated=String(await translator.translate(original)).trim();
  if(!translated||hasJP(translated))throw Error('英訳を取得できませんでした');
  const result=keywordPlan(translated);
  if(!result.groups.length||result.unknown.length)throw Error('英訳した検索語が不正です');
  queryTranslationCache.set(original,result);if(queryTranslationCache.size>100)queryTranslationCache.delete(queryTranslationCache.keys().next().value);
  return result;
 }finally{translator?.destroy?.();}
}
let titleTranslator=null,translationEnabled=false,translationQueue=Promise.resolve();
const titleCache=new Map(), pendingTitles=new Map();
function externalTranslate(text,from,to){return 'https://translate.google.com/?'+new URLSearchParams({sl:from,tl:to,text,op:'translate'});}
async function openTranslator(from,to,report){
 if(!globalThis.Translator?.availability||!globalThis.Translator?.create)throw Error('このブラウザは端末内翻訳に非対応です');
 const options={sourceLanguage:from,targetLanguage:to};
 const a=await Translator.availability(options);if(a==='unavailable')throw Error('この言語の翻訳は利用できません');
 if(a!=='available')report('初回の翻訳データを準備中…');
 return Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>report('翻訳データ準備中 '+Math.round(e.loaded*100)+'%'))}});
}
function translateTitle(original,node){
 if(!translationEnabled||!titleTranslator||!original||hasJP(original))return;
 node.hidden=false;
 if(titleCache.has(original)){node.textContent='機械翻訳：'+titleCache.get(original);return}
 node.textContent='日本語タイトル翻訳中…';
 if(!pendingTitles.has(original)){
  const task=translationQueue.then(async()=>{const t=String(await titleTranslator.translate(original)).trim();if(!t)throw Error('空の翻訳');titleCache.set(original,t);if(titleCache.size>1000)titleCache.delete(titleCache.keys().next().value);return t});
  pendingTitles.set(original,task);translationQueue=task.catch(()=>{});task.then(()=>pendingTitles.delete(original),()=>pendingTitles.delete(original));
 }
 pendingTitles.get(original).then(t=>{node.textContent='機械翻訳：'+t},()=>{node.textContent='翻訳失敗（原題・翻訳リンクをご利用ください）'});
}
async function enableTitleTranslation(){
 const b=$('translate-titles'),status=$('translation-status');b.disabled=true;
 try{if(!titleTranslator)titleTranslator=await openTranslator('en','ja',s=>status.textContent=s);translationEnabled=true;status.textContent='日本語タイトル表示中（機械翻訳・原題併記）';b.textContent='日本語タイトル表示中';render()}
 catch(e){status.textContent=(e?.message||String(e))+'。各論文の「日本語訳を開く」をご利用ください。';b.disabled=false;}
}
function buildQuery(plan=keywordPlan($('search').value)){const q=[base];const days=Number($('period').value);if(days){const d=new Date();d.setUTCDate(d.getUTCDate()-days);q.push(`FIRST_PDATE:[${d.toISOString().slice(0,10)} TO ${new Date().toISOString().slice(0,10)}]`)}const topic=topics[Number($('topic').value)]?.[1];if(topic)q.push(topic);q.push(...keywordFilter(plan));const design=designFilter($('design').value);if(design)q.push(design);const journal=journalFilter($('journal').value);if(journal)q.push(journal);if(tab==='important')q.push(important);if(tab==='guides')q.push(guide);return q.join(' AND ')}
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e}
function strip(s){const doc=new DOMParser().parseFromString(String(s||''),'text/html');doc.querySelectorAll('script,style').forEach(n=>n.remove());return doc.body.textContent||''}
function link(label,url){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
// Ver 1.0.7: optional citation enrichment, independent of literature retrieval.
const citationCache=new Map(), citationPending=new Set();
let citationQueue=Promise.resolve();
function citationID(p){const id=String(p.pmid||(p.source==='MED'?p.id:'')||'');return /^\d+$/.test(id)?id:null}
function citationValue(p){const entry=citationCache.get(citationID(p));return entry?.state==='ok'?entry.count:null}
function annualValue(p,year=new Date().getFullYear()){
  const n=citationValue(p), y=Number(String(p.pubYear||date(p)).slice(0,4));
  return n!==null&&Number.isInteger(y)&&y>=1000&&y<=year?n/Math.max(1,year-y):null;
}
function sortPapers(arr,order){
  return [...arr].sort((a,b)=>{
    const newest=date(b).localeCompare(date(a));
    if(order==='rank')return classify(b).rank-classify(a).rank||newest;
    if(order==='date')return newest;
    if(order===globalOrder)return (citationValue(b)??-1)-(citationValue(a)??-1)||newest;
    const value=order==='annual'?annualValue:citationValue, av=value(a),bv=value(b);
    if(av===null&&bv!==null)return 1;if(bv===null&&av!==null)return -1;
    return (av===null?0:bv-av)||newest;
  });
}
function currentPapers(){return tab==='saved'?Object.values(saved):records}
function citationText(p){
  const id=citationID(p),e=citationCache.get(id);
  if(!id)return '被引用数：不明（PMIDなし）';
  if(citationPending.has(id)&&e?.state!=='ok')return '被引用数：取得中…';
  if(!e)return '被引用数：未取得';
  if(e.state==='missing')return '被引用数：不明（OpenAlexに一致なし）';
  if(e.state==='error')return '被引用数：取得失敗';
  const annual=annualValue(p);return '被引用数：'+e.count.toLocaleString('ja-JP')+'件（OpenAlex） / 年間：'+(annual===null?'不明':'約'+annual.toFixed(1)+'件');
}
function updateCitationUI(){
  const arr=currentPapers(), order=$('sort-order').value;
  const byKey=new Map(arr.map(p=>[key(p),p]));
  const list=$('results'), nodes=new Map();
  for(const a of list.querySelectorAll('article[data-paper-key]')){
    const p=byKey.get(a.dataset.paperKey);if(!p)continue;
    a.querySelector('.citation-info').textContent=citationText(p);nodes.set(key(p),a);
  }
  // Move existing cards; keep expanded abstracts and already translated titles.
  if(order==='citations'||order==='annual'||order===globalOrder)for(const p of sortPapers(arr,order)){const a=nodes.get(key(p));if(a)list.append(a)}
  const known=arr.filter(p=>citationValue(p)!==null).length;
  const pending=arr.some(p=>citationPending.has(citationID(p)));
  const errors=arr.some(p=>citationCache.get(citationID(p))?.state==='error');
  $('citation-status').textContent=(isGlobalOrder()?'全検索対象の被引用数ランキング（OpenAlex・PMIDあり）':'取得済み文献内の並び替え')+' / 被引用数：OpenAlex '+known+'/'+arr.length+'件取得'+(pending?'（取得中…）':errors?'（一部取得失敗）':'')+(isGlobalOrder()&&lastRankingNotice?' / '+lastRankingNotice:'');
  $('retry-citations').hidden=!errors||pending;
}
function citationURL(ids){return 'https://api.openalex.org/works?'+new URLSearchParams({filter:'pmid:'+ids.join('|'),per_page:'100',select:'ids,cited_by_count'});}
function applyCitationResponse(ids,data){
  if(!Array.isArray(data?.results))throw Error('OpenAlex応答が不正');
  const matched=new Map();
  for(const row of data.results){
    const id=String(row.ids?.pmid||'').match(/(?:^|\/)(\d+)\/?$/)?.[1];
    if(!id||!ids.includes(id)||!Number.isSafeInteger(row.cited_by_count)||row.cited_by_count<0)continue;
    // Conflicting duplicate matches are unknown rather than an arbitrary count.
    if(matched.has(id)&&matched.get(id)!==row.cited_by_count)matched.set(id,null);
    else matched.set(id,row.cited_by_count);
  }
  for(const id of ids){if(citationCache.get(id)?.state==='ok')continue;const count=matched.get(id);citationCache.set(id,Number.isSafeInteger(count)?{state:'ok',count}:{state:'missing'});}
}
function enrichCitations(arr,retry=false){
  const ids=[...new Set(arr.map(citationID).filter(Boolean))].filter(id=>!citationPending.has(id)&&(!citationCache.has(id)||(retry&&citationCache.get(id).state==='error')));
  if(!ids.length){updateCitationUI();return citationQueue;}
  ids.forEach(id=>citationPending.add(id));updateCitationUI();
  citationQueue=citationQueue.then(async()=>{
    for(let i=0;i<ids.length;i+=25){
      const batch=ids.slice(i,i+25),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
      try{const r=await fetch(citationURL(batch),{signal:controller.signal,credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);applyCitationResponse(batch,await r.json());}
      catch(e){batch.forEach(id=>{if(citationCache.get(id)?.state!=='ok')citationCache.set(id,{state:'error'});});console.warn('OpenAlex citation lookup failed',e);}
      finally{clearTimeout(timer);batch.forEach(id=>citationPending.delete(id));updateCitationUI();}
    }
  });return citationQueue;
}
// Ver 1.0.11: on-demand abstract translation; original remains available.
const abstractCache=new Map();
function abstractParts(text,limit=1800){
 const parts=[];let rest=String(text||'').trim();
 while(rest.length>limit){
  let end=rest.lastIndexOf('\n',limit);
  if(end<limit/2){const sentence=rest.slice(0,limit).match(/.*[.!?]\s/s);end=sentence?sentence[0].length:0;}
  if(end<limit/2)end=rest.lastIndexOf(' ',limit);
  if(end<limit/2)end=limit;
  // Avoid separating a UTF-16 surrogate pair.
  if(/[\uD800-\uDBFF]/.test(rest[end-1])&&/[\uDC00-\uDFFF]/.test(rest[end]))end=end===1?2:end-1;
  parts.push(rest.slice(0,end).trim());rest=rest.slice(end).trim();
 }
 if(rest)parts.push(rest);return parts;
}
async function translateAbstractPart(translator,part){
 if(typeof translator.measureInputUsage==='function'&&Number.isFinite(translator.inputQuota)){
  const usage=await translator.measureInputUsage(part);
  if(usage>translator.inputQuota){
   if(part.length<2)throw Error('翻訳の入力上限を超えています');
   const pieces=abstractParts(part,Math.max(1,Math.floor(part.length/2)));
   if(pieces.length===1&&pieces[0]===part)throw Error('翻訳の入力上限を超えています');
   const out=[];for(const piece of pieces)out.push(await translateAbstractPart(translator,piece));return out.join('\n');
  }
 }
 const translated=String(await translator.translate(part)||'').trim();if(!translated)throw Error('空の翻訳結果');return translated;
}
function abstractDetails(p){
 const original=String(p.plainText?p.abstractText:strip(p.abstractText)).trim();if(!original)return null;
 const d=el('details');d.append(el('summary','抄録を表示（原文・日本語訳）'));
 const tools=el('div',undefined,'line abstract-actions');
 const b=el('button','日本語抄録を表示');b.type='button';tools.append(b);
 const status=el('p','','muted abstract-status');status.setAttribute('role','status');
 const translation=el('div',undefined,'abstract-translation');translation.hidden=true;translation.lang='ja';
 const translatedText=el('div',undefined,'abstract');translation.append(el('strong','日本語抄録（機械翻訳）'),el('p','数値・否定表現・専門用語は原文で確認してください。','muted'),translatedText);
 const outside=el('div',undefined,'abstract-external');outside.append(el('small','外部翻訳：リンクを押すと抄録が翻訳サイトに送信されます。'));
 const chunks=abstractParts(original,1400),links=el('div',undefined,'line');
 chunks.forEach((part,i)=>links.append(link(chunks.length===1?'外部で日本語訳を開く':`外部で日本語訳を開く ${i+1}/${chunks.length}`,externalTranslate(part,'en','ja'))));outside.append(links);
 function show(t){translatedText.textContent=t;translation.hidden=false;status.textContent='';b.textContent='日本語抄録を閉じる';}
 b.onclick=async()=>{
  if(!translation.hidden){translation.hidden=true;b.textContent='日本語抄録を表示';return;}
  if(abstractCache.has(original)){show(abstractCache.get(original));return;}
  if(!globalThis.Translator?.availability||!globalThis.Translator?.create){status.textContent='このブラウザは端末内翻訳に非対応です。下の外部翻訳リンクをご利用ください。';return;}
  b.disabled=true;let translator;
  try{
   status.textContent='翻訳を準備中…';translator=await openTranslator('en','ja',msg=>status.textContent=msg);
   const parts=abstractParts(original),output=[];
   for(let i=0;i<parts.length;i++){status.textContent=`日本語抄録を翻訳中 ${i+1}/${parts.length}…`;output.push(await translateAbstractPart(translator,parts[i]));}
   const result=output.join('\n\n');abstractCache.set(original,result);if(abstractCache.size>60)abstractCache.delete(abstractCache.keys().next().value);show(result);
  }catch(e){status.textContent='日本語抄録の翻訳に失敗しました（'+(e?.message||String(e))+'）。再試行するか、外部翻訳リンクをご利用ください。';}
  finally{try{translator?.destroy?.()}catch{}b.disabled=false;}
 };
 d.append(tools,status,translation,outside,el('strong','抄録原文'),el('div',original,'abstract'));
 return d;
}

function makeCard(p){const a=el('article'),c=classify(p),head=el('div',undefined,'line');a.dataset.paperKey=key(p);head.append(el('span',c.label,'tag '+(c.rank===0?'warn':c.rank>=3?'priority':'')),el('small',date(p)||'掲載日不明'));if(p.isOpenAccess==='Y')head.append(el('span','OA','tag'));const original=(p.plainText?p.title:strip(p.title))||'';const ja=el('p',undefined,'ja-title');ja.hidden=true;translateTitle(original,ja);a.append(head,ja,el('h3',original||'タイトル未登録'),el('div',[p.journalTitle||p.journalInfo?.journal?.title,p.authorString].filter(Boolean).join(' / '),'muted'),el('p','判定理由：'+c.why,'muted'),el('p',citationText(p),'muted citation-info'));const dt=designCardText(p);const dc=el('div',undefined,'design-info');dc.append(el('div',dt.label,'design-label'),el('div',dt.why,'muted'));a.insertBefore(dc,a.querySelector('.citation-info'));if(p.rankingFallback)a.append(el('p','書誌情報：OpenAlex（PubMed詳細・抄録未取得）','muted'));const buttons=el('div',undefined,'line');if(original&&!hasJP(original))buttons.append(link('日本語訳を開く',externalTranslate(original,'en','ja')));const pmid=p.pmid||(p.source==='MED'?p.id:null);if(pmid&&/^\d+$/.test(pmid))buttons.append(link('PubMed',`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`));if(p.doi&&/^10\.\d{4,9}\//.test(p.doi))buttons.append(link('DOI・原文','https://doi.org/'+encodeURI(p.doi)));if(p.pmcid&&/^PMC\d+$/.test(p.pmcid))buttons.append(link('PMC全文',`https://pmc.ncbi.nlm.nih.gov/articles/${p.pmcid}/`));const k=key(p),b=el('button',saved[k]?'保存済み ×':'＋ 保存');b.onclick=()=>{if(saved[k])delete saved[k];else saved[k]={...p,abstractText:undefined};if(!write())$('status').textContent='端末に保存できませんでした（この画面内のみ）';if(tab==='saved')render();else b.textContent=saved[k]?'保存済み ×':'＋ 保存'};buttons.append(b);a.append(buttons);if(p.abstractText){const d=abstractDetails(p);if(d)a.append(d)}return a}
function render(){const list=$('results');list.replaceChildren();let arr=sortPapers(currentPapers(),$('sort-order').value);if(!arr.length)list.append(el('p',busy?'文献を取得中…':tab==='saved'?'保存した論文はまだありません。':'表示できる文献がありません。','muted'));else arr.forEach(p=>list.append(makeCard(p)));$('more').hidden=tab==='saved'||busy||!cursor||records.length>=total;updateCitationUI();}

// Ver 1.0.2: PubMed E-utilities first; Europe PMC direct JSON fallback.
const ncbi='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
let provider='pubmed', lastPubmedQuery='', lastRequestTime=0;
let lastOpenAlexParams=null, rankingActive=false, lastRankingNotice='';
const globalOrder='global-citations';
function isGlobalOrder(){return tab!=='saved'&&$('sort-order').value===globalOrder;}
function syncRankingControls(){const savedTab=tab==='saved';$('sort-global-option').disabled=savedTab;$('min-citations').disabled=savedTab;$('min-citations').value=isGlobalOrder()?$('min-citations').value:'0';$('design').disabled=savedTab;$('journal').disabled=savedTab;updateDesignDescription();updateJournalDescription();}

function pubmedQuery(q){
  return q.replace(/\s+AND SRC:MED\b/g,'')
    .replace(/FIRST_PDATE:\[([\d-]+) TO ([\d-]+)\]/g,(_,a,b)=>`("${a.replace(/-/g,'/')}"[dp] : "${b.replace(/-/g,'/')}"[dp])`)
    .replace(/(TITLE_ABS|TITLE|PUB_TYPE|ISSN):("[^"]+"|[^\s()]+)/g,(_,field,value)=>`${value}[${{TITLE_ABS:'tiab',TITLE:'ti',PUB_TYPE:'pt',ISSN:'ta'}[field]}]`);
}
async function fetchData(url, kind){
  const c=new AbortController(), timer=setTimeout(()=>c.abort(),30000);
  try{
    const r=await fetch(url,{signal:c.signal,credentials:'omit'});
    if(!r.ok)throw Error('HTTP '+r.status);
    return await (kind==='json'?r.json():r.text());
  }catch(e){if(c.signal.aborted)throw Error('通信タイムアウト');throw e}
  finally{clearTimeout(timer)}
}
async function ncbiRequest(name,params,kind,g){
  const wait=Math.max(0,400-(Date.now()-lastRequestTime));
  if(wait)await new Promise(r=>setTimeout(r,wait));
  if(g!==generation)throw Error('検索が切り替わりました');
  lastRequestTime=Date.now();
  return fetchData(ncbi+name+'?'+new URLSearchParams({db:'pubmed',tool:'SeiImplantReview',...params}),kind);
}
function xmlText(node,selector){return node.querySelector(selector)?.textContent?.trim()||''}
function parsePubmed(xml){
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror, ERROR')||doc.documentElement.localName!=='PubmedArticleSet')throw Error('PubMed XML応答が不正');
  return Array.from(doc.querySelectorAll('PubmedArticle, PubmedBookArticle')).map(n=>{
    const id=xmlText(n,'MedlineCitation > PMID')||xmlText(n,'BookDocument > PMID');
    const title=xmlText(n,'ArticleTitle')||xmlText(n,'BookTitle');
    const d=n.querySelector('ArticleDate[DateType="Electronic"]')||n.querySelector('JournalIssue > PubDate');
    const year=d?xmlText(d,'Year')||xmlText(d,'MedlineDate').match(/\b\d{4}\b/)?.[0]||'':'';
    const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const rawMonth=d?xmlText(d,'Month'):'';const mn=/^\d+$/.test(rawMonth)?Number(rawMonth):months.indexOf(rawMonth.slice(0,3).toLowerCase())+1;
    const day=d?xmlText(d,'Day'):'';
    const date=year+(mn>=1&&mn<=12?'-'+String(mn).padStart(2,'0')+(day?'-'+day.padStart(2,'0'):''):'');
    const authors=Array.from(n.querySelectorAll('AuthorList > Author')).map(a=>xmlText(a,'CollectiveName')||[xmlText(a,'LastName'),xmlText(a,'Initials')].filter(Boolean).join(' ')).filter(Boolean);
    const types=Array.from(n.querySelectorAll('PublicationTypeList > PublicationType')).map(x=>x.textContent.trim());
    const abstract=Array.from(n.querySelectorAll('Article > Abstract > AbstractText, BookDocument > Abstract > AbstractText')).map(x=>(x.getAttribute('Label')?x.getAttribute('Label')+': ':'')+x.textContent.trim()).join('\n\n');
    return {id,pmid:id,source:'MED',title,journalTitle:xmlText(n,'Journal > Title'),authorString:authors.join(', '),pubTypeList:{pubType:types},firstPublicationDate:date,pubYear:year,doi:xmlText(n,'ArticleId[IdType="doi"]'),pmcid:xmlText(n,'ArticleId[IdType="pmc"]'),abstractText:abstract,plainText:true};
  }).filter(p=>/^\d+$/.test(p.id));
}
async function pubmedPage(offset,g){
  const res=await ncbiRequest('esearch.fcgi',{term:lastPubmedQuery,retmode:'json',retmax:'25',retstart:String(offset),sort:'pub date'},'json',g);
  const r=res.esearchresult;if(!r||!Array.isArray(r.idlist)||!/^\d+$/.test(String(r.count))||r.ERROR||r.errorlist?.phrasesnotfound?.length)throw Error('PubMed検索応答が不正');
  const count=Number(r.count);if(!r.idlist.length)return {resultList:{result:[]},hitCount:count,nextCursorMark:null};
  const xml=await ncbiRequest('efetch.fcgi',{id:r.idlist.join(','),retmode:'xml'},'text',g);
  const result=parsePubmed(xml);if(!result.length)throw Error('PubMed書誌情報を取得できませんでした');
  const next=offset+r.idlist.length;
  return {resultList:{result},hitCount:count,nextCursorMark:next<Math.min(count,9999)?String(next):null};
}
async function europePage(mark){
  const params=new URLSearchParams({query:lastQuery+' sort_date:y',format:'json',resultType:'core',pageSize:'25',cursorMark:mark});
  const data=await fetchData(endpoint+'?'+params,'json');
  if(!Array.isArray(data?.resultList?.result)||!Number.isFinite(data.hitCount))throw Error('Europe PMC応答形式が不正');return data;
}

function openAlexRankingParams(plan,days,topicIndex,selectedTab,min,now=new Date(),designId='all',journalId='all'){
  const removeFields=q=>q.replace(/TITLE_ABS:/g,'');
  const expressions=[removeFields(base.replace(/\s+AND SRC:MED\b/,''))];
  if(topics[topicIndex]?.[1])expressions.push(removeFields(topics[topicIndex][1]));
  expressions.push(...keywordFilter(plan).map(removeFields));
  const filters=['has_pmid:true'];
  const journalIds=journalISSNs(journalId);if(journalIds.length)filters.push('primary_location.source.issn:'+journalIds.join('|'));
  if(days>0){const from=new Date(now);from.setUTCDate(from.getUTCDate()-days);filters.push('from_publication_date:'+from.toISOString().slice(0,10),'to_publication_date:'+now.toISOString().slice(0,10));}
  if(Number.isSafeInteger(min)&&min>0)filters.push('cited_by_count:>'+String(min-1));
  const params=new URLSearchParams({'search.title_and_abstract':expressions.join(' AND '),filter:filters.join(','),sort:'cited_by_count:desc',per_page:'25',select:'id,ids,doi,title,publication_date,publication_year,authorships,primary_location,cited_by_count,is_retracted'});
  // OpenAlex does not expose PubMed publication types equivalently. Use title signals only for candidate tabs.
  if(selectedTab==='guides')params.set('search.title','(consensus OR guideline OR guidelines OR "position statement")');
  if(selectedTab==='important')params.set('search.title','(consensus OR guideline OR guidelines OR "position statement" OR "systematic review" OR "meta-analysis" OR randomized OR randomised)');
  const designExpr=designTitleExpression(designId);if(designExpr){const old=params.get('search.title');params.set('search.title',old?'('+old+' AND '+designExpr+')':designExpr);}
  return params;
}
function openAlexRowID(row){return String(row?.ids?.pmid||'').match(/(?:^|\/)(\d+)\/?$/)?.[1]||null;}
function fallbackRankingPaper(row){
 const id=openAlexRowID(row);
 return {id,pmid:id,source:'MED',title:String(row.title||''),journalTitle:row.primary_location?.source?.display_name||'',authorString:(row.authorships||[]).map(a=>a.author?.display_name).filter(Boolean).join(', '),pubTypeList:{pubType:[]},firstPublicationDate:row.publication_date||'',pubYear:String(row.publication_year||''),doi:String(row.doi||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,''),pmcid:'',abstractText:'',plainText:true,rankingFallback:true};
}
async function openAlexPage(page,g){
 if(!lastOpenAlexParams)throw Error('ランキングの検索条件がありません');
 const params=new URLSearchParams(lastOpenAlexParams);params.set('page',String(page));
 const data=await fetchData('https://api.openalex.org/works?'+params,'json');
 if(g!==generation)throw Error('検索が切り替わりました');
 if(data?.meta?.timed_out)throw Error('OpenAlex検索がタイムアウトしました。条件を絞って再試行してください');
 if(!Array.isArray(data?.results)||!Number.isSafeInteger(data?.meta?.count)||data.meta.count<0)throw Error('OpenAlexランキング応答が不正');
 const rows=data.results.filter(row=>openAlexRowID(row)&&Number.isSafeInteger(row.cited_by_count)&&row.cited_by_count>=0);
 const unique=new Map();for(const row of rows){const id=openAlexRowID(row);if(!unique.has(id))unique.set(id,row);}
 let details=new Map(), fallback=false;
 if(unique.size){
  try{const xml=await ncbiRequest('efetch.fcgi',{id:[...unique.keys()].join(','),retmode:'xml'},'text',g);details=new Map(parsePubmed(xml).map(p=>[p.pmid,p]));}
  catch(e){if(g!==generation)throw e;fallback=true;console.warn('PubMed ranking details failed',e);}
 }
 if(g!==generation)throw Error('検索が切り替わりました');
 const result=[];let incomplete=0;
 for(const [id,row] of unique){
  const paper=details.get(id)||fallbackRankingPaper(row);if(paper.rankingFallback)incomplete++;
  if(row.is_retracted===true)paper.pubTypeList={pubType:[...(paper.pubTypeList?.pubType||[]),'Retracted Publication']};
  citationCache.set(id,{state:'ok',count:row.cited_by_count});result.push(paper);
 }
 const notes=[];if(fallback||incomplete)notes.push('一部書誌はOpenAlexのみ（抄録なし）');if(rows.length!==data.results.length||unique.size!==rows.length)notes.push('識別不能・重複を除外');if(tab==='guides'||tab==='important')notes.push('候補タブはタイトル条件で抽出');
 if(page*25>=10000&&data.meta.count>10000)notes.push('無料の基本ページングは最大1万件');lastRankingNotice=notes.join(' / ');
 return {resultList:{result},hitCount:data.meta.count,nextCursorMark:data.results.length&&page*25<Math.min(data.meta.count,10000)?String(page+1):null};
}

async function requestPage(reset,g){
  if(rankingActive){$('status').textContent='OpenAlexから全体ランキング取得中…';const data=await openAlexPage(reset?1:Number(cursor),g);if(g===generation)provider='openalex';return {data,method:'openalex'};}
  const methods=reset?['pubmed','europe']: [provider];const errors=[];
  for(const method of methods){
    if(g!==generation)throw Error('検索が切り替わりました');
    $('status').textContent=(method==='pubmed'?'PubMed':'Europe PMC（代替）')+'から取得中…';
    try{
      const data=await (method==='pubmed'?pubmedPage(reset?0:Number(cursor),g):europePage(reset?'*':cursor));
      if(g===generation)provider=method;return {data,method};
    }catch(e){errors.push(method+': '+(e?.message||String(e)))}
  }
  throw Error(errors.join(' / '));
}

async function load(reset=true){if(tab==='saved')return;const g=reset?++generation:generation;if(busy&&!reset)return;if(reset){records=[];cursor='*';total=0;clearKeywordNotice();rankingActive=isGlobalOrder();lastRankingNotice='';lastOpenAlexParams=null;}if(!cursor)return;busy=true;$('status').classList.remove('error');$('refresh').disabled=true;$('status').textContent='文献を取得中…';render();try{
 if(reset){
  const original=$('search').value.trim();let plan;
  try{plan=await resolveKeywordPlan(original,msg=>{if(g===generation&&$('search').value.trim()===original)$('status').textContent=msg;});}
  catch(e){if(g!==generation)return;cursor=null;if($('search').value.trim()===original){keywordNotice(original,e);$('status').textContent='検索語を確認してください。';$('status').classList.add('error');}else{$('status').textContent='検索語が変更されました。検索・更新を押してください。';}return;}
  if(g!==generation)return;
  if($('search').value.trim()!==original){cursor=null;$('status').textContent='検索語が変更されました。検索・更新を押してください。';return;}
  lastQuery=buildQuery(plan);lastPubmedQuery=pubmedQuery(lastQuery);
  if(rankingActive)lastOpenAlexParams=openAlexRankingParams(plan,Number($('period').value),Number($('topic').value),tab,Number($('min-citations').value),new Date(),$('design').value,$('journal').value);
 }
 const {data,method}=await requestPage(reset,g);if(g!==generation)return;if(!Array.isArray(data.resultList?.result)||!Number.isFinite(data.hitCount))throw new Error('不正な応答');const seen=new Set(records.map(key));for(const p of data.resultList.result){if(!seen.has(key(p))){records.push(p);seen.add(key(p))}}total=data.hitCount;cursor=data.nextCursorMark&&data.nextCursorMark!==cursor?data.nextCursorMark:null;$('status').textContent=`${records.length}件取得 / 検索該当 ${total}件　更新 ${new Date().toLocaleString('ja-JP')}（${method==='pubmed'?'PubMed':method==='openalex'?'OpenAlex・全体ランキング':'Europe PMC'}）`;}catch(e){if(g!==generation)return;$('status').textContent='取得失敗：'+(e?.message||String(e))+'。検索・更新で再試行できます。';if(rankingActive){$('status').append(document.createTextNode(' 全体ランキングを維持したまま再試行できます。無料利用上限・通信制限の場合は通常の並び替えへ切り替えてください。'));if(lastOpenAlexParams)$('status').append(document.createTextNode(' '),link('OpenAlex直接確認','https://api.openalex.org/works?'+lastOpenAlexParams));}else{const manual=new URLSearchParams({query:lastQuery,format:'json',resultType:'lite',pageSize:'5'});$('status').append(document.createTextNode(' '),link('Europe PMC直接確認',endpoint+'?'+manual.toString()),document.createTextNode(' / '),link('PubMedで同じ検索','https://pubmed.ncbi.nlm.nih.gov/?'+new URLSearchParams({term:lastPubmedQuery})));}console.warn('Literature search failed',e);$('status').classList.add('error');}finally{if(g===generation){busy=false;$('refresh').disabled=false;render();enrichCitations(currentPapers())}}}
for(let i=0;i<topics.length;i++){const o=el('option',topics[i][0]);o.value=i;$('topic').append(o)}
for(const d of designs){const o=el('option',d.label);o.value=d.id;$('design').append(o)}
for(const j of journalChoices){const o=el('option',j.name);o.value=j.id;$('journal').append(o)}
const tabDescriptions={important:'ガイドライン・システマティックレビュー・メタ解析・RCTなど、優先して読む文献の候補です。',guides:'診療ガイドライン・学会のコンセンサス・見解など、治療方針の参考となる文献の候補です。'};
function updateTabDescription(){const d=$('tab-description');d.textContent=tabDescriptions[tab]||'';d.hidden=!d.textContent;}
function switchTab(t){const keepGlobal=isGlobalOrder()&&t!=='saved';tab=t;$('sort-order').value=keepGlobal?globalOrder:(t==='important'||t==='guides')?'rank':'date';syncRankingControls();clearKeywordNotice();updateTabDescription();document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});$('status').classList.remove('error');if(tab==='saved'){generation++;busy=false;$('refresh').disabled=false;$('status').textContent='端末内の保存文献（書誌情報のみ）';render();enrichCitations(currentPapers())}else load()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));$('refresh').onclick=()=>{if(tab==='saved')switchTab('latest');else{$('status').classList.remove('error');load()}};$('more').onclick=()=>load(false);$('translate-titles').onclick=enableTitleTranslation;$('search').oninput=clearKeywordNotice;$('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)$('refresh').click()};$('period').onchange=$('topic').onchange=()=>{if(tab!=='saved')load()};$('design').onchange=()=>{updateDesignDescription();if(tab!=='saved')load()};$('journal').onchange=()=>{updateJournalDescription();if(tab!=='saved')load()};$('sort-order').onchange=()=>{const wasRanking=rankingActive;syncRankingControls();if(tab!=='saved'&&(isGlobalOrder()||wasRanking)){load();return;}const list=$('results'),nodes=new Map(Array.from(list.querySelectorAll('article[data-paper-key]'),a=>[a.dataset.paperKey,a]));for(const p of sortPapers(currentPapers(),$('sort-order').value)){const a=nodes.get(key(p));if(a)list.append(a)}updateCitationUI()};$('min-citations').onchange=()=>{if(tab==='saved')return;$('sort-order').value=globalOrder;syncRankingControls();load();};$('retry-citations').onclick=()=>enrichCitations(currentPapers(),true);switchTab('latest');


// Ver 1.1: curated official resource library; isolated from literature search state.
(function initGuidelineLibrary(){
  'use strict';
  const catalog=[
  {
    "id": "jsoi2024",
    "title": "口腔インプラント治療指針2024",
    "org": "日本口腔インプラント学会（JSOI）",
    "region": "jp",
    "kind": "治療指針",
    "year": "2024年6月15日",
    "lang": "日本語",
    "topics": [
      "治療全般"
    ],
    "desc": "国内のインプラント治療の基本を確認するための資料。最初に読む候補。",
    "access": "学会ページにダウンロード案内あり。書籍版は有料。",
    "revision": "2026年3月に一部修正（P.54）。修正情報も確認してください。",
    "links": [
      [
        "学会公式・ダウンロード",
        "https://www.shika-implant.org/publication/guide/"
      ],
      [
        "2026年3月19日 修正のお知らせ",
        "https://www.shika-implant.org/info/4562/"
      ]
    ]
  },
  {
    "id": "efp2023",
    "title": "インプラント周囲疾患の予防と治療：EFP S3診療ガイドライン",
    "original": "Prevention and treatment of peri-implant diseases—The EFP S3 level clinical practice guideline",
    "org": "European Federation of Periodontology（EFP）",
    "region": "intl",
    "kind": "診療ガイドライン",
    "year": "2023年6月",
    "lang": "英語",
    "topics": [
      "周囲疾患・メインテナンス"
    ],
    "desc": "周囲疾患の予防、周囲粘膜炎・周囲炎への対応を調べる資料。公式サイトには図解もある。",
    "access": "公式解説・原著へのリンクあり。",
    "revision": "2023年版として登録。改訂状況は公式サイトで確認。",
    "links": [
      [
        "EFP公式・図解",
        "https://www.efp.org/education/continuing-education/clinical-guidelines/guideline-on-treatment-of-peri-implant-diseases/"
      ],
      [
        "原著 DOI",
        "https://doi.org/10.1111/jcpe.13823"
      ],
      [
        "PubMed",
        "https://pubmed.ncbi.nlm.nih.gov/37271498/"
      ]
    ]
  },
  {
    "id": "iti2023",
    "title": "第7回 ITI コンセンサス会議報告",
    "original": "Proceedings of the Seventh ITI Consensus Conference (2023)",
    "org": "International Team for Implantology（ITI）",
    "region": "intl",
    "kind": "コンセンサス",
    "year": "2023年",
    "lang": "英語",
    "topics": [
      "埋入・荷重",
      "骨・軟組織",
      "補綴",
      "全身疾患・薬剤"
    ],
    "desc": "埋入・荷重時期、骨と軟組織、補綴技術、骨吸収抑制薬などを学ぶ入口。",
    "access": "ITI公式ページから全文PDFの無料ダウンロード案内あり。",
    "revision": "第7回の報告。後続のテーマ別報告は公式一覧で確認。",
    "links": [
      [
        "第7回会議報告・全文案内",
        "https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences/proceedings-of-the-seventh-iti-consensus-conference-2023"
      ]
    ]
  },
  {
    "id": "jsomaint",
    "title": "インプラントのメインテナンスに関する学会見解",
    "org": "日本口腔インプラント学会・日本歯周病学会",
    "region": "jp",
    "kind": "学会見解",
    "year": "2018年の資料",
    "lang": "日本語",
    "topics": [
      "周囲疾患・メインテナンス"
    ],
    "desc": "治療後のメインテナンスを考える際の国内学会の共同見解。",
    "access": "学会公式ページにダウンロード案内あり。",
    "revision": "後続・改訂資料の有無は学会で確認。",
    "links": [
      [
        "JSOI公式",
        "https://www.shika-implant.org/publication/opinion/"
      ],
      [
        "日本歯周病学会 ポジションペーパー",
        "https://www.perio.jp/publication/position.shtml"
      ]
    ]
  },
  {
    "id": "jsp2018",
    "title": "歯周病患者における口腔インプラント治療指針およびエビデンス2018",
    "org": "日本歯周病学会（JSP）",
    "region": "jp",
    "kind": "治療指針",
    "year": "2018年版",
    "lang": "日本語",
    "topics": [
      "周囲疾患・メインテナンス",
      "治療全般"
    ],
    "desc": "歯周病患者のインプラント治療を検討する際の国内資料。",
    "access": "Mindsの公開ページで閲覧条件を確認。",
    "revision": "2018年版。新しい資料との併読を推奨。",
    "links": [
      [
        "Mindsガイドラインライブラリ",
        "https://minds.jcqhc.or.jp/summary/c00497/"
      ]
    ]
  },
  {
    "id": "gccg",
    "title": "第1回 GCCG：上顎無歯顎のリハビリテーション",
    "original": "Global Consensus for Clinical Guidelines – Edentulous Maxilla",
    "org": "Global Consensus for Clinical Guidelines（GCCG）",
    "region": "intl",
    "kind": "コンセンサス",
    "year": "2025年会議・2026年関連刊行",
    "lang": "英語",
    "topics": [
      "補綴",
      "埋入・荷重",
      "治療全般"
    ],
    "desc": "上顎無歯顎の治療計画を扱う国際共同プロジェクト。研究レビュー、推奨事項、臨床ワークフローへの入口。",
    "access": "公式サイトにオープンアクセスの論文集・臨床ガイダンスへの案内あり。",
    "revision": "公式ツールはベータ版と表示されている。",
    "links": [
      [
        "GCCG公式・論文集と推奨事項",
        "https://gccg.online/"
      ],
      [
        "EAO公式・関連刊行物",
        "https://eao.org/scientific-resources/consensus-conference/"
      ]
    ]
  },
  {
    "id": "iti-db",
    "title": "ITI コンセンサス資料一覧",
    "original": "Proceedings of ITI Consensus Conferences / Consensus Database",
    "org": "International Team for Implantology（ITI）",
    "region": "intl",
    "kind": "資料集・索引",
    "year": "2003年以降の報告（複数年）",
    "lang": "英語",
    "topics": [
      "治療全般"
    ],
    "desc": "歴代の会議報告と個別のコンセンサス・臨床推奨事項を探す入口。",
    "access": "報告集は無料ダウンロード案内あり。個別サービスの条件は公式で確認。",
    "revision": "更新型の索引。各資料の年・改訂状況を確認。",
    "links": [
      [
        "ITI公式報告一覧",
        "https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences"
      ],
      [
        "Consensus Database",
        "https://academy.iti.org/academy/consensus-database"
      ]
    ]
  },
  {
    "id": "eao-db",
    "title": "EAO コンセンサス会議報告一覧",
    "original": "EAO Consensus Conferences proceedings",
    "org": "European Association for Osseointegration（EAO）",
    "region": "intl",
    "kind": "資料集・索引",
    "year": "2006年以降（複数年）",
    "lang": "英語",
    "topics": [
      "治療全般"
    ],
    "desc": "EAOの歴代コンセンサス報告とGCCG関連資料を探す入口。",
    "access": "公式一覧公開。リンク先の本文閲覧条件は各出版社で確認。",
    "revision": "更新型の索引。各報告の発行年を確認。",
    "links": [
      [
        "EAO公式コンセンサス一覧",
        "https://eao.org/scientific-resources/consensus-conference/"
      ]
    ]
  },
  {
    "id": "jads-db",
    "title": "歯科診療ガイドラインライブラリ",
    "org": "日本歯科医学会",
    "region": "jp",
    "kind": "資料集・索引",
    "year": "更新型（複数年）",
    "lang": "日本語",
    "topics": [
      "治療全般",
      "全身疾患・薬剤",
      "補綴"
    ],
    "desc": "インプラントに関連する歯周病、補綴、全身疾患などの国内診療支援資料を探す入口。",
    "access": "一覧は公開。各資料の利用条件を確認。",
    "revision": "個別資料の発行年と旧版表示を確認。",
    "links": [
      [
        "日本歯科医学会 公式ライブラリ",
        "https://www.jads.jp/guideline/"
      ]
    ]
  },
  {
    "id": "jsoi-check",
    "title": "インプラント治療のためのチェックリスト",
    "org": "日本口腔インプラント学会（JSOI）",
    "region": "jp",
    "kind": "実務補助資料",
    "year": "発行年は公式一覧で明示なし",
    "lang": "日本語",
    "topics": [
      "治療全般",
      "全身疾患・薬剤"
    ],
    "desc": "診療の確認項目を学ぶためのチェックリスト。ガイドラインとは区別して収載。",
    "access": "学会公式ページにチェックリストと利用上の注意あり。",
    "revision": "公式ページに改訂案内あり。利用時に確認。",
    "links": [
      [
        "JSOI公式チェックリスト",
        "https://www.shika-implant.org/publication/check/"
      ]
    ]
  }
];
  const get=id=>document.getElementById(id);
  const make=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
  const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('ja-JP');
  function filterCatalog(){
    const tokens=norm(get('library-search').value).trim().split(/\s+/).filter(Boolean);
    const region=get('library-region').value,kind=get('library-kind').value,topic=get('library-topic').value;
    return catalog.filter(r=>(region==='all'||region===r.region)&&(kind==='all'||kind===r.kind)&&(topic==='all'||r.topics.includes(topic))&&tokens.every(t=>norm([r.title,r.original,r.org,r.kind,r.year,r.lang,r.region==='jp'?'国内 日本':'海外 国際',r.desc,...r.topics].join(' ')).includes(t)));
  }
  function renderLibrary(){
    const rows=filterCatalog(), root=get('library-results');root.replaceChildren();
    get('library-status').textContent=`${rows.length}件表示 / 登録 ${catalog.length}件（公式資料・手動登録）`;
    if(!rows.length){root.append(make('p','該当する資料はありません。検索語や絞り込み条件を変更してください。','muted'));return;}
    for(const r of rows){
      const a=make('article',undefined,'library-card');a.dataset.libraryId=r.id;
      const top=make('div',undefined,'line');top.append(make('span',r.kind,'tag'),make('small',r.year),make('small',r.lang));a.append(top,make('h3',r.title));
      if(r.original)a.append(make('div',r.original,'lib-meta'));
      a.append(make('div',r.org,'lib-meta'),make('p',r.desc),make('div','テーマ：'+r.topics.join(' / '),'lib-meta'),make('p','閲覧：'+r.access,'lib-meta'),make('p','版・改訂：'+r.revision,'lib-revision'));
      const links=make('div',undefined,'lib-links');for(const [label,url] of r.links){const l=make('a',label);l.href=url;l.target='_blank';l.rel='noopener noreferrer';links.append(l);}a.append(links);root.append(a);
    }
  }
  function changeMode(library){
    get('paper-view').hidden=library;get('library-view').hidden=!library;get('essential-view').hidden=true;get('mode-essential').classList.remove('active');get('mode-essential').setAttribute('aria-pressed','false');
    for(const [id,on] of [['mode-papers',!library],['mode-library',library]]){const b=get(id);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}
    if(library)renderLibrary();
  }
  get('mode-papers').onclick=()=>changeMode(false);get('mode-library').onclick=()=>changeMode(true);
  get('library-search').oninput=renderLibrary;
  for(const id of ['library-region','library-kind','library-topic'])get(id).onchange=renderLibrary;
  get('library-clear').onclick=()=>{get('library-search').value='';for(const id of ['library-region','library-kind','library-topic'])get(id).value='all';renderLibrary();};
})();


// Ver 1.2.4: independent curated reading library
(function(){
  const catalog=[
  {
    "pmid": "30904559",
    "year": 2019,
    "category": "基礎・長期予後",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラントの10年生存率",
    "original": "Long-term (10-year) dental implant survival: A systematic review and sensitivity meta-analysis.",
    "reason": "長期予後を患者に説明するための基礎。",
    "learn": "10年生存率の定義と感度分析。",
    "caution": "生存と成功は別の指標。新しいレビューも併読する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.jdent.2019.03.008",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "42867085",
    "year": 2026,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "10年以上の生存・成功・生物学的健康",
    "original": "Ten years and beyond: Long-term dental implant survival, success, and biological health-A systematic review and meta-analysis.",
    "reason": "長期予後の新しい研究を確認する。",
    "learn": "生存率と成功の定義、骨吸収・周囲疾患の評価。",
    "caution": "研究間の定義の違いを確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/prd.70098",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "39393606",
    "year": 2024,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "喫煙と早期インプラント失敗",
    "original": "Smoking in relation to early dental implant failure: A systematic review and meta-analysis.",
    "reason": "術前リスク評価の基本となる喫煙を学ぶ。",
    "learn": "喫煙者と非喫煙者の早期失敗リスクの比較。",
    "caution": "観察研究のため交絡に注意し、絶対禁忌とは解釈しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "42177496",
    "year": 2026,
    "category": "適応・禁忌",
    "priority": 2,
    "design": "SR",
    "title": "糖尿病患者のインプラント治療成績",
    "original": "Dental implant outcomes in patients with diabetes mellitus: a systematic review.",
    "reason": "全身疾患と血糖管理の重要性を理解する。",
    "learn": "生存率・周囲組織の健康・血糖管理に関する評価。",
    "caution": "動物研究も含む。HbA1cのみで一律の適応基準を決めない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1186/s12903-026-07782-0",
    "scope": "PubMed書誌・公開抄録の該当記述（全文未査読）"
  },
  {
    "pmid": "40489307",
    "year": 2025,
    "category": "適応・禁忌",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "周囲疾患の頻度と全身・行動・患者関連リスク",
    "original": "Prevalence, incidence, systemic, behavioral, and patient-related risk factors and indicators for peri-implant diseases: An AO/AAP systematic review and meta-analysis.",
    "reason": "術前から長期管理までのリスク評価を広げる。",
    "learn": "有病率・発生率・患者関連因子を区別する。",
    "caution": "関連性は因果関係と同じではない。",
    "relation": "AO/AAP関連レビュー（題名で確認）。個別推奨との対応は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "41500761",
    "year": 2026,
    "category": "診断・治療計画",
    "priority": 1,
    "design": "臨床推奨",
    "title": "ADA・AAOMRの歯科画像診断・CBCT推奨",
    "original": "American Dental Association and American Academy of Oral and Maxillofacial Radiology patient selection for dental radiography and cone-beam computed tomography: Clinical recommendations.",
    "reason": "最新の米国画像診断推奨を参照する入口。",
    "learn": "撮影適応、術前計画と術後評価の区別。",
    "caution": "米国の推奨であり、国内の指針と個々の被曝リスクも確認する。",
    "relation": "ADA・AAOMR共同推奨そのもの",
    "doi": "10.1016/j.adaj.2025.10.013",
    "scope": "PubMed書誌・公開原文の関連記述（全文精読は未実施）",
    "relatedUrl": "https://www.ada.org/resources/ada-library/oral-health-topics/x-rays-radiographs"
  },
  {
    "pmid": "30328191",
    "year": 2018,
    "category": "診断・治療計画",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "静的ガイド手術の精度",
    "original": "The accuracy of static computer-aided implant surgery: A systematic review and meta-analysis.",
    "reason": "ガイド手術でも誤差が生じることを理解する。",
    "learn": "計画位置と実際の埋入位置とのずれを評価する方法。",
    "caution": "精度は長期成功率と同義ではない。機器・方法の世代差にも注意。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "41574557",
    "year": 2026,
    "category": "インプラント埋入",
    "priority": 1,
    "design": "SR",
    "title": "部分欠損患者の埋入・荷重プロトコルの最新エビデンス",
    "original": "Current State of Evidence for Implant Placement and Loading in Partially Edentulous Patients: A Systematic Review.",
    "reason": "埋入と荷重の時期を区別して学ぶ。",
    "learn": "複数の埋入・荷重プロトコルと評価指標。",
    "caution": "異なる症例背景の成績を単純に直接比較しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "37750529",
    "year": 2023,
    "category": "即時埋入・荷重",
    "priority": 1,
    "design": "コンセンサス",
    "title": "第7回ITI：埋入と荷重のプロトコル",
    "original": "Group 5 ITI Consensus Report: Implant placement and loading protocols.",
    "reason": "即時埋入・即時荷重を学ぶ基本的な国際合意文書。",
    "learn": "特に上顎前歯部の症例選択と適用条件。",
    "caution": "好条件の症例についての記述を全症例に一般化しない。",
    "relation": "第7回ITIコンセンサス報告そのもの",
    "doi": "10.1111/clr.14137",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）",
    "relatedUrl": "https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences/proceedings-of-the-seventh-iti-consensus-conference-2023"
  },
  {
    "pmid": "30667522",
    "year": 2019,
    "category": "骨造成・GBR",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "垂直的歯槽堤増大術の有効性",
    "original": "Effectiveness of vertical ridge augmentation interventions: A systematic review and meta-analysis.",
    "reason": "骨造成の成果と合併症を同時に学ぶ。",
    "learn": "骨増大量と合併症の評価。",
    "caution": "術式、欠損形態、術者の経験などの違いに注意。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "37495541",
    "year": 2023,
    "category": "骨造成・GBR",
    "priority": 3,
    "design": "SR・ネットワークメタ解析",
    "title": "垂直的骨欠損に対する術式比較",
    "original": "Comparative evidence of different surgical techniques for the management of vertical alveolar ridge defects in terms of complications and efficacy: A systematic review and network meta-analysis.",
    "reason": "複数の骨造成術式を比較する考え方を学ぶ。",
    "learn": "有効性と合併症の比較・間接比較の方法。",
    "caution": "順位だけで最適術式を決めない。直接比較の有無と不確実性を確認。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "38296249",
    "year": 2024,
    "category": "サイナスリフト",
    "priority": 2,
    "design": "RCT・10年追跡",
    "title": "ショートインプラントと上顎洞底挙上併用の10年比較",
    "original": "Randomized controlled multi-centre study comparing shorter dental implants (6 mm) to longer dental implants (11-15 mm) in combination with sinus floor elevation procedures: 10-year data.",
    "reason": "骨造成を伴う治療と代替治療を長期成績で考える。",
    "learn": "上顎臼歯部・残存骨高5–7 mmの患者を対象とした比較。",
    "caution": "対象条件を外れる症例への適用は別途検討する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "35763021",
    "year": 2022,
    "category": "軟組織管理",
    "priority": 1,
    "design": "コンセンサス",
    "title": "インプラント周囲角化粘膜の意義",
    "original": "Importance of keratinized mucosa around dental implants: Consensus report of group 1 of the DGI/SEPA/Osteology Workshop.",
    "reason": "周囲軟組織の評価を学ぶ。",
    "learn": "角化粘膜と清掃性・周囲組織の健康の関係。",
    "caution": "一律の幅や移植適応に読み替えず、原文の適用条件を確認する。",
    "relation": "DGI/SEPA/Osteologyワークショップ報告そのもの",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "23062124",
    "year": 2012,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラント支持単冠の生存率と合併症",
    "original": "Systematic review of the survival rate and the incidence of biological, technical, and aesthetic complications of single crowns on implants reported in longitudinal studies with a mean follow-up of 5 years.",
    "reason": "補綴物の長期管理を理解する代表的な文献。",
    "learn": "生物学的・技術的・審美的合併症の区別。",
    "caution": "古い材料・補綴方式を含む。現行材料への一般化に注意。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "42677885",
    "year": 2026,
    "category": "周術期管理",
    "priority": 1,
    "design": "Cochrane SR・メタ解析",
    "title": "骨造成を伴わない埋入時の抗菌薬予防投与",
    "original": "Interventions for replacing missing teeth: antibiotic prophylaxis for dental implant placement without bone augmentation procedures.",
    "reason": "抗菌薬の利益と害を新しいレビューから検討する。",
    "learn": "対象となる術式、早期失敗、感染、副作用、絶対効果。",
    "caution": "骨造成併用例とは区別し、薬剤選択・投与法の確実性や国内指針を確認。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "39054434",
    "year": 2024,
    "category": "周術期管理",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "ルーチンの抗菌薬予防投与と早期失敗",
    "original": "Is routine antibiotic prophylaxis warranted in dental implant surgery to prevent early implant failure? - a systematic review.",
    "reason": "2026年Cochraneレビューと比較して見解の違いを学ぶ。",
    "learn": "健康な患者を対象としたRCTの評価。",
    "caution": "2026年レビューも併読し、対象・検索期間・採用研究の差を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "36807599",
    "year": 2023,
    "category": "メインテナンス",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラント周囲疾患の一次予防",
    "original": "Primordial and primary prevention of peri-implant diseases: A systematic review and meta-analysis.",
    "reason": "EFP S3ガイドラインの根拠文献として位置づけを確認済み。",
    "learn": "定期的な支持療法、血糖管理などのリスク管理。",
    "caution": "術前の一次的予防介入を直接評価した研究がなく、観察研究も多い。",
    "relation": "EFP S3 2023：R5.5・R5.6などの根拠文献として原文確認済み",
    "doi": "10.1111/jcpe.13790",
    "scope": "PubMed書誌・公開抄録の該当記述（全文未査読）",
    "relatedUrl": "https://doi.org/10.1111/jcpe.13823"
  },
  {
    "pmid": "29926955",
    "year": 2018,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "コンセンサス",
    "title": "インプラント周囲疾患の国際分類",
    "original": "Peri-implant diseases and conditions: Consensus report of workgroup 4 of the 2017 World Workshop on the Classification of Periodontal and Peri-Implant Diseases and Conditions.",
    "reason": "周囲疾患の定義を理解するための基本文献。",
    "learn": "健康・周囲粘膜炎・周囲炎の区別とベースライン計測。",
    "caution": "診断分類であり、個々の治療術式を推奨する文献ではない。",
    "relation": "AAP/EFP 2017 World Workshop報告そのもの",
    "doi": "10.1002/JPER.17-0739",
    "scope": "PubMed書誌・公開抄録の該当記述（全文未査読）"
  },
  {
    "pmid": "40501397",
    "year": 2025,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "コンセンサス",
    "title": "AO/AAP インプラント周囲疾患の予防と管理",
    "original": "AO/AAP consensus on prevention and management of peri-implant diseases and conditions: Summary report.",
    "reason": "2024年会議の2025年報告から近年の国際的な見解を確認する。",
    "learn": "リスク因子、補綴関連因子、予防と管理の枠組み。",
    "caution": "EFP S3ガイドラインとは別団体・別手法の文書。",
    "relation": "AO/AAPコンセンサス報告そのもの",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "39948703",
    "year": 2025,
    "category": "インプラント周囲炎",
    "priority": 3,
    "design": "SR・コンポーネントネットワークメタ解析",
    "title": "周囲炎治療後のプロービング深さ減少",
    "original": "Probing Depth Reduction Following Peri-Implantitis Treatment: A Systematic Review and Component Network Meta-Analysis.",
    "reason": "外科・非外科治療の比較と根拠の限界を学ぶ。",
    "learn": "プロービング深さを指標としたRCTの統合。",
    "caution": "最適な治療を特定するには推定の頑健性が不足すると著者らは指摘。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示（全文未確認）"
  },
  {
    "pmid": "3527955",
    "year": 1986,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "レビュー・成功基準の提案",
    "title": "インプラントの長期成績と成功基準の古典",
    "original": "The long-term efficacy of currently used dental implants: a review and proposed criteria of success.",
    "reason": "生存率と成功率の区別の歴史的背景を学ぶ。",
    "learn": "臨床・画像所見を含む成功の評価という考え方。",
    "caution": "歴史的文献。旧来のインプラントや成功基準を現在の診療基準としてそのまま適用しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "34978649",
    "year": 2022,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "SR",
    "title": "糖尿病とインプラントの治療成績：更新レビュー",
    "original": "Systematic review on diabetes mellitus and dental implants: an update.",
    "reason": "糖尿病患者の術前評価と合併症の考え方を学ぶ。",
    "learn": "血糖管理と治療成績の関連を調べた研究の枠組み。",
    "caution": "糖尿病の病型・管理状態・研究ごとの定義が異なる。単一のHbA1c基準をこのレビューだけから決めない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "40335186",
    "year": 2025,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "SR・タスクフォースコンセンサス",
    "title": "骨粗鬆症の骨吸収抑制薬とインプラント",
    "original": "Antiresorptive Therapy to Reduce Fracture Risk and Effects on Dental Implant Outcomes in Patients With Osteoporosis: A Systematic Review and Osteonecrosis of the Jaw Taskforce Consensus Statement.",
    "reason": "MRONJリスクと骨折予防の両面を考えるため。",
    "learn": "骨粗鬆症に対する骨吸収抑制療法と治療成績の評価。",
    "caution": "悪性腫瘍に対する高用量投与に一般化しない。休薬判断は国内指針・処方医との連携が必要。",
    "relation": "国際タスクフォースのコンセンサスそのもの。国内指針との個別対応は未確認",
    "doi": "10.1016/j.eprac.2025.02.016",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "40221370",
    "year": 2025,
    "category": "診断・治療計画",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "フリーハンド・静的・動的・ロボット支援埋入の精度",
    "original": "Accuracy in dental implant placement: A systematic review and meta-analysis comparing computer-assisted (static, dynamic, robotics) and noncomputer-assisted (freehand, conventional guide) approaches.",
    "reason": "デジタル治療計画の新しい技術を比較するため。",
    "learn": "計画位置と実際の埋入位置のずれの比較。",
    "caution": "精度の改善は長期生存や合併症減少を直接証明するものではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.prosdent.2025.03.038",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "40192114",
    "year": 2025,
    "category": "周術期管理",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラント埋入と下歯槽神経損傷",
    "original": "Inferior alveolar nerve damage related to dental implant placement. A systematic review and meta-analysis.",
    "reason": "神経損傷の予防と術前リスク説明に必要な視点を得る。",
    "learn": "下顎管との近接と知覚異常の関連。",
    "caution": "研究ごとの神経症状の定義や画像計測の違いに注意。単一の距離を安全保証としない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "29194944",
    "year": 2018,
    "category": "インプラント埋入",
    "priority": 1,
    "design": "SR",
    "title": "埋入トルクと共振周波数分析の関係",
    "original": "Relationship between implant stability measurements obtained by insertion torque and resonance frequency analysis: A systematic review.",
    "reason": "初期固定の評価方法を理解するため。",
    "learn": "埋入トルクとRFA（ISQ）が評価する指標の関係。",
    "caution": "測定値の関係を即時荷重の適応基準と混同しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "40047361",
    "year": 2025,
    "category": "インプラント埋入",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "抜歯窩と治癒済み部位での初期固定の比較",
    "original": "Primary stability of immediate implants placed in fresh sockets in comparison with healed sites: A systematic review and meta-analysis.",
    "reason": "埋入時期による初期固定の違いを考えるため。",
    "learn": "抜歯窩と治癒骨のISQ・埋入トルクの比較。",
    "caution": "初期固定は代替指標。長期の生存や審美結果とは区別する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37750515",
    "year": 2023,
    "category": "即時埋入・荷重",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "上顎審美領域単独歯の即時埋入・即時荷重の症例選択",
    "original": "Selection criteria for immediate implant placement and immediate loading for single tooth replacement in the maxillary esthetic zone: A systematic review and meta-analysis.",
    "reason": "即時埋入と即時荷重を安易に一般化しないため。",
    "learn": "Type 1Aプロトコルを対象とする症例選択の研究。",
    "caution": "上顎審美領域の単独歯が対象。臼歯や全顎症例にそのまま適用しない。",
    "relation": "第7回ITI Group 5報告（PMID 37750529）の参考文献として検索表示で確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37921675",
    "year": 2023,
    "category": "即時埋入・荷重",
    "priority": 1,
    "design": "EAOポジションペーパー",
    "title": "EAO：即時埋入で硬・軟組織の安定を得るための考え方",
    "original": "EAO Position Paper: Immediate Implant Placement: Managing Hard and Soft Tissue Stability from Diagnosis to Prosthetic Treatment",
    "reason": "即時埋入の適応判断を診断から補綴まで理解するため。",
    "learn": "感染・骨形態・埋入位置・術者経験などの症例選択条件。",
    "caution": "専門家の見解であり、全症例に適用する規則ではない。術者経験も条件に含まれる。",
    "relation": "EAOポジションペーパーそのもの",
    "doi": "10.11607/ijp.8544",
    "scope": "PubMed書誌・公開抄録本文を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "28938035",
    "year": 2018,
    "category": "骨造成・GBR",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "コラーゲン膜と粒状骨補填材によるGBR",
    "original": "Guided Bone Regeneration with Collagen Membranes and Particulate Graft Materials: A Systematic Review and Meta-Analysis",
    "reason": "水平的骨造成で用いる材料と術式の根拠を学ぶ。",
    "learn": "膜の露出、骨増大量、埋入時期や膜固定の評価。",
    "caution": "対象文献の検索は2014年まで。最新の材料や垂直的造成への一般化に注意。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.11607/jomi.5461",
    "scope": "PubMed書誌・公開抄録本文を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "38764386",
    "year": 2024,
    "category": "骨造成・GBR",
    "priority": 2,
    "design": "RCT対象SR・メタ解析",
    "title": "ショートインプラントと長いインプラントの臨床条件別比較",
    "original": "Short (≤6 mm) compared with ≥10-mm dental implants in different clinical scenarios: A systematic review of randomized clinical trials with meta-analysis, trial sequential analysis and quality of evidence grading",
    "reason": "骨造成を行う治療と代替選択肢を比較する視点を得る。",
    "learn": "天然骨、全顎補綴、上顎洞挙上の代替など条件別の成績。",
    "caution": "長さ・部位・臨床条件によって根拠の確実性が異なる。垂直骨造成の代替全般を支持するわけではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/jcpe.13981",
    "scope": "PubMed書誌・公開抄録本文を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "35737681",
    "year": 2022,
    "category": "サイナスリフト",
    "priority": 1,
    "design": "SR",
    "title": "上顎洞底挙上の合併症と管理",
    "original": "Complications of sinus floor elevation procedure and management strategies: A systematic review.",
    "reason": "生存率だけでなく術中・術後の安全性を学ぶ。",
    "learn": "洞粘膜穿孔、創部離開、移植材関連の問題、上顎洞炎など。",
    "caution": "術式・症例によって合併症の頻度が異なる。対応は指導医と個別に判断する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.13086",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "35806845",
    "year": 2022,
    "category": "サイナスリフト",
    "priority": 2,
    "design": "RCT対象SR・メタ解析",
    "title": "ショートインプラントと洞底挙上併用の5年比較",
    "original": "Short Implants versus Longer Implants with Sinus Floor Elevation: A Systemic Review and Meta-Analysis of Randomized Controlled Trials with a Post-Loading Follow-Up Duration of 5 Years.",
    "reason": "既存の10年RCTを補完し治療選択肢を比較する。",
    "learn": "5年経過時の骨吸収・技術的合併症などの比較。",
    "caution": "10年RCTや他のレビューとの対象研究の重複を考慮する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37750519",
    "year": 2023,
    "category": "軟組織管理",
    "priority": 1,
    "design": "ITIコンセンサス",
    "title": "ITI：骨の寸法と軟組織増大処置",
    "original": "Group 1 ITI Consensus Report: The role of bone dimensions and soft tissue augmentation procedures on the stability of clinical, radiographic, and patient-reported outcomes of implant treatment.",
    "reason": "骨と軟組織を一体として評価する視点を得る。",
    "learn": "頬側骨の変化、軟組織移植後の形態安定性、患者報告アウトカム。",
    "caution": "対象部位や増大術式によって結果が異なり、全症例の移植を意味しない。",
    "relation": "第7回ITI Group 1コンセンサス報告そのもの",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "39517558",
    "year": 2024,
    "category": "軟組織管理",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "即時埋入時の結合組織移植と無細胞真皮基質の比較",
    "original": "Immediate Implant Placement with Soft Tissue Augmentation Using Acellular Dermal Matrix Versus Connective Tissue Graft: A Systematic Review and Meta-Analysis.",
    "reason": "軟組織増大に用いる自家組織と代替材料を理解する。",
    "learn": "結合組織移植と無細胞真皮基質の比較。",
    "caution": "材料や評価時期、審美的条件の違いを確認し、同等性を断定しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37750528",
    "year": 2023,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "ITIコンセンサス",
    "title": "ITI：インプラント補綴の技術的進歩",
    "original": "Group 2 ITI Consensus Report: Technological developments in implant prosthetics.",
    "reason": "補綴の新しい材料・設計の考え方を学ぶ。",
    "learn": "補綴技術の発展と臨床アウトカムの評価。",
    "caution": "技術的な利便性と長期臨床成績は区別する。",
    "relation": "第7回ITI Group 2コンセンサス報告そのもの",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "23062125",
    "year": 2012,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "SR",
    "title": "インプラント支持固定性補綴の長期生存と合併症",
    "original": "A systematic review of the survival and complication rates of implant-supported fixed dental prostheses (FDPs) after a mean observation period of at least 5 years.",
    "reason": "単冠だけでなく複数歯の固定性補綴の長期管理を学ぶ。",
    "learn": "5年・10年生存率、生物学的・技術的合併症。",
    "caution": "古い材料や設計の研究を含む。現在の材料での成績は新しい文献も確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "23062142",
    "year": 2012,
    "category": "インプラント補綴",
    "priority": 2,
    "design": "SR",
    "title": "セメント固定式とスクリュー固定式の比較",
    "original": "Cemented and screw-retained implant reconstructions: a systematic review of the survival and complication rates.",
    "reason": "補綴方式によって生じるトラブルが異なることを学ぶ。",
    "learn": "固定方式別の生存、機械的・生物学的合併症。",
    "caution": "古い設計も含む。固定方式の選択は症例・清掃性・再介入性なども考慮する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37339881",
    "year": 2023,
    "category": "メインテナンス",
    "priority": 1,
    "design": "SR",
    "title": "インプラント周囲炎治療後の再発・進行予防のための支持療法",
    "original": "Supportive care for the prevention of disease recurrence/progression following peri-implantitis treatment: A systematic review.",
    "reason": "治療終了後も支持療法が必要な理由を学ぶ。",
    "learn": "支持療法の間隔と周囲組織の安定性の研究。",
    "caution": "治療方法・再発の定義・受診間隔が研究間で異なる。一律の間隔をこの文献だけで決めない。",
    "relation": "EFP S3ガイドラインと同テーマ。個別推奨との対応は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "36802083",
    "year": 2023,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "SR",
    "title": "周囲粘膜炎に対する非外科的な機械的・物理的治療",
    "original": "Non-surgical therapy of peri-implant mucositis-Mechanical/physical approaches: A systematic review.",
    "reason": "周囲粘膜炎の初期治療を理解するため。",
    "learn": "機械的処置と口腔衛生指導、機器・処置回数の比較。",
    "caution": "周囲粘膜炎と骨吸収を伴う周囲炎は区別する。",
    "relation": "EFP S3ガイドライン（PMID 37271498）の参考文献として検索表示で確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（論文全文未確認）／2026-12-07確認"
  }
,
  {
    "pmid": "27273468",
    "year": 2017,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "高齢者のインプラント治療成績",
    "original": "Dental implants in the elderly population: a systematic review and meta-analysis.",
    "reason": "年齢だけで適応を判断しないための基礎。",
    "learn": "65歳以上での生存率、辺縁骨変化、合併症の評価。",
    "caution": "フレイル、全身状態、清掃能力や介護環境は別に評価する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.12898",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "38720611",
    "year": 2024,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "歯周病既往とインプラント失敗・周囲炎",
    "original": "History of periodontitis as a risk factor for implant failure and incidence of peri-implantitis: A systematic review, meta-analysis, and trial sequential analysis of prospective cohort studies.",
    "reason": "術前の歯周病評価とリスク説明の根拠を学ぶ。",
    "learn": "前向きコホートを用いた失敗・周囲炎・辺縁骨吸収の比較。",
    "caution": "著者の評価ではエビデンスの確実性は低い。交絡に注意し、絶対禁忌とは解釈しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.13330",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "33635397",
    "year": 2021,
    "category": "診断・治療計画",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "動的ナビゲーションによる埋入精度",
    "original": "Accuracy assessment of dynamic computer-aided implant placement: a systematic review and meta-analysis.",
    "reason": "静的ガイドと動的ナビゲーションの違いを理解する。",
    "learn": "計画位置と実際の埋入位置の誤差を比較する研究。",
    "caution": "精度は生存率や安全性そのものではない。術者・装置・研究環境の違いに注意。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1007/s00784-021-03833-8",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "33764648",
    "year": 2021,
    "category": "インプラント埋入",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "高い埋入トルクと失敗・合併症",
    "original": "The influence of insertion torque values on the failure and complication rates of dental implants: A systematic review and meta-analysis.",
    "reason": "初期固定を高めれば常に良いという誤解を避ける。",
    "learn": "高トルクと通常トルクでの短期失敗、骨レベル、合併症の比較。",
    "caution": "信頼区間が広く、差がないことは同等性の証明ではない。単一のトルク目標を導かない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.12993",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "36217696",
    "year": 2023,
    "category": "インプラント埋入",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "低い埋入トルクと即時荷重の生存率",
    "original": "Influence of low insertion torque values on survival rate of immediately loaded dental implants: A systematic review and meta-analysis.",
    "reason": "初期固定と荷重時期を関連づけて理解する。",
    "learn": "即時荷重症例における埋入トルク別生存率の比較。",
    "caution": "平均追跡約24か月、単独歯と連結補綴の違いがある。低トルクでの即時荷重を一律に推奨しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/jcpe.13733",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "30328194",
    "year": 2018,
    "category": "即時埋入・荷重",
    "priority": 1,
    "design": "SR",
    "title": "部分欠損における埋入・荷重時期の分類",
    "original": "Implant placement and loading protocols in partially edentulous patients: A systematic review.",
    "reason": "Type 1Aなどのプロトコル分類を理解する基本文献。",
    "learn": "埋入時期と荷重時期の組み合わせ、固定性補綴の治療成績。",
    "caution": "研究間の異質性が大きく、統制研究のメタ解析は実施できなかった。2026年の更新レビューも併読する。",
    "relation": "ITI 2023 Group 5報告の参考文献にGallucciら2018を確認（個別推奨との対応は未確認）",
    "doi": "10.1111/clr.13276",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認",
    "relatedUrl": "https://pubmed.ncbi.nlm.nih.gov/37750529/"
  },
  {
    "pmid": "34411212",
    "year": 2021,
    "category": "即時埋入・荷重",
    "priority": 2,
    "design": "SR",
    "title": "部位別の単独インプラント埋入・荷重時期",
    "original": "Placement and Loading Protocols for Single Implants in Different Locations: A Systematic Review.",
    "reason": "上顎前歯部と臼歯部などの条件差を学ぶ。",
    "learn": "部位別の埋入・荷重プロトコルと生存率。",
    "caution": "各部位の症例選択や研究数が異なる。加重生存率の単純比較で優劣を決めない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.11607/jomi.8750",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "39161939",
    "year": 2024,
    "category": "骨造成・GBR",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "水平的骨造成の術式比較",
    "original": "Horizontal ridge augmentation through ridge expansion via osseodensification, guided bone regeneration and ridge-split: Systematic review and meta-analysis of clinical trials.",
    "reason": "水平的骨幅不足への複数の対応を知る。",
    "learn": "骨幅増加・術式選択・生存率の評価項目。",
    "caution": "術式ごとに初期骨幅や適応が異なるため、直接比較や一律の優劣には注意する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.3892/br.2024.1827",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "38850092",
    "year": 2024,
    "category": "骨造成・GBR",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "抜歯窩保存と早期埋入の比較",
    "original": "Alveolar ridge preservation versus early implant placement in single non-molar sites: A systematic review and meta-analysis.",
    "reason": "抜歯から埋入までの骨・軟組織管理を理解する。",
    "learn": "非臼歯部での歯槽堤幅、軟組織、追加骨造成の必要性。",
    "caution": "対象は5研究・198人。短期形態変化を長期生存率の改善と混同しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.14314",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37548090",
    "year": 2023,
    "category": "サイナスリフト",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "経歯槽頂法と側方アプローチの比較",
    "original": "Clinical efficacy of transcrestal sinus floor augmentation, in comparison with lateral approach, in sites with residual bone height ≤6 mm: A systematic review and meta-analysis.",
    "reason": "上顎洞底挙上の術式選択の根拠を学ぶ。",
    "learn": "残存骨高6 mm以下での経歯槽頂法・側方アプローチの治療成績。",
    "caution": "残存骨高だけで術式を決定しない。洞の解剖、骨幅、合併症、術者経験も考慮する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37303113",
    "year": 2023,
    "category": "サイナスリフト",
    "priority": 2,
    "design": "RCT・6年追跡",
    "title": "上顎洞底挙上2術式の6年追跡",
    "original": "Six-year extension results of a randomized trial comparing transcrestal and lateral sinus floor elevation at sites with 3-6 mm of residual bone.",
    "reason": "短期成績だけでなく長期追跡を読む練習になる。",
    "learn": "残存骨高3–6 mmの症例における2術式の6年成績。",
    "caution": "追跡脱落、対象の限定、実施施設の条件を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.14110",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "29498129",
    "year": 2018,
    "category": "軟組織管理",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "軟組織増大処置とインプラント周囲の健康",
    "original": "Effects of soft tissue augmentation procedures on peri-implant health or disease: A systematic review and meta-analysis.",
    "reason": "軟組織の幅と厚みを区別して理解する。",
    "learn": "角化組織幅や粘膜厚の増大と炎症指標の評価。",
    "caution": "幅と厚みを増やす処置は異なる。代理評価項目を長期の疾患予防と混同しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.13114",
    "scope": "PubMed書誌・公開抄録本文を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37750527",
    "year": 2023,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "アバットメント材料とインプラント周囲組織",
    "original": "The effect of different abutment materials on peri-implant tissues-A systematic review and meta-analysis.",
    "reason": "チタンとセラミックなどの材料選択を考える。",
    "learn": "RCTでの辺縁骨レベル、ポケット深さ、技術的合併症の比較。",
    "caution": "臨床指標の差が明確でないことは全材料・全症例の同等性を保証しない。",
    "relation": "第7回ITIコンセンサス会議の基礎SRとして序文Table 1に掲載",
    "doi": "10.1111/clr.14159",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認",
    "relatedUrl": "https://onlinelibrary.wiley.com/doi/10.1111/clr.14143"
  },
  {
    "pmid": "37750530",
    "year": 2023,
    "category": "インプラント補綴",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "固定性全顎補綴とオーバーデンチャーの患者報告アウトカム",
    "original": "Treatment effect of implant-supported fixed complete dentures and implant overdentures on patient-reported outcomes: A systematic review and meta-analysis.",
    "reason": "患者の満足度や生活の質も治療成績であると理解する。",
    "learn": "無歯顎での固定性全顎補綴とオーバーデンチャーの患者評価。",
    "caution": "患者の希望、清掃性、費用、補綴維持管理を別に評価する。",
    "relation": "第7回ITIコンセンサス会議の基礎SRとして序文Table 1に掲載",
    "doi": "10.1111/clr.14065",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認",
    "relatedUrl": "https://onlinelibrary.wiley.com/doi/10.1111/clr.14143"
  },
  {
    "pmid": "26701350",
    "year": 2016,
    "category": "メインテナンス",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "メインテナンスと周囲疾患の予防",
    "original": "Impact of Maintenance Therapy for the Prevention of Peri-implant Diseases: A Systematic Review and Meta-analysis.",
    "reason": "長期管理がインプラント治療の一部であることを理解する。",
    "learn": "支持療法と周囲粘膜炎・周囲炎の関連。",
    "caution": "受診行動や歯周病既往による交絡に注意。2023年EFP指針も参照する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1177/0022034515622432",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "38501398",
    "year": 2024,
    "category": "メインテナンス",
    "priority": 2,
    "design": "SR",
    "title": "全顎固定性補綴の取り外しと支持療法",
    "original": "How often should implant-supported full-arch dental prostheses be removed for supportive peri-implant care to maintain peri-implant health? A systematic review.",
    "reason": "上部構造の清掃性と管理計画を学ぶ。",
    "learn": "全顎補綴の支持療法、上部構造の取り外し頻度に関する研究。",
    "caution": "最適な頻度を確定できる証拠は限られる。補綴設計や患者リスクによって判断する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "27335316",
    "year": 2018,
    "category": "メインテナンス",
    "priority": 2,
    "design": "5年追跡臨床研究",
    "title": "周囲炎外科治療後の支持療法と5年成績",
    "original": "Supportive peri-implant therapy following anti-infective surgical peri-implantitis treatment: 5-year survival and success.",
    "reason": "治療後の再発・脱落まで長期に評価する意味を学ぶ。",
    "learn": "外科治療後の定期支持療法下での生存・成功・再発の経過。",
    "caution": "少数症例の追跡結果を全患者へ一般化しない。支持療法単独の因果効果は示さない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.12910",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "33839939",
    "year": 2021,
    "category": "周術期管理",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラント手術後の疼痛管理",
    "original": "Post-operative pain management in dental implant surgery: a systematic review and meta-analysis of randomized clinical trials.",
    "reason": "術後疼痛管理と薬剤選択の根拠を理解する。",
    "learn": "術後疼痛、追加鎮痛薬の使用、有害事象の評価。",
    "caution": "RCT間の異質性があり単一の鎮痛レジメンを確定できない。既往・併用薬・禁忌を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1007/s00784-021-03859-y",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認"
  },
  {
    "pmid": "37143407",
    "year": 2023,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "SR",
    "title": "周囲炎の非外科的治療における補助療法",
    "original": "Efficacy of adjunctive measures in the non-surgical treatment of peri-implantitis: A systematic review.",
    "reason": "機械的治療に補助療法を加える意味を考える。",
    "learn": "補助療法によるPDやBOPの変化。",
    "caution": "補助療法の有効性とルーチン使用の推奨は別。薬剤の有害事象・耐性を考慮する。",
    "relation": "EFP S3ガイドラインR7.9などの根拠文献として確認（Liñaresら2023）",
    "doi": "10.1111/jcpe.13821",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認",
    "relatedUrl": "https://doi.org/10.1111/jcpe.13823"
  },
  {
    "pmid": "36635029",
    "year": 2023,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "周囲炎に対する骨再建療法",
    "original": "The efficacy of bone reconstructive therapies in the management of peri-implantitis. A systematic review and meta-analysis.",
    "reason": "アクセスフラップと骨再建処置の役割を区別する。",
    "learn": "周囲炎の外科的治療での臨床指標、骨再建の有効性。",
    "caution": "12か月の臨床指標の改善差は明確でない。骨画像の改善と疾患解決は同義でない。",
    "relation": "EFP S3ガイドラインR8.9等の根拠文献として確認（Donosら2023）",
    "doi": "10.1111/jcpe.13775",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文未確認）／2026-12-07確認",
    "relatedUrl": "https://doi.org/10.1111/jcpe.13823"
  },
  {
    "pmid": "6809663",
    "year": 1981,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "長期臨床研究",
    "title": "オッセオインテグレーションと無歯顎の15年研究",
    "original": "A 15-year study of osseointegrated implants in the treatment of the edentulous jaw.",
    "reason": "骨結合の臨床応用の出発点を知る。",
    "learn": "無歯顎への骨結合型インプラントの長期観察と評価方法。",
    "caution": "研究期間・材料・術式が現代と異なる。現代の生存率の説明には新しい研究を併読する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "15973954",
    "year": 2005,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "ナラティブレビュー",
    "title": "インプラント周囲の初期創傷治癒",
    "original": "Early wound healing around endosseous implants: a review of the literature.",
    "reason": "骨結合が成立する生物学的背景を理解する。",
    "learn": "初期の創傷治癒と骨・インプラント界面の形成。",
    "caution": "古いレビューであり、現代の荷重時期や術式の推奨を直接導かない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39305362",
    "year": 2024,
    "category": "基礎・長期予後",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "インプラントの20年生存率",
    "original": "How far can we go? A 20-year meta-analysis of dental implant survival rates.",
    "reason": "長期の予後を説明するため10年成績と併読する。",
    "learn": "20年生存率の統合と長期追跡の課題。",
    "caution": "脱落例の扱い、研究デザイン・機種の違い、生存と成功の区別を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1007/s00784-024-05929-3",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "30328204",
    "year": 2018,
    "category": "診断・治療計画",
    "priority": 1,
    "design": "SR",
    "title": "術前CBCTの線形計測精度",
    "original": "Accuracy of linear measurements on CBCT images related to presurgical implant treatment planning: A systematic review.",
    "reason": "画像上の距離と実際の解剖学的距離の誤差を学ぶ。",
    "learn": "CBCTの計測精度、体動・金属アーチファクト・撮影条件の影響。",
    "caution": "計測値だけで安全性を保証できない。解剖・ガイド手術の誤差も考慮する。",
    "relation": "ITI公式コンセンサスに同題の資料があることを確認",
    "doi": "10.1111/clr.13142",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認",
    "relatedUrl": "https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/accuracy-of-linear-measurements-on-cbct-images-related-to-presurgical-implant-treatment-planning/1819"
  },
  {
    "pmid": "38429951",
    "year": 2024,
    "category": "診断・治療計画",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "低線量CBCTの計測精度",
    "original": "Accuracy of linear measurements for implant planning based on low-dose cone beam CT protocols: a systematic review and meta-analysis.",
    "reason": "必要な診断情報と被ばく低減を両立する考え方を学ぶ。",
    "learn": "低線量・標準・高解像度の計測精度の比較。",
    "caution": "線形計測の精度だけで病変診断や画像品質全体を評価できない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1093/dmfr/twae007",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "38653687",
    "year": 2025,
    "category": "診断・治療計画",
    "priority": 3,
    "design": "SR・メタ解析",
    "title": "AIによるインプラント治療計画",
    "original": "Dental implant planning using artificial intelligence: A systematic review and meta-analysis.",
    "reason": "新技術の研究状況を標準治療と区別して学ぶ。",
    "learn": "CBCT等の画像を利用したAI診断・計画支援の精度評価。",
    "caution": "精度の報告は臨床安全性や長期予後の証明ではない。外部検証と一般化可能性を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.prosdent.2024.03.032",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "36737243",
    "year": 2023,
    "category": "軟組織管理",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "軟組織厚と辺縁骨レベル",
    "original": "Influence of soft tissue thickness on marginal bone level around dental implants: A systematic review with meta-analysis and trial-sequential analysis.",
    "reason": "軟組織の厚さと初期骨改造の関連を理解する。",
    "learn": "軟組織厚による辺縁骨吸収の比較、試験逐次解析。",
    "caution": "6研究・354本、追跡10〜14か月で異質性が大きい。単一の厚さを絶対的適応基準にしない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.14032",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "34145925",
    "year": 2021,
    "category": "軟組織管理",
    "priority": 1,
    "design": "コンセンサス",
    "title": "EAO：インプラント周囲軟組織管理",
    "original": "Soft tissue management at implants: Summary and consensus statements of group 2. The 6th EAO Consensus Conference 2021.",
    "reason": "軟組織増大処置を検討する際の国際的な整理を学ぶ。",
    "learn": "臨床・画像・審美評価と患者報告アウトカム。",
    "caution": "コンセンサスは個々の術式の一律な適応や正式なGRADE評価とは異なる。",
    "relation": "第6回EAOコンセンサス会議2021の報告本文（別の指針への引用は未確認）",
    "doi": "10.1111/clr.13798",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "40793935",
    "year": 2025,
    "category": "軟組織管理",
    "priority": 2,
    "design": "SR",
    "title": "即時埋入時の軟組織増大と審美・患者評価",
    "original": "Esthetic and patient-reported outcomes in immediate implants with adjunctive surgical procedures to increase soft tissue thickness/height: A systematic review.",
    "reason": "術者が評価する審美性と患者の評価を区別する。",
    "learn": "軟組織増大による頬側粘膜退縮、審美指標、患者報告アウトカム。",
    "caution": "頬側粘膜退縮の改善と他の審美・患者評価の改善は同義でない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/prd.70003",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "23451989",
    "year": 2013,
    "category": "軟組織管理",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "角化粘膜とインプラント周囲の健康",
    "original": "The significance of keratinized mucosa on implant health: a systematic review.",
    "reason": "角化粘膜と清掃性・炎症の関連を学ぶ古典的レビュー。",
    "learn": "角化粘膜幅とプラーク、炎症、粘膜退縮の関連。",
    "caution": "観察研究を含む。関連性は因果関係や全例への移植適応を意味しない。新しいレビューも併読する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1902/jop.2013.120688",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "35763663",
    "year": 2023,
    "category": "周術期管理",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "抗凝固薬・抗血小板薬と埋入手術時の出血",
    "original": "Risk of bleeding with dental implant surgery in patients on anticoagulant or antiplatelet drugs: a systematic review and meta-analysis.",
    "reason": "出血と血栓塞栓症の両方を考える術前評価を学ぶ。",
    "learn": "抗血栓薬の継続、薬剤別の出血リスク、局所止血。",
    "caution": "信頼区間が広く、薬剤ごとの比較は間接的。個別の休薬指示には用いず主治医・関連指針と照合する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1080/00016357.2022.2085324",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "41503325",
    "year": 2025,
    "category": "周術期管理",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "抗血栓療法中のインプラント埋入後出血",
    "original": "Postoperative Bleeding Complications Associated With Dental Implant Placement in Patients Receiving Antithrombotic Therapy: A Systematic Review and Meta-Analysis.",
    "reason": "新しいレビューと従来の研究を比較する。",
    "learn": "薬剤の種類、手術侵襲、出血リスクと管理。",
    "caution": "15観察研究のレビュー。異質性や交絡、出血定義の違いに注意し、一律の休薬・継続指示にしない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.7759/cureus.98639",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "41440334",
    "year": 2025,
    "category": "周術期管理",
    "priority": 3,
    "design": "後ろ向き症例対照研究",
    "title": "DOAC服用患者のインプラント術後出血",
    "original": "Postoperative Bleeding After Dental Implant Surgery in Patients on Direct Oral Anticoagulants: A Retrospective Case-Control Study.",
    "reason": "DOAC服用患者の臨床研究を読み、レビューとの違いを学ぶ。",
    "learn": "術後出血と骨造成併用などの関連因子。",
    "caution": "少数の後ろ向き研究で休薬方針も均一でない。因果関係や安全な休薬期間を確定できない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.3390/dj13120576",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "34401944",
    "year": 2021,
    "category": "周術期管理",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "頭頸部放射線治療後のインプラントと顎骨壊死",
    "original": "Survival of dental implants and occurrence of osteoradionecrosis in irradiated head and neck cancer patients: a systematic review and meta-analysis.",
    "reason": "放射線治療歴がある患者のリスク評価を学ぶ。",
    "learn": "照射患者の生存率と放射線性顎骨壊死（ORN）の発生。",
    "caution": "線量、照射範囲、骨移植、治療時期が異なる。専門施設と連携し個別に評価する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1007/s00784-021-04065-6",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "33358610",
    "year": 2022,
    "category": "インプラント埋入",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "歯槽骨頂レベルと骨頂下埋入の比較",
    "original": "Clinical comparison between crestal and subcrestal dental implants: A systematic review and meta-analysis.",
    "reason": "埋入深度と周囲組織の関係を学ぶ。",
    "learn": "骨頂レベルと骨頂下埋入の辺縁骨吸収・生存率・軟組織指標。",
    "caution": "インプラント設計・粘膜厚・補綴設計に左右される。一律の埋入深度を示すものではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.prosdent.2020.11.003",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "34698714",
    "year": 2021,
    "category": "インプラント埋入",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "プラットフォームスイッチングの3年以上の成績",
    "original": "Platform-Switching Concept in Dental Implants: A Systematic Review and Meta-analysis of Randomized Controlled Trials with a Minimum Follow-up of 3 Years.",
    "reason": "インプラントとアバットメントの接合部設計の意義を知る。",
    "learn": "プラットフォームスイッチングとマッチングの辺縁骨吸収・失敗率の比較。",
    "caution": "辺縁骨吸収の差とインプラントの生存・患者利益は別に評価する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.11607/jomi.8911",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "35048503",
    "year": 2022,
    "category": "骨造成・GBR",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "垂直的GBRの治癒合併症と骨増大量",
    "original": "Healing complications and their detrimental effects on bone gain in vertical-guided bone regeneration: A systematic review and meta-analysis.",
    "reason": "GBRでは骨増大量だけでなく創傷治癒が重要と理解する。",
    "learn": "膜露出・膿瘍と垂直的骨増大量の関連。",
    "caution": "異なる材料や研究デザインを含む。術式別の因果比較や個別の合併症率とは異なる。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.13057",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "41077306",
    "year": 2026,
    "category": "骨造成・GBR",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "骨造成術式ごとの合併症",
    "original": "Oral bone regeneration and associated complications: A systematic review and meta-analysis.",
    "reason": "骨造成法ごとに異なる合併症の種類を理解する。",
    "learn": "上顎の骨造成における膜露出、創離開、感染など。",
    "caution": "症例の難易度が異なるため、統合合併症率だけで術式の優劣を決めない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.jormas.2025.102606",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "37642348",
    "year": 2023,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "SR",
    "title": "単独インプラントの補綴因子と周囲炎",
    "original": "EPA Consensus Project Paper: The Influence of Prosthetic Factors on the Incidence of Peri-implantitis Around Single Implants: A Systematic Review.",
    "reason": "補綴形態と長期管理を一体で考える。",
    "learn": "エマージェンスアングル・プロファイル等と周囲炎の関連。",
    "caution": "根拠は限定的。観察された角度の関連を絶対的な診断基準や因果関係にしない。",
    "relation": "EPAコンセンサスプロジェクトのレビュー（個別推奨との対応は未確認）",
    "doi": "10.1922/EJPRD_2533Papavasiliou10",
    "scope": "PubMed書誌・公開抄録の検索表示等を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "43002373",
    "year": 2026,
    "category": "適応・禁忌",
    "priority": 1,
    "design": "アンブレラレビュー",
    "title": "天然歯の歯内療法による保存とインプラント補綴の比較",
    "original": "Retention of natural teeth with endodontic treatment versus replacement with implant-supported prostheses: An umbrella review.",
    "reason": "抜歯・インプラントありきではない治療計画を学ぶ。",
    "learn": "歯の保存とインプラント補綴の生存、患者評価、レビューの質の比較。",
    "caution": "間接比較・異なる成功定義・低品質レビューが多い。個別の歯の予後と患者希望を優先する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1007/s10266-026-01620-z",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "25467739",
    "year": 2015,
    "category": "基礎・長期予後",
    "priority": 1,
    "design": "SR",
    "title": "10年以上の生存率・成功率の評価",
    "original": "Evaluation of survival and success rates of dental implants reported in longitudinal studies with a follow-up period of at least 10 years: a systematic review",
    "reason": "生存と成功の区別を基礎から理解する。",
    "learn": "長期追跡研究の評価指標、辺縁骨変化、成功の定義。",
    "caution": "古いシステムを含み、研究ごとに成功の定義が異なる。現在の予後を単独で推定しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.ijom.2014.10.023",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "42173763",
    "year": 2026,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "20年以上の前向き研究における生存率・辺縁骨吸収",
    "original": "Dental implant survival and marginal bone loss after a minimum of 20 years: systematic review and meta-analysis of prospective studies",
    "reason": "20年成績の新しい前向き研究統合を参照する。",
    "learn": "長期生存、辺縁骨吸収、失敗原因の報告状況。",
    "caution": "脱落や失敗原因の未報告に注意。20年の生存は合併症がないことを意味しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.ijom.2026.05.011",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "33768695",
    "year": 2021,
    "category": "基礎・長期予後",
    "priority": 2,
    "design": "コホート研究",
    "title": "約1万本のインプラントの最長22年追跡",
    "original": "Long term clinical performance of 10 871 dental implants with up to 22 years of follow-up: A cohort study in 4247 patients",
    "reason": "実臨床の大規模長期成績とレビューを比較する。",
    "learn": "患者単位とインプラント単位の累積生存率の違い。",
    "caution": "観察研究であり、最長追跡年数と全患者の追跡期間は異なる。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.12994",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "37754338",
    "year": 2023,
    "category": "即時埋入・荷重",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "即時埋入と待時埋入の生存率比較",
    "original": "Differences in Dental Implant Survival between Immediate vs. Delayed Placement: A Systematic Review and Meta-Analysis",
    "reason": "埋入時期を選ぶときの基本的な比較を学ぶ。",
    "learn": "両プロトコルの生存率と失敗の評価。",
    "caution": "生存率の比較だけで即時埋入の適応を決めない。症例選択、骨壁、感染、審美性を別に評価する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.3390/dj11090218",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "31232386",
    "year": 2019,
    "category": "即時埋入・荷重",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "感染部位と非感染部位への即時埋入",
    "original": "Immediate dental implants placed into infected sites present a higher risk of failure than immediate dental implants placed into non-infected sites: Systematic review and meta-analysis",
    "reason": "感染のある抜歯窩での即時埋入のリスクを考える。",
    "learn": "感染の有無と失敗リスクの比較、信頼区間。",
    "caution": "比較研究の数と感染の定義に注意。感染部位の一律の可否や除染法を決める資料ではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "42386429",
    "year": 2026,
    "category": "即時埋入・荷重",
    "priority": 2,
    "design": "RCTのメタ解析",
    "title": "単独インプラントの即時・早期・通常荷重の比較",
    "original": "Clinical outcomes of immediate versus early or conventional loading of single implants: A de novo RCT-level meta-analysis with contextual synthesis of systematic reviews",
    "reason": "埋入時期とは別に荷重時期の根拠を理解する。",
    "learn": "RCT単位の生存率比較と追跡期間別評価。",
    "caution": "有意差がないことは同等性の証明ではない。初期固定と症例選択を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.prosdent.2026.06.009",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39098575",
    "year": 2024,
    "category": "サイナスリフト",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "経歯槽頂的上顎洞底挙上の臨床成績",
    "original": "Clinical outcomes of implants placed with transcrestal maxillary sinus elevation: a systematic review and meta-analysis",
    "reason": "経歯槽頂法の治療成績と偶発症を学ぶ。",
    "learn": "使用器具、骨補填の有無、生存率、洞粘膜穿孔・めまい。",
    "caution": "選択された試験の結果であり、残存骨高や器具による違いを確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1016/j.bjoms.2024.05.006",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39859086",
    "year": 2025,
    "category": "サイナスリフト",
    "priority": 2,
    "design": "RCTのシステマティック解析",
    "title": "上顎洞底挙上における骨補填の有無",
    "original": "Long-Term Effects of Sinus Floor Elevation with and Without Bone Graft: A Systematic Analysis of Randomized Clinical Trials",
    "reason": "骨補填材を使う意義と代替手段を考える。",
    "learn": "インプラント生存、辺縁骨吸収、洞内骨増大量。",
    "caution": "術式や残存骨量が異なる。骨補填なしをすべての症例へ適用できるという意味ではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.3390/medicina61010104",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "42645457",
    "year": 2026,
    "category": "サイナスリフト",
    "priority": 3,
    "design": "アンブレラレビュー",
    "title": "経歯槽頂法のメタ解析の方法論と解釈",
    "original": "An Umbrella Review of Meta-Analyses on Transcrestal Sinus Floor Elevation: Methodological Quality, Primary-Study Overlap, and Interpretive Boundaries",
    "reason": "レビュー同士の重複と方法論的限界を理解する。",
    "learn": "ショートインプラント、側方法、経歯槽頂法の比較をどう読むか。",
    "caution": "複数レビューに同じ一次研究が含まれる場合がある。個別の手術適応を直接決定しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "32870513",
    "year": 2020,
    "category": "メインテナンス",
    "priority": 1,
    "design": "前向き縦断研究",
    "title": "周囲炎外科治療後の再発・進行リスク",
    "original": "Risk for recurrence of disease following surgical therapy of peri-implantitis-A prospective longitudinal study",
    "reason": "治療後にもリスク評価と継続管理が必要な理由を学ぶ。",
    "learn": "残存ポケット、辺縁骨レベル、再発の定義。",
    "caution": "観察された関連から介入効果や一律の再治療基準は決定できない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/clr.13653",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39476119",
    "year": 2024,
    "category": "メインテナンス",
    "priority": 1,
    "design": "SR",
    "title": "インプラント長期管理のセルフケアと専門的ケア",
    "original": "Long-term Implant Maintenance: A Systematic Review of Home and Professional Care Strategies in Supportive Implant Therapy",
    "reason": "日常のメインテナンスと患者指導の根拠を学ぶ。",
    "learn": "ブラッシングや専門的清掃とBOP・PD・プラーク指標の比較。",
    "caution": "短期的な臨床指標の改善と長期生存率は別。対象や使用器具を確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1590/0103-6440202406178",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39436729",
    "year": 2026,
    "category": "メインテナンス",
    "priority": 2,
    "design": "SR",
    "title": "周囲疾患治療後の支持療法と再発",
    "original": "Effect of Supportive Peri-implant Care After Treatment of Peri-implant Diseases: A Systematic Review",
    "reason": "支持療法中でも再発し得ることを理解する。",
    "learn": "リコール間隔、支持療法の内容、長期的な再発の評価。",
    "caution": "対象は周囲炎治療後の研究で、適格な周囲粘膜炎研究はなかった。固定間隔の優越性を断定しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.11607/prd.7217",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "39396916",
    "year": 2025,
    "category": "メインテナンス",
    "priority": 2,
    "design": "RCT・10年追跡",
    "title": "固定性インプラント補綴後10年の維持管理負担",
    "original": "Maintenance Costs, Time, and Efforts Following Implant Therapy With Fixed Restorations Over an Observation Period of 10 Years: A Randomized Controlled Clinical Trial",
    "reason": "治療完了後の時間・費用・再処置を患者説明に含める視点を学ぶ。",
    "learn": "10年間の維持管理時間や費用、技術的負担。",
    "caution": "費用と診療体制は施設・国によって異なる。日本の費用にそのまま換算しない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.1111/cid.13405",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "40476897",
    "year": 2025,
    "category": "インプラント周囲炎",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "周囲炎の非再建外科治療：アクセスフラップと骨切除",
    "original": "Efficacy of Nonreconstructive Surgical Treatment of Peri-implantitis: An AAP/AO Systematic Review and Meta-analysis of Access Flap Versus Osseous Surgery Procedures",
    "reason": "非再建外科処置の選択根拠を学ぶ。",
    "learn": "アクセスフラップと骨切除術のポケット深さ減少。",
    "caution": "研究間の異質性が大きく、優越性が明確でない。欠損形態なども考慮する。",
    "relation": "AAP/AOの周囲疾患レビュー（個別推奨との対応は未確認）",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "40476898",
    "year": 2025,
    "category": "インプラント周囲炎",
    "priority": 3,
    "design": "SR（非臨床研究）",
    "title": "表面除染法とバイオフィルム除去・再骨結合",
    "original": "Efficacy of Decontamination Methods for Biofilm Removal from Dental Implant Surfaces and Reosseointegration: An AAP/AO Systematic Review on Peri-implant Diseases and Conditions",
    "reason": "表面除染の仕組みと研究段階を理解する。",
    "learn": "非臨床研究での除染、表面変化、残留物、再骨結合。",
    "caution": "動物・実験室等の研究であり、患者における治療法の優越性や適応を直接証明しない。",
    "relation": "AAP/AOの周囲疾患レビュー（個別推奨との対応は未確認）",
    "doi": "",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "36792071",
    "year": 2023,
    "category": "インプラント周囲炎",
    "priority": 1,
    "design": "SR・メタ解析",
    "title": "周囲炎外科治療時の化学的表面除染",
    "original": "The efficacy of implant surface decontamination using chemicals during surgical treatment of peri-implantitis: A systematic review and meta-analysis",
    "reason": "除染薬剤を追加する科学的根拠を確認する。",
    "learn": "標準的デブライドメントと化学的補助療法の比較。",
    "caution": "補助療法の優越性を支持する根拠は限られる。個々の薬剤・手技を一律に推奨しない。",
    "relation": "EFP S3 2023：外科治療時の化学的表面除染の推奨に関する支持文献として確認",
    "doi": "10.1111/jcpe.13794",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認",
    "relatedUrl": "https://doi.org/10.1111/jcpe.13823"
  },
  {
    "pmid": "37750516",
    "year": 2023,
    "category": "インプラント補綴",
    "priority": 1,
    "design": "コンセンサス",
    "title": "第7回ITI：部分・全部欠損患者の治療による利益",
    "original": "Group 4 ITI Consensus Report: Patient benefits following implant treatment in partially and fully edentulous patients",
    "reason": "患者にとっての利益を治療選択に取り入れる。",
    "learn": "患者報告アウトカム、無歯顎・部分欠損治療の考え方。",
    "caution": "コンセンサスと一次研究は区別し、患者ごとの希望・費用・維持管理を考慮する。",
    "relation": "ITI第7回コンセンサス報告そのもの",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認",
    "relatedUrl": "https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences/proceedings-of-the-seventh-iti-consensus-conference-2023"
  },
  {
    "pmid": "30328190",
    "year": 2018,
    "category": "インプラント補綴",
    "priority": 2,
    "design": "SR・メタ解析",
    "title": "ジルコニア系とメタルセラミックのインプラント支持単冠",
    "original": "A systematic review of the survival and complication rates of zirconia-ceramic and metal-ceramic single crowns",
    "reason": "上部構造の材料選択に関わる長期成績を理解する。",
    "learn": "単冠の生存率と材料別の合併症。",
    "caution": "旧世代材料を含む。現在のモノリシック材料と同一視せず、新しい資料も確認する。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "34588403",
    "year": 2022,
    "category": "インプラント補綴",
    "priority": 2,
    "design": "SR・ネットワークメタ解析",
    "title": "下顎オーバーデンチャーのアタッチメントとインプラント本数",
    "original": "Effects of attachment type and number of dental implants supporting mandibular overdenture on peri-implant health: A systematic review and network meta-analysis",
    "reason": "可撤性補綴の設計と周囲組織管理を学ぶ。",
    "learn": "アタッチメント・本数別の骨吸収、PD、生存率。",
    "caution": "間接比較を含む。組織の健康以外に患者希望・維持管理・補綴スペースも考える。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "10.2186/jpr.JPR_D_21_00073",
    "scope": "PubMed書誌・公開抄録本文を確認（全文精読なし）／2026-12-07確認"
  },
  {
    "pmid": "42414757",
    "year": 2026,
    "category": "インプラント埋入",
    "priority": 2,
    "design": "スコーピングレビュー",
    "title": "早期インプラント失敗の原因分類",
    "original": "Aetiology of early implant failure: a scoping review",
    "reason": "失敗を単一原因で説明しないための整理に役立つ。",
    "learn": "初期固定、治癒中の微小動揺、創閉鎖、感染などの要因。",
    "caution": "研究の範囲を整理するレビューであり、各因子の因果効果や頻度を定量的に確定するものではない。",
    "relation": "個別ガイドラインへの引用は未確認",
    "doi": "",
    "scope": "PubMed書誌・公開抄録の検索表示を確認（全文精読なし）／2026-12-07確認"
  }
];
  const get=id=>document.getElementById(id);
  const make=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;};
  const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('ja-JP');
  const labels={1:'最初に読む',2:'理解を深める',3:'発展的な知識'};
  const categories=[...new Set(catalog.map(r=>r.category))];
  for(const c of categories){const o=make('option',c);o.value=c;get('essential-topic').append(o);}
  function filter(){const tokens=norm(get('essential-search').value).trim().split(/\s+/).filter(Boolean),topic=get('essential-topic').value,priority=get('essential-priority').value;return catalog.filter(r=>(topic==='all'||topic===r.category)&&(priority==='all'||Number(priority)===r.priority)&&tokens.every(t=>norm(Object.values(r).join(' ')).includes(t))).sort((a,b)=>a.priority-b.priority||categories.indexOf(a.category)-categories.indexOf(b.category)||b.year-a.year);}
  function link(label,url){const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
  function field(label,value,cls){const p=make('p',undefined,cls);p.append(make('strong',label+'：'),document.createTextNode(value));return p;}
  function render(){const rows=filter(),root=get('essential-results');root.replaceChildren();get('essential-status').textContent=`${rows.length}件表示 / 登録 ${catalog.length}件（手動選定）`;if(!rows.length){root.append(make('p','該当する文献はありません。検索条件を変更してください。','muted'));return;}for(const r of rows){const a=make('article',undefined,'library-card essential-card');a.dataset.pmid=r.pmid;const top=make('div',undefined,'line');top.append(make('span',labels[r.priority],'tag '+(r.priority===1?'priority':'')),make('small',r.category),make('small',String(r.year)+'年'));a.append(top,make('h3',r.title),make('div',r.original,'lib-meta'),make('div','文献・研究デザイン：'+r.design+' / PMID: '+r.pmid,'lib-meta'),field('選定理由',r.reason),field('学べること',r.learn),field('読む際の注意',r.caution,'lib-revision'),field('ガイドラインとの関係',r.relation,'lib-meta'),field('確認範囲',r.scope,'lib-meta'));const links=make('div',undefined,'lib-links');links.append(link('PubMed・原文リンク','https://pubmed.ncbi.nlm.nih.gov/'+r.pmid+'/'));if(r.doi)links.append(link('DOI・出版社','https://doi.org/'+r.doi));if(r.relatedUrl)links.append(link('関連公式資料',r.relatedUrl));a.append(links);root.append(a);}}
  get('mode-essential').onclick=()=>{get('paper-view').hidden=true;get('library-view').hidden=true;get('essential-view').hidden=false;for(const id of ['mode-papers','mode-library','mode-essential']){const on=id==='mode-essential',b=get(id);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}render();};
  get('essential-search').oninput=render;for(const id of ['essential-topic','essential-priority'])get(id).onchange=render;
  get('essential-clear').onclick=()=>{get('essential-search').value='';get('essential-topic').value='all';get('essential-priority').value='all';render();};
})();


// Ver 1.3: curated clinical questions; independent of live API state.
(function initClinicalQuestions(){
  const catalog=[
  {
    "id": "cq01",
    "category": "周術期管理",
    "question": "インプラント埋入前に抗菌薬は必要か？",
    "status": "研究結果に相違あり",
    "answer": "骨造成を伴わない埋入について、2026年Cochraneレビューは予防投与がインプラント失敗を減らす可能性が高いと報告。一方、2024年レビューは健康な患者で明確な早期失敗の減少を示せなかった。",
    "why": "CochraneではRR 0.34（95% CI 0.22–0.53、10研究・1919人）、著者の確実性評価は中等度。2024年レビューではRR 0.66（95% CI 0.30–1.47）。研究の採用条件・検索時期・評価項目を比較する。",
    "scope": "主に骨造成併用のない成人の埋入。2024年レビューは概ね健康な患者。",
    "caution": "国内の指針・施設方針・感染リスク・アレルギー・耐性を確認する。感染治療や感染性心内膜炎予防は別の問題。薬剤・用量・投与期間の一律指示はしない。個別の診療推奨は未確認。",
    "papers": [
      {
        "pmid": "42677885",
        "title": "骨造成を伴わない埋入時の抗菌薬予防投与",
        "year": 2026,
        "role": "2026年Cochraneレビュー"
      },
      {
        "pmid": "39054434",
        "title": "ルーチンの抗菌薬予防投与と早期失敗",
        "year": 2024,
        "role": "異なる結論の比較文献"
      }
    ],
    "sources": [
      {
        "label": "Cochrane公式レビュー",
        "url": "https://www.cochrane.org/evidence/CD004152_what-are-effects-antibiotics-dental-implant-placement-without-addition-bone-tissue-bone-augmentation"
      },
      {
        "label": "2024年レビュー本文",
        "url": "https://doi.org/10.1186/s12903-024-04611-0"
      }
    ],
    "term": "antibiotic prophylaxis",
    "keywords": "抗菌薬 抗生剤 抗生物質 予防投与 感染",
    "checked": "2026-12-07"
  },
  {
    "id": "cq02",
    "category": "インプラント埋入",
    "question": "埋入トルクは高いほどよいのか？",
    "status": "研究上の結論は限定的",
    "answer": "高トルクが通常のトルクより優れていると結論できる十分な証拠はない。",
    "why": "2021年のSRでは50 Ncm以上と未満を比較し、失敗率・辺縁骨レベル・合併症に明確な差を示せなかった。RCTの失敗率の推定には大きな不確実性がある。",
    "scope": "レビューで比較された埋入条件・観察期間の範囲。",
    "caution": "50 Ncmは研究の分類であり推奨目標ではない。骨質、インプラント設計、荷重条件、メーカー指示を考慮。ISQとトルクは同じ指標ではない。個別の診療推奨は未確認。",
    "papers": [
      {
        "pmid": "33764648",
        "title": "高い埋入トルクと失敗・合併症",
        "year": 2021,
        "role": "高トルクの比較レビュー"
      },
      {
        "pmid": "29194944",
        "title": "埋入トルクと共振周波数分析の関係",
        "year": 2018,
        "role": "初期固定の測定指標を学ぶ関連レビュー"
      }
    ],
    "sources": [
      {
        "label": "2021年レビュー抄録",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33764648/"
      }
    ],
    "term": "insertion torque",
    "keywords": "初期固定 ISQ RFA トルク",
    "checked": "2026-12-07"
  },
  {
    "id": "cq03",
    "category": "診断・治療計画",
    "question": "CBCTは術前に何を確認するために使うのか？",
    "status": "学会の臨床推奨",
    "answer": "ADA・AAOMRの2026年共同推奨では、インプラントの術前計画・埋入にCBCTを推奨している。",
    "why": "三次元的な骨形態と重要な解剖構造の関係を評価する。計測精度のレビューでは体動・金属アーチファクト・撮影条件などが精度を低下させ得ると報告。",
    "scope": "インプラントの術前画像診断。診察・既存画像・個別の必要性と合わせて判断。",
    "caution": "米国の推奨であり日本の指針・放射線防護も確認。計測精度は安全性の保証ではない。撮影範囲・線量は必要性に応じて選ぶ。",
    "papers": [
      {
        "pmid": "41500761",
        "title": "ADA・AAOMRの歯科画像診断・CBCT推奨",
        "year": 2026,
        "role": "共同臨床推奨そのもの"
      },
      {
        "pmid": "30328204",
        "title": "術前CBCTの線形計測精度",
        "year": 2018,
        "role": "計測精度に関する関連レビュー"
      }
    ],
    "sources": [
      {
        "label": "ADA・AAOMR 2026共同推奨",
        "url": "https://doi.org/10.1016/j.adaj.2025.10.013"
      },
      {
        "label": "推奨内容の要約（Guideline Central）",
        "url": "https://www.guidelinecentral.com/guideline/4985086/"
      },
      {
        "label": "ITI 計測精度のコンセンサス",
        "url": "https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/accuracy-of-linear-measurements-on-cbct-images-related-to-presurgical-implant-treatment-planning/1819"
      }
    ],
    "term": "CBCT implant planning",
    "keywords": "CT 画像 下顎管 被曝 骨幅",
    "checked": "2026-12-07"
  },
  {
    "id": "cq04",
    "category": "即時埋入・荷重",
    "question": "抜歯即時埋入・即時荷重はどのような症例に適するか？",
    "status": "国際コンセンサス",
    "answer": "ITI 2023では、上顎審美領域の単独歯で好条件が揃う場合、即時埋入・即時修復／荷重（Type 1A）は選択肢となる。",
    "why": "適切な症例選択下で高い生存率が報告されている。ただし外科・補綴双方の複雑な処置であり、経験を要する。",
    "scope": "上顎審美領域の単独歯。術前・術中の評価、適切な埋入位置・初期固定が得られるかなどを検討。",
    "caution": "すべての抜歯窩に一般化しない。骨欠損や初期固定不足などで予定の方法が困難になれば、代替法を検討する。初心者単独での実施を勧める内容ではない。",
    "papers": [
      {
        "pmid": "37750529",
        "title": "第7回ITI：埋入と荷重のプロトコル",
        "year": 2023,
        "role": "ITI Group 5報告そのもの"
      },
      {
        "pmid": "37750515",
        "title": "上顎審美領域単独歯の即時埋入・即時荷重の症例選択",
        "year": 2023,
        "role": "コンセンサスの基礎レビュー"
      }
    ],
    "sources": [
      {
        "label": "ITI 2023 症例選択の公式資料",
        "url": "https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/selection-criteria-for-immediate-implant-placement-and-immediate-loading-for-single-tooth-replacement-in-the-maxillary-esthetic-zone/2305"
      },
      {
        "label": "Group 5コンセンサス原著",
        "url": "https://doi.org/10.1111/clr.14137"
      }
    ],
    "term": "immediate implant placement immediate loading",
    "keywords": "抜歯即時 即時荷重 Type 1A 審美",
    "checked": "2026-12-07"
  },
  {
    "id": "cq05",
    "category": "軟組織管理",
    "question": "インプラント周囲の角化粘膜は何mm必要か？",
    "status": "国際コンセンサス",
    "answer": "2022年DGI/SEPA/Osteologyの報告は角化粘膜幅を日常的に評価し、病的変化を伴う不足例では増大処置を検討できるとしている。",
    "why": "幅が小さいことはプラーク蓄積、炎症、不快感、退縮などと関連するが、周囲粘膜炎発生との一貫したデータはない。",
    "scope": "インプラント支持補綴の患者。粘膜の状態・清掃性・患者の症状を併せて評価。",
    "caution": "一律に2 mmなどを絶対的閾値としたり、全例に移植を勧めたりしない。関連性と因果関係は区別。",
    "papers": [
      {
        "pmid": "35763021",
        "title": "インプラント周囲角化粘膜の意義",
        "year": 2022,
        "role": "コンセンサス報告そのもの"
      },
      {
        "pmid": "23451989",
        "title": "角化粘膜とインプラント周囲の健康",
        "year": 2013,
        "role": "角化粘膜と周囲組織に関する関連レビュー"
      }
    ],
    "sources": [
      {
        "label": "コンセンサス原著・公開抄録",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35763021/"
      }
    ],
    "term": "keratinized mucosa",
    "keywords": "角化歯肉 角化粘膜 軟組織 FGG 移植",
    "checked": "2026-12-07"
  },
  {
    "id": "cq06",
    "category": "適応・禁忌",
    "question": "歯周病の既往がある患者はインプラント治療を受けられるか？",
    "status": "リスク評価の研究",
    "answer": "歯周病既往は失敗や周囲炎のリスク因子と考えられるが、既往だけで一律の禁忌とは判断できない。",
    "why": "2024年の前向きコホートを対象としたレビューは、既往と失敗・周囲炎・辺縁骨吸収との関連を報告した。",
    "scope": "歯周病既往のある患者。活動性の歯周炎と治療後の既往を区別する。",
    "caution": "観察研究であり交絡があり得る。著者による確実性評価は低い。個別の適応判断には歯周状態、清掃性、リスク管理・維持療法などが必要。引用関係は未確認。",
    "papers": [
      {
        "pmid": "38720611",
        "title": "歯周病既往とインプラント失敗・周囲炎",
        "year": 2024,
        "role": "リスク因子の比較レビュー"
      },
      {
        "pmid": "36807599",
        "title": "インプラント周囲疾患の一次予防",
        "year": 2023,
        "role": "予防・リスク管理に関する関連レビュー"
      }
    ],
    "sources": [
      {
        "label": "2024年レビュー抄録",
        "url": "https://pubmed.ncbi.nlm.nih.gov/38720611/"
      },
      {
        "label": "関連指針：EFP S3 2023",
        "url": "https://doi.org/10.1111/jcpe.13823"
      }
    ],
    "term": "history of periodontitis implant failure",
    "keywords": "歯周炎 歯周病 適応 禁忌 リスク",
    "checked": "2026-12-07"
  },
  {
    "id": "cq07",
    "category": "適応・禁忌",
    "question": "糖尿病患者では血糖管理がなぜ重要なのか？",
    "status": "診療ガイドラインの推奨",
    "answer": "EFP S3 2023 R5.5は、糖尿病がありインプラント周囲組織が健康な患者に、周囲組織の健康を保つため血糖管理を推奨している。",
    "why": "Carraらの予防に関するレビューが支持文献。原文ではエビデンスの質は低いと記載されている。",
    "scope": "すでにインプラントがあり、周囲組織が健康な糖尿病患者に対する予防の推奨。",
    "caution": "この推奨を埋入可否のHbA1c閾値や休薬指示に読み替えない。糖尿病の病型、管理状態、合併症を確認し主治医と連携する。",
    "papers": [
      {
        "pmid": "36807599",
        "title": "インプラント周囲疾患の一次予防",
        "year": 2023,
        "role": "R5.5の支持文献"
      },
      {
        "pmid": "34978649",
        "title": "糖尿病とインプラントの治療成績：更新レビュー",
        "year": 2022,
        "role": "糖尿病と治療成績の関連レビュー（引用関係未確認）"
      }
    ],
    "sources": [
      {
        "label": "EFP S3原文・R5.5",
        "url": "https://doi.org/10.1111/jcpe.13823"
      }
    ],
    "term": "diabetes glycemic control",
    "keywords": "糖尿病 血糖 HbA1c",
    "checked": "2026-12-07"
  },
  {
    "id": "cq08",
    "category": "メインテナンス",
    "question": "インプラントのメインテナンスはなぜ必要か？",
    "status": "診療ガイドラインの推奨",
    "answer": "EFP S3 2023 R5.6は周囲組織が健康な患者に定期的な支持的インプラント周囲ケア（SPIC）を推奨している。",
    "why": "Carraら2023のレビューが支持文献で、ガイドライン原文のエビデンスの質は中等度。自宅でのケアと継続受診を重視する。",
    "scope": "インプラント周囲組織が健康な患者の一次予防。",
    "caution": "固定した受診間隔をこの推奨だけから決めない。周囲炎治療後の再発予防は別の推奨を確認し、患者のリスクに応じて計画する。",
    "papers": [
      {
        "pmid": "36807599",
        "title": "インプラント周囲疾患の一次予防",
        "year": 2023,
        "role": "R5.6の支持文献"
      },
      {
        "pmid": "37339881",
        "title": "インプラント周囲炎治療後の再発・進行予防のための支持療法",
        "year": 2023,
        "role": "治療後の支持療法に関する関連レビュー（個別対応未確認）"
      }
    ],
    "sources": [
      {
        "label": "EFP S3原文・R5.6",
        "url": "https://doi.org/10.1111/jcpe.13823"
      }
    ],
    "term": "supportive peri implant care",
    "keywords": "メインテナンス メンテナンス SPIC 支持療法 清掃",
    "checked": "2026-12-07"
  },
  {
    "id": "cq09",
    "category": "インプラント周囲炎",
    "question": "周囲粘膜炎とインプラント周囲炎はどう区別するか？",
    "status": "国際分類コンセンサス",
    "answer": "2017 World Workshop（2018年刊行）では、粘膜炎は軟組織の炎症、周囲炎は炎症に加え進行する支持骨の喪失を伴う病態と整理されている。",
    "why": "BOP、排膿、プロービング深さの変化、画像上の骨レベルを組み合わせて評価する。",
    "scope": "日常診療の周囲疾患の診断分類。ベースラインの臨床・画像所見が得られる場合は比較する。",
    "caution": "BOP単独で周囲炎と確定しない。初期骨リモデリングや既存の骨欠損を区別。基準資料がない場合の定義も原文で確認する。",
    "papers": [
      {
        "pmid": "29926955",
        "title": "インプラント周囲疾患の国際分類",
        "year": 2018,
        "role": "国際分類コンセンサスそのもの"
      },
      {
        "pmid": "36802083",
        "title": "周囲粘膜炎に対する非外科的な機械的・物理的治療",
        "year": 2023,
        "role": "粘膜炎治療の関連レビュー"
      }
    ],
    "sources": [
      {
        "label": "2018年国際分類の原著抄録",
        "url": "https://pubmed.ncbi.nlm.nih.gov/29926955/"
      },
      {
        "label": "関連指針：EFP S3",
        "url": "https://doi.org/10.1111/jcpe.13823"
      }
    ],
    "term": "peri implant mucositis peri implantitis diagnosis",
    "keywords": "粘膜炎 周囲炎 BOP 骨吸収 診断",
    "checked": "2026-12-07"
  },
  {
    "id": "cq10",
    "category": "インプラント周囲炎",
    "question": "インプラント周囲炎は最初から外科治療すべきか？",
    "status": "診療ガイドラインの推奨",
    "answer": "EFP S3 2023 R7.1は、保存可能で受容できるインプラント・補綴装置を対象に、非外科治療から開始して再評価し、必要に応じ外科治療または支持療法へ進むことを推奨している。",
    "why": "段階的にバイオフィルム・炎症を管理する考え方。骨再建療法のレビューでは12か月の臨床指標についてアクセスフラップより明確な改善を示せなかった。",
    "scope": "保存を目指せる周囲炎の症例。非外科治療後の反応を評価する。",
    "caution": "すべてのインプラントを保存すべきという意味ではない。動揺、欠損形態、補綴の修正可能性、患者希望を評価。R7.1は専門家合意に基づく推奨で、骨再建のレビューはR8.9等の支持文献でありR7.1の直接根拠ではない。",
    "papers": [
      {
        "pmid": "37143407",
        "title": "周囲炎の非外科的治療における補助療法",
        "year": 2023,
        "role": "非外科治療の補助療法・関連レビュー（R7.9等）"
      },
      {
        "pmid": "36635029",
        "title": "周囲炎に対する骨再建療法",
        "year": 2023,
        "role": "骨再建の支持文献（R8.9等）"
      }
    ],
    "sources": [
      {
        "label": "EFP S3原文・R7.1／R8.9",
        "url": "https://doi.org/10.1111/jcpe.13823"
      }
    ],
    "term": "peri implantitis non surgical surgical treatment",
    "keywords": "周囲炎 外科 非外科 デブライドメント GBR 骨再建",
    "checked": "2026-12-07"
  },
{
  "id": "cq11",
  "category": "基礎・長期予後",
  "question": "インプラントは10年後もどのくらい残っているのか？",
  "status": "研究上の結論は限定的",
  "answer": "長期生存率は高いが、インプラントが残っていることと、合併症がなく健康であることは同じではない。",
  "why": "2019年のSRではインプラント単位の10年生存率は96.4%（95% CI 95.2–97.5%）。脱落を考慮した感度分析では93.2%。2021年のコホートでは10年生存率がインプラント単位96.8%、患者単位92.5%と異なった。",
  "scope": "レビュー・コホートに含まれたインプラント治療患者の集団成績。",
  "caution": "個人の予後を保証しない。脱落、複数埋入、補綴の再治療、周囲炎などを区別する。",
  "papers": [
    {
      "pmid": "30904559",
      "title": "インプラントの10年生存率",
      "year": 2019,
      "role": "主な根拠文献"
    },
    {
      "pmid": "33768695",
      "title": "約1万本のインプラントの最長22年追跡",
      "year": 2021,
      "role": "比較・補足文献（個別の指針引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2019年：インプラントの10年生存率（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30904559/"
    },
    {
      "label": "2021年：約1万本のインプラントの最長22年追跡（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/33768695/"
    }
  ],
  "term": "long term implant survival",
  "keywords": "生存率 成功率 10年 予後 CSR",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq12",
  "category": "適応・禁忌",
  "question": "喫煙はインプラントの早期失敗に関係するか？",
  "status": "リスク評価の研究",
  "answer": "喫煙は早期インプラント失敗のリスク増加と関連する。",
  "why": "2024年の観察研究のSRでは、21コホートのインプラント単位解析で喫煙者の早期失敗のオッズ比は2.59（95% CI 2.08–3.23）。",
  "scope": "喫煙者と非喫煙者の比較。",
  "caution": "ORは絶対リスクやリスク比ではない。交絡があり、禁煙期間の最適値はこの研究だけでは決められない。禁煙支援と患者別のリスク評価を行う。",
  "papers": [
    {
      "pmid": "39393606",
      "title": "喫煙と早期インプラント失敗",
      "year": 2024,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2024年：喫煙と早期インプラント失敗（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/39393606/"
    }
  ],
  "term": "smoking early implant failure",
  "keywords": "喫煙 タバコ 禁煙 早期失敗",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq13",
  "category": "適応・禁忌",
  "question": "高齢であることだけでインプラント治療の禁忌になるか？",
  "status": "研究上の結論は限定的",
  "answer": "年齢のみを理由に一律に適応から除外する根拠は乏しい。",
  "why": "2017年のSRは65歳以上の治療成績を評価し、高齢者でも予測可能な長期治療の選択肢となると結論した。",
  "scope": "研究対象となった65歳以上の患者。",
  "caution": "選択された患者の成績であり、フレイル、認知機能、全身状態、清掃・通院能力、将来の介護を考慮する。",
  "papers": [
    {
      "pmid": "27273468",
      "title": "高齢者のインプラント治療成績",
      "year": 2017,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2017年：高齢者のインプラント治療成績（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/27273468/"
    }
  ],
  "term": "elderly dental implant survival",
  "keywords": "高齢者 年齢 フレイル 介護",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq14",
  "category": "適応・禁忌",
  "question": "骨吸収抑制薬を使用している患者はインプラント治療を受けられるか？",
  "status": "国際コンセンサス",
  "answer": "骨粗鬆症治療中の患者を対象とする2025年の国際タスクフォースは、埋入前の骨吸収抑制薬の中止は不要とする弱い推奨を示した。",
  "why": "同報告の推奨根拠の質は非常に低い。骨粗鬆症患者のインプラント成績とMRONJを検討したものである。",
  "scope": "骨粗鬆症に対する骨吸収抑制療法。悪性腫瘍の骨転移等への高用量治療とは区別する。",
  "caution": "MRONJリスクがゼロという意味ではない。国内指針、薬剤・投与目的・期間、併存疾患を確認し、処方医と協議する。自己判断で中止・延期しない。",
  "papers": [
    {
      "pmid": "40335186",
      "title": "骨粗鬆症の骨吸収抑制薬とインプラント",
      "year": 2025,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2025年：骨粗鬆症の骨吸収抑制薬とインプラント（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/40335186/"
    }
  ],
  "term": "antiresorptive osteoporosis implant osteonecrosis",
  "keywords": "骨粗鬆症 BP ビスホスホネート デノスマブ MRONJ 休薬",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq15",
  "category": "診断・治療計画",
  "question": "サージカルガイドを使えば計画通りの位置に埋入できるか？",
  "status": "国際コンセンサス",
  "answer": "静的ガイド手術でも計画位置と実際の埋入位置には誤差が残る。",
  "why": "2018年のSRでは平均誤差が入口部1.2 mm、先端部1.4 mm、角度3.5度。ITI公式コンセンサスでも位置・角度の偏差が示されている。",
  "scope": "静的コンピューター支援インプラント手術の臨床研究。",
  "caution": "平均値は最大誤差や安全域を意味しない。画像・登録・ガイド適合・術中確認が必要で、ガイドが神経損傷等を必ず防ぐわけではない。",
  "papers": [
    {
      "pmid": "30328191",
      "title": "静的ガイド手術の精度",
      "year": 2018,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2018年：静的ガイド手術の精度（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30328191/"
    },
    {
      "label": "ITI公式コンセンサス：静的ガイド手術の精度",
      "url": "https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/accuracy-of-static-computer-aided-implant-surgery/1820"
    }
  ],
  "term": "static computer assisted guided implant surgery accuracy",
  "keywords": "サージカルガイド ガイド手術 埋入精度 デジタル sCAIS",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録・ITI公式資料の検索表示（全文未確認）"
},
{
  "id": "cq16",
  "category": "骨造成・GBR",
  "question": "垂直的骨造成は骨が多く増える術式ほどよいのか？",
  "status": "研究上の結論は限定的",
  "answer": "骨増大量だけで術式の優劣は決められない。増大量と合併症の両方を評価する必要がある。",
  "why": "2019年のSRは複数術式で垂直的骨増大が可能だが合併症も生じると報告。2023年のネットワークメタ解析では増大量の大きい術式ほど治癒合併症の頻度が高い傾向が報告された。",
  "scope": "垂直的歯槽堤欠損の造成術を比較した研究。",
  "caution": "欠損形態・必要骨量・術者経験・患者負担・代替補綴を検討する。間接比較を含み、特定の術式が全例で最善とはいえない。",
  "papers": [
    {
      "pmid": "30667522",
      "title": "垂直的歯槽堤増大術の有効性",
      "year": 2019,
      "role": "主な根拠文献"
    },
    {
      "pmid": "37495541",
      "title": "垂直的骨欠損に対する術式比較",
      "year": 2023,
      "role": "比較・補足文献（個別の指針引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2019年：垂直的歯槽堤増大術の有効性（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30667522/"
    },
    {
      "label": "2023年：垂直的骨欠損に対する術式比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37495541/"
    }
  ],
  "term": "vertical ridge augmentation complications",
  "keywords": "垂直的GBR 骨造成 骨増大 メンブレン 露出",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq17",
  "category": "サイナスリフト",
  "question": "上顎臼歯部の骨高が不足すると必ずサイナスリフトが必要か？",
  "status": "研究上の結論は限定的",
  "answer": "限られた骨高の上顎臼歯部では、条件によりショートインプラントが代替となり得る。",
  "why": "2024年の多施設RCTは残存骨高5–7 mmの症例で6 mmと洞底挙上併用11–15 mmを比較。10年時の患者単位生存率は96.0%対100%（p=0.24）で、著者は短いインプラントを代替として検討できるとした。",
  "scope": "上顎臼歯部、単冠補綴、研究で選択された残存骨高・治療条件。",
  "caution": "有意差なしは同等性の証明ではない。追跡脱落21%。残存骨高5 mm未満等への外挿、特定の長さの一律推奨はしない。",
  "papers": [
    {
      "pmid": "38296249",
      "title": "ショートインプラントと上顎洞底挙上併用の10年比較",
      "year": 2024,
      "role": "主な根拠文献"
    },
    {
      "pmid": "35806845",
      "title": "ショートインプラントと洞底挙上併用の5年比較",
      "year": 2022,
      "role": "比較・補足文献（個別の指針引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2024年：ショートインプラントと上顎洞底挙上併用の10年比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38296249/"
    },
    {
      "label": "2022年：ショートインプラントと洞底挙上併用の5年比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/35806845/"
    }
  ],
  "term": "short implants sinus floor elevation",
  "keywords": "上顎洞底挙上 サイナスリフト ショートインプラント 残存骨高",
  "checked": "2026-12-08",
  "review": "2024年RCTのPubMed抄録本文・2022年SRの検索表示（全文未確認）"
},
{
  "id": "cq18",
  "category": "インプラント補綴",
  "question": "スクリュー固定式とセメント固定式はどちらがよいか？",
  "status": "研究上の結論は限定的",
  "answer": "固定方式には異なる利点・合併症があり、どちらかが一律に優れるとは言えない。",
  "why": "2012年のSRでは両固定法が臨床結果に異なる影響を与え、明確な優劣は認められないと結論。ITIの関連コンセンサスも生物学的・技術的合併症を扱う。",
  "scope": "単冠・複数歯のインプラント支持固定性補綴を含む研究。",
  "caution": "セメント残留、アクセスホール位置、撤去・修理のしやすさ、補綴設計を評価する。古い研究であり、新しい材料や設計の研究も確認する。",
  "papers": [
    {
      "pmid": "23062142",
      "title": "セメント固定式とスクリュー固定式の比較",
      "year": 2012,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2012年：セメント固定式とスクリュー固定式の比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/23062142/"
    },
    {
      "label": "ITI公式コンセンサス：固定性補綴の固定方式",
      "url": "https://academy.iti.org/academy/consensus-database/consensus-statement/-/consensus/clinical-performance-of-screw-versus-cement-retained-implant-supported-fixed-reconstructions/1306?recFrom=10801&recFromId=1316"
    }
  ],
  "term": "cement screw retained implant prosthesis",
  "keywords": "スクリュー固定 セメント固定 補綴 上部構造",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録・ITI公式資料の検索表示（全文未確認）"
},
{
  "id": "cq19",
  "category": "周術期管理",
  "question": "インプラント手術後の疼痛はどのように管理するか？",
  "status": "研究上の結論は限定的",
  "answer": "短期間の鎮痛薬使用は術後疼痛の軽減に役立つ可能性がある。",
  "why": "2021年のRCTを対象としたSR・メタ解析では、インプラント手術後の疼痛に短期間の鎮痛薬が有効となり得ると結論した。",
  "scope": "研究対象となったインプラント手術後の疼痛。",
  "caution": "薬剤の選択・用量・期間は個別に判断し、腎・肝機能、消化管障害、抗血栓薬、アレルギー等を確認する。増悪する疼痛では感染等の原因を評価する。",
  "papers": [
    {
      "pmid": "33839939",
      "title": "インプラント手術後の疼痛管理",
      "year": 2021,
      "role": "主な根拠文献"
    }
  ],
  "sources": [
    {
      "label": "2021年：インプラント手術後の疼痛管理（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/33839939/"
    }
  ],
  "term": "postoperative pain analgesia dental implant surgery",
  "keywords": "術後疼痛 鎮痛薬 NSAIDs アセトアミノフェン",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq20",
  "category": "周術期管理",
  "question": "抗凝固薬・抗血小板薬を服用中の患者は一律に休薬すべきか？",
  "status": "研究結果に相違あり",
  "answer": "一律の休薬は適切でない。出血と血栓塞栓症の双方を考慮し、薬剤・手術侵襲に応じた管理が必要。",
  "why": "2023年のSRは局所止血を用いた抗凝固療法継続時に出血増加を明確に示せなかった。一方、2025年のSRは抗血栓療法と術後出血増加の関連を報告した。",
  "scope": "インプラント埋入を受ける抗血栓療法中の成人。薬剤や術式の異なる研究を含む。",
  "caution": "観察研究や研究間差があり、薬剤別の休薬・継続基準を直接導くことはできない。国内の最新指針、腎機能、適応疾患、併用薬、手術侵襲、局所止血計画を確認し処方医と連携する。自己判断で休薬しない。",
  "papers": [
    {
      "pmid": "35763663",
      "title": "抗凝固薬・抗血小板薬と埋入手術時の出血",
      "year": 2023,
      "role": "主な根拠文献"
    },
    {
      "pmid": "41503325",
      "title": "抗血栓療法中のインプラント埋入後出血",
      "year": 2025,
      "role": "比較・補足文献（個別の指針引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：抗凝固薬・抗血小板薬と埋入手術時の出血（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/35763663/"
    },
    {
      "label": "2025年：抗血栓療法中のインプラント埋入後出血（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/41503325/"
    },
    {
      "label": "2025年SR公開全文ページ",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12772935/"
    }
  ],
  "term": "dental implant surgery antithrombotic bleeding",
  "keywords": "抗血栓薬 抗凝固薬 抗血小板薬 DOAC ワルファリン 出血 休薬",
  "checked": "2026-12-08",
  "review": "PubMed公開抄録・公開全文ページの検索表示（全文吟味未実施）"
},
{
  "id": "cq21",
  "category": "骨造成・GBR",
  "question": "水平的骨造成ではGBRとリッジスプリットのどちらを選ぶべきか？",
  "status": "研究上の結論は限定的",
  "answer": "必要な骨幅、残存骨形態、合併症や患者負担から選択する。骨増大量だけでは決まらない。",
  "why": "2024年SRの各術式の統合推定骨増大量はGBR約4.04 mm、リッジスプリット約3.66 mm、osseodensification約2.15 mm。",
  "scope": "水平的歯槽堤不足を対象とする臨床研究。",
  "caution": "各術式の初期骨幅・症例選択が異なる。数値を直接比較試験の結果や個人の獲得骨量とみなさない。",
  "papers": [
    {
      "pmid": "39161939",
      "title": "水平的骨造成の術式比較",
      "year": 2024,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2024年：水平的骨造成の術式比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/39161939/"
    }
  ],
  "term": "horizontal ridge augmentation guided bone regeneration ridge split",
  "keywords": "水平的GBR リッジスプリット 骨幅 骨造成 OD",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未確認）"
},
{
  "id": "cq22",
  "category": "骨造成・GBR",
  "question": "抜歯窩保存（ARP）は行う意味があるのか？",
  "status": "研究上の結論は限定的",
  "answer": "非臼歯部の抜歯後に歯槽堤と軟組織の形態を保つ目的で検討できる。",
  "why": "2024年SRは早期埋入と比較し、短期の骨幅・高さや軟組織形態への利点を報告した。別のRCTの二次解析でも追加GBRの必要性が少なかった。",
  "scope": "非臼歯の単独欠損部位。",
  "caution": "骨吸収を完全に防ぐ処置ではない。臼歯や大きな骨欠損、長期生存率への外挿は避け、感染・骨壁・埋入予定を評価する。",
  "papers": [
    {
      "pmid": "38850092",
      "title": "抜歯窩保存と早期埋入の比較",
      "year": 2024,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2024年：抜歯窩保存と早期埋入の比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38850092/"
    },
    {
      "label": "関連RCT二次解析（PubMed・必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38105498/"
    }
  ],
  "term": "alveolar ridge preservation early implant placement",
  "keywords": "抜歯窩保存 ソケットプリザベーション ARP 骨吸収",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq23",
  "category": "軟組織管理",
  "question": "結合組織移植などの軟組織増大は何のために行うのか？",
  "status": "研究上の結論は限定的",
  "answer": "粘膜の厚さや角化粘膜の幅など、改善したい対象に応じて検討する。",
  "why": "2018年SRでは自家移植による角化粘膜幅の増大と炎症指標・骨レベルの改善、粘膜厚の増大と辺縁骨吸収の減少が報告された。",
  "scope": "部分欠損・全部欠損患者のインプラント周囲軟組織増大。",
  "caution": "角化粘膜幅と粘膜厚は別の評価項目。代理指標の改善を周囲炎予防や長期生存率の保証と混同しない。採取部位の負担も考慮。",
  "papers": [
    {
      "pmid": "29498129",
      "title": "軟組織増大処置とインプラント周囲の健康",
      "year": 2018,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2018年：軟組織増大処置とインプラント周囲の健康（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/29498129/"
    }
  ],
  "term": "soft tissue augmentation connective tissue graft",
  "keywords": "CTG FGG 結合組織移植 遊離歯肉移植 粘膜厚",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq24",
  "category": "インプラント埋入",
  "question": "骨頂レベルと骨頂下埋入はどちらがよいのか？",
  "status": "研究上の結論は限定的",
  "answer": "埋入深度を一律に決めず、インプラント設計・軟組織・補綴計画を合わせて判断する。",
  "why": "2022年SRは骨頂レベルと骨頂下埋入を辺縁骨吸収・生存率・軟組織指標で比較。2023年の分割口腔RCTでは特定の接合設計で骨頂下群の辺縁骨吸収が少なく、プロービング深さは大きかった。",
  "scope": "骨頂・骨頂下埋入を比較した研究、補足RCTは臼歯部・特定の接合設計。",
  "caution": "補足RCTは荷重後1年の評価であり、他のインプラント設計・部位へ外挿しない。埋入深度の一律のmm指定を導かない。",
  "papers": [
    {
      "pmid": "33358610",
      "title": "歯槽骨頂レベルと骨頂下埋入の比較",
      "year": 2022,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2022年：歯槽骨頂レベルと骨頂下埋入の比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/33358610/"
    },
    {
      "label": "2023年分割口腔RCT（必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37259774/"
    }
  ],
  "term": "crestal subcrestal implant placement depth",
  "keywords": "埋入深度 骨頂 骨頂下 サブクレスタル",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq25",
  "category": "周術期管理",
  "question": "下顎臼歯部の埋入で下歯槽神経損傷を避けるために何を確認するか？",
  "status": "リスク評価の研究",
  "answer": "下顎管などの解剖学的構造と計画埋入位置を三次元で評価し、計測・術中の誤差を考慮する。",
  "why": "2025年SRは下顎管に近い埋入と知覚異常の関連を検討し、近接部位で高い発生率を報告した。",
  "scope": "下顎インプラント埋入と神経症状に関する研究。",
  "caution": "単一の距離を安全保証としない。オトガイ孔や前方ループ、画像精度、器具・ガイドの誤差を評価。術後に新規知覚異常があれば早期に指導医・専門医へ相談する。",
  "papers": [
    {
      "pmid": "40192114",
      "title": "インプラント埋入と下歯槽神経損傷",
      "year": 2025,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    },
    {
      "pmid": "30328204",
      "title": "術前CBCTの線形計測精度",
      "year": 2018,
      "role": "関連・補足文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2025年：インプラント埋入と下歯槽神経損傷（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/40192114/"
    },
    {
      "label": "2018年：術前CBCTの線形計測精度（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30328204/"
    }
  ],
  "term": "inferior alveolar nerve injury implant mandibular canal",
  "keywords": "下歯槽神経 下顎管 オトガイ孔 知覚異常 神経損傷 CBCT",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq26",
  "category": "サイナスリフト",
  "question": "経歯槽頂法と側方アプローチはどう選び分けるのか？",
  "status": "研究上の結論は限定的",
  "answer": "残存骨高だけで決めず、必要な挙上量、洞の解剖、骨幅、初期固定、術者経験を考慮する。",
  "why": "2023年SRの残存骨高6 mm以下での比較（7 RCT）では生存率・洞粘膜穿孔・辺縁骨吸収に有意差がなかった。経歯槽頂法の統合生存率は術後1年以上で96.5%。",
  "scope": "残存骨高6 mm以下の研究で選択された症例。",
  "caution": "個別研究のバイアスリスクは高い。差が有意でないことは同等性の証明ではない。極端に少ない残存骨などへ一律適用しない。",
  "papers": [
    {
      "pmid": "37548090",
      "title": "経歯槽頂法と側方アプローチの比較",
      "year": 2023,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：経歯槽頂法と側方アプローチの比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37548090/"
    }
  ],
  "term": "transcrestal lateral sinus floor augmentation",
  "keywords": "サイナスリフト ソケットリフト 経歯槽頂 側方 ラテラルウィンドウ",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未確認）"
},
{
  "id": "cq27",
  "category": "インプラント埋入",
  "question": "プラットフォームスイッチングにはどんな意味があるのか？",
  "status": "研究上の結論は限定的",
  "answer": "インプラントより狭いアバットメントを接続する設計で、辺縁骨の維持に寄与する可能性がある。",
  "why": "3年以上追跡したRCTの2021年メタ解析は、プラットフォームマッチングに比べ辺縁骨吸収が少ないと報告した。",
  "scope": "プラットフォームスイッチングとマッチングの比較研究。",
  "caution": "接合設計、埋入深度、粘膜厚などが影響する。骨レベルの差を失敗率低下や周囲炎予防の確証としない。",
  "papers": [
    {
      "pmid": "34698714",
      "title": "プラットフォームスイッチングの3年以上の成績",
      "year": 2021,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2021年：プラットフォームスイッチングの3年以上の成績（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/34698714/"
    }
  ],
  "term": "platform switching marginal bone loss implant",
  "keywords": "プラットフォームスイッチング PS アバットメント 辺縁骨",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq28",
  "category": "インプラント補綴",
  "question": "単独インプラントの補綴物が残っていれば成功と言えるか？",
  "status": "研究上の結論は限定的",
  "answer": "残存だけでは不十分。生物学的・技術的・審美的合併症と患者の満足度も評価する。",
  "why": "2012年SRは5年の累積軟組織合併症率7.1%（95% CI 4.4–11.3%）、2 mmを超える骨喪失5.2%（95% CI 3.1–8.6%）と推定した。",
  "scope": "単冠を支持するインプラントと上部構造の長期研究。",
  "caution": "古い材料・接合設計を含む集団の推定値。合併症は重複し得るため単純加算しない。現在の材料や個人の予後にそのまま適用しない。",
  "papers": [
    {
      "pmid": "23062124",
      "title": "インプラント支持単冠の生存率と合併症",
      "year": 2012,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2012年：インプラント支持単冠の生存率と合併症（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/23062124/"
    }
  ],
  "term": "implant supported single crown survival complications",
  "keywords": "単冠 単独歯 補綴 成功率 生存率 合併症",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq29",
  "category": "メインテナンス",
  "question": "インプラント周囲炎の治療後も支持療法は必要か？",
  "status": "診療ガイドラインの推奨",
  "answer": "EFP S3 2023 R5.11は、周囲炎の再発・インプラント喪失を減らすため支持療法を推奨している。",
  "why": "原文の推奨はGrade A、エビデンスの質は低（間接的）。Stieschらの2023年SRでは治療後の組織安定性に大きなばらつきがあった。",
  "scope": "インプラント周囲炎治療後の再発予防。",
  "caution": "治療後にも再発し得る。間隔はR5.12と患者・補綴・インプラントのリスクを踏まえて決め、一次予防のCQ08とは区別する。",
  "papers": [
    {
      "pmid": "37339881",
      "title": "インプラント周囲炎治療後の再発・進行予防のための支持療法",
      "year": 2023,
      "role": "EFP S3 R5.11の支持文献（原文で確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：インプラント周囲炎治療後の再発・進行予防のための支持療法（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37339881/"
    },
    {
      "label": "EFP S3原文 R5.11–5.12",
      "url": "https://doi.org/10.1111/jcpe.13823"
    }
  ],
  "term": "supportive peri implant care recurrence peri implantitis",
  "keywords": "周囲炎 再発 支持療法 SPIC メインテナンス",
  "checked": "2026-12-09",
  "review": "EFP S3原文R5.11・R5.12該当箇所とPubMed公開抄録の検索表示（全文吟味未実施）"
},
{
  "id": "cq30",
  "category": "即時埋入・荷重",
  "question": "感染のある抜歯窩にも即時埋入してよいのか？",
  "status": "研究上の結論は限定的",
  "answer": "感染がある場合は無条件に即時埋入できるとは言えない。感染の状態、骨壁、初期固定、症例選択を評価する。",
  "why": "2019年SRは感染部位の即時埋入で失敗リスク増加（RR 2.99、95% CI 1.04–8.56）を報告。2026年スコーピングレビューは感染定義・処置の異質性などから統一した方法を推奨できないとした。",
  "scope": "感染・非感染抜歯窩への即時埋入を検討した研究。",
  "caution": "感染の種類や程度、比較群、症例選択が異なる。急性感染や感染制御が困難な症例へ外挿せず、待時埋入を含めて指導医と判断する。",
  "papers": [
    {
      "pmid": "31232386",
      "title": "感染部位と非感染部位への即時埋入",
      "year": 2019,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2019年：感染部位と非感染部位への即時埋入（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/31232386/"
    },
    {
      "label": "2026年スコーピングレビュー（必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/42367104/"
    }
  ],
  "term": "immediate implant placement infected extraction sockets",
  "keywords": "感染 抜歯窩 根尖病変 即時埋入",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq31",
  "category": "インプラント周囲炎",
  "question": "インプラント埋入後の辺縁骨吸収はどこまで正常なのか？",
  "status": "国際分類コンセンサス",
  "answer": "初期治癒に伴う骨改造と、その後の炎症に伴う進行性骨喪失を区別する。単一のmm値だけで正常とは判断しない。",
  "why": "2018年AAP/EFP国際分類では、初期治癒後の追加骨喪失、炎症所見、ベースラインからのプロービング深さの増加を周囲炎の診断で重視する。",
  "scope": "インプラント周囲組織の健康・疾患の診断。",
  "caution": "補綴装着後の基準となる画像・プロービング記録と比較する。初期骨改造にも個体差があり、炎症・進行を見逃さない。CQ09も参照。",
  "papers": [
    {
      "pmid": "29926955",
      "title": "インプラント周囲疾患の国際分類",
      "year": 2018,
      "role": "AAP/EFP 2017 World Workshop国際分類報告そのもの"
    }
  ],
  "sources": [
    {
      "label": "2018年：インプラント周囲疾患の国際分類（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/29926955/"
    },
    {
      "label": "2018年診断定義の詳細（必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/29926496/"
    }
  ],
  "term": "peri implant marginal bone loss initial healing diagnosis",
  "keywords": "辺縁骨吸収 骨改造 リモデリング BOP ベースライン",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq32",
  "category": "サイナスリフト",
  "question": "上顎洞粘膜が穿孔するとインプラントの治療成績に影響するか？",
  "status": "研究上の結論は限定的",
  "answer": "穿孔は重要な合併症だが、修復後の生存率が必ず低下するとは限らない。穿孔の状態と修復可能性を評価する。",
  "why": "2022年SR（74研究、4411件の洞底挙上）は側方法で穿孔・上顎洞炎が多いと報告。2024年メタ解析では修復された穿孔群と非穿孔群のインプラント生存率に有意差がなかった。",
  "scope": "上顎洞底挙上術。2024年の比較は側方法で穿孔を修復した症例。",
  "caution": "修復可能な症例での結果を未修復・大きな穿孔や感染症例に外挿しない。有意差なしは同等性の証明ではない。術中は指導医に相談し、手術延期も含め判断。",
  "papers": [
    {
      "pmid": "35737681",
      "title": "上顎洞底挙上の合併症と管理",
      "year": 2022,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2022年：上顎洞底挙上の合併症と管理（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/35737681/"
    },
    {
      "label": "2024年穿孔修復後の生存率メタ解析（必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38999315/"
    }
  ],
  "term": "Schneiderian membrane perforation repair sinus floor elevation survival",
  "keywords": "シュナイダー膜 洞粘膜穿孔 上顎洞炎 合併症",
  "checked": "2026-12-09",
  "review": "2022年PubMed抄録本文・2024年公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq33",
  "category": "インプラント周囲炎",
  "question": "インプラント周囲炎に対する骨再建療法は有効なのか？",
  "status": "診療ガイドラインの推奨",
  "answer": "EFP S3 2023では骨内欠損の形態に応じた再建療法を検討する。すべての周囲炎症例でアクセスフラップより優れるわけではない。",
  "why": "Donosら2023年SRは12か月時点でアクセスフラップに対する再建療法の臨床指標の明確な優越性を示せなかった。EFP R8.8は深さ3 mm以上の骨内欠損を優先して検討（Grade B、質：低）、R8.9は移植材±遮断膜を選択肢とする（Grade O、質：低）。",
  "scope": "外科治療が適応となったインプラント周囲炎の骨内欠損。",
  "caution": "骨欠損形態、清掃性、インプラント位置、患者負担を評価する。画像上の骨充填を再オッセオインテグレーションや疾患治癒と同一視しない。",
  "papers": [
    {
      "pmid": "36635029",
      "title": "周囲炎に対する骨再建療法",
      "year": 2023,
      "role": "EFP S3 R8.8・R8.9の支持文献（原文で確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：周囲炎に対する骨再建療法（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/36635029/"
    },
    {
      "label": "EFP S3原文 R8.8–R8.9",
      "url": "https://doi.org/10.1111/jcpe.13823"
    }
  ],
  "term": "peri implantitis reconstructive surgery bone defects access flap",
  "keywords": "骨再建療法 骨再生 周囲炎 骨内欠損 GBR",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文・EFP S3原文R8.8–R8.9（全文吟味未実施）"
},
{
  "id": "cq34",
  "category": "インプラント補綴",
  "question": "ジルコニアとメタルセラミックのインプラント単冠はどちらがよいか？",
  "status": "国際コンセンサス",
  "answer": "材料だけで優劣を決めず、審美性、咬合、補綴設計、技術的合併症を考慮する。",
  "why": "2018年SRの推定5年生存率はメタルセラミック98.3%（95% CI 96.8–99.1）、ジルコニア系97.6%（95% CI 94.3–99.0）。ITI 2018コンセンサスも両者の5年生存率は類似とした。",
  "scope": "インプラント支持単冠。2018年の材料・製作法を含む。",
  "caution": "この推定値は個々の材料・患者に対する直接比較の保証ではない。前装型ジルコニアと現在のモノリシックジルコニアを混同しない。",
  "papers": [
    {
      "pmid": "30328190",
      "title": "ジルコニア系とメタルセラミックのインプラント支持単冠",
      "year": 2018,
      "role": "ITI 2018コンセンサスと関連するSR（個別引用箇所は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2018年：ジルコニア系とメタルセラミックのインプラント支持単冠（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/30328190/"
    },
    {
      "label": "ITI 2018公式コンセンサス",
      "url": "https://academy.iti.org/academy/consensus-database/consensus-statement/-/consensus/survival-and-complication-rates-of-zirconia-ceramic-and-metal-ceramic-single-implant-supported-crowns/1804?recFrom=10801&recFromId=1803"
    }
  ],
  "term": "zirconia metal ceramic implant supported single crowns survival complications",
  "keywords": "ジルコニア メタルセラミック 単冠 チッピング 補綴材料",
  "checked": "2026-12-09",
  "review": "PubMed公開抄録・ITI公式コンセンサスの検索表示（全文未確認）"
},
{
  "id": "cq35",
  "category": "適応・禁忌",
  "question": "天然歯の保存と抜歯後のインプラント治療はどう選択するか？",
  "status": "研究上の結論は限定的",
  "answer": "長期的に保存が見込める天然歯は保存を検討し、予後不良の歯では欠損補綴を含め選択肢を比較する。",
  "why": "2026年アンブレラレビューは歯内療法による保存とインプラント補綴の成績を比較した。両者の患者報告アウトカムは良好だったが、一貫した優越性は確認されず、レビューの方法論的質にも問題があった。",
  "scope": "歯内療法で保存するかインプラント支持補綴で置換するかを検討する歯。",
  "caution": "間接比較の生存率を直接比較とみなさない。修復可能性、残存歯質、歯周支持、破折、患者希望・費用等を評価する。抜歯ありきの治療計画にしない。",
  "papers": [
    {
      "pmid": "43002373",
      "title": "天然歯の歯内療法による保存とインプラント補綴の比較",
      "year": 2026,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2026年：天然歯の歯内療法による保存とインプラント補綴の比較（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/43002373/"
    }
  ],
  "term": "natural tooth retention endodontic treatment implant supported prostheses",
  "keywords": "天然歯保存 根管治療 歯内療法 抜歯 治療計画",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未確認）"
},
{
  "id": "cq36",
  "category": "サイナスリフト",
  "question": "上顎洞底挙上では必ず骨補填材を使用する必要があるか？",
  "status": "研究上の結論は限定的",
  "answer": "骨補填材を使わない方法も症例によって選択肢となる。残存骨による初期固定などが重要。",
  "why": "2025年のRCTのレビューは残存骨高が十分な固定を得られる場合、骨補填材を用いないオステオトーム法を選択肢とした。2024年のRCTメタ解析では両群の生存率は高く、骨補填材使用群で洞内骨増大量が多かった。",
  "scope": "上顎洞底挙上とインプラント埋入を比較した選択症例。",
  "caution": "洞内骨増大量と長期生存率は別の指標。残存骨量、洞の形態、手術法、追跡期間の違いを考慮し、一律に骨補填なしを適用しない。",
  "papers": [
    {
      "pmid": "39859086",
      "title": "上顎洞底挙上における骨補填の有無",
      "year": 2025,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2025年：上顎洞底挙上における骨補填の有無（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/39859086/"
    },
    {
      "label": "2024年RCTメタ解析（必読集未登録）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38757030/"
    }
  ],
  "term": "sinus floor elevation graftless bone graft randomized",
  "keywords": "骨補填材 骨移植なし グラフトレス オステオトーム",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq37",
  "category": "インプラント補綴",
  "question": "無歯顎では固定性全顎補綴とオーバーデンチャーのどちらがよいか？",
  "status": "研究上の結論は限定的",
  "answer": "両方式とも患者報告アウトカムを改善し得る。固定性、清掃性、費用、維持管理と患者の希望を比較する。",
  "why": "2023年SR（28研究、1457人）では両方式の患者報告アウトカムの改善に有意な群間差がなく、安定性の評価では固定性全顎補綴が有利だった。",
  "scope": "無歯顎患者のインプラント支持固定性全顎補綴とインプラントオーバーデンチャー。",
  "caution": "群間差なしは同等性の証明ではない。骨量・顎間関係・清掃能力、手術侵襲、修理や介護時の管理も評価する。",
  "papers": [
    {
      "pmid": "37750530",
      "title": "固定性全顎補綴とオーバーデンチャーの患者報告アウトカム",
      "year": 2023,
      "role": "第7回ITIの関連SR（既存必読集の関連情報。今回個別引用箇所は未再確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：固定性全顎補綴とオーバーデンチャーの患者報告アウトカム（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37750530/"
    }
  ],
  "term": "edentulous implant fixed complete denture overdenture patient reported outcomes",
  "keywords": "無歯顎 固定性全顎補綴 オーバーデンチャー IOD PROMs",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未確認）"
},
{
  "id": "cq38",
  "category": "周術期管理",
  "question": "頭頸部放射線治療歴がある患者にインプラント治療は可能か？",
  "status": "リスク評価の研究",
  "answer": "選択症例で可能な場合があるが、インプラント失敗と放射線性顎骨壊死（ORN）のリスクを専門施設で評価する。",
  "why": "2021年SRは非照射患者の生存率97%（平均追跡37.7か月）、照射患者91.9%（39.8か月）と報告し、照射患者ではORNも生じた。",
  "scope": "頭頸部がん治療後のインプラントを検討する患者。",
  "caution": "照射線量・部位、骨移植、がんの予後、既存の顎骨壊死などが異なる。集団の生存率を個人の安全性に適用しない。放射線治療医・口腔外科専門施設と連携する。",
  "papers": [
    {
      "pmid": "34401944",
      "title": "頭頸部放射線治療後のインプラントと顎骨壊死",
      "year": 2021,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2021年：頭頸部放射線治療後のインプラントと顎骨壊死（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/34401944/"
    }
  ],
  "term": "dental implants irradiated head neck cancer osteoradionecrosis survival",
  "keywords": "放射線治療 頭頸部がん ORN 放射線性顎骨壊死",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未確認）"
},
{
  "id": "cq39",
  "category": "インプラント補綴",
  "question": "上部構造のエマージェンスプロファイルは周囲炎と関係するか？",
  "status": "リスク評価の研究",
  "answer": "過豊隆などによって清掃性が損なわれないように補綴形態を検討する。角度だけで疾患を診断しない。",
  "why": "2023年SRでは一部の研究でエマージェンスアングル30度超、凸型プロファイル等と周囲炎の関連が報告されたが、著者は補綴因子の影響を判断する根拠が不十分と結論した。",
  "scope": "単独インプラント補綴の形態と周囲炎との関連。",
  "caution": "30度は研究上の分類であり絶対的な安全域や治療基準ではない。埋入位置、粘膜形態、清掃性、歯周病既往などの交絡を考慮する。",
  "papers": [
    {
      "pmid": "37642348",
      "title": "単独インプラントの補綴因子と周囲炎",
      "year": 2023,
      "role": "主な根拠文献（指針との個別引用関係は未確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：単独インプラントの補綴因子と周囲炎（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37642348/"
    }
  ],
  "term": "implant emergence angle profile prosthetic factors peri implantitis",
  "keywords": "エマージェンスプロファイル アングル 過豊隆 清掃性",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq40",
  "category": "インプラント周囲炎",
  "question": "周囲炎外科治療時の化学的表面除染は標準的処置より有効か？",
  "status": "診療ガイドラインの推奨",
  "answer": "EFP S3 2023 R8.12は外科治療時の表面除染にクロルヘキシジンや光線力学療法を追加しないことを提案している。",
  "why": "2023年SR（6 RCT）は標準的なデブライドメントを上回る利益を確立できず、全評価項目の確実性は非常に低かった。R8.12の推奨はGrade B（反対方向）、質：非常に低い。",
  "scope": "インプラント周囲炎の外科的治療における補助的表面除染。",
  "caution": "非外科的処置、全身抗菌薬、通常の感染管理の適応とは区別する。特定の除染法を全状況で禁止する意味ではない。薬剤の安全性・適応・国内の承認状況も確認する。",
  "papers": [
    {
      "pmid": "36792071",
      "title": "周囲炎外科治療時の化学的表面除染",
      "year": 2023,
      "role": "EFP S3 R8.12の支持文献（原文で確認）"
    }
  ],
  "sources": [
    {
      "label": "2023年：周囲炎外科治療時の化学的表面除染（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/36792071/"
    },
    {
      "label": "EFP S3原文 R8.12",
      "url": "https://doi.org/10.1111/jcpe.13823"
    }
  ],
  "term": "peri implantitis surgical treatment chemical surface decontamination chlorhexidine photodynamic",
  "keywords": "表面除染 デブライドメント CHX PDT クロルヘキシジン 光線力学療法",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文・EFP S3原文R8.12（全文吟味未実施）"
},
{
  "id": "cq41",
  "category": "インプラント埋入",
  "question": "インプラントが早期に脱落する原因は何か？",
  "status": "リスク評価の研究",
  "answer": "早期失敗は単一の原因では説明できない。初期固定、治癒中の微小動揺、創傷治癒、感染などを総合的に評価する。",
  "why": "2026年のスコーピングレビューは報告された早期失敗の要因を整理し、初期固定・微小動揺・創閉鎖・感染管理の重要性を指摘した。",
  "scope": "埋入後早期の失敗。失敗の定義は研究により異なる。",
  "caution": "要因の整理は個々の原因の確定や因果関係の証明ではない。動揺がある場合は上部構造の緩みかインプラント体の動揺かを鑑別し、指導医と評価する。",
  "papers": [
    {
      "pmid": "42414757",
      "title": "早期インプラント失敗の原因分類",
      "year": 2026,
      "role": "早期失敗の原因を整理したスコーピングレビュー"
    }
  ],
  "sources": [
    {
      "label": "2026年：早期インプラント失敗の原因分類（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/42414757/"
    }
  ],
  "term": "early implant failure OR early implant loss OR osseointegration failure",
  "keywords": "初期固定 骨結合 オッセオインテグレーション 脱落 微小動揺 感染",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）"
},
{
  "id": "cq42",
  "category": "骨造成・GBR",
  "question": "GBR後のメンブレン露出や膿瘍は骨造成の成績に影響するか？",
  "status": "リスク評価の研究",
  "answer": "垂直的GBRでは、メンブレン露出や膿瘍形成が生じた場合に骨増大量が少なくなる傾向が報告されている。",
  "why": "2022年SR・メタ解析（31報）では、合併症のない治癒に対する骨増大量の平均値比は、排膿を伴わない膜露出で0.65（95% CI 0.47–0.91）、膜露出のない膿瘍形成で0.62（0.45–0.85）だった。",
  "scope": "垂直的骨欠損に対するGBR。比較対象は合併症のない治癒。",
  "caution": "平均値比であり失敗率ではない。膜の種類、感染の程度、時期を考慮する。露出や感染を認めた場合は術者と速やかに評価し、一律に膜除去・抗菌薬投与を決めない。",
  "papers": [
    {
      "pmid": "35048503",
      "title": "垂直的GBRの治癒合併症と骨増大量",
      "year": 2022,
      "role": "創傷治癒合併症と骨増大量のSR・メタ解析"
    }
  ],
  "sources": [
    {
      "label": "2022年：垂直的GBRの治癒合併症と骨増大量（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/35048503/"
    }
  ],
  "term": "guided bone regeneration AND (membrane exposure OR abscess OR wound healing)",
  "keywords": "メンブレン 露出 創離開 感染 膿瘍 骨造成 垂直的GBR",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）"
},
{
  "id": "cq43",
  "category": "軟組織管理",
  "question": "埋入部の粘膜の厚さは辺縁骨吸収に関係するか？",
  "status": "研究上の結論は限定的",
  "answer": "埋入時の軟組織厚は初期の辺縁骨レベル変化と関連する可能性がある。",
  "why": "2023年SR・メタ解析は6研究・354本、追跡10–14か月で、軟組織厚2mm以上と2mm未満の群間に初期骨吸収の有意差を報告した。研究間の異質性は大きかった。",
  "scope": "ヒトのRCT・比較臨床試験における埋入時の軟組織厚と短期骨改造。",
  "caution": "粘膜厚と角化粘膜幅は別の指標。2mmは研究の分類値であり、全症例で移植を要する閾値ではない。長期生存や周囲炎予防への効果は別途検討する。",
  "papers": [
    {
      "pmid": "36737243",
      "title": "軟組織厚と辺縁骨レベル",
      "year": 2023,
      "role": "軟組織厚と初期骨吸収のSR・メタ解析"
    }
  ],
  "sources": [
    {
      "label": "2023年：軟組織厚と辺縁骨レベル（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/36737243/"
    }
  ],
  "term": "soft tissue thickness AND (marginal bone loss OR bone remodeling)",
  "keywords": "粘膜厚 軟組織厚 フェノタイプ 辺縁骨吸収 2mm",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）"
},
{
  "id": "cq44",
  "category": "インプラント補綴",
  "question": "アバットメントはチタンとジルコニアのどちらがよいか？",
  "status": "研究上の結論は限定的",
  "answer": "生物学的成績ではチタンとジルコニアの明確な優劣は確認されていない。強度・審美性・設計も考慮して選択する。",
  "why": "2023年SRはRCTの12報を採用。辺縁骨レベルとプロービング深さについて1年・5年時点で明確な群間差を示せなかった。セラミック群のアバットメント破折や前装材のチッピングが技術的な問題として報告された。",
  "scope": "少なくとも1年以上追跡した比較研究の経粘膜アバットメント。",
  "caution": "上部構造の材料とは区別する。有意差がないことは同等性の証明ではなく、全製品・全設計に外挿できない。",
  "papers": [
    {
      "pmid": "37750527",
      "title": "アバットメント材料とインプラント周囲組織",
      "year": 2023,
      "role": "アバットメント材料のRCTを対象にしたSR"
    }
  ],
  "sources": [
    {
      "label": "2023年：アバットメント材料とインプラント周囲組織（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/37750527/"
    }
  ],
  "term": "abutment material AND (titanium OR zirconia)",
  "keywords": "アバットメント チタン ジルコニア 破折 審美",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）"
},
{
  "id": "cq45",
  "category": "インプラント補綴",
  "question": "下顎オーバーデンチャーのインプラント本数とアタッチメントはどう選ぶか？",
  "status": "研究上の結論は限定的",
  "answer": "周囲組織の健康だけで本数・アタッチメントの一律の優劣は決められない。患者の機能、清掃性、維持管理、費用などを考える。",
  "why": "2022年ネットワークメタ解析（28研究・1166人）は、一部の組合せで辺縁骨吸収などの差を認めたが、多くの比較で明確な優劣は示されなかった。",
  "scope": "下顎無歯顎のインプラント支持オーバーデンチャー。",
  "caution": "ネットワークメタ解析には間接比較も含まれる。上顎や固定性補綴へ外挿せず、修理や着脱能力、骨量なども検討する。",
  "papers": [
    {
      "pmid": "34588403",
      "title": "下顎オーバーデンチャーのアタッチメントとインプラント本数",
      "year": 2022,
      "role": "アタッチメントと本数のネットワークメタ解析"
    }
  ],
  "sources": [
    {
      "label": "2022年：下顎オーバーデンチャーのアタッチメントとインプラント本数（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/34588403/"
    }
  ],
  "term": "mandibular overdenture AND (attachment OR implant number)",
  "keywords": "オーバーデンチャー IOD ロケーター バー 磁性アタッチメント 下顎 無歯顎",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）"
},
{
  "id": "cq46",
  "category": "メインテナンス",
  "question": "インプラントのセルフケアと専門的清掃は何を評価するか？",
  "status": "研究上の結論は限定的",
  "answer": "ブラッシングや歯間清掃の実行可能性を確認し、専門的ケアと組み合わせる。出血、プラーク、プロービング深さの推移を評価する。",
  "why": "2024年SRはセルフケアと専門的清掃を通常の処置と比較したRCTを整理した。複数の方法が炎症指標を改善しうるが、単一の器具が全症例で最適とは断定できない。",
  "scope": "機能しているインプラントの支持療法。",
  "caution": "器具の選択は補綴形態・患者の手指機能・アクセス性・材料適合性に応じる。消毒薬の一律の長期使用を推奨するものではない。周囲炎の治療は別に評価する。",
  "papers": [
    {
      "pmid": "39476119",
      "title": "インプラント長期管理のセルフケアと専門的ケア",
      "year": 2024,
      "role": "セルフケアと専門的ケアのSR"
    }
  ],
  "sources": [
    {
      "label": "2024年：インプラント長期管理のセルフケアと専門的ケア（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/39476119/"
    },
    {
      "label": "EFP S3ガイドライン（関連資料）",
      "url": "https://doi.org/10.1111/jcpe.13823"
    }
  ],
  "term": "implant maintenance AND (home care OR professional care OR oral hygiene)",
  "keywords": "セルフケア 歯間ブラシ フロス 清掃 ブラッシング プラーク BOP",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）・PMC抄録の検索表示"
},
{
  "id": "cq47",
  "category": "メインテナンス",
  "question": "固定性全顎インプラント補綴は定期的に取り外す必要があるか？",
  "status": "研究結果に相違あり",
  "answer": "一律に定期取り外しを行う根拠は確立していない。清掃不能、病変の評価、機械的合併症など、必要性に応じて検討する。",
  "why": "2024年SRは年1回以上の取り外しを考慮するよう提案したが、採用11研究に低バイアスリスクの研究はなかった。一方、ACPの2023年声明は、装着したままで十分な清掃ができない場合などを除き、定期的な取り外しに否定的である。",
  "scope": "固定性全顎インプラント補綴の支持療法。ACP声明は特にスクリュー固定性補綴を扱う。",
  "caution": "SRの著者提案は確立された診療ガイドラインではない。着脱による機械的リスクと清掃・診断上の利益を比較する。可撤性補綴とは区別する。",
  "papers": [
    {
      "pmid": "38501398",
      "title": "全顎固定性補綴の取り外しと支持療法",
      "year": 2024,
      "role": "定期取り外しと支持療法に関するSR"
    }
  ],
  "sources": [
    {
      "label": "2024年：全顎固定性補綴の取り外しと支持療法（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38501398/"
    },
    {
      "label": "ACP 2023公式声明",
      "url": "https://www.prosthodontics.org/about-acp/position-statement-maintenance-of-full-arch-implant-restorations/"
    }
  ],
  "term": "full arch implant prosthesis AND (removal OR maintenance)",
  "keywords": "全顎固定性補綴 上部構造 取り外し オールオン4 メインテナンス ACP",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）・ACP公式声明の該当箇所"
},
{
  "id": "cq48",
  "category": "インプラント周囲炎",
  "question": "周囲炎外科治療後の再発リスクは何を見て判断するか？",
  "status": "リスク評価の研究",
  "answer": "残存する深いポケットや低下した辺縁骨レベルは再発・進行リスクの指標になりうる。",
  "why": "2020年前向き研究は73人・130本を術後1年と5年で評価し、57本（44%）に再発・進行を認めた。術後1年の残存PD 6mm以上は再発・進行と関連した（OR 7.4、95% CI 2.8–19.3）。",
  "scope": "周囲炎外科治療後の患者。再発・進行は追加骨喪失、再手術、撤去・喪失を含む複合評価。",
  "caution": "単一の観察研究であり一般のインプラント患者の再発率ではない。ORはリスク比ではない。PDだけで撤去を決定せず、炎症・骨レベル・清掃性などの推移を確認する。",
  "papers": [
    {
      "pmid": "32870513",
      "title": "周囲炎外科治療後の再発・進行リスク",
      "year": 2020,
      "role": "外科治療後の再発・進行を追跡した前向き研究"
    }
  ],
  "sources": [
    {
      "label": "2020年：周囲炎外科治療後の再発・進行リスク（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/32870513/"
    }
  ],
  "term": "peri implantitis AND (recurrence OR progression) AND surgery",
  "keywords": "再発 残存ポケット PD プロービング 外科治療 骨吸収",
  "checked": "2026-12-09",
  "review": "PubMed抄録本文（全文未吟味）"
},
{
  "id": "cq49",
  "category": "インプラント周囲炎",
  "question": "アクセスフラップと骨切除を伴う外科治療はどちらがよいか？",
  "status": "研究上の結論は限定的",
  "answer": "いずれも周囲炎の外科的治療選択肢となるが、骨切除の追加による明確な優越性は確立していない。",
  "why": "2025年AAP/AOのSR・メタ解析では、12か月の平均PD減少量はアクセスフラップ1.27mm、骨切除群1.88mmで、群間差は有意でなかった（p=0.119）。両群の研究間異質性は大きかった。",
  "scope": "非再建的外科治療を行う周囲炎患者。",
  "caution": "PD減少量のみで成功や長期予後を判断しない。欠損形態、粘膜退縮、審美性、補綴と清掃性を含めて適応を判断する。",
  "papers": [
    {
      "pmid": "40476897",
      "title": "周囲炎の非再建外科治療：アクセスフラップと骨切除",
      "year": 2025,
      "role": "アクセスフラップと骨切除術のSR・メタ解析"
    }
  ],
  "sources": [
    {
      "label": "2025年：周囲炎の非再建外科治療：アクセスフラップと骨切除（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/40476897/"
    },
    {
      "label": "AO/AAP 2025コンセンサス",
      "url": "https://doi.org/10.1002/JPER.25-0270"
    }
  ],
  "term": "peri implantitis AND (access flap OR resective surgery OR osseous surgery)",
  "keywords": "アクセスフラップ 骨切除 切除療法 非再建 外科治療",
  "checked": "2026-12-09",
  "review": "公開抄録の検索表示（全文未確認）・AO/AAPコンセンサス関連箇所"
},
{
  "id": "cq50",
  "category": "インプラント周囲炎",
  "question": "インプラント周囲炎で撤去を検討するのはどのような場合か？",
  "status": "国際コンセンサス",
  "answer": "広範な骨喪失と不利な骨形態、再発する周囲炎、インプラント体の動揺などでは撤去も選択肢として検討する。",
  "why": "2025年AO/AAPコンセンサスのFocused Question 5の臨床推奨では、これらの所見がある場合の撤去検討が述べられている。",
  "scope": "主に外科的治療を検討する周囲炎患者。",
  "caution": "これは撤去の一律の数値基準ではない。上部構造やスクリューの緩みと体の動揺を鑑別し、保存可能性、再建可能性、患者の希望、全身状態を専門家と評価する。",
  "papers": [
    {
      "pmid": "40501397",
      "title": "AO/AAP インプラント周囲疾患の予防と管理",
      "year": 2025,
      "role": "AO/AAPコンセンサス報告そのもの"
    }
  ],
  "sources": [
    {
      "label": "2025年：AO/AAP インプラント周囲疾患の予防と管理（PubMed）",
      "url": "https://pubmed.ncbi.nlm.nih.gov/40501397/"
    },
    {
      "label": "AO/AAP 2025 Focused Question 5",
      "url": "https://doi.org/10.1002/JPER.25-0270"
    }
  ],
  "term": "peri implantitis AND (implant removal OR explantation OR implant mobility)",
  "keywords": "撤去 摘出 動揺 インプラント喪失 リカバリー 保存 再発",
  "checked": "2026-12-09",
  "review": "AO/AAP 2025公式コンセンサス本文の該当箇所（全文吟味未実施）"
}
];
  const get=id=>document.getElementById(id);
  const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('ja-JP');
  const cats=[...new Set(catalog.map(r=>r.category))];
  const states=[...new Set(catalog.map(r=>r.status))];
  for(const [id,values] of [['cq-topic',cats],['cq-kind',states]])for(const value of values){const o=make('option',value);o.value=value;get(id).append(o);}
  function field(label,value,cls){const p=make('p',undefined,cls);p.append(make('strong',label+'：'),document.createTextNode(value));return p;}
  function link(label,url){const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
  function openEssential(pmid){get('essential-search').value=pmid;get('essential-topic').value='all';get('essential-priority').value='all';get('mode-essential').click();get('essential-view').scrollIntoView?.({block:'start'});}
  function filter(){const tokens=norm(get('cq-search').value).trim().split(/\s+/).filter(Boolean),cat=get('cq-topic').value,kind=get('cq-kind').value;return catalog.filter(r=>(cat==='all'||cat===r.category)&&(kind==='all'||kind===r.status)&&tokens.every(t=>norm(JSON.stringify(r)).includes(t)));}
  const expanded=new Set();
  function render(){const root=get('cq-results'),rows=filter();root.replaceChildren();get('cq-status').textContent=`${rows.length}問表示 / 登録 ${catalog.length}問（手動選定）`;if(!rows.length){root.append(make('p','該当する疑問はありません。検索語や絞り込みを変更してください。','muted'));return;}
    for(const r of rows){const a=make('article',undefined,'library-card cq-card');a.dataset.cqId=r.id;const top=make('div',undefined,'line');top.append(make('span',r.status,'tag'),make('small',r.category));a.append(top,make('h3',r.question),field('根拠から読み取れること',r.answer,'cq-answer'));const d=make('details');d.open=expanded.has(r.id);d.ontoggle=()=>{if(d.open)expanded.add(r.id);else expanded.delete(r.id);};d.append(make('summary','根拠・適用条件・注意点・原文を表示'),field('根拠と解釈',r.why),field('適用範囲',r.scope),field('注意点',r.caution,'lib-revision'));d.append(make('h4','公式資料・根拠の確認先'));const ls=make('div',undefined,'lib-links');for(const s of r.sources)ls.append(link(s.label,s.url));d.append(ls,make('h4','必読論文集との関連'));for(const p of r.papers){const item=make('div',undefined,'cq-paper');item.append(make('p',p.title+'（'+p.year+'年）'),make('p',p.role,'lib-meta'));const buttons=make('div',undefined,'line');const b=make('button','必読論文集で開く');b.type='button';b.onclick=()=>openEssential(p.pmid);buttons.append(b,link('PubMed','https://pubmed.ncbi.nlm.nih.gov/'+p.pmid+'/'));item.append(buttons);d.append(item);}const q='(dental implant[Title/Abstract] OR dental implants[Title/Abstract] OR peri-implant[Title/Abstract]) AND ('+r.term+')';d.append(make('p','最新研究も調べる（結論の更新は自動ではありません）','muted'),link('PubMedで関連文献を検索（新着順）','https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(q)+'&sort=date'),make('p','確認日：'+r.checked+' / '+(r.review||'公開抄録・公式資料の該当箇所または検索表示を確認')+'。全論文の全文吟味・独自の正式なGRADE評価は未実施。','lib-meta'));a.append(d);root.append(a);}
  }
  const modes=['papers','library','essential'];
  for(const m of modes){const b=get('mode-'+m),prev=b.onclick;b.onclick=function(e){get('cq-view').hidden=true;const c=get('mode-cq');c.classList.remove('active');c.setAttribute('aria-pressed','false');prev?.call(this,e);};}
  get('mode-cq').onclick=()=>{for(const [m,v] of [['papers','paper-view'],['library','library-view'],['essential','essential-view'],['cq','cq-view']]){const active=m==='cq';get(v).hidden=!active;const b=get('mode-'+m);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}render();};
  get('cq-search').oninput=render;for(const id of ['cq-topic','cq-kind'])get(id).onchange=render;
  get('cq-clear').onclick=()=>{get('cq-search').value='';get('cq-topic').value='all';get('cq-kind').value='all';render();};
})();

// Ver 1.4: independent clinical case finder. No changes to existing catalogues.
(function initCaseFinder(){
 const choices=[
 ['all','すべて',[]],['single','単独歯欠損',['single tooth','single implant','single-tooth']],['multiple','多数歯欠損',['partial edentulism','partially edentulous','multiple implants']],['edentulous','無歯顎・全顎補綴',['edentulous','full arch','full-arch','all-on-4','overdenture']],['esthetic','審美・上顎前歯部',['esthetic zone','aesthetic zone','anterior maxilla','anterior teeth']],['immediate','即時埋入・即時荷重',['immediate implant placement','immediate placement','immediate loading','immediate implant']],['gbr','骨造成・GBR',['guided bone regeneration','GBR','bone augmentation','bone graft','ridge augmentation','ridge preservation']],['sinus','サイナスリフト',['sinus lift','sinus floor elevation','sinus augmentation','sinus membrane']],['soft','軟組織移植',['connective tissue graft','free gingival graft','soft tissue augmentation','soft tissue graft','mucogingival']],['systemic','全身疾患・薬剤',['diabetes','osteoporosis','bisphosphonate','antiresorptive','denosumab','anticoagulant','radiotherapy','MRONJ']],['long','長期経過',['long-term follow-up','long term follow up','long-term outcome','5-year follow-up','10-year follow-up','20-year follow-up']],['complication','失敗・合併症',['complication','complications','implant failure','nerve injury','paresthesia','implant migration','implant displacement','infection','perforation','fracture']],['recovery','撤去・リカバリー',['implant removal','explantation','implant retrieval','reimplantation','implant replacement','retreatment']],['peri','インプラント周囲炎',['peri-implantitis','periimplantitis','peri-implant mucositis']]
 ];
 const extras={'上顎前歯部':['anterior maxilla','maxillary anterior'],'下顎臼歯部':['posterior mandible','mandibular posterior'],'上顎臼歯部':['posterior maxilla','maxillary posterior'],'臼歯部':['posterior','molar'],'単独歯欠損':['single tooth','single implant'],'無歯顎':['edentulous'],'全顎補綴':['full arch','full-arch'],'上顎洞迷入':['implant migration','implant displacement'],'迷入':['migration','displacement'],'撤去':['implant removal','explantation'],'再埋入':['reimplantation','implant replacement'],'リカバリー':['retreatment','implant replacement'],'知覚異常':['paresthesia','paraesthesia'],'症例報告':['case report','case reports'],'症例集積':['case series'],'症例':['case'],'長期経過':['long-term follow-up','long-term outcome'],'失敗':['failure'],'穿孔':['perforation'],'抜歯窩保存':['ridge preservation','socket preservation'],'膜露出':['membrane exposure'],'歯肉退縮':['gingival recession','soft tissue recession']};
 // Extend only the case search dictionary, not the legacy search.
 function caseKeywordPlan(input){
  const s=input.normalize('NFKC').trim().replace(/["\\\n\r]/g,' ').trim();
  if(!s)return {groups:[],unknown:[]};
  if(!hasJP(s))return {groups:s.split(/\s+/).filter(Boolean).map(t=>[t]),unknown:[]};
  const dict={...jaTerms,...extras}, keys=Object.keys(dict).sort((a,b)=>b.length-a.length),groups=[],unknown=[];
  for(let i=0;i<s.length;){const rest=s.slice(i),word=keys.find(k=>rest.startsWith(k));if(word){groups.push(dict[word]);i+=word.length;continue;}const sep=rest.match(/^(?:[\s、。,，・／/＋+;；:：()（）]+|について|に対する|における|および|及び|と|の|に|を|で|が|は|へ)/u);if(sep){i+=sep[0].length;continue;}const ascii=rest.match(/^[A-Za-z0-9][A-Za-z0-9.%-]*/);if(ascii){groups.push([ascii[0]]);i+=ascii[0].length;continue;}const ch=Array.from(rest)[0];unknown.push(ch);i+=ch.length;}
  return {groups:groups.filter((g,i,a)=>a.findIndex(h=>h.join('|')===g.join('|'))===i),unknown};
 }
 const quote=v=>'"'+String(v).replace(/["\\\r\n]/g,' ').trim()+'"';
 const series=['case series','series of cases','case-series'], technique=['technical note','technical report','clinical technique','clinical report','technique report'];
 // Ver 1.4.2: section-level figure caption search; no figure files are retrieved.
 const readingTerms={xray:['radiograph','radiographs','radiographic','CBCT','cone beam computed tomography','computed tomography','panoramic radiograph','periapical radiograph'],photo:['clinical photograph','clinical photographs','intraoral photograph','intraoral photographs','intraoral view','clinical view','intraoral photo'],surgery:['intraoperative','intra-operative','surgical photograph','surgical site','surgical procedure','flap elevation','bone grafting']};
 const readingLabels={standard:'通常検索',pmc:'PMC無料全文',oa:'OA全文',image:'臨床画像候補',xray:'X線・CT画像候補',photo:'口腔内・臨床写真候補',surgery:'術中写真・術式画像候補'};
 function figureTerms(mode){return mode==='image'?[...new Set(Object.values(readingTerms).flat())]:readingTerms[mode]||[];}
 function readingNote(){const mode=$('case-reading').value,advanced=mode!=='standard';$('case-free').disabled=advanced;$('case-reading-note').textContent=advanced?'Europe PMC専用検索。'+(mode==='pmc'?'PMC収載全文に限定。':mode==='oa'?'PMC収載かつOAに限定。': 'PMC収載かつOA、図説明文の関連語に限定。写真・CTの実在は原著で確認。')+' 通常の無料全文チェックより優先します。':'通常検索はPubMedを優先します。';}
 const caseBase=base.replace(' AND SRC:MED','');
 function makeQuery(form,plan){
  const terms=(arr,field='TITLE_ABS')=>'('+arr.map(x=>field+':'+quote(x)).join(' OR ')+')';
  const report='(PUB_TYPE:"case reports" OR '+terms(['case report','case reports','report of a case','report of two cases'],'TITLE')+')';
  const s=terms(series,'TITLE'),t=terms(technique,'TITLE');
  const q=[caseBase,form.kind==='report'?report:form.kind==='series'?s:form.kind==='technique'?t:'('+[report,s,t].join(' OR ')+')'];
  const topic=choices.find(x=>x[0]===form.topic);if(topic?.[2].length)q.push(terms(topic[2]));
  for(const group of plan.groups)if(group.length)q.push(terms(group));
  if(form.days){const now=new Date(),d=new Date(now);d.setUTCDate(d.getUTCDate()-form.days);q.push(`FIRST_PDATE:[${d.toISOString().slice(0,10)} TO ${now.toISOString().slice(0,10)}]`);}
  const core=q.join(' AND ');
  let pub=pubmedQuery(core),ep=core+' AND SRC:MED';
  if(form.lang!=='all'){pub+=' AND '+(form.lang==='ja'?'japanese':'english')+'[la]';ep+=' AND LANG:'+(form.lang==='ja'?'jpn':'eng');}
  if(form.free){pub+=' AND free full text[sb]';ep+=' AND (IN_PMC:y OR OPEN_ACCESS:y)';}
  if(form.reading!=='standard'){
   ep+=' AND IN_PMC:y';if(form.reading!=='pmc')ep+=' AND OPEN_ACCESS:y';
   const fig=figureTerms(form.reading);if(fig.length)ep+=' AND '+terms(fig,'FIG');
   pub=null; // PubMed cannot express the same FIG restriction; never silently broaden.
  }
  return {pub,ep};
 }
 const state={generation:0,rows:[],provider:null,cursor:null,total:0,busy:false,query:null,form:null};
 const modeMap=[['papers','paper-view'],['library','library-view'],['essential','essential-view'],['cq','cq-view'],['case','case-view']];
 function setMode(){for(const [m,v] of modeMap){const active=m==='case';$(v).hidden=!active;$('mode-'+m).classList.toggle('active',active);$('mode-'+m).setAttribute('aria-pressed',String(active));}}
 for(const [m] of modeMap.slice(0,4)){const b=$('mode-'+m),prev=b.onclick;b.onclick=function(e){$('case-view').hidden=true;$('mode-case').classList.remove('active');$('mode-case').setAttribute('aria-pressed','false');prev?.call(this,e);};}
 $('mode-case').onclick=()=>{setMode();syncSavedButtons();};
 for(const [id,label] of choices){const o=el('option',label);o.value=id;$('case-topic').append(o);}
 const snapshot=()=>({text:$('case-search').value.trim(),topic:$('case-topic').value,kind:$('case-kind').value,days:Number($('case-period').value),lang:$('case-language').value,sort:$('case-sort').value,free:$('case-free').checked&&!$('case-free').disabled,reading:$('case-reading').value});
 const current=g=>g===state.generation;
 function caseStatus(message,error=false){$('case-status').textContent=message;$('case-status').classList.toggle('error',error);}
 function setBusy(b){state.busy=b;$('case-submit').disabled=b;$('case-more').hidden=b||!state.cursor;$('case-more').disabled=b;}
 function clear(){state.generation++;Object.assign(state,{rows:[],provider:null,cursor:null,total:0,query:null,form:null});$('case-results').replaceChildren();$('case-query').replaceChildren();$('case-query-box').hidden=true;$('case-query-box').open=false;setBusy(false);caseStatus('条件を選択して症例を検索してください。');}
 function queryDetails(q){const root=$('case-query');root.replaceChildren();if(q.pub)root.append(el('p','PubMed：'+q.pub),link('PubMedで直接検索','https://pubmed.ncbi.nlm.nih.gov/?'+new URLSearchParams({term:q.pub,sort:state.form.sort==='date'?'date':'relevance'})));else root.append(el('p','Europe PMC専用：PubMedへの条件緩和は行いません。'));root.append(el('p','Europe PMC：'+q.ep),link('Europe PMCで直接検索','https://europepmc.org/search?'+new URLSearchParams({query:q.ep})));$('case-query-box').hidden=false;}
 // Share the legacy NCBI throttle, but keep independent request generations.
 async function requestNCBI(name,params,kind,g){while(Date.now()-lastRequestTime<400){await new Promise(r=>setTimeout(r,Math.max(1,400-(Date.now()-lastRequestTime))));if(!current(g))throw Error('検索が切り替わりました');}if(!current(g))throw Error('検索が切り替わりました');lastRequestTime=Date.now();return fetchData(ncbi+name+'?'+new URLSearchParams({db:'pubmed',tool:'SeiImplantReview',...params}),kind);}
 async function page(provider,mark,g){const q=state.query,form=state.form;if(provider==='pubmed'){
  const offset=Number(mark)||0,res=await requestNCBI('esearch.fcgi',{term:q.pub,retmode:'json',retmax:'25',retstart:String(offset),sort:form.sort==='date'?'pub_date':'relevance'},'json',g),r=res.esearchresult;
  if(!r||!Array.isArray(r.idlist)||!/^\d+$/.test(String(r.count))||r.ERROR||r.errorlist?.phrasesnotfound?.length)throw Error('PubMed検索応答が不正');
  const count=Number(r.count);if(!r.idlist.length){if(count>offset)throw Error('PubMed検索結果の取得に失敗');return {rows:[],total:count,next:null};}
  if(!r.idlist.every(id=>/^\d+$/.test(id)))throw Error('不正なPMID');
  const xml=await requestNCBI('efetch.fcgi',{id:r.idlist.join(','),retmode:'xml'},'text',g),rows=parsePubmed(xml),byID=new Map(rows.map(p=>[p.pmid,p]));if(!r.idlist.every(id=>byID.has(id)))throw Error('PubMed書誌取得が不完全');
  const next=offset+r.idlist.length;return {rows:r.idlist.map(id=>byID.get(id)),total:count,next:next<Math.min(count,9999)?String(next):null};
 }const params=new URLSearchParams({query:q.ep+(form.sort==='date'?' sort_date:y':''),format:'json',resultType:'core',pageSize:'25',cursorMark:mark||'*'}),data=await fetchData(endpoint+'?'+params,'json');if(!Array.isArray(data?.resultList?.result)||!Number.isFinite(data.hitCount))throw Error('Europe PMC応答形式が不正');return {rows:data.resultList.result.filter(p=>/^\d+$/.test(String(p.pmid||p.id||''))).map(p=>({...p,source:'MED',pmid:String(p.pmid||p.id),id:String(p.pmid||p.id)})),total:data.hitCount,next:data.nextCursorMark&&data.nextCursorMark!==(mark||'*')&&data.resultList.result.length?data.nextCursorMark:null};}
 function caseLabels(p){const raw=p.pubTypeList?.pubType??p.pubType??[],types=(Array.isArray(raw)?raw:[raw]).flatMap(x=>String(x).split(';')).map(normalizeDesignText),title=normalizeDesignText(p.plainText?p.title:strip(p.title)),d=detectDesign({...p,title}),labels=[];
  if(types.includes('case reports'))labels.push('症例報告（出版種別）');else if(['case report','case reports','report of a case','report of two cases'].some(t=>hasDesignTerm(title,t)))labels.push('症例報告候補（タイトル語）');
  if(series.some(t=>hasDesignTerm(title,t)))labels.push('症例集積候補（タイトル語）');if(technique.some(t=>hasDesignTerm(title,t)))labels.push('臨床技術報告候補（タイトル語）');
  if(d.review||d.protocol)labels.push('レビュー・プロトコル等の可能性：原文確認');if(!labels.length)labels.push('検索条件に一致・種類未確定');return labels;
 }
 function syncSavedButtons(){for(const b of $('case-results').querySelectorAll('button[data-case-key]'))b.textContent=saved[b.dataset.caseKey]?'保存済み ×':'＋ 保存';}
 function readingBox(p){
  const box=el('section',undefined,'reading-box'),pmid=String(p.pmid||p.id),validPMC=x=>/^PMC\d+$/.test(String(x||'')),validDOI=x=>/^10\.\d{4,9}\/[^\s]+$/.test(String(x||''));
  const modeAtRender=state.form.reading,providerAtRender=state.provider;
  const head=el('p','全文・図表の閲覧'),info=el('p','閲覧条件未確認','muted'),links=el('div',undefined,'line'),details=el('div'),check=el('button','全文情報・図表を確認');check.type='button';
  box.append(head,info,links,check,details);let meta=p;
  function display(m){links.replaceChildren();const pmc=validPMC(m.pmcid)?m.pmcid:validPMC(p.pmcid)?p.pmcid:'';
   links.append(link('Europe PMCで原文・図表','https://europepmc.org/article/'+(pmc?'PMC/'+pmc:'MED/'+pmid)));
   if(pmc)links.append(link('PMC無料全文を開く','https://pmc.ncbi.nlm.nih.gov/articles/'+pmc+'/'));
   if(validDOI(m.doi||p.doi))links.append(link('出版社で閲覧条件を確認','https://doi.org/'+(m.doi||p.doi).split('/').map(encodeURIComponent).join('/')));
   const parts=[];if(pmc)parts.push('PMCIDあり（PMC全文への入口）');if(m.isOpenAccess==='Y')parts.push('OA登録あり（ライセンス別途確認）');else if(m.isOpenAccess==='N')parts.push('OA登録なし（無料閲覧不可とは限らない）');if(m.hasPDF==='Y')parts.push('Europe PMCのPDF情報あり');if(figureTerms(modeAtRender).length)parts.push('図説明文の検索語に一致した候補');info.textContent=parts.join(' / ')||'無料全文・図表の有無は未確認';
  }
  display(meta);
  check.onclick=async()=>{check.disabled=true;details.replaceChildren(el('p','書誌・図表情報を確認中…','muted'));try{
   if(providerAtRender==='pubmed'){
    const r=await fetchData(endpoint+'?'+new URLSearchParams({query:'EXT_ID:'+pmid+' AND SRC:MED',format:'json',resultType:'core',pageSize:'5'}),'json');
    if(!Array.isArray(r?.resultList?.result))throw Error('書誌応答が不正');const found=r.resultList.result.find(x=>String(x.pmid||x.id)===pmid&&x.source==='MED');if(!found)throw Error('Europe PMCに一致する書誌が見つかりません');meta=found;
   }
   display(meta);details.replaceChildren();
   const pmc=validPMC(meta.pmcid)?meta.pmcid:validPMC(p.pmcid)?p.pmcid:'';
   if(meta.isOpenAccess!=='Y'||!pmc){details.append(el('p','OA全文XMLの取得条件を確認できません。掲載元で図表・閲覧条件を確認してください（図表なしという意味ではありません）。','muted'));return;}
   const xml=await fetchData('https://www.ebi.ac.uk/europepmc/webservices/rest/'+pmc+'/fullTextXML','text');
   const doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror')||doc.documentElement.localName!=='article'||!doc.querySelector('body'))throw Error('全文XMLを確認できません');
   const articleID=doc.querySelector('article-meta > article-id[pub-id-type="pmc"]')?.textContent?.trim();if(articleID&&articleID.replace(/^PMC/i,'')!==pmc.slice(3))throw Error('全文XMLのIDが一致しません');
   const figs=Array.from(doc.querySelectorAll('body fig, back fig, floats-group fig')).filter(f=>!f.parentElement?.closest('fig'));
   const counts={xray:0,photo:0,surgery:0};for(const f of figs){const caption=f.querySelector('caption')?.textContent?.toLowerCase()||'';for(const [mode,words] of Object.entries(readingTerms))if(words.some(w=>caption.includes(w.toLowerCase())))counts[mode]++;}
   details.append(el('p','取得したOA全文XML：図 '+figs.length+'件（表・補足資料は対象外）'));
   for(const mode of Object.keys(counts))details.append(el('p',readingLabels[mode]+'：'+counts[mode]+'件（説明文から推定）','muted'));
   details.append(el('p','画像本体は取得・転載していません。分類は重複し、図の実際の内容とは異なる場合があります。0件でも画像がないとは断定できません。原著の図表と利用条件を確認してください。','muted'));
   check.textContent='再確認';
  }catch(e){details.replaceChildren(el('p','確認できませんでした：'+(e?.message||String(e))+'。原著リンクから確認してください。','muted'));check.textContent='再試行';}finally{check.disabled=false;}};
  return box;
 }
 function caseCard(p){const a=el('article',undefined,'case-card'),head=el('div',undefined,'line'),classification=classify(p),pmid=p.pmid||p.id,original=(p.plainText?p.title:strip(p.title))||'',k=key(p);a.dataset.casePmid=pmid;
  if(classification.rank===0)head.append(el('span',classification.label,'tag warn'));for(const label of caseLabels(p))head.append(el('span',label,'tag'));head.append(el('small',date(p)||'掲載日不明'));if(p.isOpenAccess==='Y')head.append(el('span','OA（Europe PMC）','tag'));else if(state.form.free)head.append(el('span','無料全文検索条件に一致','tag'));
  const ja=el('p',undefined,'ja-title');ja.hidden=true;translateTitle(original,ja);a.append(head,ja,el('h3',original||'タイトル未登録'),el('p',[p.journalTitle||p.journalInfo?.journal?.title,p.authorString].filter(Boolean).join(' / '),'muted'),el('p','PMID: '+pmid+' ｜ '+(state.provider==='pubmed'?'PubMed':'Europe PMC'),'muted case-evidence'));
  const buttons=el('div',undefined,'line');buttons.append(link('PubMed',`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`));if(p.doi&&/^10\.\d{4,9}\//.test(p.doi))buttons.append(link('DOI・原文','https://doi.org/'+encodeURI(p.doi)));if(p.pmcid&&/^PMC\d+$/.test(p.pmcid))buttons.append(link('PMC全文',`https://pmc.ncbi.nlm.nih.gov/articles/${p.pmcid}/`));if(original&&!hasJP(original))buttons.append(link('日本語タイトル訳',externalTranslate(original,'en','ja')));const b=el('button',saved[k]?'保存済み ×':'＋ 保存');b.type='button';b.dataset.caseKey=k;b.onclick=()=>{if(saved[k])delete saved[k];else saved[k]={...p,abstractText:undefined};if(!write())caseStatus('端末に保存できませんでした（画面内のみ）',true);syncSavedButtons();render();};buttons.append(b);a.append(buttons,readingBox(p));const d=p.abstractText?abstractDetails(p):null;if(d)a.append(d);else a.append(el('p','抄録未取得・掲載元で確認してください。','muted'));return a;}
 function appendRows(rows){const seen=new Set(state.rows.map(p=>String(p.pmid||p.id)));for(const p of rows){const id=String(p.pmid||p.id);if(seen.has(id))continue;seen.add(id);state.rows.push(p);$('case-results').append(caseCard(p));}}
 function showSuccess(){caseStatus(`${state.rows.length}件取得 / 検索該当 ${state.total}件（${state.provider==='pubmed'?'PubMed':(state.form.reading==='standard'?'Europe PMC・代替検索':'Europe PMC・'+readingLabels[state.form.reading])}）${state.provider==='pubmed'&&state.total>9999?' ｜ API上限9,999件':''}`);if(!state.rows.length)$('case-results').append(el('p','該当する症例候補はありません。条件やキーワードを変更してください。','muted'));}
 async function search(){const form=snapshot();clear();const g=state.generation;state.form=form;setBusy(true);caseStatus('検索語を準備中…');try{let plan=caseKeywordPlan(form.text);if(plan.unknown.length||hasJP(form.text)&&!plan.groups.length)plan=await resolveKeywordPlan(form.text,msg=>{if(current(g))caseStatus(msg)});if(!current(g))return;state.query=makeQuery(form,plan);queryDetails(state.query);const errors=[];for(const provider of (form.reading==='standard'?['pubmed','europe']:['europe'])){if(!current(g))return;caseStatus((provider==='pubmed'?'PubMed':(form.reading==='standard'?'Europe PMC（代替）':'Europe PMC（'+readingLabels[form.reading]+'）'))+'から症例候補を取得中…');try{const result=await page(provider,provider==='pubmed'?'0':'*',g);if(!current(g))return;state.provider=provider;state.cursor=result.next;state.total=result.total;appendRows(result.rows);showSuccess();return;}catch(e){errors.push((provider==='pubmed'?'PubMed':'Europe PMC')+': '+(e?.message||String(e)));}}throw Error(errors.join(' / '));}catch(e){if(!current(g))return;caseStatus('検索できませんでした：'+(e?.message||String(e))+'。条件を確認して再試行してください。',true);if(!state.query&&hasJP(form.text))$('case-status').append(document.createTextNode(' '),link('検索語を英訳する',externalTranslate(form.text,'ja','en')));else $('case-query-box').open=true;}finally{if(current(g))setBusy(false);}}
 async function more(){if(state.busy||!state.cursor||!state.provider)return;const g=state.generation,mark=state.cursor;setBusy(true);caseStatus('追加の症例候補を取得中…');try{const r=await page(state.provider,mark,g);if(!current(g))return;state.cursor=r.next!==mark?r.next:null;state.total=r.total;appendRows(r.rows);showSuccess();}catch(e){if(current(g))caseStatus('追加取得に失敗：'+(e?.message||String(e))+'。同じページを再試行できます。',true);}finally{if(current(g))setBusy(false);}}
 $('case-form').onsubmit=e=>{e.preventDefault();search();};$('case-more').onclick=more;
 $('case-clear').onclick=()=>{$('case-form').reset();readingNote();clear();};
 // Changed filters invalidate previous results and paging rather than silently reusing them.
 for(const id of ['case-search','case-topic','case-kind','case-period','case-language','case-sort','case-free','case-reading'])$(id).addEventListener(id==='case-search'?'input':'change',()=>{readingNote();clear();});
 readingNote();
 for(const [id,label] of [['gbr','GBR'],['immediate','即時埋入'],['sinus','サイナスリフト'],['complication','失敗・合併症'],['recovery','リカバリー'],['peri','周囲炎']]){const b=el('button',label);b.type='button';b.onclick=()=>{$('case-topic').value=id;search();};$('case-quick').append(b);}
 $('case-translate').onclick=async()=>{const b=$('case-translate'),status=$('case-translation-status');b.disabled=true;try{if(!titleTranslator)titleTranslator=await openTranslator('en','ja',s=>status.textContent=s);translationEnabled=true;status.textContent='機械翻訳・原題併記。';for(const a of $('case-results').querySelectorAll('article')){const p=state.rows.find(p=>String(p.pmid||p.id)===a.dataset.casePmid);if(p)translateTitle(p.plainText?p.title:strip(p.title),a.querySelector('.ja-title'));}render();}catch(e){status.textContent=(e?.message||String(e))+'。各論文の外部翻訳リンクをご利用ください。';}finally{b.disabled=false;}};
})();

// Ver 1.4.1: independent Japanese journal search (J-STAGE WebAPI v2.0).
(()=>{
 const base='https://api.jstage.jst.go.jp/searchapi/do', pageSize=25;
 const journals={jsoi:'日本口腔インプラント学会誌',jamfi:'日本顎顔面インプラント学会誌',all:'J-STAGE全誌'};
 const status=(message,error=false)=>{$('jp-status').textContent=message;$('jp-status').classList.toggle('error',error)};
 let generation=0, busy=false, active=null, next=null, seen=new Set(), total=0;
 const child=(node,name)=>Array.from(node?.children||[]).find(x=>x.localName===name);
 const val=(node,name)=>child(node,name)?.textContent.trim()||'';
 const localized=(node,name)=>val(child(node,name),'ja')||val(child(node,name),'en');
 const clean=s=>s.normalize('NFKC').trim().replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ');
 function snapshot(){const journal=$('jp-journal').value, period=Number($('jp-period').value), year=new Date().getFullYear(), keyword=clean($('jp-keyword').value), kind=$('jp-kind').value;
  return {journal, keyword, kind, year, period, text:[journal==='all'?'インプラント':'',keyword].filter(Boolean).join(' ')};}
 function apiURL(f,start){const p=new URLSearchParams({service:'3',start:String(start),count:String(pageSize),sortflg:'1'});if(f.journal!=='all')p.set('cdjournal',f.journal);if(f.kind)p.set('article',f.kind);if(f.text)p.set('text',f.text);if(f.period){p.set('pubyearfrom',String(f.year-f.period+1));p.set('pubyearto',String(f.year));}return base+'?'+p;}
 // Build the documented J-STAGE advanced search expression. Escape user text as phrases.
 function quoted(s){return '"'+s.replace(/["\\]/g,' ').trim()+'"'}
 function expression(f){const a=[];if(f.journal!=='all')a.push('cdjournal:'+f.journal);if(f.kind)a.push('title:'+quoted(f.kind));for(const word of f.text.split(' ').filter(Boolean))a.push('fulltext:'+quoted(word));if(f.period)a.push('dtcitation:['+(f.year-f.period+1)+' TO '+f.year+']');return a.join(' AND ');}
 function preview(){const f=snapshot(),q=expression(f);$('jp-query').textContent=q||'条件指定なし';$('jp-web-query').value=q;$('jp-web').href='https://www.jstage.jst.go.jp/search/global/_search/-char/ja?'+new URLSearchParams({freeText:q});$('jp-journal-link').href=f.journal==='all'?'https://www.jstage.jst.go.jp/browse/-char/ja':'https://www.jstage.jst.go.jp/browse/'+f.journal+'/-char/ja';$('jp-journal-link').textContent=f.journal==='all'?'J-STAGEトップ':journals[f.journal]+' トップ';$('jp-copy-status').textContent='';}
 function buttons(){ $('jp-api-submit').disabled=busy;$('jp-more').disabled=busy;$('jp-more').hidden=next===null; }
 function clear(){generation++;busy=false;active=null;next=null;total=0;seen=new Set();$('jp-results').replaceChildren();status('条件を設定してJ-STAGE公式検索を開いてください。');buttons();preview();}
 function switchDB(jp){$('case-intl-panel').hidden=jp;$('case-jp-panel').hidden=!jp;for(const [id,on] of [['case-db-intl',!jp],['case-db-jp',jp]]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}}
 $('case-db-intl').onclick=()=>switchDB(false);$('case-db-jp').onclick=()=>switchDB(true);
 function parse(xml,start){const d=new DOMParser().parseFromString(xml,'application/xml'),root=d.documentElement;if(d.getElementsByTagName('parsererror').length||root.localName!=='feed')throw Error('XML応答形式が不正です');const r=child(root,'result'),code=val(r,'status');if(code!=='0')throw Error('J-STAGE API: '+(code||'ステータス不明')+' '+val(r,'message'));const count=val(root,'totalResults');if(!/^\d+$/.test(count))throw Error('総件数が取得できません');const n=Number(count),entries=Array.from(root.children).filter(e=>e.localName==='entry');if(n>0&&!entries.length&&start<=n)throw Error('結果が欠落しています');const idx=val(root,'startIndex');if(entries.length&&idx&&Number(idx)!==start)throw Error('取得ページが一致しません');return {n,entries,next:entries.length&&start+entries.length<=n?start+entries.length:null};}
 function doiOf(s){return /^10\.\d{4,9}\/[^\s]+$/.test(s)?s:'';}
 function card(e){const title=localized(e,'article_title')||val(e,'title')||'タイトル未取得', journal=localized(e,'material_title')||'掲載誌不明',code=val(e,'cdjournal'),doi=doiOf(val(e,'doi')),year=val(e,'pubyear'),authors=child(e,'author'), names=(lang)=>Array.from(child(authors,lang)?.children||[]).filter(x=>x.localName==='name').map(x=>x.textContent.trim()).filter(Boolean),ja=names('ja'),en=names('en'),author=(ja.length?ja:en).join('、'), id=doi?'doi:'+doi.toLowerCase():val(e,'id')||[code,year,val(e,'volume'),val(e,'number'),val(e,'startingPage'),title].join('|');
 if(seen.has(id))return null;seen.add(id);const a=el('article',undefined,'case-card'),h=el('div',undefined,'line');h.append(el('span','J-STAGE｜症例・論文候補','tag'),el('small',year||'発行年不明'));a.append(h,el('h3',title),el('p',[journal,author].filter(Boolean).join(' / '),'muted'),el('p',[val(e,'volume')&&'巻 '+val(e,'volume'),val(e,'number')&&'号 '+val(e,'number'),val(e,'startingPage')&&'頁 '+val(e,'startingPage')+(val(e,'endingPage')?'–'+val(e,'endingPage'):'')].filter(Boolean).join(' ｜ '),'muted'));
 const links=el('div',undefined,'line');if(doi){a.append(el('p','DOI: '+doi,'muted'));links.append(link('DOI・原文','https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/')));}else{links.append(link('J-STAGEでタイトルを検索','https://www.jstage.jst.go.jp/search/global/_search/-char/ja'));a.append(el('p','DOI未取得：タイトルをコピーして公式詳細検索へ。','muted'));}if(/^[a-zA-Z0-9_-]+$/.test(code))links.append(link('掲載誌','https://www.jstage.jst.go.jp/browse/'+code+'/-char/ja'));a.append(links,el('p','情報提供元：科学技術振興機構（JST）／J-STAGE。原文で症例の種類・全文閲覧条件を確認。','muted'));return a;}
 async function load(start){if(busy||!active)return;const g=generation,f=active;busy=true;buttons();status('J-STAGEから書誌情報を取得中…');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const response=await fetch(apiURL(f,start),{signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('HTTP '+response.status);const result=parse(await response.text(),start);if(g!==generation)return;for(const e of result.entries){const a=card(e);if(a)$('jp-results').append(a);}total=result.n;next=result.next;status(`${seen.size}件表示 / 検索該当 ${total}件（J-STAGE・関連度順）`);if(total===0)status('該当0件。検索語を減らす、タイトル語の指定を解除する、または掲載誌を変更してください。');}catch(e){if(g!==generation)return;status('アプリ内検索は利用できませんでした（通信制限・応答エラー等）。上の「J-STAGEで国内文献を検索」で同じ条件を公式画面に渡せます。'+(e.name==='AbortError'?' タイムアウト。':' 詳細：'+e.message),false);$('jp-query-details').open=true;}finally{clearTimeout(timer);if(g===generation){busy=false;buttons();}}}
 $('jp-form').onsubmit=()=>{preview();};$('jp-api-submit').onclick=()=>{if(!$('jp-consent').checked){status('試験機能を使うにはWebAPI利用規約への同意が必要です。公式検索は同意欄を使わずに開けます。');return;}clear();active=snapshot();load(1);};$('jp-more').onclick=()=>{if(next!==null&&$('jp-consent').checked)load(next);};$('jp-reset').onclick=()=>{$('jp-form').reset();$('jp-consent').checked=false;clear();};
 for(const id of ['jp-keyword','jp-journal','jp-kind','jp-period','jp-consent'])$(id).addEventListener(id==='jp-keyword'?'input':'change',clear);
 for(const term of ['単独歯欠損','上顎前歯部','抜歯即時埋入','骨造成','GBR','上顎洞底挙上','結合組織移植','オーバーデンチャー','インプラント周囲炎','長期経過','上顎洞 迷入','神経損傷','顎骨壊死','撤去']){const b=el('button',term);b.type='button';b.onclick=()=>{$('jp-keyword').value=term;clear();};$('jp-quick').append(b);}
 $('jp-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('jp-query').textContent);$('jp-copy-status').textContent='コピーしました。';}catch{$('jp-copy-status').textContent='コピーできない場合は検索式を長押しして選択・コピーしてください。';}};
 preview();buttons();
})();


// Ver 1.4.3: curated cases, static metadata; no additional API or image copying.
(()=>{
 const cases=[
  {
    "id": "PMC11707788",
    "ja": "治癒した上顎中切歯欠損への単独インプラント",
    "title": "Dental implant in esthetic zone: A case report",
    "category": "単独歯欠損・審美",
    "level": "基本",
    "type": "症例報告",
    "direct": true,
    "observed": "外傷後に欠損した上顎中切歯をインプラント単冠で補綴。3か月時の臨床・X線評価が記載されている。",
    "figure": "図3・4：最終補綴、口腔内写真、デンタルX線。",
    "learn": "欠損部の骨・粘膜の状態をどう評価し、補綴形態と清掃性をどう確認したか。",
    "limit": "3か月の経過は長期予後を示さない。"
  },
  {
    "id": "PMC3654637",
    "ja": "臼歯部の治癒骨への埋入と早期荷重",
    "title": "Early Loading of Single-Piece Implant for Partially Edentulous Posterior Arch: A Prospective One-Year Case Report",
    "category": "単独歯欠損・審美",
    "level": "基本",
    "type": "症例報告",
    "direct": false,
    "observed": "治癒骨に埋入した一体型インプラントの早期荷重を扱う。",
    "figure": "図6：埋入時の初期固定評価に関する記載。",
    "learn": "埋入時期と荷重時期を分け、初期固定や咬合の評価、1年時の経過を確認する。",
    "limit": "一体型の古い報告であり現行システムに一般化しない。"
  },
  {
    "id": "PMC11702415",
    "ja": "上顎前歯の即時埋入と結合組織移植",
    "title": "Management of Single Tooth Replacement in the Esthetic Region Using Immediate Implant Placement: A Case Report",
    "category": "即時埋入・荷重",
    "level": "基本",
    "type": "症例報告",
    "direct": false,
    "observed": "前歯部即時埋入後、二次手術時に口蓋由来の結合組織を移植している。",
    "figure": "図4：二次手術時の結合組織移植。",
    "learn": "抜歯前評価、埋入位置、軟組織移植の目的、最終補綴の経過を確認する。",
    "limit": "移植の必要性を全症例で証明するものではない。"
  },
  {
    "id": "PMC12610018",
    "ja": "GBR・CTGを併用しない前歯部即時埋入",
    "title": "Immediate Implant Placement and Provisionalization Without Guided Bone Regeneration or Connective Tissue Grafting: A Case Report",
    "category": "即時埋入・荷重",
    "level": "基本",
    "type": "症例報告",
    "direct": false,
    "observed": "歯根破折の上顎中切歯を抜歯し、即時埋入と暫間補綴を行った報告。",
    "figure": "図4：術前のCBCT計画・ガイド設計。",
    "learn": "骨壁、初期固定、粘膜形態を確認し、なぜ追加造成を行わなかったのかを原著で読む。",
    "limit": "GBR・CTG不要という一般的結論は出せない。"
  },
  {
    "id": "PMC4672858",
    "ja": "前歯部即時埋入のCBCT評価",
    "title": "Immediate Implant Placement in Anterior Aesthetic Region and Assessment using Cone-Beam Computed Tomography Scan Technology",
    "category": "診断・治療計画",
    "level": "基本",
    "type": "症例報告",
    "direct": false,
    "observed": "上顎前歯破折例の即時埋入にCBCTを活用した報告。",
    "figure": "図1：初診時の歯の状態に関する記載。",
    "learn": "唇側骨壁や歯根の位置、埋入方向の評価を確認する。",
    "limit": "画像診断の精度や適応を単一症例で決めない。"
  },
  {
    "id": "PMC13118153",
    "ja": "即時埋入・暫間補綴の多機能ガイド",
    "title": "Digitally milled multifunctional guide for immediate anterior implant placement and provisionalization",
    "category": "診断・治療計画",
    "level": "応用",
    "type": "症例報告",
    "direct": true,
    "observed": "CBCTと口腔内スキャンを統合し、補綴主導の埋入計画と一体型ガイドを作製した。",
    "figure": "図1–3：CBCT、データ統合、ガイド設計・作製。",
    "learn": "ガイドの適合、骨壁の評価、暫間補綴との位置関係、実際の経過を読む。",
    "limit": "新しい技術の実例であり従来法との比較研究ではない。"
  },
  {
    "id": "PMC12522830",
    "ja": "外傷後の単独前歯即時埋入の症例集積",
    "title": "Immediate implant placement for single failed maxillary anterior teeth after trauma: a case-series study",
    "category": "即時埋入・荷重",
    "level": "応用",
    "type": "症例集積",
    "direct": true,
    "observed": "外傷後の32人を後ろ向きに評価。最終補綴1年後の骨レベル・審美評価を報告。",
    "figure": "図1：術前・術後CBCT、埋入時、暫間冠、1年後の代表症例。",
    "learn": "選択基準、PES/WES、患者満足度と生存率の違いを確認する。",
    "limit": "対照群のない後ろ向き研究。選択された外傷症例の結果。"
  },
  {
    "id": "PMC10973403",
    "ja": "L型チタンメッシュによる同時GBR",
    "title": "Dental implant placement with simultaneous localized ridge augmentation using L-shaped titanium mesh in the esthetic zone: a case report",
    "category": "骨造成・GBR",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "審美領域で埋入と局所骨造成を同時に行い、L型チタンメッシュを使用した報告。",
    "figure": "図1以降：原著で骨欠損・メッシュの図を確認。",
    "learn": "欠損形態、スペース保持、創閉鎖、術後評価を読む。",
    "limit": "特定のメッシュの優越性は示さない。"
  },
  {
    "id": "PMC6031760",
    "ja": "K-incisionとスクリューを用いたGBR",
    "title": "Guided bone regeneration using K-incision technique",
    "category": "骨造成・GBR",
    "level": "応用",
    "type": "症例報告・技術報告",
    "direct": false,
    "observed": "骨造成時の切開法とスクリューによるスペース保持を扱う。",
    "figure": "図4：垂直的骨欠損、骨造成計画、後日の埋入に関する記載。",
    "learn": "軟組織の閉鎖、造成と埋入を分ける理由、創傷治癒の評価を読む。",
    "limit": "特殊切開法を標準術式とみなさない。"
  },
  {
    "id": "PMC13547594",
    "ja": "上顎臼歯部の抜歯窩保存・軟組織増大・2年経過",
    "title": "Posterior Maxillary Implant Rehabilitation Using Staged Ridge Preservation and Soft‐Tissue Augmentation: A 2‐Year Case Report",
    "category": "骨造成・GBR",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "抜歯窩保存、経歯槽頂洞底挙上を伴う埋入、段階的軟組織増大を扱う。",
    "figure": "図11：口蓋からのCTG採取、移植部、粘膜形態。",
    "learn": "治療を段階化した理由と2年時の硬・軟組織評価を読む。",
    "limit": "複数の介入があるため個々の治療効果は分離できない。"
  },
  {
    "id": "PMC13291792",
    "ja": "抜歯窩保存を経た下顎臼歯インプラント",
    "title": "Tooth Implantation Following Socket Preservation Using Diode Laser Treatment Combined With “Hood” Closure Technique: A Case Report",
    "category": "骨造成・GBR",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "歯周組織の破壊を伴う下顎臼歯に抜歯窩保存を行い、歯周状態の安定後に埋入した報告。",
    "figure": "図4：埋入に関する記載。原著で術前・術後CBCTを確認。",
    "learn": "歯周治療と抜歯窩保存の順序、埋入時の骨量、12か月時の評価を読む。",
    "limit": "レーザーや閉鎖法の独立した効果は示さない。"
  },
  {
    "id": "PMC5748318",
    "ja": "経歯槽頂法とショートインプラントの4年経過",
    "title": "Sinus Floor Elevation with Modified Crestal Approach and Single Loaded Short Implants: A Case Report with 4 Years of Follow-Up",
    "category": "サイナスリフト",
    "level": "基本",
    "type": "症例報告",
    "direct": false,
    "observed": "経歯槽頂法で上顎洞底を挙上し、部位によって埋入時期を分けた症例。",
    "figure": "図6：補綴前後と年次のX線経過に関する記載。",
    "learn": "残存骨高、同時・段階埋入の選択理由、4年追跡を確認する。",
    "limit": "残存骨高や術式の適応を一症例で決めない。"
  },
  {
    "id": "PMC13354355",
    "ja": "側方アプローチによる二段階サイナスリフト",
    "title": "A two-stage lateral sinus lift with Alb-PRF gel: enhancing bone regeneration – a case report",
    "category": "サイナスリフト",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "初期固定を得にくいと判断された部位で側方洞底挙上後に埋入を行った報告。",
    "figure": "術中と6か月後のCBCT・埋入の図に関する記載。",
    "learn": "残存骨高、段階埋入の理由、骨増生評価、合併症を確認する。",
    "limit": "Alb-PRFの優越性や長期予後を示さない。"
  },
  {
    "id": "PMC12736698",
    "ja": "角化粘膜と粘膜厚を扱う結合組織移植3例",
    "title": "An inverted partially epithelialized connective tissue graft around dental implants: A report of three cases",
    "category": "軟組織移植",
    "level": "応用",
    "type": "症例集積",
    "direct": false,
    "observed": "角化粘膜や粘膜量が不足した部位に部分的に上皮を残した結合組織移植を行った報告。",
    "figure": "図2：粘膜不足と移植に関する記載。",
    "learn": "角化粘膜幅と粘膜厚を区別し、術前評価と術後の変化を読む。",
    "limit": "3例から移植方法の優劣や適応閾値は決められない。"
  },
  {
    "id": "PMC11364582",
    "ja": "下顎無歯顎に複製義歯を用いたオーバーデンチャー",
    "title": "A novel implant placement technique using a three‐dimensionally printed duplicate denture for implant‐supported overdenture in patients with severe residual ridge resorption: A case report",
    "category": "無歯顎・補綴",
    "level": "基本",
    "type": "症例報告",
    "direct": true,
    "observed": "高度顎堤吸収を伴う下顎無歯顎で3Dプリント複製義歯を利用。埋入3か月後にアタッチメントを装着。",
    "figure": "図5：アタッチメントとオーバーデンチャー。",
    "learn": "義歯の設計、埋入位置、維持・安定、清掃と修理の考え方を確認する。",
    "limit": "高度吸収例の個別報告。長期比較や本数の最適化を示さない。"
  },
  {
    "id": "PMC5159894",
    "ja": "下顎部分欠損に対するデジタル補綴",
    "title": "Full digital workflow for implant-prosthetic rehabilitations: a case report",
    "category": "無歯顎・補綴",
    "level": "基本",
    "type": "症例報告",
    "direct": true,
    "observed": "下顎両側部分欠損にデジタル印象・CAD/CAMを組み合わせた補綴を行った。",
    "figure": "図7–9：口内法X線、最終補綴、ワークフロー。",
    "learn": "埋入計画から印象、咬合確認、最終補綴までの順序を読む。",
    "limit": "概念実証の症例でありデジタル法の優越性を示さない。"
  },
  {
    "id": "PMC8998896",
    "ja": "無歯顎の即時固定性全顎補綴",
    "title": "An Integrated Fully Digital Prosthetic Workflow for the Immediate Full-Arch Restoration of Edentulous Patients—A Case Report",
    "category": "無歯顎・補綴",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "無歯顎に対し外科・補綴デジタル工程を連携させ、即時固定性補綴を行った報告。",
    "figure": "図2・4：補綴計画、術中スキャンとスキャンボディ。",
    "learn": "術前義歯、埋入計画、暫間補綴、咬合・清掃性を読む。",
    "limit": "全顎即時荷重は高度な症例選択を要する。"
  },
  {
    "id": "PMC12721729",
    "ja": "顎運動記録を組み込んだ全顎固定性補綴",
    "title": "Full‐Arch Implant Rehabilitation Integrating Mandibular Movement Records Using Complete Digital Workflows: A Case Report",
    "category": "無歯顎・補綴",
    "level": "応用",
    "type": "症例報告",
    "direct": true,
    "observed": "上下顎の全顎インプラント補綴に顎運動記録を組み込んだ報告。",
    "figure": "図10：顎運動データ、咬合解析、最終補綴と咬合接触。",
    "learn": "静的咬合と動的咬合の違い、暫間補綴での評価を読む。",
    "limit": "単一の複雑症例。必要機器や長期成績の比較はない。"
  },
  {
    "id": "PMC9233610",
    "ja": "前歯部インプラントと審美補綴のデジタル計画",
    "title": "Full Digital Workflow in the Esthetic Dental Restoration",
    "category": "単独歯欠損・審美",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "保存困難な前歯の治療選択を検討し、ガイドを用いた即時埋入と審美補綴を行った報告。",
    "figure": "図5：埋入直後のデンタルX線。",
    "learn": "欠損の補い方の選択、ワックスアップ、周囲歯との審美性を読む。",
    "limit": "天然歯保存との比較試験ではない。"
  },
  {
    "id": "PMC12049668",
    "ja": "免疫抑制治療中のCrohn病患者のインプラント治療",
    "title": "Dental Implant Treatment With Guided Bone Regeneration in a Patient With Active Crohn’s Disease Under Long-Term Immunosuppressive and Anti-inflammatory Therapy",
    "category": "全身疾患・薬剤",
    "level": "応用",
    "type": "症例報告",
    "direct": false,
    "observed": "活動性Crohn病で免疫抑制・抗炎症治療中の患者に治療計画を変更しGBRを行った症例。",
    "figure": "図3：骨造成に関する記載。",
    "learn": "全身疾患・薬剤・創傷治癒を踏まえた判断と医科連携、経過を原著で読む。",
    "limit": "免疫抑制患者への一般的適応や薬剤変更を支持するものではない。"
  }
];
 const tabs=[['case-db-intl','case-intl-panel'],['case-db-jp','case-jp-panel'],['case-db-curated','case-curated-panel']];
 function activate(id){for(const [button,panel] of tabs){const on=button===id;$(panel).hidden=!on;$(button).classList.toggle('active',on);$(button).setAttribute('aria-pressed',String(on));}}
 // Preserve the existing two handlers; run after them to sync the added panel.
 for(const [id] of tabs)$(id).addEventListener('click',()=>activate(id));
 for(const category of [...new Set(cases.map(c=>c.category))]){const o=el('option',category);o.value=category;$('curated-topic').append(o);}
 const norm=s=>String(s).normalize('NFKC').toLowerCase().trim();
 function matches(c){const q=norm($('curated-search').value).split(/\s+/).filter(Boolean),text=norm(Object.values(c).join(' ')),t=$('curated-topic').value,l=$('curated-level').value,v=$('curated-verified').value;return (t==='all'||c.category===t)&&(l==='all'||c.level===l)&&(v==='all'||(v==='direct')===c.direct)&&q.every(x=>text.includes(x));}
 function card(c){const a=el('article',undefined,'curated-card'),top=el('div',undefined,'line');top.append(el('span',c.level+'｜'+c.category,'tag'),el('small',c.type));a.append(top,el('h3',c.ja),el('p',c.title,'muted'),el('p',c.id+'｜PMC公開全文へのリンク','muted'));const d=el('details'),summary=el('summary','症例概要・図表・学習ポイント');d.append(summary);for(const [h,t] of [['症例概要（確認した記述）',c.observed],['図表を読む入口',c.figure],['学習ポイント（読むときの問い）',c.learn],['注意点',c.limit],['確認範囲',c.direct?'PMC本文の一部と図関連記述を直接確認。全文精読・画像の目視確認は未実施。':'PMC本文・図関連記述の検索表示を確認。直接閲覧・全文精読・画像の目視確認は未実施。']])d.append(el('h4',h),el('p',t));a.append(d);const links=el('div',undefined,'line');links.append(link('PMCで全文・図表を読む','https://pmc.ncbi.nlm.nih.gov/articles/'+c.id+'/'),link('PubMedで書誌を確認','https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(c.id)));a.append(links);return a;}
 function render(){const list=cases.filter(matches);$('curated-results').replaceChildren(...list.map(card));$('curated-status').textContent=list.length+' / '+cases.length+'文献'+(list.length?'':'｜該当する症例がありません。条件を変更してください。');}
 for(const id of ['curated-search','curated-topic','curated-level','curated-verified'])$(id).addEventListener(id==='curated-search'?'input':'change',render);
 $('curated-clear').onclick=()=>{$('curated-search').value='';for(const id of ['curated-topic','curated-level','curated-verified'])$(id).value='all';render();};render();
})();
