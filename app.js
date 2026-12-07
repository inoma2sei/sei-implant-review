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
function makeCard(p){const a=el('article'),c=classify(p),head=el('div',undefined,'line');head.append(el('span',c.label,'tag '+(c.rank===0?'warn':c.rank>=3?'priority':'')),el('small',date(p)||'掲載日不明'));if(p.isOpenAccess==='Y')head.append(el('span','OA','tag'));a.append(head,el('h3',(p.plainText?p.title:strip(p.title))||'タイトル未登録'),el('div',[p.journalTitle||p.journalInfo?.journal?.title,p.authorString].filter(Boolean).join(' / '),'muted'),el('p','判定理由：'+c.why,'muted'));const buttons=el('div',undefined,'line');const pmid=p.pmid||(p.source==='MED'?p.id:null);if(pmid&&/^\d+$/.test(pmid))buttons.append(link('PubMed',`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`));if(p.doi&&/^10\.\d{4,9}\//.test(p.doi))buttons.append(link('DOI・原文','https://doi.org/'+encodeURI(p.doi)));if(p.pmcid&&/^PMC\d+$/.test(p.pmcid))buttons.append(link('PMC全文',`https://pmc.ncbi.nlm.nih.gov/articles/${p.pmcid}/`));const k=key(p),b=el('button',saved[k]?'保存済み ×':'＋ 保存');b.onclick=()=>{if(saved[k])delete saved[k];else saved[k]={...p,abstractText:undefined};if(!write())$('status').textContent='端末に保存できませんでした（この画面内のみ）';if(tab==='saved')render();else b.textContent=saved[k]?'保存済み ×':'＋ 保存'};buttons.append(b);a.append(buttons);if(p.abstractText){const d=el('details');d.append(el('summary','英語抄録を表示'),el('div',p.plainText?p.abstractText:strip(p.abstractText),'abstract'));a.append(d)}return a}
function render(){const list=$('results');list.replaceChildren();let arr=tab==='saved'?Object.values(saved):[...records];arr.sort((a,b)=>(tab==='important'||tab==='guides'?classify(b).rank-classify(a).rank:0)||date(b).localeCompare(date(a)));if(!arr.length)list.append(el('p',busy?'文献を取得中…':tab==='saved'?'保存した論文はまだありません。':'表示できる文献がありません。','muted'));else arr.forEach(p=>list.append(makeCard(p)));$('more').hidden=tab==='saved'||busy||!cursor||records.length>=total;}

// Ver 1.0.2: PubMed E-utilities first; Europe PMC direct JSON fallback.
const ncbi='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
let provider='pubmed', lastPubmedQuery='', lastRequestTime=0;
function pubmedQuery(q){
  return q.replace(/\s+AND SRC:MED\b/g,'')
    .replace(/FIRST_PDATE:\[([\d-]+) TO ([\d-]+)\]/g,(_,a,b)=>`("${a.replace(/-/g,'/')}"[dp] : "${b.replace(/-/g,'/')}"[dp])`)
    .replace(/(TITLE_ABS|TITLE|PUB_TYPE):("[^"]+"|[^\s()]+)/g,(_,field,value)=>`${value}[${{TITLE_ABS:'tiab',TITLE:'ti',PUB_TYPE:'pt'}[field]}]`);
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
async function requestPage(reset,g){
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

async function load(reset=true){if(tab==='saved')return;const g=reset?++generation:generation;if(busy&&!reset)return;if(reset){records=[];cursor='*';total=0;lastQuery=buildQuery();lastPubmedQuery=pubmedQuery(lastQuery)}if(!cursor)return;busy=true;$('status').classList.remove('error');$('refresh').disabled=true;$('status').textContent='Europe PMCから取得中…';render();try{const {data,method}=await requestPage(reset,g);if(g!==generation)return;if(!Array.isArray(data.resultList?.result)||!Number.isFinite(data.hitCount))throw new Error('不正な応答');const seen=new Set(records.map(key));for(const p of data.resultList.result){if(!seen.has(key(p))){records.push(p);seen.add(key(p))}}total=data.hitCount;cursor=data.nextCursorMark&&data.nextCursorMark!==cursor?data.nextCursorMark:null;$('status').textContent=`${records.length}件取得 / 検索該当 ${total}件　更新 ${new Date().toLocaleString('ja-JP')}（${method==='pubmed'?'PubMed':'Europe PMC'}）`;}catch(e){if(g!==generation)return;$('status').textContent='取得失敗：'+(e?.message||String(e))+'。検索・更新で再試行できます。';const manual=new URLSearchParams({query:lastQuery,format:'json',resultType:'lite',pageSize:'5'});$('status').append(document.createTextNode(' '),link('Europe PMC直接確認',endpoint+'?'+manual.toString()),document.createTextNode(' / '),link('PubMedで同じ検索','https://pubmed.ncbi.nlm.nih.gov/?'+new URLSearchParams({term:lastPubmedQuery})));console.warn('Europe PMC search failed',e);$('status').classList.add('error');}finally{if(g===generation){busy=false;$('refresh').disabled=false;render()}}}
for(let i=0;i<topics.length;i++){const o=el('option',topics[i][0]);o.value=i;$('topic').append(o)}
const tabDescriptions={important:'ガイドライン・システマティックレビュー・メタ解析・RCTなど、優先して読む文献の候補です。',guides:'診療ガイドライン・学会のコンセンサス・見解など、治療方針の参考となる文献の候補です。'};
function updateTabDescription(){const d=$('tab-description');d.textContent=tabDescriptions[tab]||'';d.hidden=!d.textContent;}
function switchTab(t){tab=t;updateTabDescription();document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});$('status').classList.remove('error');if(tab==='saved'){generation++;busy=false;$('refresh').disabled=false;$('status').textContent='端末内の保存文献（書誌情報のみ）';render()}else load()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));$('refresh').onclick=()=>{if(tab==='saved')switchTab('latest');else{$('status').classList.remove('error');load()}};$('more').onclick=()=>load(false);$('search').onkeydown=e=>{if(e.key==='Enter')$('refresh').click()};$('period').onchange=$('topic').onchange=()=>{if(tab!=='saved')load()};switchTab('latest');
