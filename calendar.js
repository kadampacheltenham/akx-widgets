/* Akanishta &mdash; shared calendar widget (live Google Calendar feed).   marker AKXCAL_28NOV2026B
   28 Nov 2026 (b) — Upcoming list (Gen chose option 3): a timed event over several days gets ONE block under a
   spanning date heading, e.g. "Saturday 16 – Sunday 17 January". Anything else on those days sits inside the same
   block with its day in the time column ("Sat 10am", "Sun 6pm"); a course on its own just shows "10am".
   Closures (all-day, several days) are unchanged.
   28 Nov 2026 — events with times that run over more than one day (e.g. a weekend retreat) now show
   properly (before, only on their first day). Month view: one bar running ACROSS the days it covers,
   like Google Calendar (a new bar segment starts on Monday if it crosses into the next week).
   Upcoming/list view: ONE entry under its first day with the full span underneath
   ("Sat 16 Jan, 10am – Sun 17 Jan, 5pm"), the same way closures already show. The pop-up shows the
   full span too. All-day events over several days (closures) are unchanged. A timed event only counts
   on a later day if it runs at least 3 hours into it (an evening ending after midnight stays on one day).
   4 Sep 2026 (eve) — view toggle: Upcoming now listed first (still the default), active tab blue #2A66A6 — except the branch preset, which keeps warm coral.
   4 Sep 2026 — the title sits in a tab band at the top of the card (per Gen's sketch),
   Inter as before. Tab colour: sage #A3B18A on the branch preset, tangerine #FC9602
   on every other calendar (weekly, whatson, courses, prayers, volunteer).
   ONE file, per-page presets. Include with a stub like:
       <div id="calendar" style="scroll-margin-top:130px;"></div>
       <div id="akx-cal" data-cal="weekly"></div>
       <script src="https://kadampacheltenham.github.io/akx-widgets/calendar.js" defer></script>
   data-cal picks the preset (see PRESETS below): "whatson" | "weekly" | "courses"
   data-on="weekly" forces extra feeds on over the preset (comma-separated keys)
   | "prayers" | "volunteer" | "branch".
   Each preset sets its own title, default view, and which feeds show.

   29 Aug 2026 — added: the "branch" preset (Classes in Gloucestershire), plus
   past days dimmed and the next day with an event lightly highlighted, in both
   Month and Upcoming views. A day counts as past once every event on it
   finished more than SETTLE_HOURS ago. */
