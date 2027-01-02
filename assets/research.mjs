export const finite = value => value !== null && value !== undefined && value !== '' && typeof value !== 'boolean' && Number.isFinite(Number(value));
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = (v, digits=2) => finite(v) ? Number(v).toFixed(digits) : '—';
const pct = v => finite(v) ? `${(Number(v)*100).toFixed(2)}%` : '—';
const stamp = v => v && Number.isFinite(Date.parse(v)) ? new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/London'}).format(new Date(v))+' London' : 'Unknown';
const tone = v => finite(v) ? (Number(v)<0?'negative':'positive') : '';
export function observationTime(row) { return row.quote_available_at || row.data_cutoff || row.timestamp_utc || null; }
export function isFresh(row, now=Date.now()) { const time=Date.parse(observationTime(row)); return Number.isFinite(time) && now-time>=0 && now-time<=36*3600000; }
export function normaliseSignals(rows=[], historical=false) {
  return rows.flatMap(row => ['V1','V2','V3'].map(strategy => {
    const prefix=strategy==='V1'?'':strategy.toLowerCase()+'_';
    if (!row.symbol || !row[prefix+'state']) return null;
    return {symbol:row.symbol,strategy,state:row[prefix+'state'],score:finite(row[prefix+'score'])?Number(row[prefix+'score']):null,
      reason:row[prefix+'reason']||'No reasoning published.',entry:row.price,stop:row[prefix+'stop'],target:row[prefix+'target_1r'],
      observed:observationTime(row),signalAt:row.generated_at,historical, fresh:!historical&&isFresh(row)};
  }).filter(Boolean));
}
export function scanSignals(text='') {
  const records=text.split('\n').filter(Boolean).flatMap(line=>{try {const r=JSON.parse(line);return r&&typeof r==='object'?[r]:[];}catch{return [];}});
  const latest=records.sort((a,b)=>(Date.parse(b.timestamp_utc)||0)-(Date.parse(a.timestamp_utc)||0))[0];
  if (!latest) return [];
  const accepted=new Map((latest.accepted||[]).map(r=>[r.symbol,r]));
  const decisions=latest.decisions?.length?latest.decisions:[...accepted.values()];
  return decisions.filter(r=>r.symbol).map(row=>{
    const a=accepted.get(row.symbol), evaluated=latest.counts_as_v4_evaluation===true;
    return {symbol:row.symbol,strategy:'V4',state:!evaluated?'NOT EVALUATED':a?'ENTRY TRIGGERED':row.state||'NO TRADE',
      score:evaluated&&finite(a?.score)?Number(a.score):null,
      reason:!evaluated?'Capture was outside the valid V4 evaluation window.':(row.block_reasons||[]).join('; ')||a?.reason||(a?'All required V4 checks passed; see detailed research for the registered rules.':'No detailed rejection reasons published.'),
      entry:a?.entry,stop:a?.stop,target:a?.target,observed:latest.timestamp_utc,signalAt:latest.timestamp_utc,historical:false,fresh:isFresh(latest)};
  });
}
export function filterSignals(rows, filters={}) {
  const {query='',strategy='all',status='candidates',minimum=0,from='',to=''}=filters;
  return rows.filter(row=>{
    const date=Date.parse(row.observed||row.signalAt);
    const day=Number.isFinite(date)?new Date(date).toISOString().slice(0,10):'';
    return String(row.symbol).toUpperCase().includes(query.trim().toUpperCase()) && (strategy==='all'||row.strategy===strategy)
      && (status==='all'||status==='candidates'&&['WATCH','ENTRY TRIGGERED'].includes(row.state)||row.state===status)
      && (Number(minimum)===0||finite(row.score)&&row.score>=Number(minimum)) && (!from||day>=from)&&(!to||day<=to);
  }).sort((a,b)=>(b.score??-1)-(a.score??-1)||String(a.symbol).localeCompare(String(b.symbol)));
}
const $ = id => document.getElementById(id);
export async function request(path, format='json', timeout=12000) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try {
    const response=await fetch(path,{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    return await (format==='text'?response.text():response.json());
  } finally {clearTimeout(timer);}
}
const read = path => request(path);
const choices = (items, selected='all') => items.map(([value,label])=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`).join('');
const versions = [['all','All strategies'],...['V1','V2','V3','V4'].map(v=>[v,v])];
function card(row) {
  const historical=row.historical||!row.fresh;
  const reasons=String(row.reason).split(';').map(x=>x.trim()).filter(Boolean);
  return `<article class="signal" data-key="${esc([row.strategy,row.symbol,row.observed,row.historical].join('|'))}"><div class="signal-top"><div class="ticker">${esc(row.symbol)}</div><span class="tag ${row.state==='WATCH'?'watch':row.state==='ENTRY TRIGGERED'?'entry':''}">${esc(row.state)}</span></div>
    <div class="signal-meta">${esc(row.strategy)} · ${historical?'Historical snapshot':'Recent snapshot'}</div>
    <div class="score">${number(row.score,0)} <small>/ 100</small></div><div class="score-label">Signal score · not a win probability</div>
    <div class="meter" aria-hidden="true"><span style="width:${finite(row.score)?Math.min(100,Math.max(0,row.score)):0}%"></span></div>
    <p>${esc(reasons[0]||'No reasoning published.')}</p><p class="fine">Market observation: ${esc(stamp(row.observed))}</p>
    <details><summary>Why this score?</summary><ul>${reasons.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
      <dl class="levels"><div><dt>Reference price</dt><dd>${number(row.entry)}</dd></div><div><dt>Stop</dt><dd>${number(row.stop)}</dd></div><div><dt>1R target</dt><dd>${number(row.target)}</dd></div></dl>
      <p class="fine">${historical?'Historical levels; not an executable order.':'Reference levels from the scan, not a live quote.'} Strategy scores use different rules and are not calibrated success rates.</p></details></article>`;
}
async function recommendations() {
  $('intro').textContent='Find the strongest published setups, understand the reasons, and decide what deserves a closer look.';
  const [day,scan]=await Promise.allSettled([read('data/day-opportunities.json'),request('data/v4-scan-log.jsonl','text')]);
  if(day.status==='rejected'&&scan.status==='rejected')throw new Error('Recommendation sources are unavailable.');
  const data=day.status==='fulfilled'?day.value:{};
  const latest=[...normaliseSignals(data.opportunities||[]),...scanSignals(scan.status==='fulfilled'?scan.value:'')];
  const history=normaliseSignals(data.history||[],true);
  $('content').innerHTML=`<div class="notice"><strong>What the score means</strong><p>A score of 80 means a stronger match to that strategy’s rules. It does not mean an 80% chance of profit. Check the backtests alongside the reasoning.</p></div>
    <form class="filters" id="filters"><label>Find a symbol<input id="query" type="search" placeholder="e.g. AAPL" autocomplete="off"></label>
    <label>Source<select id="source"><option value="latest">Latest scan</option><option value="history">Historical scans</option></select></label>
    <label>Strategy<select id="strategy">${choices(versions)}</select></label>
    <label>Status<select id="status">${choices([['candidates','Entry & watch'],['ENTRY TRIGGERED','Entry triggered'],['WATCH','Watch'],['all','All decisions']],'candidates')}</select></label>
    <label>Minimum score<input id="minimum" type="number" min="0" max="100" value="0"></label>
    <details class="filter-more"><summary>Date filters</summary><div class="date-controls"><label>From (UTC date)<input id="from" type="date"></label><label>To (UTC date)<input id="to" type="date"></label></div></details><button type="reset">Reset</button></form>
    <div id="source-note"></div><div class="subline"><span id="count" role="status"></span><span>Highest signal score first</span></div><div id="signals" class="cards"></div><button id="more" class="load-more" hidden>Show more</button>`;
  let limit=24;
  const render=()=>{
    const expanded=new Set([...document.querySelectorAll('.signal details[open]')].map(details=>details.closest('.signal').dataset.key));
    const archived=$('source').value==='history', rows=archived?history:latest;
    const filters=Object.fromEntries(['query','strategy','status','minimum','from','to'].map(k=>[k,$(k).value]));
    const invalid=filters.from&&filters.to&&filters.from>filters.to;
    const matches=invalid?[]:filterSignals(rows,filters);
    $('count').textContent=invalid?'Choose an end date on or after the start date.':`${matches.length} ${archived?'historical decisions':'published decisions'}`;
    const stale=rows.some(r=>!r.fresh);
    $('source-note').innerHTML=`<div class="notice ${archived||stale||!rows.length?'warn':''}">${archived?'Historical scans are for review only. These are not current recommendations.':!rows.length?'No current candidates are published. The latest scan has no available decisions. You can review historical scans below.':stale?'Some observations are old or have an unknown market timestamp. Do not treat them as current trade recommendations.':'These are scheduled snapshots. Recheck prices and strategy conditions before acting.'}${day.status==='rejected'?'<p>V1–V3 source unavailable; V4 shown separately where available.</p>':''}${scan.status==='rejected'?'<p>V4 scan source is unavailable.</p>':''}<p>Page data published: ${esc(stamp(data.generated_at))}. Publication time is not market observation time.</p></div>`;
    $('signals').className=matches.length?'cards':'';
    $('signals').innerHTML=matches.length?matches.slice(0,limit).map(card).join(''):`<div class="empty"><h2>${invalid?'Check the date range':rows.length?'No setups match these filters':'No recommendations available'}</h2><p>${rows.length?'Try lowering the minimum score or viewing all decisions. A missing signal is not a buy recommendation.':'An empty scan is a valid result. Historical scans let you review previous reasoning without presenting it as current.'}</p>${!archived?'<button id="view-history">Browse historical scans</button>':''}</div>`;
    $('more').hidden=matches.length<=limit;
    for(const signal of document.querySelectorAll('.signal'))if(expanded.has(signal.dataset.key))signal.querySelector('details').open=true;
    $('view-history')?.addEventListener('click',()=>{$('source').value='history';limit=24;render();});
  };
  $('filters').addEventListener('submit',e=>e.preventDefault());
  $('filters').addEventListener('input',()=>{limit=24;render();});
  $('filters').addEventListener('change',()=>{limit=24;render();});
  $('filters').addEventListener('reset',()=>setTimeout(()=>{limit=24;render();},0));
  $('more').onclick=()=>{limit+=24;render();};render();
}
function table(headers,rows) { return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}">No observations available.</td></tr>`}</tbody></table></div>`; }
async function backtests() {
  $('intro').textContent='See how each strategy performed on historical data. Start with the sample size, average result, and costs.';
  const data=await read('data/backtest.json');
  const research=await read('data/v4-research.json').catch(()=>null);
  const summary=data.summary||{},strategies=summary.strategies||{};
  $('content').innerHTML=`<div class="notice warn"><strong>Historical evidence, not a forecast</strong><p>These periods have already been examined. Positive results on a small sample do not establish a reliable edge.</p></div>
    <div class="section-heading"><div><h2>Original 1R replay</h2><p class="fine">${esc(summary.coverage_start||'Unknown start')} → ${esc(summary.coverage_end||'Unknown end')} · Calculated ${esc(stamp(summary.generated_at))}</p></div></div>
    <div class="cards">${Object.entries(strategies).map(([v,m])=>`<article class="stat-card"><h3>${esc(v)}</h3><div class="fine">Average result per trade · before execution costs</div><div class="value ${tone(m.expectancy_r)}">${number(m.expectancy_r,3)}R</div><div class="stats"><div><span>Win rate</span><strong>${pct(m.win_rate_1r)}</strong></div><div><span>Resolved trades</span><strong>${esc(m.resolved_1r??'—')}</strong></div><div><span>Profit factor</span><strong>${number(m.profit_factor_r)}</strong></div><div><span>Signals</span><strong>${esc(m.signals??'—')}</strong></div></div></article>`).join('')||'<p>Historical summary unavailable.</p>'}</div>
    <p class="explanation"><b>What is R?</b> 1R is the planned loss if the stop is reached. An average of −0.10R means an average £1 loss for every £10 risked per trade. This is not a portfolio percentage return. A profit factor below 1 means recorded losses exceeded recorded gains.</p>
    <div class="section-heading"><div><h2>Comparable replay, including V4</h2><p class="fine">The same execution assumptions across strategies, after modelled costs.</p></div><label>Period <select id="window">${choices([['development','Development'],['validation','Validation'],['retrospective_tail','Retrospective tail']],'development')}</select></label></div>
    <div id="comparison"></div><p class="explanation">Net return includes the model’s costs and exposure. Different periods and the original replay above are separate experiments. Small trade counts make estimates uncertain. <a href="v4.html">Read assumptions and uncertainty ↗</a></p>
    <details class="panel"><summary>Original replay trade history</summary><div id="replay-trades"></div></details><p class="fine">Page republished ${esc(stamp(data.generated_at))}; the historical coverage above is unchanged by republishing.</p>`;
  const render=()=>{
    const rows=(research?.comparisons||[]).filter(r=>r.window===$('window').value);
    $('comparison').innerHTML=!research?'<div class="notice warn">Comparable replay source unavailable. Original replay is shown above.</div>':table(['Strategy','Net portfolio return','Average net R','Closed trades','Win rate','Max drawdown'],rows.map(r=>{const m=r.metrics||{};return [esc(r.strategy),`<b class="${tone(m.total_return??m.return)}">${pct(m.total_return??m.return)}</b>`,number(m.net_expectancy_r,3)+'R',esc(m.closed_trades??'—'),pct(m.win_rate),pct(m.max_drawdown)];}));
  };
  $('window').onchange=render;render();
  $('replay-trades').innerHTML=table(['Date','Symbol','Strategy','1R result','Reason'],(data.trades||[]).slice(-50).reverse().map(r=>[esc(r.signal_date),esc(r.symbol),esc(r.strategy||'V1'),esc(r.trade_result_1r||'Unresolved'),esc(r.reason)]));
}
async function paper() {
  $('intro').textContent='Track the local simulated portfolios separately from historical backtests and broker executions.';
  const data=await read('data/paper-trading.json'),summary=data.summary||{},strategies=summary.strategies||{};
  $('content').innerHTML=`<div class="notice"><strong>Local simulation</strong><p>These results are from the local paper-trading ledger. They do not confirm eToro demo fills or balances.</p></div><p class="fine">Ledger summary: ${esc(stamp(summary.generated_at))} · Page published: ${esc(stamp(data.generated_at))}</p>
    <div class="section-heading"><h2>Returns since each experiment started</h2></div><div class="cards">${Object.entries(strategies).map(([v,m])=>`<article class="stat-card"><h3>${esc(v)}</h3><div class="value ${tone(m.return)}">${pct(m.return)}</div><div class="fine">Portfolio return · local simulation</div><div class="stats"><div><span>Closed trades</span><strong>${esc(m.closed_trades??'—')}</strong></div><div><span>Open positions</span><strong>${esc(m.open_positions??'—')}</strong></div><div><span>Win rate</span><strong>${pct(m.win_rate)}</strong></div><div><span>Max drawdown</span><strong>${pct(m.max_drawdown)}</strong></div></div></article>`).join('')||'<p>No paper results published.</p>'}</div>
    <div class="section-heading"><h2>Benchmark reference</h2></div>${table(['Benchmark','Return since experiment start'],Object.entries(summary.benchmarks||{}).map(([v,m])=>[esc(v),pct(m.return)]))}<p class="fine">Benchmarks use different exposure from the strategy portfolios. They are reference comparisons.</p>
    <div class="section-heading"><h2>Closed trade history</h2><label>Strategy <select id="paper-strategy">${choices(versions.filter(([v])=>v!=='V4'))}</select></label></div><p id="trade-count" class="fine" role="status"></p><div id="closed"></div><button id="more-trades" class="load-more">Show more trades</button><p class="explanation">For V4’s separate prospective experiment, see <a href="v4.html">detailed research</a>. Missing data and paused collection are not zero returns.</p>`;
  let limit=20;
  const render=()=>{const rows=(data.trades||[]).filter(r=>$('paper-strategy').value==='all'||r.strategy===$('paper-strategy').value).sort((a,b)=>String(b.exit_time||'').localeCompare(String(a.exit_time||'')));$('closed').innerHTML=table(['Symbol','Strategy','Trade return','Closed','Exit reason'],rows.slice(0,limit).map(r=>[esc(r.symbol),esc(r.strategy),`<b class="${tone(r.pnl_pct)}">${pct(r.pnl_pct)}</b>`,esc(stamp(r.exit_time)),esc(r.exit_reason)]));$('more-trades').hidden=rows.length<=limit;$('trade-count').textContent=`Showing ${Math.min(limit,rows.length)} of ${rows.length} closed trades`;};
  $('paper-strategy').onchange=()=>{limit=20;render();};$('more-trades').onclick=()=>{limit+=20;render();};render();
}
function guide() {
  const terms=[...document.querySelectorAll('.glossary-term')];
  const filter=()=>{
    const query=$('glossary-search').value.trim().toLowerCase();
    let found=0;
    for(const term of terms){term.hidden=!term.textContent.toLowerCase().includes(query);if(!term.hidden)found++;}
    $('glossary-count').textContent=`${found} of ${terms.length} definitions`;
    $('glossary-empty').hidden=found>0;
  };
  $('glossary-search').addEventListener('input',filter);filter();
}
async function mount() {
  const page=document.body.dataset.page;
  document.querySelector(`[data-nav="${page}"]`)?.setAttribute('aria-current','page');
  $('content').setAttribute('aria-busy','true');
  try {await ({recommendations,backtests,paper,guide}[page])();}
  catch {
    const heading=page==='paper'?'Paper results are temporarily unavailable':'Research could not be loaded';
    $('content').innerHTML=`<div class="empty error" role="alert"><span class="error-icon" aria-hidden="true">↻</span><h2>${heading}</h2><p>The saved results could not be reached. Your connection may be slow or the data is being updated. No scores or results have been filled in.</p><div class="error-actions"><button id="retry">Try again</button><a class="button" href="index.html">Recommendations</a><a href="guide.html#three-worlds">What are paper results?</a></div></div>`;
    $('retry').onclick=()=>{$('content').innerHTML='<p class="loading">Loading published research…</p>';mount();};
  }
  finally {$('content').setAttribute('aria-busy','false');}
}
if (typeof document!=='undefined') mount();
