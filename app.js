'use strict';
const $=id=>document.getElementById(id);
const endpoint='https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const base='(TITLE_ABS:"dental implant" OR TITLE_ABS:"dental implants" OR TITLE_ABS:"oral implant" OR TITLE_ABS:"oral implants" OR TITLE_ABS:"peri-implant" OR TITLE_ABS:periimplantitis OR TITLE_ABS:"implant dentistry" OR TITLE_ABS:"osseointegrated implant") AND SRC:MED';
const guide='(PUB_TYPE:"practice guideline" OR PUB_TYPE:guideline OR TITLE:consensus OR TITLE:guideline OR TITLE:guidelines OR TITLE:"position statement")';
const important=`(${guide} OR PUB_TYPE:"systematic review" OR PUB_TYPE:"meta-analysis" OR PUB_TYPE:"randomized controlled trial" OR TITLE:"systematic review" OR TITLE:"meta-analysis" OR TITLE:randomized OR TITLE:randomised)`;
const topics=[['すべて',''],['診断・治療計画','(TITLE_ABS:"treatment planning" OR TITLE_ABS:CBCT OR TITLE_ABS:"guided surgery")'],['骨造成・GBR','(TITLE_ABS:"bone augmentation" OR TITLE_ABS:"guided bone regeneration" OR TITLE_ABS:GBR)'],['サイナスリフト','(TITLE_ABS:"sinus lift" OR TITLE_ABS:"sinus floor elevation" OR TITLE_ABS:"sinus augmentation")'],['即時埋入・荷重','(TITLE_ABS:"immediate placement" OR TITLE_ABS:"immediate implant" OR TITLE_ABS:"immediate loading")'],['インプラント周囲炎','(TITLE_ABS:"peri-implantitis" OR TITLE_ABS:periimplantitis OR TITLE_ABS:"peri-implant mucositis")'],['補綴','(TITLE_ABS:prosthesis OR TITLE_ABS:prosthetic OR TITLE_ABS:abutment OR TITLE_ABS:overdenture)'],['全身疾患・薬剤','(TITLE_ABS:diabetes OR TITLE_ABS:antiresorptive OR TITLE_ABS:bisphosphonate OR TITLE_ABS:anticoagulant)'],['感染予防・抗菌薬','(TITLE_ABS:antibiotic OR TITLE_ABS:infection OR TITLE_ABS:prophylaxis)'],['長期予後・メインテナンス','(TITLE_ABS:survival OR TITLE_ABS:maintenance OR TITLE_ABS:"long-term")']];
let tab='latest', records=[], cursor='*', busy=false, total=0, lastQuery='', generation=0;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let saved=read('sir.saved.v1',{});if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={};
function write(){try{localStorage.setItem('sir.saved.v1',JSON.stringify(saved));return true}catch{return false}}
function classify(p){const t=String(p.title||'').toLowerCase(), raw=p.pubTypeList?.pubType??p.pubType??[], types=(Array.isArray(raw)?raw.join(' '):String(raw)).toLowerCase();if(/retract|expression of concern|erratum|correction|corrected and republished/.test(types)||/^(retraction|correction|erratum|expression of concern)\b/.test(t))return {rank:0,label:'撤回・訂正等の確認',why:'出版種別またはタイトルに警告語'};if(/practice guideline|\bguideline\b/.test(types)||/\b(consensus|guidelines?|position statement)\b/.test(t))return {rank:4,label:'S 指針候補',why:'ガイドライン・コンセンサス関連の出版種別またはタイトル'};if(/systematic review|meta.analysis/.test(types+' '+t))return {rank:3,label:'A SR・メタ解析候補',why:'システマティックレビュー・メタ解析関連の表記'};if(/randomi[sz]ed controlled trial|clinical trial|cohort/.test(types+' '+t)||/\brandomi[sz]ed\b/.test(t))return {rank:2,label:'B 臨床研究候補',why:'臨床試験・ランダム化・コホート関連の表記'};return {rank:1,label:'C その他・未分類',why:'優先分類に該当する表記なし（重要性を否定しない）'}}
function key(p){return `${p.source||'MED'}:${p.id||p.pmid||p.doi}`}
function date(p){return p.firstPublicationDate||String(p.pubYear||'')}
function buildQuery(){const q=[base];const days=Number($('period').value);if(days){const d=new Date();d.setUTCDate(d.getUTCDate()-days);q.push(`FIRST_PDATE:[${d.toISOString().slice(0,10)} TO ${new Date().toISOString().slice(0,10)}]`)}const topic=topics[Number($('topic').value)]?.[1];if(topic)q.push(topic);const s=$('search').value.trim().replace(/["\\\n\r]/g,' ').trim();if(s)q.push(`TITLE_ABS:"${s}"`);if(tab==='important')q.push(important);if(tab==='guides')q.push(guide);return q.join(' AND ')}
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e}
function strip(s){const doc=new DOMParser().parseFromString(String(s||''),'text/html');doc.querySelectorAll('script,style').forEach(n=>n.remove());return doc.body.textContent||''}
function link(label,url){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function makeCard(p){const a=el('article'),c=classify(p),head=el('div',undefined,'line');head.append(el('span',c.label,'tag '+(c.rank===0?'warn':c.rank>=3?'priority':'')),el('small',date(p)||'掲載日不明'));if(p.isOpenAccess==='Y')head.append(el('span','OA','tag'));a.append(head,el('h3',strip(p.title)||'タイトル未登録'),el('div',[p.journalTitle||p.journalInfo?.journal?.title,p.authorString].filter(Boolean).join(' / '),'muted'),el('p','判定理由：'+c.why,'muted'));const buttons=el('div',undefined,'line');const pmid=p.pmid||(p.source==='MED'?p.id:null);if(pmid&&/^\d+$/.test(pmid))buttons.append(link('PubMed',`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`));if(p.doi&&/^10\.\d{4,9}\//.test(p.doi))buttons.append(link('DOI・原文','https://doi.org/'+encodeURI(p.doi)));if(p.pmcid&&/^PMC\d+$/.test(p.pmcid))buttons.append(link('PMC全文',`https://pmc.ncbi.nlm.nih.gov/articles/${p.pmcid}/`));const k=key(p),b=el('button',saved[k]?'保存済み ×':'＋ 保存');b.onclick=()=>{if(saved[k])delete saved[k];else saved[k]={...p,abstractText:undefined};if(!write())$('status').textContent='端末に保存できませんでした（この画面内のみ）';if(tab==='saved')render();else b.textContent=saved[k]?'保存済み ×':'＋ 保存'};buttons.append(b);a.append(buttons);if(p.abstractText){const d=el('details');d.append(el('summary','英語抄録を表示'),el('div',strip(p.abstractText),'abstract'));a.append(d)}return a}
function render(){const list=$('results');list.replaceChildren();let arr=tab==='saved'?Object.values(saved):[...records];arr.sort((a,b)=>(tab==='important'||tab==='guides'?classify(b).rank-classify(a).rank:0)||date(b).localeCompare(date(a)));if(!arr.length)list.append(el('p',busy?'文献を取得中…':tab==='saved'?'保存した論文はまだありません。':'表示できる文献がありません。','muted'));else arr.forEach(p=>list.append(makeCard(p)));$('more').hidden=tab==='saved'||busy||!cursor||records.length>=total;}

// Ver 1.0.1: direct JSON first; sandboxed Europe PMC JSONP fallback.
let preferredTransport='fetch', callbackCount=0;
function validatePage(data){
  if(!data || !Array.isArray(data.resultList?.result) || !Number.isFinite(data.hitCount)) throw new Error('API応答形式が不正');
  return data;
}
function requestJSONP(params){
  return new Promise((resolve,reject)=>{
    const callback='sirEpmc_'+Date.now()+'_'+(++callbackCount);
    const query=new URLSearchParams(params);query.set('callback',callback);
    const url=endpoint+'?'+query.toString();
    const frame=document.createElement('iframe');
    frame.hidden=true;frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('title','Europe PMC API通信');
    let timer,settled=false;
    function finish(error,data){
      if(settled)return;settled=true;clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();
      if(error)reject(error);else resolve(data);
    }
    function receive(event){
      if(event.source!==frame.contentWindow||event.origin!=='null'||event.data?.token!==callback)return;
      if(event.data.error){finish(new Error(event.data.error));return}
      try{finish(null,validatePage(event.data.payload))}catch(e){finish(e)}
    }
    // Run third-party script in an opaque-origin iframe, not in the app's origin.
    // JSON.stringify + escaping '<' prevent any search input from closing the script tag.
    const literal=v=>JSON.stringify(v).replace(/</g,'\\u003c');
    const target=literal(location.origin);
    const code=`const token=${literal(callback)},target=${target};let received=false;const send=(payload,error)=>parent.postMessage({token,payload,error},target);window[token]=data=>{received=true;send(data,null)};const s=document.createElement('script');s.src=${literal(url)};s.onerror=()=>send(null,'JSONP読み込み失敗');s.onload=()=>{if(!received)send(null,'JSONPコールバックなし')};document.head.append(s);`;
    frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' https://www.ebi.ac.uk; base-uri \'none\'; form-action \'none\'"><script>'+code+'</'+'script></head><body></body></html>';
    window.addEventListener('message',receive);
    timer=setTimeout(()=>finish(new Error('JSONPタイムアウト')),20000);
    document.body.append(frame);
  });
}
async function requestJSON(params){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(endpoint+'?'+params.toString(),{signal:controller.signal,credentials:'omit'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    return validatePage(await response.json());
  }finally{clearTimeout(timer)}
}
async function requestPage(params,g){
  const methods=preferredTransport==='jsonp'?['jsonp','fetch']:['fetch','jsonp'];const errors=[];
  for(const method of methods){
    if(g!==generation)throw new Error('検索が切り替わりました');
    try{
      if(method==='jsonp')$('status').textContent='Europe PMCから取得中（代替通信）…';
      const data=await (method==='jsonp'?requestJSONP(params):requestJSON(params));
      if(g===generation)preferredTransport=method;
      return {data,method};
    }catch(e){errors.push(method+': '+(e?.message||String(e)))}
  }
  throw new Error(errors.join(' / '));
}

async function load(reset=true){if(tab==='saved')return;const g=reset?++generation:generation;if(busy&&!reset)return;if(reset){records=[];cursor='*';total=0;lastQuery=buildQuery()}if(!cursor)return;busy=true;$('status').classList.remove('error');$('refresh').disabled=true;$('status').textContent='Europe PMCから取得中…';render();try{const params=new URLSearchParams({query:lastQuery+' sort_date:y',format:'json',resultType:'core',pageSize:'25',cursorMark:cursor});const {data,method}=await requestPage(params,g);if(g!==generation)return;if(!Array.isArray(data.resultList?.result)||!Number.isFinite(data.hitCount))throw new Error('不正な応答');const seen=new Set(records.map(key));for(const p of data.resultList.result){if(!seen.has(key(p))){records.push(p);seen.add(key(p))}}total=data.hitCount;cursor=data.nextCursorMark&&data.nextCursorMark!==cursor?data.nextCursorMark:null;$('status').textContent=`${records.length}件取得 / 検索該当 ${total}件　更新 ${new Date().toLocaleString('ja-JP')}（${method==='jsonp'?'代替通信':'通常通信'}）`;}catch(e){if(g!==generation)return;$('status').textContent='取得失敗：'+(e?.message||String(e))+'。検索・更新で再試行できます。';const manual=new URLSearchParams({query:lastQuery,format:'json',resultType:'lite',pageSize:'5'});$('status').append(document.createTextNode(' '),link('API直接確認',endpoint+'?'+manual.toString()));console.warn('Europe PMC search failed',e);$('status').classList.add('error');}finally{if(g===generation){busy=false;$('refresh').disabled=false;render()}}}
for(let i=0;i<topics.length;i++){const o=el('option',topics[i][0]);o.value=i;$('topic').append(o)}
function switchTab(t){tab=t;document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});$('status').classList.remove('error');if(tab==='saved'){generation++;busy=false;$('refresh').disabled=false;$('status').textContent='端末内の保存文献（書誌情報のみ）';render()}else load()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));$('refresh').onclick=()=>{if(tab==='saved')switchTab('latest');else{$('status').classList.remove('error');load()}};$('more').onclick=()=>load(false);$('search').onkeydown=e=>{if(e.key==='Enter')$('refresh').click()};$('period').onchange=$('topic').onchange=()=>{if(tab!=='saved')load()};switchTab('latest');