(function(){
  var API_KEY = 'AIzaSyAVm0epUASAL2aNbAN_aBmpDDPxoPJVOwA';
  var TZ = 'Europe/London';
  var SETTLE_HOURS = 6;   // today stays "current" until 6h after its last event ends
  // ---- master feed list (all six calendars) ----
  var FEEDS = {
    weekly:   { name:'Weekly classes (Cheltenham)', color:'#2E7C7C', id:'c_9e95a300a2d0f8775b28d30ebfe5eb816d8dc678d4dffbebbc09cd59d9208ffd@group.calendar.google.com' },
    branch:   { name:'Branch classes',              color:'#4FA35A', id:'c_6b6fc5b8541682cc520a71d1bc5683dc16d14d2e907ef4da85a1e7479a73c798@group.calendar.google.com' },
    weekend:  { name:'Courses & retreats',          color:'#E2886A', id:'c_687cfcac60ad1fa647cd2fb654774156e1e48fb2dcbcf5c40a72340e422a4b08@group.calendar.google.com' },
    prayers:  { name:'Prayers & Pujas',             color:'#7E5CA8', id:'c_7120941805c32581a9dca9a00783a100d6d53914fc8915ee8df40ae74d864504@group.calendar.google.com' },
    volunteer:{ name:'Volunteering',                color:'#5E7A8A', id:'c_75691d6f7c1a31c8a4ad3bbdaa29431702ceeadcec440781106a4a76a29c1759@group.calendar.google.com' },
    announce: { name:'Announcements',               color:'#BEB8AC', pinned:true, id:'c_8tho1a5ip2rh1g154iea6h0c0k@group.calendar.google.com' }
  };
  // ---- per-page presets: title (blue), default view, and which feeds (on:false = present but off by default) ----
  var PRESETS = {
    // Every calendar lists all feeds; feeds with on:false start greyed/muted and colour up when clicked.
    weekly:   { title:'Weekly Classes Calendar', mode:'list',
                feeds:[ {k:'weekly'}, {k:'branch'}, {k:'weekend',on:false}, {k:'prayers',on:false}, {k:'volunteer',on:false}, {k:'announce'} ] },
    whatson:  { title:'Upcoming Meditation Classes & Courses', mode:'list',
                feeds:[ {k:'weekly'}, {k:'branch'}, {k:'weekend'}, {k:'prayers',on:false}, {k:'volunteer',on:false}, {k:'announce'} ] },
    courses:  { title:'Upcoming Weekend Courses & Retreats', mode:'list',
                feeds:[ {k:'weekly',on:false}, {k:'branch',on:false}, {k:'weekend'}, {k:'prayers',on:false}, {k:'volunteer',on:false}, {k:'announce'} ] },
    prayers:  { title:'Upcoming Prayers & Pujas', mode:'list',
                feeds:[ {k:'weekly',on:false}, {k:'branch',on:false}, {k:'weekend',on:false}, {k:'prayers'}, {k:'volunteer',on:false}, {k:'announce'} ] },
    volunteer:{ title:'Upcoming Volunteering Events', mode:'list',
                feeds:[ {k:'weekly',on:false}, {k:'branch',on:false}, {k:'weekend',on:false}, {k:'prayers',on:false}, {k:'volunteer'}, {k:'announce'} ] },
    /* branch pages — Cirencester, Stroud, Gloucester, Tewkesbury, Evesham.
       Branch classes and Cheltenham on; Courses & retreats available but off. */
    branch:   { title:'Classes in Gloucestershire', mode:'list',
                feeds:[ {k:'branch'}, {k:'weekly',on:false}, {k:'weekend',on:false}, {k:'prayers',on:false}, {k:'volunteer',on:false}, {k:'announce'} ] }
  };

  var root = document.getElementById('akx-cal');
  if(!root || root.getAttribute('data-akx-done')==='1') return;
  root.setAttribute('data-akx-done','1');
  var P = PRESETS[(root.getAttribute('data-cal')||'weekly').trim()] || PRESETS.weekly;  /* this file = Weekly Classes page; default to the weekly preset (weekly+branch+announce) */
  var CALS = P.feeds.map(function(f){ var base=FEEDS[f.k]; return Object.assign({key:f.k, on:f.on}, base); })
                    .filter(function(c){ return c && /@/.test(c.id); });
  var TITLE = root.getAttribute('data-title') || P.title;
  var TAB_BG = ((root.getAttribute('data-cal')||'weekly').trim()==='branch') ? '#A3B18A' : '#FC9602';
  var VT_ON  = ((root.getAttribute('data-cal')||'weekly').trim()==='branch') ? 'var(--coral)' : '#2A66A6';  /* active view-toggle: branch keeps warm coral, others blue (Gen, 4 Sep) */  /* branch calendars sage, all others tangerine (Gen, 4 Sep) */

  /* data-on="weekly,weekend" forces those feeds ON over the preset, without needing a new
     preset. Branch pages use it: a town with nothing of its own also shows Cheltenham. */
  var FORCE_ON = (root.getAttribute('data-on')||'').split(',').map(function(s){return s.trim();}).filter(Boolean);
  var enabled = {}; CALS.forEach(function(c){
    enabled[c.key] = c.pinned ? true : (FORCE_ON.indexOf(c.key) > -1 ? true : c.on !== false); });
  var view = new Date(); view.setDate(1);
  var mode = P.mode || 'list';
  var ALL = [];            // flat, expanded, deduped events
  var seen = {};           // uid -> true
  var fetched = {};        // calId|Y-M -> true
  var loading = false;

  var CSS = ''
  + '#akx-cal{--coral:#E2886A;--ink:#1D1D1F;--muted:#6B6B6E;--line:#ECE9E2;--teal:#1F7C74;color:var(--ink);max-width:1000px;margin:0 auto;}'  /* lotus/content width */
  + '#akx-cal *{box-sizing:border-box;}'
  + '#akx-cal .cal-tab{background:'+TAB_BG+';color:#fff;text-align:center;font-family:\'Inter\',sans-serif;font-size:clamp(1.2rem,3.2vw,1.45rem);font-weight:600;margin:-22px -22px 18px;padding:13px 18px;border-radius:16px 16px 0 0;}'  /* blue heading &mdash; Title Case, size matches Week at a Glance / Programme */
  + '#akx-cal .card{background:#fff;border-radius:16px;box-shadow:0 6px 30px rgba(0,0,0,.07);padding:22px 22px 26px;}'
  + '#akx-cal .ann{display:flex;gap:12px;align-items:center;border:1px solid;border-radius:12px;padding:16px 18px;margin-bottom:16px;font-size:1rem;line-height:1.45;}'  /* matches homepage announcement banner */
  + '#akx-cal .ann.notice{background:#FDF3E3;color:#6E5212;border-color:#F1E0C2;}'
  + '#akx-cal .ann.closure{background:#FBEAE8;color:#8A2A26;border-color:#F2D2CD;}'
  + '#akx-cal .ann svg{flex:none;}'
  + '#akx-cal .ann strong{font-weight:700;}'
  + '#akx-cal .top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:16px;}'
  + '#akx-cal .mnav{display:flex;align-items:center;gap:10px;}'
  + '#akx-cal .mnav h2{margin:0;font-size:1.5rem;font-weight:600;min-width:180px;}'
  + '#akx-cal .nb{border:1px solid var(--line);background:#fff;width:38px;height:38px;border-radius:10px;font-size:1.1rem;color:var(--ink);cursor:pointer;line-height:1;}'
  + '#akx-cal .nb:hover,#akx-cal .tb:hover,#akx-cal .vt button:hover{background:#faf7f1;}'
  + '#akx-cal .tb{border:1px solid var(--line);background:#fff;height:38px;padding:0 14px;border-radius:10px;font-size:.9rem;cursor:pointer;color:var(--ink);}'
  + '#akx-cal .vt{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;}'
  + '#akx-cal .vt button{border:0;background:#fff;padding:9px 16px;font-size:.9rem;cursor:pointer;color:var(--muted);}'
  + '#akx-cal .vt button.on{background:'+VT_ON+';color:#fff;}'
  + '#akx-cal .filters{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px;}'
  + '#akx-cal .pill{display:inline-flex;align-items:center;gap:8px;border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:7px 14px 7px 12px;font-size:.86rem;user-select:none;color:var(--muted);}'
  + '#akx-cal .pill.tog{cursor:pointer;}'
  + '#akx-cal .pill .dot{width:11px;height:11px;border-radius:50%;flex:none;}'
  + '#akx-cal .pill.on{color:var(--ink);border-color:transparent;}'
  + '#akx-cal .pill.off{opacity:.55;}#akx-cal .pill.off .dot{background:#c9c9c9!important;}'
  + '#akx-cal .pill .lk{font-size:.7rem;opacity:.6;margin-left:2px;}'
  + '#akx-cal .wh{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px;}'
  + '#akx-cal .wh div{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);padding:2px 6px;}'
  + '#akx-cal .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;}'
  + '#akx-cal .cell{min-height:104px;min-width:0;overflow:visible;border:1px solid var(--line);border-radius:10px;padding:6px 6px 8px;background:#fff;display:flex;flex-direction:column;gap:4px;}'
  + '#akx-cal .cell.other{background:#faf8f4;color:#bcb8b0;}'
  + '#akx-cal .cell.closed{background:#F3F0EA;}'
  /* --- past days: quietly out of the way, still readable --- */
  + '#akx-cal .cell.past{background:#FAF9F6;}'
  + '#akx-cal .cell.past .ev{opacity:.42;filter:saturate(.55);}'
  /* --- the next day with something on it --- */
  + '#akx-cal .cell.nextday .num{font-weight:700;}'
  + '#akx-cal .cell .num{font-size:.8rem;color:var(--teal);padding:1px 3px;}'
  + '#akx-cal .cell.past .num,#akx-cal .cell.other .num{color:#B4B0A8;}'
  + '#akx-cal .cell.today .num{background:var(--coral);color:#fff;border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-weight:600;}'
  + '#akx-cal .ev{font-size:.74rem;line-height:1.2;color:#fff;border-radius:6px;padding:3px 6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
  + '#akx-cal .ev .t{opacity:.85;}'
  + '#akx-cal .more{font-size:.72rem;color:var(--muted);cursor:pointer;padding:1px 4px;}#akx-cal .ev.span{position:relative;z-index:2;}#akx-cal .ev.sp{visibility:hidden;pointer-events:none;}#akx-cal .cell.past .ev.span.live{opacity:1;filter:none;}'
  + '#akx-cal .list .dg{border-top:1px solid var(--line);padding:14px 2px;}#akx-cal .list .dg:first-child{border-top:0;}'
  + '#akx-cal .list .dg.past{opacity:.45;}'
  + '#akx-cal .list .dg.nextday .dl{font-weight:700;}'
  + '#akx-cal .dl{font-size:.8rem;color:var(--teal);text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px;}'
  + '#akx-cal .list .dg.past .dl{color:var(--muted);}'
  + '#akx-cal .li{display:flex;align-items:flex-start;gap:12px;padding:8px 0;cursor:pointer;}'
  + '#akx-cal .li .dot{width:11px;height:11px;border-radius:50%;margin-top:6px;flex:none;}'
  + '#akx-cal .li .tm{width:82px;flex:none;color:var(--muted);font-size:.9rem;}'
  + '#akx-cal .li .ti{font-weight:600;}#akx-cal .li .lo{color:var(--muted);font-size:.86rem;}'
  + '#akx-cal .msg{padding:40px 10px;text-align:center;color:var(--muted);}'
  + '#akx-cal .ov{position:fixed;inset:0;background:rgba(20,18,16,.5);display:none;align-items:center;justify-content:center;padding:20px;z-index:9999;}'
  + '#akx-cal .ov.show{display:flex;}'
  + '#akx-cal .modal{background:#fff;border-radius:16px;max-width:420px;width:100%;padding:26px;position:relative;box-shadow:0 20px 60px rgba(0,0,0,.25);}'
  + '#akx-cal .modal .x{position:absolute;top:14px;right:16px;border:0;background:none;font-size:1.4rem;cursor:pointer;color:var(--muted);line-height:1;}'
  + '#akx-cal .modal .kick{display:inline-flex;align-items:center;gap:7px;font-size:.8rem;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px;}'
  + '#akx-cal .modal .kick .dot{width:10px;height:10px;border-radius:50%;}'
  + '#akx-cal .modal h3{margin:0 0 10px;font-size:1.3rem;}'
  + '#akx-cal .modal .meta{color:var(--muted);font-size:.95rem;margin:0 0 4px;}'
  + '#akx-cal .modal .desc{margin:14px 0 0;color:#4a4a4c;line-height:1.55;font-size:.95rem;white-space:pre-wrap;}'
  + '#akx-cal .book{display:inline-block;margin-top:20px;background:var(--coral);color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:600;font-size:.95rem;}'
  + '@media(max-width:720px){#akx-cal .gridwrap{display:none;}#akx-cal .list{display:block!important;}#akx-cal .vt{display:none;}#akx-cal .mnav h2{min-width:0;font-size:1.25rem;}}';

  root.innerHTML = '<style>'+CSS+'</style>'
    + '<div id="akx-banner"></div>'
    + '<div class="card">'
    + (TITLE?'<h2 class="cal-tab">'+esc(TITLE)+'</h2>':'')
    + '  <div class="top">'
    + '    <div class="mnav"><button class="nb" data-a="prev">&#8249;</button><h2 id="akx-ml"></h2>'
    + '      <button class="nb" data-a="next">&#8250;</button><button class="tb" data-a="today">Today</button></div>'
    + '    <div class="vt"><button data-v="list" class="on">Upcoming</button><button data-v="month">Month</button></div>'
    + '  </div>'
    + '  <div class="filters" id="akx-filters"></div>'
    + '  <div id="akx-body"></div>'
    + '</div>'
    + '<div class="ov" id="akx-ov"><div class="modal" id="akx-modal"></div></div>';

  function pad(n){return (n<10?'0':'')+n;}
  function ymdLocal(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
  function parseYmd(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
  function ymdOf(dtStr, allDay){
    if(allDay) return dtStr.slice(0,10);
    return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(dtStr));
  }
  function fmtTime(dtStr, allDay){
    if(allDay) return 'All day';
    var s=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(dtStr));
    return s.replace(' ','').replace(':00','').toLowerCase();
  }
  function longDate(d){return new Intl.DateTimeFormat('en-GB',{timeZone:TZ,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);}
  function dayMon(d){return new Intl.DateTimeFormat('en-GB',{timeZone:TZ,weekday:'short',day:'numeric',month:'short'}).format(d);}
  function stripHtml(h){var t=document.createElement('div');t.innerHTML=h||'';return (t.textContent||'').trim();}
  function findBooking(t){if(!t)return null;var m=t.match(/https?:\/\/[^\s"'<>]*tickettailor\.com[^\s"'<>]*/i);return m?m[0]:null;}
  function esc(s){return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

  function base(item, cal){
    var allDay=!!(item.start&&item.start.date);
    var startStr=item.start?(item.start.dateTime||item.start.date):null;
    var endStr=item.end?(item.end.dateTime||item.end.date):null;      // needed for the 6-hour settle rule
    var rawDesc=item.description||'';
    var book=findBooking(rawDesc)||findBooking(item.location);
    var desc=stripHtml(rawDesc);
    if(book) desc=desc.replace(book,'').replace(/\bbook(ing)?\s*(here|now)?\s*:?\s*$/i,'').replace(/\s{2,}/g,' ').trim();
    return {id:item.id, calKey:cal.key, color:cal.color, calName:cal.name, pinned:!!cal.pinned,
            title:item.summary||'(untitled)', start:startStr, end:endStr, allDay:allDay,
            loc:item.location||'', desc:desc, book:book,
            endDate:(allDay&&item.end&&item.end.date)?item.end.date:null};
  }
  /* one entry per day the event covers; each carries dayN / dayCount (28 Nov 2026) */
  function expand(item, cal){
    var b=base(item,cal); if(!b.start) return [];
    var first, last;
    if(b.allDay){                                        // all-day: every date up to the (exclusive) end date
      first=b.start.slice(0,10);
      var e=parseYmd(b.endDate||first); if(b.endDate) e.setDate(e.getDate()-1);
      last=ymdLocal(e);
    } else {                                             // timed: later days count only if it runs 3h+ into them
      first=ymdOf(b.start,false);
      last=b.end ? ymdOf(new Date(new Date(b.end).getTime()-3*3600*1000).toISOString(),false) : first;
    }
    if(last<first) last=first;
    var days=[], d=parseYmd(first), g=0;
    while(ymdLocal(d)<=last && g<400){ days.push(ymdLocal(d)); d.setDate(d.getDate()+1); g++; }
    return days.map(function(y,i){ return Object.assign({},b,{ymd:y, dayN:i+1, dayCount:days.length}); });
  }
  function ingest(items, cal){
    items.forEach(function(it){ expand(it,cal).forEach(function(e){
      var uid=e.calKey+'|'+e.id+'|'+e.ymd; if(seen[uid])return; seen[uid]=true; ALL.push(e);
    }); });
  }
  function apiUrl(cal, tMin, tMax){
    return 'https://www.googleapis.com/calendar/v3/calendars/'+encodeURIComponent(cal.id)
      +'/events?singleEvents=true&orderBy=startTime&maxResults=250&key='+API_KEY
      +'&timeMin='+encodeURIComponent(tMin)+'&timeMax='+encodeURIComponent(tMax);
  }
  function fetchMonth(cal, y, m){
    if(!cal.id || /PUT_/.test(cal.id)) return Promise.resolve();   // feed not configured yet — skip, keep its pill visible
    var k=cal.id+'|'+y+'-'+m; if(fetched[k]) return Promise.resolve(); fetched[k]=true;
    var tMin=new Date(y,m,1).toISOString(), tMax=new Date(y,m+1,1).toISOString();
    return fetch(apiUrl(cal,tMin,tMax)).then(function(r){return r.json();}).then(function(j){
      if(j.error){console.warn('Calendar error',cal.name,j.error);return;} ingest(j.items||[],cal);
    }).catch(function(e){console.warn('Calendar fetch failed',cal.name,e);});
  }
  function ensure(){
    var y=view.getFullYear(), m=view.getMonth(), jobs=[];
    [[y,m-1],[y,m],[y,m+1]].forEach(function(a){var d=new Date(a[0],a[1],1);
      CALS.forEach(function(c){ jobs.push(fetchMonth(c,d.getFullYear(),d.getMonth())); }); });
    return Promise.all(jobs);
  }
  function eventsOn(ymd){
    return ALL.filter(function(e){return e.ymd===ymd && enabled[e.calKey];})
              .sort(function(a,b){ if(a.allDay!==b.allDay) return a.allDay?-1:1; return (a.start||'').localeCompare(b.start||''); });
  }

  /* ---------------------------------------------------------------
     Past / next-up. A day is past when it is before today, or when it
     IS today and every event on it finished more than SETTLE_HOURS ago.
     A day with nothing on it is never "settled" — today stays today.
     --------------------------------------------------------------- */
  function isPast(ymd, evs){
    var todayYmd=ymdLocal(new Date());
    if(ymd < todayYmd) return true;
    if(ymd !== todayYmd) return false;
    if(!evs || !evs.length) return false;
    var cutoff=Date.now() - SETTLE_HOURS*3600*1000;
    return evs.every(function(e){
      if(e.allDay) return false;                       // an all-day thing today hasn't "finished"
      var endMs = e.end ? new Date(e.end).getTime()
                        : (e.start ? new Date(e.start).getTime() + 90*60*1000 : 0);  // no end time → assume 90 mins
      return endMs && endMs < cutoff;
    });
  }
  /* the earliest day, from today onwards, that still has something on it */
  function nextUpYmd(){
    var todayYmd=ymdLocal(new Date()), days={};
    ALL.forEach(function(e){ if(enabled[e.calKey] && e.ymd >= todayYmd) days[e.ymd]=true; });
    var keys=Object.keys(days).sort();
    for(var i=0;i<keys.length;i++){ if(!isPast(keys[i], eventsOn(keys[i]))) return keys[i]; }
    return null;
  }

  // ---- closure / announcement banner (always visible, month-independent) ----
  function rangeStr(startStr, endDate, allDay){
    if(allDay){
      var s=parseYmd(startStr);
      if(endDate){ var last=parseYmd(endDate); last.setDate(last.getDate()-1);
        if(ymdLocal(last)!==ymdLocal(s)) return dayMon(s)+' &ndash; '+dayMon(last); }
      return new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(s);
    }
    return longDate(new Date(startStr))+', '+fmtTime(startStr,false);
  }
  /* full span of a multi-day event: "Sat 16 Jan, 10am – Sun 17 Jan, 5pm" (timed) or "Sat 16 Jan – Sun 17 Jan" (all-day) */
  function spanStr(e){
    if(e.allDay) return rangeStr(e.start,e.endDate,true);
    return dayMon(new Date(e.start))+', '+fmtTime(e.start,false)+' &ndash; '+dayMon(new Date(e.end))+', '+fmtTime(e.end,false);
  }
  function loadBanner(){
    var pins=CALS.filter(function(c){return c.pinned;}); if(!pins.length){return;}
    var now=new Date(), t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    var tMin=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()-1).toISOString(), tMax=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+21).toISOString();
    Promise.all(pins.map(function(c){
      return fetch(apiUrl(c,tMin,tMax)).then(function(r){return r.json();})
        .then(function(j){return {cal:c,items:(j.items||[])};}).catch(function(){return {cal:c,items:[]};});
    })).then(function(res){
      var anns=[], now2=new Date();
      res.forEach(function(r){ r.items.forEach(function(it){
        var allDay=!!(it.start&&it.start.date);
        var startStr=(it.start&&(it.start.dateTime||it.start.date));
        var endDate=(allDay&&it.end&&it.end.date)?it.end.date:null;
        var title=it.summary||'Notice';
        var closure=/clos(e|ed|ure)|shut|cancel/i.test(title);
        if(!closure) return;                                    // BANNER is ONLY for "centre closed" notices
        var startD = allDay ? parseYmd(startStr) : new Date(startStr);
        var lastDay;
        if(allDay && endDate){ lastDay=parseYmd(endDate); lastDay.setDate(lastDay.getDate()-1); }
        else if(allDay){ lastDay=new Date(startD); }
        else { lastDay = endDate ? new Date(endDate) : new Date(startStr); }
        // TIMING (Gen, 14 Aug 2026): closure banner shows 7 days ahead, and clears at MIDDAY on the last day.
        var showFrom=new Date(startD); showFrom.setDate(showFrom.getDate()-7); showFrom.setHours(0,0,0,0);
        var showUntil=new Date(lastDay); showUntil.setHours(12,0,0,0);
        if(now2>=showFrom && now2<=showUntil){
          anns.push({color:r.cal.color, title:title, start:startStr, endDate:endDate, allDay:allDay, _s:startD.getTime()});
        }
      }); });
      anns.sort(function(a,b){return a._s-b._s;});
      var box=document.getElementById('akx-banner'); box.innerHTML='';
      anns.slice(0,1).forEach(function(a){
        var closure=/clos(e|ed|ure)|shut|cancel/i.test(a.title);
        var ink=closure?'#8A2A26':'#B7791F';
        var el=document.createElement('div'); el.className='ann '+(closure?'closure':'notice');
        el.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="'+ink+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
          +'<div><strong>'+esc(a.title)+'</strong> &middot; '+rangeStr(a.start,a.endDate,a.allDay)+'</div>';
        box.appendChild(el);
      });
    });
  }

  function openModal(e){
    var when = e.allDay ? rangeStr(e.start,e.endDate,true)
             : (e.dayCount>1 ? spanStr(e)+(e.loc?'<br>'+esc(e.loc):'')
                             : longDate(new Date(e.start))+'<br>'+fmtTime(e.start,false)+(e.loc?' &middot; '+esc(e.loc):''));
    document.getElementById('akx-modal').innerHTML=
      '<button class="x" data-a="close">&times;</button>'
      +'<div class="kick"><span class="dot" style="background:'+e.color+'"></span>'+esc(e.calName)+'</div>'
      +'<h3>'+esc(e.title)+'</h3>'
      +'<p class="meta">'+when+'</p>'
      +(e.allDay&&e.loc?'<p class="meta">'+esc(e.loc)+'</p>':'')
      +(e.desc?'<p class="desc">'+esc(e.desc)+'</p>':'')
      +(e.book?'<a class="book" href="'+e.book+'" target="_blank" rel="noopener">Book now &rarr;</a>':'');
    document.getElementById('akx-ov').classList.add('show');
  }

  function renderFilters(){
    var f=document.getElementById('akx-filters'); f.innerHTML='';
    var toggleable=CALS.filter(function(c){return !c.pinned;});
    if(toggleable.length<2 && CALS.length<2){ return; }
    CALS.forEach(function(c){
      var on=enabled[c.key], pin=!!c.pinned;
      var el=document.createElement('div'); el.className='pill '+(on?'on':'off')+(pin?'':' tog');
      if(on) el.style.background=hexA(c.color,.13);
      el.innerHTML='<span class="dot" style="background:'+c.color+'"></span>'+esc(c.name)+(pin?'<span class="lk" title="Always shown">&#128274;</span>':'');
      if(!pin) el.onclick=function(){ enabled[c.key]=!enabled[c.key]; draw(); };
      f.appendChild(el);
    });
  }
  function hexA(hex,a){var n=parseInt(hex.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';}

  function drawMonth(){
    var y=view.getFullYear(), m=view.getMonth();
    var html='<div class="gridwrap"><div class="wh">'
      +['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(d){return '<div>'+d+'</div>';}).join('')+'</div><div class="grid">';
    var first=new Date(y,m,1), start=(first.getDay()+6)%7, gs=new Date(y,m,1-start);
    var todayYmd=ymdLocal(new Date()), nextYmd=nextUpYmd(), nowMs=Date.now();
    var days=[]; for(var k=0;k<42;k++){ var dk=new Date(gs); dk.setDate(gs.getDate()+k); days.push(dk); }
    /* timed events over several days: one bar per week row, running across their days. Each week row
       hands out "lanes" so a bar sits at the same height on every day it crosses (28 Nov 2026). */
    function spans(e){ return e.dayCount>1 && !e.allDay; }
    var rows=[];
    for(var r=0;r<6;r++){
      var segs={}, list=[], lanes=[];
      for(var c0=0;c0<7;c0++){ (function(c0){ eventsOn(ymdLocal(days[r*7+c0])).forEach(function(e){ if(!spans(e)) return;
        var key=e.calKey+'|'+e.id; if(!segs[key]){ segs[key]={s:c0,e:c0,ev:e}; list.push(segs[key]); } else segs[key].e=c0; }); })(c0); }
      list.sort(function(a,b){ return a.s-b.s || (a.ev.start||'').localeCompare(b.ev.start||''); })
          .forEach(function(sg){ var L=0; while(L<lanes.length && lanes[L]>=sg.s) L++; lanes[L]=sg.e; sg.lane=L; });
      rows.push(list);
    }
    for(var i=0;i<42;i++){
      var d=days[i];
      var ymd=ymdLocal(d), other=d.getMonth()!==m, evs=eventsOn(ymd);
      var closed=evs.some(function(e){return e.pinned;});
      var past=isPast(ymd,evs), isNext=(ymd===nextYmd);
      html+='<div class="cell'+(other?' other':'')+(closed?' closed':'')+(past?' past':'')
           +(isNext?' nextday':'')+(ymd===todayYmd?' today':'')+'"><div class="num">'+d.getDate()+'</div>';
      var col=i%7, here=rows[Math.floor(i/7)].filter(function(sg){ return sg.s<=col && col<=sg.e; }), top=-1, lines=0;
      here.forEach(function(sg){ if(sg.lane>top) top=sg.lane; });
      for(var L=0; L<=top; L++, lines++){
        var sg=here.filter(function(x){ return x.lane===L; })[0];
        if(sg && sg.s===col){                            // the bar starts in this cell and runs right across its days
          var en=evs.filter(function(z){ return z.calKey===sg.ev.calKey && z.id===sg.ev.id; })[0], n=sg.e-sg.s+1;
          var opens=en.dayN===1, closes=(en.dayN+n-1)>=en.dayCount, live=new Date(en.end).getTime()>nowMs;
          html+='<div class="ev span'+(live?' live':'')+'" data-ymd="'+ymd+'" data-i="'+evs.indexOf(en)+'" style="background:'+en.color
            +';width:calc('+n+'00% + '+((n-1)*20)+'px);border-radius:'+(opens?'6px':'0')+' '+(closes?'6px 6px':'0 0')+' '+(opens?'6px':'0')+'">'
            +(opens?'<span class="t">'+fmtTime(en.start,false)+'</span> ':'')+esc(en.title)+'</div>';
        } else {                                         // keeps the lane level under a bar from an earlier day
          html+='<div class="ev sp" aria-hidden="true">&nbsp;</div>';
        }
      }
      var rest=evs.filter(function(e){ return !spans(e); }), room=Math.max(0,3-lines);
      rest.slice(0,room).forEach(function(e){
        html+='<div class="ev" data-ymd="'+ymd+'" data-i="'+evs.indexOf(e)+'" style="background:'+e.color+(e.pinned?';color:#4a4740':'')+'">'
          +(e.allDay?'':'<span class="t">'+fmtTime(e.start,false)+'</span> ')+esc(e.title)+'</div>';
      });
      if(rest.length>room) html+='<div class="more" data-a="list">+'+(rest.length-room)+' more</div>';
      html+='</div>';
    }
    return html+'</div></div>';
  }
  function drawList(){
    var y=view.getFullYear(), m=view.getMonth(), days=new Date(y,m+1,0).getDate(), html='<div class="list">', any=false, shown={};
    var nextYmd=nextUpYmd();
    var fLong=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'});
    var fWdDay=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,weekday:'long',day:'numeric'});
    var fWd=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,weekday:'short'});
    function key(e){ return e.calKey+'|'+e.id; }
    function spans(e){ return e.dayCount>1 && !e.allDay; }                 /* timed events over several days */
    function firstOf(e){ var x=parseYmd(e.ymd); x.setDate(x.getDate()-(e.dayN-1)); return x; }
    function lastOf(e){ var x=parseYmd(e.ymd); x.setDate(x.getDate()+(e.dayCount-e.dayN)); return x; }
    function spanHead(p,q){ return (p.getMonth()===q.getMonth()) ? fWdDay.format(p)+' &ndash; '+fLong.format(q) : fLong.format(p)+' &ndash; '+fLong.format(q); }
    function row(e,ymd,idx,tm){
      var sub = e.dayCount>1 ? spanStr(e) : '';     /* address hidden in list view to save space (mobile) */
      return '<div class="li" data-ymd="'+ymd+'" data-i="'+idx+'"><span class="dot" style="background:'+e.color+'"></span>'
        +'<span class="tm">'+tm+'</span>'
        +'<span><span class="ti">'+esc(e.title)+'</span>'+(sub?'<br><span class="lo">'+sub+'</span>':'')+(e.book?'<br><span class="lo">Booking recommended</span>':'')+'</span></div>';
    }
    function group(label, rows, p, q){
      var lp=ymdLocal(p), lq=ymdLocal(q), past=isPast(lq, eventsOn(lq)), isNext=(nextYmd && nextYmd>=lp && nextYmd<=lq);
      any=true;
      return '<div class="dg'+(past?' past':'')+(isNext?' nextday':'')+'"><div class="dl">'+label+'</div>'+rows+'</div>';
    }
    var skipTo='';
    for(var dd=1;dd<=days;dd++){
      var d=new Date(y,m,dd), ymd=ymdLocal(d), evs=eventsOn(ymd);
      if(skipTo && ymd<=skipTo) continue;
      var starts=evs.filter(function(e){ return spans(e) && !shown[key(e)]; });
      if(starts.length){
        /* ONE block under a spanning heading ("Saturday 16 – Sunday 17 January"). Other events on those days sit inside it;
           when there is more than one entry, each time shows its day ("Sat 10am", "Sun 6pm"). */
        var p=firstOf(starts[0]), last=ymd;
        starts.forEach(function(e){ var l=ymdLocal(lastOf(e)); if(l>last) last=l; });
        for(var grew=true; grew;){ grew=false;                 // a second multi-day event starting inside the block stretches it
          for(var t=parseYmd(ymd); ymdLocal(t)<=last; t.setDate(t.getDate()+1)){
            eventsOn(ymdLocal(t)).forEach(function(e){ if(spans(e)){ var l=ymdLocal(lastOf(e)); if(l>last){ last=l; grew=true; } } });
          }
        }
        var items=[];
        for(var t2=parseYmd(ymd); ymdLocal(t2)<=last; t2.setDate(t2.getDate()+1)){
          (function(day, yk){ eventsOn(yk).forEach(function(e,idx){
            if(e.dayCount>1){ if(shown[key(e)]) return; shown[key(e)]=true; }
            items.push({e:e, yk:yk, idx:idx, day:day});
          }); })(fWd.format(t2), ymdLocal(t2));
        }
        var many=items.length>1, rows='';
        items.forEach(function(it){
          var e=it.e, tm;
          if(e.allDay) tm = e.dayCount>1 ? '' : (many ? it.day+' all day' : 'All day');
          else tm = (many ? (spans(e) ? fWd.format(new Date(e.start)) : it.day)+' ' : '')+fmtTime(e.start,false);
          rows+=row(e, it.yk, it.idx, tm);
        });
        html+=group(spanHead(p, parseYmd(last)), rows, p, parseYmd(last));
        skipTo=last; continue;
      }
      var rows2='';
      evs.forEach(function(e,idx){
        if(e.dayCount>1){ if(shown[key(e)]) return; shown[key(e)]=true; }   /* closures: once, with their date range (unchanged) */
        rows2+=row(e, ymd, idx, e.dayCount>1 ? '' : fmtTime(e.start,e.allDay));
      });
      if(rows2) html+=group(fLong.format(d), rows2, d, d);
    }
    if(!any) html+='<div class="msg">No upcoming events this month.</div>';
    return html+'</div>';
  }
  function draw(){
    document.getElementById('akx-ml').textContent=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(view);
    renderFilters();
    var body=document.getElementById('akx-body');
    if(loading){ body.innerHTML='<div class="msg">Loading events&hellip;</div>'; return; }
    body.innerHTML = (mode==='month'? drawMonth() : drawList());
    root.querySelectorAll('.vt button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===mode);});
  }
  function refresh(){ loading=true; draw(); ensure().then(function(){ loading=false; draw(); }); }

  root.addEventListener('click', function(ev){
    var t=ev.target.closest('[data-a],[data-v],.ev,.li'); if(!t) return;
    var a=t.getAttribute('data-a'), v=t.getAttribute('data-v');
    if(v){ mode=v; root.querySelectorAll('.vt button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);}); draw(); return; }
    if(a==='prev'){ view.setMonth(view.getMonth()-1); refresh(); return; }
    if(a==='next'){ view.setMonth(view.getMonth()+1); refresh(); return; }
    if(a==='today'){ view=new Date(); view.setDate(1); refresh(); return; }
    if(a==='close'){ document.getElementById('akx-ov').classList.remove('show'); return; }
    if(a==='list'){ mode='list'; root.querySelectorAll('.vt button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')==='list');}); draw(); return; }
    if(t.classList.contains('ev')||t.classList.contains('li')){ var e=eventsOn(t.getAttribute('data-ymd'))[+t.getAttribute('data-i')]; if(e) openModal(e); }
  });
  document.getElementById('akx-ov').addEventListener('click',function(e){ if(e.target.id==='akx-ov') e.currentTarget.classList.remove('show'); });

  loadBanner();
  refresh();
})();
