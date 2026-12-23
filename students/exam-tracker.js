// idotbig - Student Section Exam Tracker (SCOPED)
(function () {
'use strict';
var BADGE_MAP={free:'badge-free','200':'badge-200','500':'badge-500',exam:'badge-exam',tool:'badge-tool',stat:'badge-stat'};
var STATUS_CLASS={open:'status-open',upcoming:'status-upcoming',result_out:'status-result-out','coming soon':'status-coming-soon'};
var C=window.$idotbig||(window.$idotbig={});
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function statusText(s){s=(s||'').toString().toLowerCase().trim();if(s==='coming soon'||s==='coming_soon')return 'Coming Soon';if(s==='active'||s==='open')return 'Open';if(s==='result out'||s==='result_out')return 'Result Out';return esc(s||'Coming Soon');}
function statusClass(s){s=(s||'').toString().toLowerCase().trim();return STATUS_CLASS[s]||'status-free';}
function isComingSoon(e){return !(e.form_start || e.form_end || e.exam_date || e.result_date);}
function fmtDate(d){if(!d||d==='TBD')return d||'TBD';var p=String(d).split('-');if(p.length===3){var m=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(p[1],10)-1];return p[0]+' '+m+' '+p[2];}return d;}
function buildCard(e){
var h='<div style="position:relative;display:flex;flex-direction:column;height:100%;">';
h+='<h3 style="margin:0 0 var(--space-2);font-size:1rem;line-height:1.3;">'+esc(e.name||'')+'</h3>';
h+='<div style="margin-bottom:var(--space-2);display:flex;gap:4px;flex-wrap:wrap">';
h+='<span style="font-size:.7rem;font-weight:700;padding:var(--space-1) var(--space-2);border-radius:6px;background:var(--surface-alt);color:var(--ink-soft);">'+esc(e.scope||'')+(e.state?' ('+esc(e.state)+')':'')+'</span>';
h+='<span class="'+statusClass(e.status)+'" style="font-size:.7rem;font-weight:700;padding:var(--space-1) var(--space-2);border-radius:6px;background:var(--accent-soft);color:var(--accent);">'+statusText(e.status)+'</span>';
h+='</div>';
var form=(e.form_start||e.form_end)?esc(e.form_start||'')+(e.form_end?' &ndash; '+esc(e.form_end):''):'n/a';
var exam=e.exam_date?fmtDate(e.exam_date):'n/a';
var result=e.result_date?fmtDate(e.result_date):'n/a';
h+='<div class="date-grid">';
h+='<div class="form-date"><span>Form:</span> <strong>'+form+'</strong></div>';
h+='<div class="exam-date"><span>Exam:</span> <strong>'+exam+'</strong></div>';
h+='<div class="result-date"><span>Result:</span> <strong>'+result+'</strong></div>';
h+='</div>';
h+='<a class="portal-link" href="'+esc(e.official_url||'')+'" target="_blank" rel="noopener noreferrer">Official Portal</a>';
h+='</div>';
return h;
}
function renderFilterBar(container, exams){
  var hasCentral=false, hasState=false;
  for(var i=0;i<exams.length;i++){
    if(exams[i].scope==='Central') hasCentral=true;
    if(exams[i].scope==='State') hasState=true;
  }
  var pills='';
  pills+='<span class="pill active" data-scope="All">All</span>';
  if(hasCentral) pills+='<span class="pill" data-scope="Central">Central Exams</span>';
  if(hasState) pills+='<span class="pill" data-scope="State">State Exams</span>';
  var categories=[], seen={};
  for(var j=0;j<exams.length;j++){
    var cat=exams[j].category||''; if(!seen[cat]){seen[cat]=true;categories.push(cat);}
  }
  var catOpts=categories.map(function(c){return '<option value="'+c+'">'+c+'</option>';}).join('');
var states=[], seenState={};
for(var k=0;k<exams.length;k++){ var st=exams[k].state; if(st && !seenState[st]){seenState[st]=true;states.push(st);} }
var stateOpts = '<option value="All States">All States</option>' + states.map(function(s){return '<option value="'+s+'">'+s+'</option>';}).join('');
  var html='<div class="idt-exam-wrapper"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-3)"><h2 style="margin:0;font-size:1.1rem;">Exam Tracker</h2><span style="font-size:.75rem;color:var(--ink-soft)">Central &amp; State</span></div><div class="pill-row" id="idt-exam-pills">'+pills+'</div><div style="display:flex;flex-direction:column;gap:var(--space-2);margin-bottom:var(--space-3)"><select id="idt-exam-category" class="category-select" aria-label="Category filter"><option value="">All Categories</option>'+catOpts+'</select><select id="idt-exam-state" class="category-select" aria-label="State filter"><option value="All States">All States</option>'+states.map(function(s){return '<option value="'+s+'">'+s+'</option>';}).join('')+'</select></div><div style="position:relative;width:100%"><input type="search" id="idt-exam-search" class="search-input" placeholder="Search exam name &hellip;" aria-label="Search exam"><button type="button" id="idt-exam-clear" class="search-clear">x</button></div></div><section class="idt-exam-grid" id="idt-exam-grid"></section><div class="idt-exam-foot" id="idt-exam-foot"></div></div>';
  container.innerHTML=html;
}
function renderExams(exams, scopeFilter, categoryFilter, searchQuery, stateFilter){
  var grid=document.getElementById('idt-exam-grid'); if(!grid)return;
  grid.innerHTML='';
  var visible=exams.filter(function(e){
    var scopeOk=!scopeFilter||scopeFilter==='All'||e.scope===scopeFilter;
    var catOk=!categoryFilter||e.category===categoryFilter;
    var stateOk=!stateFilter||stateFilter==='All States'||e.state===stateFilter;
    var searchOk=true;
    if(searchQuery){
      var hay=[e.name||'',e.category||'',e.scope||'',e.state||'',e.notice_title||''].join(' ').toLowerCase();
      searchOk=hay.indexOf(searchQuery.toLowerCase())!==-1;
    }
    return scopeOk&&catOk&&stateOk&&searchOk;
  });
  if(visible.length===0){
    grid.innerHTML='<div style="grid-column:span 2;text-align:center;color:var(--ink-soft);font-size:.875rem;padding:24px;">No matching exams.</div>';
    return;
  }
  visible.forEach(function(e){
    var card=buildCard(e);
    var tile=document.createElement('div'); tile.className='tile '+ (e.size||'sm')+ ' ' + (BADGE_MAP[e.badgeType]||'badge-free');
    tile.innerHTML=card;
    tile.addEventListener('click',function(ev){ if(!ev.target.closest('.portal-link')){ var link=tile.querySelector('.portal-link'); if(link) window.open(link.getAttribute('href'),'_blank'); } });
    grid.appendChild(tile);
  });
  var foot=document.getElementById('idt-exam-foot'); if(foot){
    var ts=C.lastUpdated||'';
    var note=ts?new Date(ts).toLocaleDateString('en-IN',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'unknown';
    foot.innerHTML='<p style="margin:0;font-size:.75rem;color:var(--ink-soft)">Last synced: <strong>'+esc(note)+'</strong></p><p style="margin:4px 0 0;font-size:.72rem;color:var(--ink-soft)">Disclaimer: Please verify final schedules &amp; forms on the linked official portal before applying.</p>';
  }
}
function setupFilters(exams){
  var pills=document.querySelectorAll('#idt-exam-pills .pill');
  var catSel=document.getElementById('idt-exam-category');
  var stateSel=document.getElementById('idt-exam-state');
  var searchInput=document.getElementById('idt-exam-search');
  var clearBtn=document.getElementById('idt-exam-clear');
  var current={scope:'All',category:'',query:'',state:'All States'};
  function refresh(){
    renderExams(exams, current.scope, current.category, current.query, current.state);
  }
  for(var i=0;i<pills.length;i++){
    pills[i].addEventListener('click',function(){
      for(var p=0;p<pills.length;p++) pills[p].classList.remove('active');
      this.classList.add('active');
      current.scope=this.getAttribute('data-scope')||'All';
      refresh();
    });
  }
  if(catSel) catSel.addEventListener('change',function(){ current.category=this.value; refresh(); });
  if(stateSel) stateSel.addEventListener('change',function(){ current.state=this.value; refresh(); });
  if(searchInput){
    var timer; searchInput.addEventListener('input',function(){
      clearTimeout(timer);
      timer=setTimeout(function(){
        current.query=searchInput.value.trim();
        if(clearBtn) clearBtn.style.display=current.query?'block':'none';
        refresh();
      },150);
    });
  }
  if(clearBtn) clearBtn.addEventListener('click',function(){ searchInput.value=''; current.query=''; clearBtn.style.display='none'; refresh(); });
}
C.initExamTracker=function(){
  var tracker=document.getElementById('idotbig-exam-tracker'); if(!tracker)return;
  if(C.examsLoaded)return;
  C.fetchJSON('../data/exams.json').then(function(data){
    C.examsLoaded=true; C.exams=data&&data.exams?data.exams:[]; C.lastUpdated=data&&data.last_updated?data.last_updated:'';
    renderFilterBar(tracker, C.exams);
    setupFilters(C.exams);
    renderExams(C.exams,'All','','','All States');
  }).catch(function(){ tracker.innerHTML='<div style="padding:var(--space-4);color:var(--ink-soft);text-align:center">Exam tracker unavailable. Try again later.</div>'; });
};
C.initExamTracker();
})();
