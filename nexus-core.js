(function(){
'use strict';
const SESSION='nexus_session_v1', USERS='nexus_users_v1', STATE='nexus_state_v2', API='nexus_exchange_api_v1';
const SYMBOLS=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT'];
const PAIR_LABELS=Object.fromEntries(SYMBOLS.map(s=>[s,s.replace('USDT','/USDT')]));
function safeJson(key,fallback){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}}
function getSession(){return safeJson(SESSION,null)}
function getUsers(){return safeJson(USERS,[])}
function getState(){return safeJson(STATE,{})}
function saveState(v){localStorage.setItem(STATE,JSON.stringify(v))}
function stateFor(email){const all=getState();if(!all[email]){all[email]={balance:0,pnl:0,activity:[],investments:[],connections:[]};saveState(all)}return all[email]}
function updateState(email,patch){const all=getState();const cur=all[email]||{balance:0,pnl:0,activity:[],investments:[],connections:[]};all[email]={...cur,...patch};saveState(all);return all[email]}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
function money(v){return '$'+Number(v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function guard(){const s=getSession();if(!s){location.replace('index.html');return null}return s}
function navMap(){return {'Overview':'dashboard.html','Markets':'markets.html','Market':'markets.html','Trade':'trade.html','Spot':'trade.html','Copy Trading':'copy-trading.html','Assets':'assets.html','Wallet':'assets.html','Invest':'invest.html','Activity':'activity.html','Account':'account.html','Admin':'admin.html','Exchanges / API':'exchanges.html','API':'exchanges.html'} }
function normalizedText(el){return (el?.textContent||'').trim().replace(/\s+/g,' ')}
function labelText(el){
 const spans=[...el.querySelectorAll?.('span')||[]].map(s=>normalizedText(s)).filter(Boolean);
 const candidates=spans.filter(x=>!['dashboard','show_chart','person_search','account_balance_wallet','payments','history','manage_accounts','admin_panel_settings','hub'].includes(x));
 return candidates[candidates.length-1] || normalizedText(el);
}
function removeAdminForUsers(s){
 document.querySelectorAll('a').forEach(a=>{
   const txt=labelText(a);
   if(txt==='Admin' || /(^|\s)Admin$/.test(txt)){
     if(s.role!=='admin'){
       const li=a.closest('li');
       (li||a).remove();
     } else a.href='admin.html';
   }
 });
 document.querySelectorAll('[data-admin-only]').forEach(el=>{if(s.role!=='admin')el.remove()});
}
function wireNav(s){
 const map=navMap();
 document.querySelectorAll('a').forEach(a=>{
   const t=labelText(a);
   if(map[t]) a.href=map[t];
   const m=t.match(/^(BTC|ETH|SOL|BNB|XRP|ADA)\/USDT$/);
   if(m) a.href='trade.html?symbol='+m[1]+'USDT';
   if(/View Profile|Trader Profile|AlphaQuant/i.test(t)) a.href='trader.html';
 });
 removeAdminForUsers(s);
 // Insert API link after Account if missing.
 const nav=[...document.querySelectorAll('nav')].find(n=>/Overview/.test(n.textContent||'')&&/Assets/.test(n.textContent||''));
 if(nav && ![...nav.querySelectorAll('a')].some(a=>labelText(a)==='Exchanges / API')){
   const account=[...nav.querySelectorAll('a')].find(a=>labelText(a)==='Account');
   if(account){
     const li=account.closest('li');
     const clone=(li||account).cloneNode(true);
     const a=clone.matches?.('a')?clone:clone.querySelector('a');
     a.href='exchanges.html';
     const icon=a.querySelector('.material-symbols-outlined'); if(icon) icon.textContent='hub';
     const txt=[...a.querySelectorAll('span')].find(x=>normalizedText(x)==='Account'); if(txt) txt.textContent='Exchanges / API';
     else a.append(document.createTextNode(' Exchanges / API'));
     (li||account).insertAdjacentElement('afterend',clone);
   }
 }
}
function addGlobalStyle(){
 if(document.getElementById('nexusCoreStyle'))return;
 const st=document.createElement('style'); st.id='nexusCoreStyle'; st.textContent=`
#nexusUserBar{position:fixed;right:18px;bottom:18px;z-index:99999;display:flex;align-items:center;gap:10px;background:#101916;border:1px solid #3c4a42;border-radius:10px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-family:Inter,sans-serif;font-size:12px;color:#bbcabf}#nexusUserBar b{color:#dee4e0}#nexusUserBar button,#nexusUserBar a{border:1px solid #3c4a42;background:#1b211f;color:#dee4e0;border-radius:6px;padding:6px 9px;cursor:pointer;text-decoration:none}#nexusUserBar button:hover,#nexusUserBar a:hover{border-color:#4edea3;color:#4edea3}
#nexusActionModal{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.68);display:none;place-items:center;padding:20px}#nexusActionModal.open{display:grid}#nexusActionModal .box{width:min(460px,100%);background:#0e1815;border:1px solid #33433c;border-radius:14px;padding:20px;color:#eef5f1;font-family:Inter,sans-serif;box-shadow:0 24px 70px rgba(0,0,0,.5)}#nexusActionModal h3{margin:0 0 9px;font-size:18px}#nexusActionModal p{margin:0 0 16px;color:#9fb2a8;line-height:1.5}#nexusActionModal .actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap}#nexusActionModal button,#nexusActionModal a{border:1px solid #405047;border-radius:7px;padding:9px 12px;background:#17221e;color:#eef5f1;text-decoration:none;cursor:pointer;font-weight:700}#nexusActionModal .primary{background:#4edea3;color:#052015;border-color:#4edea3}.nexus-live-status{font-size:10px;color:#8fa59a;margin-left:8px;white-space:nowrap}
#nexusPrefs{position:fixed;right:18px;top:12px;z-index:100001;display:flex;gap:6px}#nexusPrefs button{min-width:38px;height:32px;padding:0 9px;border:1px solid #3c4a42;background:#15201c;color:#e7eee9;border-radius:7px;font:800 11px Inter,sans-serif;cursor:pointer}

#nexusMobileNav{display:none}
@media(max-width:768px){
 html,body{max-width:100vw!important;overflow-x:hidden!important}
 body{padding-bottom:68px!important}
 aside,body>aside,.sidebar,.side{display:none!important}
 main{margin-left:0!important;width:100%!important;max-width:100vw!important;min-width:0!important}
 header{min-width:0!important;padding-left:10px!important;padding-right:10px!important;gap:8px!important}
 header nav{overflow-x:auto!important;white-space:nowrap!important;max-width:48vw!important;scrollbar-width:none}
 header nav::-webkit-scrollbar{display:none}
 #nexusMobileNav{position:fixed;display:flex;left:0;right:0;bottom:0;height:62px;z-index:100050;background:#101916;border-top:1px solid #34423b;overflow-x:auto;padding:5px 6px calc(5px + env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(0,0,0,.28)}
 #nexusMobileNav a{flex:1 0 68px;min-width:68px;text-decoration:none;color:#9fb2a8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 9px Inter,sans-serif}
 #nexusMobileNav a b{font-size:18px;line-height:18px;color:#4edea3}
 #nexusUserBar{right:8px!important;bottom:72px!important;max-width:calc(100vw - 16px)!important;font-size:10px!important;padding:6px 7px!important}
 #nexusPrefs{right:8px!important;top:8px!important}
 .layout{display:block!important}.main{padding:16px!important}
 .grid{grid-template-columns:1fr!important}.c4,.c6,.c8,.c12{grid-column:1!important}.formgrid{grid-template-columns:1fr!important}
 .card{overflow-x:auto}.table,table{max-width:100%}
 #nexusChartWrap{min-height:330px!important;height:48vh!important;max-height:430px!important}
 body:has(#nexusChartWrap) main{overflow:visible!important;height:auto!important;min-height:100vh!important}
 body:has(#nexusChartWrap) main>div.flex-1{overflow:visible!important}
 body:has(#nexusChartWrap) .p-unit.gap-unit{display:flex!important;flex-direction:column!important;height:auto!important;overflow:visible!important}
 body:has(#nexusChartWrap) .p-unit.gap-unit>.flex{flex-direction:column!important;width:100%!important;min-width:0!important}
 body:has(#nexusChartWrap) .w-72,body:has(#nexusChartWrap) .w-64{width:100%!important}
 body:has(#nexusChartWrap) .shrink-0{max-width:100%!important}
 body:has(#nexusChartWrap) .overflow-hidden{overflow:auto!important}
}
@media(max-width:480px){
 h1{font-size:23px!important}.main{padding:12px!important}
 #nexusChartWrap{height:390px!important}
 header{height:auto!important;min-height:48px!important;flex-wrap:wrap!important}
 #nexusUserBar span{max-width:130px;overflow:hidden;text-overflow:ellipsis}
}
html.nexus-light #nexusMobileNav{background:#fff;border-color:#c4cec8}

html.nexus-light body,body.nexus-light{background:#f3f6f4!important;color:#18211d!important}html.nexus-light .bg-surface,html.nexus-light .bg-background{background:#f3f6f4!important}html.nexus-light .bg-surface-container-lowest{background:#fff!important}html.nexus-light .bg-surface-container-low{background:#eef2ef!important}html.nexus-light .bg-surface-container,html.nexus-light .bg-surface-container-high,html.nexus-light .bg-surface-container-highest,html.nexus-light .bg-surface-variant{background:#e4eae6!important}html.nexus-light .text-on-surface{color:#18211d!important}html.nexus-light .text-on-surface-variant{color:#526158!important}html.nexus-light .border-outline-variant{border-color:#c4cec8!important}html.nexus-light #nexusUserBar{background:#fff;color:#526158;border-color:#c4cec8}html.nexus-light #nexusUserBar b{color:#18211d}html.nexus-light #nexusPrefs button{background:#fff;color:#18211d;border-color:#c4cec8}html.nexus-light .side{background:#eef2ef!important}html.nexus-light .card{background:#fff!important}html.nexus-light input,html.nexus-light select{background:#fff!important;color:#18211d!important}

#nexusMobileMenuBtn,#nexusMobileDrawer,#nexusMobileShade{display:none}
@media(max-width:768px){
body{padding-bottom:82px!important}body>aside:not(#nexusMobileDrawer),.sidebar,.side{display:none!important}
#nexusMobileNav{height:72px!important;background:#171d1b!important;padding:5px 3px calc(5px + env(safe-area-inset-bottom))!important}
#nexusMobileNav a{flex:1 1 20%!important;min-width:0!important;color:#8f9e97!important;font-size:9px!important;gap:5px!important}
#nexusMobileNav a b{font-size:25px!important;line-height:24px!important;color:#87958f!important}#nexusMobileNav a.active,#nexusMobileNav a.active b{color:#4edea3!important}
#nexusMobileMenuBtn{display:flex;position:fixed;right:12px;top:12px;z-index:100060;width:40px;height:40px;border:1px solid #3b4b44;background:#16201c;border-radius:8px;align-items:center;justify-content:center;flex-direction:column;gap:5px}
#nexusMobileMenuBtn i{width:20px;height:2px;background:#d9e5df;border-radius:2px}
#nexusMobileShade{display:block;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100070;opacity:0;visibility:hidden;transition:.18s}#nexusMobileShade.open{opacity:1;visibility:visible}
#nexusMobileDrawer{display:flex!important;position:fixed!important;right:0!important;left:auto!important;top:0!important;bottom:0!important;z-index:100080!important;width:min(84vw,340px)!important;background:#101916!important;border-left:1px solid #34443c!important;transform:translateX(105%);transition:.2s;flex-direction:column!important;padding:0!important;overflow:auto!important}
#nexusMobileDrawer.open{transform:translateX(0)}.nmd-head{display:flex;align-items:center;justify-content:space-between;padding:18px 16px;border-bottom:1px solid #304038;color:#4edea3;font:800 17px Inter,sans-serif}.nmd-head button{border:0;background:transparent;color:#d7e2dd;font-size:30px}
.nmd-links{padding:8px}.nmd-links a{display:flex;justify-content:space-between;align-items:center;padding:14px 12px;color:#d5e1db;text-decoration:none;border-radius:7px;font:600 14px Inter,sans-serif}.nmd-links a.active{background:#12372b;color:#4edea3}.nmd-links a b{font-size:20px}
.nmd-tools{margin-top:auto;display:flex;gap:8px;padding:12px;border-top:1px solid #304038}.nmd-tools button{flex:1;padding:11px;border:1px solid #405048;border-radius:7px;background:#17211d;color:#d9e5df}
header{padding-right:62px!important}#nexusPrefs{display:none!important}#nexusUserBar{bottom:84px!important}.grid-cols-2,.grid-cols-3,.grid-cols-4{grid-template-columns:1fr!important}
}
html.nexus-light #nexusMobileNav,html.nexus-light #nexusMobileDrawer{background:#fff!important}html.nexus-light #nexusMobileMenuBtn{background:#fff}html.nexus-light #nexusMobileMenuBtn i{background:#142019}
`;
 document.head.appendChild(st);
}
function userBar(s){if(document.getElementById('nexusUserBar'))return;const bar=document.createElement('div');bar.id='nexusUserBar';bar.innerHTML='<span><b>'+esc(s.name||s.email)+'</b><br>'+esc(s.email)+'</span>'+(s.role==='admin'?'<a href="admin.html">ADMIN</a>':'')+'<button id="nexusLogout">Выйти</button>';document.body.appendChild(bar);document.getElementById('nexusLogout').onclick=()=>{localStorage.removeItem(SESSION);location.href='index.html'}}
function ensureModal(){if(document.getElementById('nexusActionModal'))return;const m=document.createElement('div');m.id='nexusActionModal';m.innerHTML='<div class="box"><h3 id="nexusModalTitle"></h3><p id="nexusModalBody"></p><div class="actions" id="nexusModalActions"></div></div>';m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')});document.body.appendChild(m)}
function modal(title,body,actions=[]){ensureModal();document.getElementById('nexusModalTitle').textContent=title;document.getElementById('nexusModalBody').textContent=body;const wrap=document.getElementById('nexusModalActions');wrap.innerHTML='';for(const a of actions){const el=document.createElement(a.href?'a':'button');el.textContent=a.label;if(a.href)el.href=a.href;if(a.primary)el.className='primary';if(a.onClick)el.onclick=()=>{a.onClick();document.getElementById('nexusActionModal').classList.remove('open')};wrap.appendChild(el)}const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>document.getElementById('nexusActionModal').classList.remove('open');wrap.appendChild(close);document.getElementById('nexusActionModal').classList.add('open')}
function wireActions(s){
 document.addEventListener('click',e=>{
   const el=e.target.closest('button,a'); if(!el) return;
   if(el.id==='nexusLogout')return;
   const t=normalizedText(el);
   const icon=normalizedText(el.querySelector?.('.material-symbols-outlined'));
   if(el.tagName==='A' && el.getAttribute('href') && el.getAttribute('href')!=='#')return;
   if(/^Trade$|Quick Trade/.test(t)){e.preventDefault();location.href='trade.html';return}
   if(/^Profile$|View Profile|Trader Profile/i.test(t)){e.preventDefault();location.href='trader.html';return}
   if(/^Copy$/.test(t)){e.preventDefault();location.href='copy-trading.html';return}
   if(/Buy Crypto/i.test(t)){e.preventDefault();location.href='trade.html?mode=buy';return}
   if(/Deposit|^Dep$/i.test(t)||icon==='download'){e.preventDefault();modal('Deposit','В статической GitHub Pages версии депозит выполняется через подключённую биржу. Сначала добавьте API-подключение.',[{label:'Подключить биржу',href:'exchanges.html',primary:true},{label:'Открыть Assets',href:'assets.html'}]);return}
   if(/Withdraw|^Wd$/i.test(t)||icon==='upload'){e.preventDefault();modal('Withdraw','Вывод реальных средств требует защищённого backend и подписанного запроса биржи. В этой версии доступен интерфейс подключения.',[{label:'Биржи / API',href:'exchanges.html',primary:true}]);return}
   if(/Transfer/i.test(t)||icon==='swap_horiz'){e.preventDefault();modal('Transfer','Выберите подключённую биржу в разделе Exchanges / API. Реальные переводы не выполняются из браузера без backend.',[{label:'Биржи / API',href:'exchanges.html',primary:true}]);return}
   if(icon==='notifications'||t==='notifications'){e.preventDefault();modal('Notifications','Новых уведомлений нет.');return}
   if(icon==='language'||t==='language'||el.dataset.nexusLanguage==='1'){e.preventDefault();applyLanguage(currentLang()==='en'?'ru':'en');return}
   if(icon==='dark_mode'||t==='dark_mode'||el.dataset.nexusTheme==='1'){e.preventDefault();applyTheme((localStorage.getItem(PREF_THEME)||'dark')==='dark'?'light':'dark');return}
   if(/Hide Small Balances/i.test(t)){e.preventDefault();document.querySelectorAll('[data-small-balance]').forEach(x=>x.classList.toggle('hidden'));return}
   if(/All Assets/i.test(t)){e.preventDefault();location.href='assets.html';return}
   if((el.tagName==='A'&&el.getAttribute('href')==='#')||el.tagName==='BUTTON'){
     // Do not swallow controls that have their own explicit handler.
     if(el.onclick || el.closest('form')) return;
   }
 },true);
}
function applyBalance(s){
 const st=stateFor(s.email),bal=Number(st.balance||0);
 if(s.role==='admin')return;
 const main=document.querySelector('main')||document.body;
 const labels=[...main.querySelectorAll('h1,h2,h3,p,span,div')];
 const balanceLabel=labels.find(el=>normalizedText(el)==='Total Estimated Balance');
 if(balanceLabel){
   const card=balanceLabel.closest('.bg-surface-container-low')||balanceLabel.parentElement?.parentElement;
   if(card){
     const btc=[...card.querySelectorAll('span')].find(el=>/^[0-9,.]+\s+BTC$/.test(normalizedText(el)));
     const usd=[...card.querySelectorAll('span')].find(el=>/^≈\s*\$[0-9,.]+\s+USD$/.test(normalizedText(el)));
     const pnl=[...card.querySelectorAll('span')].find(el=>/\$[0-9,.]+\s*\([+-]?[0-9.]+%\)/.test(normalizedText(el)));
     if(btc) btc.textContent='0.000000 BTC';
     if(usd) usd.textContent='≈ '+money(bal)+' USD';
     if(pnl){pnl.textContent='$0.00 (0.00%)';pnl.style.color='#4edea3';}
   }
 }
 document.querySelectorAll('[data-nexus-balance-usd]').forEach(el=>el.textContent=money(bal));
 document.querySelectorAll('[data-nexus-balance-btc]').forEach(el=>el.textContent='0.000000 BTC');
}
const pairState={};let lastNetwork=0,lastPaint=0,ws=null,restTimer=null;
function fmtPrice(p){p=Number(p);if(!Number.isFinite(p))return '—';if(p>=1000)return p.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});if(p>=1)return p.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:4});return p.toFixed(6)}
function bindPriceCells(){
 for(const sym of SYMBOLS){
   const label=PAIR_LABELS[sym];
   document.querySelectorAll('tr').forEach(tr=>{
     const cells=[...tr.querySelectorAll('th,td')]; if(!cells.length)return;
     if(cells.some(c=>normalizedText(c)===label)){
       const price=cells.find(c=>c.hasAttribute('data-live-price')) || cells.find((c,i)=>i>0 && /^\$?[0-9][0-9,.]*$/.test(normalizedText(c)));
       const change=cells.find(c=>c.hasAttribute('data-live-change')) || cells.find(c=>/^[+-]?[0-9.]+%$/.test(normalizedText(c)));
       if(price)price.dataset.livePrice=sym;if(change)change.dataset.liveChange=sym;
     }
   });
   document.querySelectorAll('a').forEach(a=>{if(normalizedText(a)===label)a.href='trade.html?symbol='+sym});
 }
 document.querySelectorAll('[data-live-price]').forEach(el=>{el.textContent='—'});
 document.querySelectorAll('[data-live-change]').forEach(el=>{el.textContent='—'});
}
function paintLive(force=false){const now=Date.now();if(!force&&now-lastPaint<950)return;lastPaint=now;document.querySelectorAll('[data-live-price]').forEach(el=>{const d=pairState[el.dataset.livePrice];if(d)el.textContent=fmtPrice(d.price)});document.querySelectorAll('[data-live-change]').forEach(el=>{const d=pairState[el.dataset.liveChange];if(d){el.textContent=(d.change>=0?'+':'')+d.change.toFixed(2)+'%';el.style.color=d.change>=0?'#4edea3':'#ff726f'}});window.dispatchEvent(new CustomEvent('nexusprices',{detail:pairState}));}
function ingest(sym,price,open){price=Number(price);open=Number(open);if(!SYMBOLS.includes(sym)||!Number.isFinite(price)||price<=0)return;pairState[sym]={price,change:Number.isFinite(open)&&open>0?((price-open)/open*100):(pairState[sym]?.change||0),updated:Date.now()};lastNetwork=Date.now()}
async function restFallback(){try{const q=encodeURIComponent(JSON.stringify(SYMBOLS));const r=await fetch('https://data-api.binance.vision/api/v3/ticker/24hr?symbols='+q,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const arr=await r.json();for(const x of arr)ingest(x.symbol,x.lastPrice,x.openPrice);paintLive(true)}catch(e){console.warn('Nexus market fallback unavailable',e)}}
function connectWs(){
 const streams=SYMBOLS.map(s=>s.toLowerCase()+'@miniTicker').join('/');
 try{ws=new WebSocket('wss://stream.binance.com:9443/stream?streams='+streams);ws.onmessage=e=>{try{const x=JSON.parse(e.data).data||JSON.parse(e.data);ingest(x.s,x.c,x.o)}catch{}};ws.onopen=()=>{lastNetwork=Date.now()};ws.onclose=()=>setTimeout(connectWs,2500);ws.onerror=()=>{try{ws.close()}catch{}}}catch{setTimeout(connectWs,2500)}
}
function startPrices(){bindPriceCells();connectWs();restFallback();setInterval(()=>{paintLive(true);if(Date.now()-lastNetwork>3500)restFallback()},1000)}

const PREF_LANG='nexus_lang_v1', PREF_THEME='nexus_theme_v1';
const I18N={
 ru:{'Overview':'Обзор','Markets':'Рынки','Trade':'Торговля','Copy Trading':'Копитрейдинг','Assets':'Активы','Invest':'Инвестиции','Activity':'Активность','Account':'Аккаунт','Admin':'Админ','Exchanges / API':'Биржи / API','Deposit':'Пополнить','Withdraw':'Вывести','Transfer':'Перевод','Buy Crypto':'Купить крипто','Hot Markets':'Популярные рынки','Market Insights':'Обзор рынка','Total Estimated Balance':'Общий баланс','Portfolio Allocation':'Распределение портфеля','Today’s PnL':'PnL сегодня',"Today's PnL":'PnL сегодня','Profile':'Профиль','Copy':'Копировать','Followers':'Подписчики','Win Rate':'Процент побед','Risk Score':'Риск'},
 en:{'Обзор':'Overview','Рынки':'Markets','Торговля':'Trade','Копитрейдинг':'Copy Trading','Активы':'Assets','Инвестиции':'Invest','Активность':'Activity','Аккаунт':'Account','Админ':'Admin','Биржи / API':'Exchanges / API','Пополнить':'Deposit','Вывести':'Withdraw','Перевод':'Transfer','Купить крипто':'Buy Crypto','Профиль':'Profile','Копировать':'Copy'}
};
function currentLang(){return localStorage.getItem(PREF_LANG)||'en'}
function applyLanguage(lang){localStorage.setItem(PREF_LANG,lang);document.documentElement.lang=lang;const dict=I18N[lang]||{};document.querySelectorAll('a,button,h1,h2,h3,h4,p,span,th,td,div.label,.eyebrow').forEach(el=>{if(el.children.length)return;const raw=(el.textContent||'').trim();if(dict[raw])el.textContent=dict[raw]});updatePrefControls()}
function applyTheme(theme){localStorage.setItem(PREF_THEME,theme);document.documentElement.classList.toggle('nexus-light',theme==='light');document.body.classList.toggle('nexus-light',theme==='light');updatePrefControls()}
function updatePrefControls(){
 document.querySelectorAll('[data-nexus-lang-label]').forEach(x=>x.textContent=currentLang().toUpperCase());
 document.querySelectorAll('[data-nexus-theme-label]').forEach(x=>x.textContent=(localStorage.getItem(PREF_THEME)||'dark')==='dark'?'☾':'☀');
}
function enhanceHeaderControls(){
 let hasLang=false,hasTheme=false;
 document.querySelectorAll('button').forEach(b=>{
   const icon=normalizedText(b.querySelector('.material-symbols-outlined'));
   if(icon==='language'){
     hasLang=true;b.dataset.nexusLanguage='1';b.title='Русский / English';
     let lab=b.querySelector('[data-nexus-lang-label]');
     if(!lab){lab=document.createElement('span');lab.setAttribute('data-nexus-lang-label','');lab.style.cssText='font:800 9px Inter,sans-serif;margin-left:2px;vertical-align:2px';b.appendChild(lab)}
   }
   if(icon==='dark_mode'){hasTheme=true;b.dataset.nexusTheme='1';b.title='Тёмная / светлая тема'}
 });
 if(!hasLang || !hasTheme){
   const d=document.createElement('div');d.id='nexusPrefs';
   d.innerHTML=(!hasLang?'<button id="nexusLang" title="Русский / English">🌐 <span data-nexus-lang-label>EN</span></button>':'')+(!hasTheme?'<button id="nexusTheme" title="Тёмная / светлая тема"><span data-nexus-theme-label>☾</span></button>':'');
   document.body.appendChild(d);
   d.querySelector('#nexusLang')?.addEventListener('click',()=>applyLanguage(currentLang()==='en'?'ru':'en'));
   d.querySelector('#nexusTheme')?.addEventListener('click',()=>applyTheme((localStorage.getItem(PREF_THEME)||'dark')==='dark'?'light':'dark'));
 }
 updatePrefControls();
}
function buildMobileNav(s){
 if(document.getElementById('nexusMobileNav'))return;
 const page=(location.pathname.split('/').pop()||'dashboard.html').toLowerCase();
 const items=[['Главная','Home','dashboard.html','⌂'],['Рынки','Markets','markets.html','⌁'],['Торговля','Trade','trade.html','↗'],['Копирование','Copy','copy-trading.html','◎'],['Активы','Assets','assets.html','▣']];
 const n=document.createElement('nav');n.id='nexusMobileNav';n.innerHTML=items.map(([ru,en,href,ico])=>'<a class="'+(page===href?'active':'')+'" href="'+href+'"><b>'+ico+'</b><span data-ru="'+ru+'" data-en="'+en+'">'+(currentLang()==='ru'?ru:en)+'</span></a>').join('');document.body.appendChild(n);
 const btn=document.createElement('button');btn.id='nexusMobileMenuBtn';btn.type='button';btn.innerHTML='<i></i><i></i><i></i>';document.body.appendChild(btn);
 const shade=document.createElement('div');shade.id='nexusMobileShade';document.body.appendChild(shade);
 const d=document.createElement('aside');d.id='nexusMobileDrawer';let links=[['Главная','Overview','dashboard.html'],['Рынки','Markets','markets.html'],['Торговля','Trade','trade.html'],['Копи-трейдинг','Copy Trading','copy-trading.html'],['Активы','Assets','assets.html'],['Инвестиции','Invest','invest.html'],['Активность','Activity','activity.html'],['Аккаунт','Account','account.html'],['Биржи / API','Exchanges / API','exchanges.html']];if(s.role==='admin')links.push(['Админ','Admin','admin.html']);
 d.innerHTML='<div class="nmd-head"><strong>Nexus Exchange Pro</strong><button id="nmdClose">×</button></div><div class="nmd-links">'+links.map(([ru,en,href])=>'<a href="'+href+'" class="'+(page===href?'active':'')+'"><span data-ru="'+ru+'" data-en="'+en+'">'+(currentLang()==='ru'?ru:en)+'</span><b>›</b></a>').join('')+'</div><div class="nmd-tools"><button id="nmdLang">🌐 <span data-nexus-lang-label>'+currentLang().toUpperCase()+'</span></button><button id="nmdTheme">◐</button></div>';document.body.appendChild(d);
 const open=()=>{d.classList.add('open');shade.classList.add('open')},close=()=>{d.classList.remove('open');shade.classList.remove('open')};btn.onclick=open;shade.onclick=close;d.querySelector('#nmdClose').onclick=close;d.querySelector('#nmdLang').onclick=()=>applyLanguage(currentLang()==='en'?'ru':'en');d.querySelector('#nmdTheme').onclick=()=>applyTheme((localStorage.getItem(PREF_THEME)||'dark')==='dark'?'light':'dark');
}
function initPrefs(){applyTheme(localStorage.getItem(PREF_THEME)||'dark');setTimeout(()=>applyLanguage(currentLang()),0);enhanceHeaderControls()}

window.Nexus={getSession,getUsers,getState,stateFor,updateState,money,esc,pairState,APIKEY:API};
document.addEventListener('DOMContentLoaded',()=>{addGlobalStyle();initPrefs();const s=guard();if(!s)return;wireNav(s);buildMobileNav(s);applyBalance(s);userBar(s);wireActions(s);startPrices()});
})();
