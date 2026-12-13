(function () {
  'use strict';
  var W=window.WeatherCore, $=function(id){return document.getElementById(id);};
  var STALE=6*60*60*1000, CACHE='rheinwetter-v1';
  var data=null,fetchedAt=0,loading=false,error=false,mode='next',selected=0,shownHours=[],renderKey='',lastMinute='',demo=null,demoTimer=null,previousFocus=null,wakeLock=null;
  var city=new window.RheinCity($('city'));
  function read(key){try{return localStorage.getItem(key);}catch(e){return null;}}
  function save(key,v){try{localStorage.setItem(key,v);}catch(e){/* A privacy-mode browser can still display the live forecast. */}}
  var paused=read('rheinwetter-motion')==='paused'||(read('rheinwetter-motion')===null&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function icon(code,day){
    var k=W.kind(code),s='<svg class="weather-icon" viewBox="0 0 32 32" aria-hidden="true">';
    var sun='<g class="sun"><circle cx="12" cy="12" r="5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></g>';
    var moon='<path class="sun" d="M18 5a9 9 0 1 0 9 12A9 9 0 0 1 18 5Z"/>';
    var cloud='<path d="M8 23h16a5 5 0 0 0 .2-10 7.6 7.6 0 0 0-14.5-2A6 6 0 0 0 8 23Z"/>';
    if(k==='clear')s+=day?'<g transform="translate(4 4)">'+sun+'</g>':moon;
    else if(k==='partly')s+=(day?sun:'<path class="sun" d="M13 3a7 7 0 0 0 1 14 7 7 0 0 0 6-4 7 7 0 0 1-7-10Z"/>')+'<path d="M11 25h14a4 4 0 0 0 0-8 6 6 0 0 0-11.5-2A5 5 0 0 0 11 25Z"/>';
    else if(k==='cloud')s+=cloud;
    else if(k==='fog')s+='<path d="M6 11h20M3 16h25M7 21h17M11 26h16"/>';
    else if(k==='unknown')s+='<circle cx="16" cy="16" r="10"/><path d="M13 12a3 3 0 1 1 5 2c-2 1-2 2-2 3M16 21h.01"/>';
    else {s+='<g transform="translate(0 -3)">'+cloud+'</g>';if(k==='snow')s+='<path class="drop" d="M9 24v6M6.5 25.5l5 3M6.5 28.5l5-3M23 24v6M20.5 25.5l5 3M20.5 28.5l5-3"/>';else if(k==='storm')s+='<path class="sun" d="m18 21-5 6h5l-2 5"/>';else s+='<path class="drop" d="m11 24-2 4m9-4-2 4m9-4-2 4"/>';}
    return s+'</svg>';
  }
  function val(v,suffix,d){return W.number(v)?W.fmt(v,d)+(suffix||''):'–';}
  function updateClock(){var now=Date.now()/1000;$('clock').textContent=W.time(now);$('clock').dateTime=new Date().toISOString();$('date').textContent=new Date().toLocaleDateString('de-DE',{timeZone:W.TZ,weekday:'short',day:'numeric',month:'long'});}
  function status(){
    var s,age=Date.now()-fetchedAt,warn=error||!navigator.onLine||age>STALE;
    if(loading)s=data?'Wetterdaten werden aktualisiert …':'Wetterdaten werden abgerufen …';
    else if(!data)s='Keine Wetterdaten · bitte Verbindung prüfen und ↻ antippen';
    else {var date=W.dateKey(fetchedAt/1000)===W.dateKey(Date.now()/1000)?'':W.dateLabel(fetchedAt/1000)+' ';s=(warn?'Gespeicherte Prognose · ':'Stand ')+date+W.time(fetchedAt/1000)+' Uhr'+(navigator.onLine?'':' · offline');}
    $('data-status').textContent=s;$('data-light').className='status-light'+(warn?' warning':'');
    $('refresh-button').disabled=loading;$('refresh-button').setAttribute('aria-busy',String(loading));
  }
  function renderCurrent(){
    var now=Date.now()/1000,c=data?W.current(data,now):null;
    if(c){
      $('temperature').textContent=W.fmt(c.temp);$('condition').textContent=W.description(c.code);$('condition-icon').innerHTML=icon(c.code,c.day);
      $('feels').textContent=val(c.feels,'°');$('high-low').textContent='Heute '+val(c.low,'°')+' / '+val(c.high,'°');
      $('current-prob').innerHTML=W.fmt(c.todayProb)+'<small> %</small>';$('current-mm').innerHTML=W.fmt(c.todayMM,1)+'<small> mm</small>';$('current-wind').innerHTML=W.fmt(c.wind)+'<small> km/h</small>';
      $('sunrise').textContent='↑ '+(c.sunrise?W.time(c.sunrise):'–:–');$('sunset').textContent='↓ '+(c.sunset?W.time(c.sunset):'–:–');
      var position=c.sunrise&&c.sunset?Math.max(0,Math.min(100,(now-c.sunrise)/(c.sunset-c.sunrise)*100)):0;
      $('sun-position').style.left=position+'%';
      $('current-label').textContent=W.number(c.temp)?(Date.now()-fetchedAt>STALE?'Gespeicherte Prognose':'Jetzt'):'Aktuelle Werte fehlen';
    } else {var hh=Number(W.time(now).slice(0,2));c={day:hh>=7&&hh<19,light:hh>=7&&hh<19?1:0,kind:'unknown'};}
    var displayLight=demo?demo.light:c.light;document.body.classList.toggle('day',displayLight>=.5);document.body.classList.toggle('night',displayLight<.5);
    document.querySelector('meta[name="theme-color"]').setAttribute('content',displayLight>=.5?'#f0f1e8':'#101f29');
    city.set(demo?demo.light:c.light,demo?demo.kind:c.kind,demo&&demo.wind!==undefined?demo.wind:c.wind);
    var caption=demo?'Vorschau · '+demo.label+' · endet nach 60 Sek.':!data?'Düsseldorf. Dein Wetter.':(c.day?'Tag':'Nacht')+' am Rhein'+(c.kind==='unknown'?' · Wetter unbekannt':' · '+({rain:'Regentropfen',snow:'Schneeflocken',sleet:'Winterwetter',storm:'Gewitter',fog:'Nebel',cloud:'Wolken',partly:'Wolkenlücken',clear:'klarer Himmel'}[c.kind]||''));
    $('city-caption').parentElement.hidden=!demo;$('city-caption').textContent=caption;$('city-caption').className=demo?'demo-indicator':'';
  }
  function chart(){
    if(!data)return;
    var now=Date.now()/1000;shownHours=W.hours(data,now,mode);selected=Math.min(Math.max(selected,0),shownHours.length-1);
    $('hourly-title').textContent=mode==='today'?'Heute':'24 Stunden';
    $('next-tab').setAttribute('aria-pressed',String(mode==='next'));$('today-tab').setAttribute('aria-pressed',String(mode==='today'));
    if(!shownHours.length){$('chart-area').innerHTML='<div class="error-message">Für diesen Zeitraum sind keine gültigen Stundenwerte mehr gespeichert. Bitte die Vorhersage aktualisieren.</div>';$('hour-inspector').textContent='Keine Stundenwerte verfügbar';return;}
    var temps=shownHours.filter(function(h){return W.number(h.temp);}).map(function(h){return h.temp;});
    var lo=temps.length?Math.floor(Math.min.apply(null,temps)-1):0,hi=temps.length?Math.ceil(Math.max.apply(null,temps)+1):5;
    if(hi-lo<4){lo-=1;hi+=2;}
    var width=Math.max(260,$('chart-area').clientWidth),height=Math.max(118,$('chart-area').clientHeight||180),left=31,right=width-15,step=(right-left)/shownHours.length;
    var compact=height<155,top=compact?18:25,rainBase=height-(compact?34:48),rainHeight=compact?26:34,plotBottom=rainBase-rainHeight-9;
    var x=function(i){return left+step*(i+.5);},y=function(v){return top+(hi-v)/(hi-lo)*(plotBottom-top);};
    var rain=W.rainScale(shownHours),maxMM=rain.max;
    $('rain-summary').textContent=rain.known?(rain.peak?'Σ '+(rain.complete?'':'≥ ')+W.fmt(rain.total,rain.total>0&&rain.total<.1?2:1)+' mm':rain.complete?'Kein Regen':'Datenlücken'):'Keine Regendaten';
    var svg='<svg class="chart-svg" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="temperature-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#d8edae" stop-opacity=".16"/><stop offset="100%" stop-color="#d8edae" stop-opacity="0"/></linearGradient></defs>';
    [lo,Math.round((lo+hi)/2),hi].forEach(function(v){svg+='<line class="chart-gridline" x1="31" y1="'+y(v)+'" x2="'+(right+6)+'" y2="'+y(v)+'"/><text class="chart-ticks" x="24" y="'+(y(v)+3)+'" text-anchor="end" font-size="11">'+W.fmt(v)+'°</text>';});
    var part='',segments=[];
    shownHours.forEach(function(h,i){if(W.number(h.temp)){part+=(part?' L':'M')+x(i).toFixed(1)+' '+y(h.temp).toFixed(1);}else if(part){segments.push(part);part='';}});if(part)segments.push(part);
    segments.forEach(function(seg){var nums=seg.match(/[-\d.]+/g);svg+='<path class="chart-area-fill" d="'+seg+' L'+nums[nums.length-2]+' '+plotBottom+' L'+nums[0]+' '+plotBottom+'Z"/><path class="chart-curve" d="'+seg+'"/>';});
    svg+='<rect class="rain-band" x="31" y="'+(rainBase-rainHeight)+'" width="'+(right-left+6)+'" height="'+rainHeight+'" rx="3"/>';
    svg+='<line class="rain-baseline" x1="31" y1="'+rainBase+'" x2="'+(right+6)+'" y2="'+rainBase+'"/><text class="rain-axis" x="24" y="'+(rainBase-rainHeight+5)+'" text-anchor="end">'+W.fmt(maxMM,maxMM<1?1:0)+'</text><text class="rain-axis" x="24" y="'+(rainBase+3)+'" text-anchor="end">0</text>';
    if(!rain.peak)svg+='<text class="rain-empty" x="'+((left+right)/2)+'" y="'+(rainBase-rainHeight/2+4)+'" text-anchor="middle">'+(rain.complete?'Kein Niederschlag':rain.known?'Niederschlagsdaten unvollständig':'Keine Niederschlagsdaten')+'</text>';
    shownHours.forEach(function(h,i){
      var xx=x(i),bh=W.number(h.mm)?Math.max(0,h.mm/maxMM*(rainHeight-1)):0;
      if(bh)svg+='<rect class="rain-bar" data-mm="'+h.mm+'" data-scale="'+maxMM+'" x="'+(xx-step*.39).toFixed(1)+'" y="'+(rainBase-1-bh).toFixed(1)+'" width="'+(step*.78).toFixed(1)+'" height="'+bh.toFixed(2)+'" rx="1"/>';
      if(i%4===0||(i===shownHours.length-1&&i%4>=3)){
        if(W.number(h.temp))svg+='<circle cx="'+xx.toFixed(1)+'" cy="'+y(h.temp).toFixed(1)+'" r="3.3" fill="#142936" stroke="#d8edae" stroke-width="2.2"/><text class="chart-values" x="'+xx.toFixed(1)+'" y="'+(y(h.temp)-10).toFixed(1)+'" text-anchor="middle">'+W.fmt(h.temp)+'°</text>';
        svg+='<text class="chart-ticks" x="'+xx.toFixed(1)+'" y="'+(height-(compact?19:26))+'" text-anchor="middle">'+(i===0&&mode==='next'?'Jetzt':W.time(h.time).slice(0,2)+' h')+'</text><text class="chart-probs" x="'+xx.toFixed(1)+'" y="'+(height-3)+'" text-anchor="middle">'+val(h.prob,'%')+'</text>';
      }
    });
    if(mode==='today'){var first=shownHours[0].time,nowx=x(0)+(now-first)/3600*step;if(nowx>=left&&nowx<=right)svg+='<line x1="'+nowx+'" x2="'+nowx+'" y1="6" y2="'+rainBase+'" stroke="#d9e7ea" opacity=".65" stroke-dasharray="3 4"/>';}
    svg+='</svg><div class="chart-hitboxes" style="left:'+left+'px;right:'+(width-right)+'px" role="group" aria-label="Stundenwerte auswählen">';
    shownHours.forEach(function(h,i){svg+='<button type="button" data-hour="'+i+'" aria-pressed="'+(i===selected)+'" aria-label="'+W.dayName(h.time)+' '+W.time(h.time)+' Uhr: '+val(h.temp,' Grad')+', '+val(h.prob,' Prozent Niederschlagswahrscheinlichkeit')+', '+val(h.mm,' Millimeter',1)+'"></button>';});
    $('chart-area').innerHTML=svg+'</div>';inspectHour();
  }
  function inspectHour(){
    var h=shownHours[selected];if(!h)return;
    $('hour-inspector').innerHTML='<span class="inspector-time">'+icon(h.code,h.isDay===1)+'<strong>'+W.time(h.time)+' Uhr</strong></span><strong>'+val(h.temp,'°')+'</strong><span class="inspector-rain">'+val(h.prob,' %')+'</span><span>'+val(h.mm,' mm',1)+'</span><span>'+val(h.wind,' km/h')+'</span>';
    var buttons=$('chart-area').querySelectorAll('[data-hour]');for(var i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-pressed',String(i===selected));
  }
  function daily(){
    if(!data)return;var days=W.daily(data,Date.now()/1000);
    if(!days.length){$('daily-list').innerHTML='<div class="error-message">Gespeicherte Vorhersage abgelaufen. Bitte aktualisieren.</div>';return;}
    var lows=days.filter(function(d){return W.number(d.low);}).map(function(d){return d.low;}),highs=days.filter(function(d){return W.number(d.high);}).map(function(d){return d.high;});
    var low=lows.length?Math.min.apply(null,lows):0,high=highs.length?Math.max.apply(null,highs):1,span=Math.max(high-low,1);
    $('daily-list').innerHTML=days.map(function(d,i){var start=W.number(d.low)?(d.low-low)/span*100:0,wide=W.number(d.high)&&W.number(d.low)?(d.high-d.low)/span*100:0;return '<div class="daily-row" aria-label="'+W.dayName(d.time)+' '+W.dateLabel(d.time)+', '+W.description(d.code)+', Minimum '+val(d.low,' Grad')+', Maximum '+val(d.high,' Grad')+', maximal '+val(d.prob,' Prozent Niederschlagswahrscheinlichkeit')+', '+val(d.mm,' Millimeter',1)+'"><span class="day-label" title="'+W.dateLabel(d.time)+' · '+W.description(d.code)+'"><b>'+(i===0?'Morgen':W.dayName(d.time))+'</b>'+icon(d.code,true)+'</span><span class="range-cell"><span class="lo">'+val(d.low,'°')+'</span><span class="range"><i style="left:'+start+'%;width:'+wide+'%"></i></span><span class="hi">'+val(d.high,'°')+'</span></span><span class="probability">'+val(d.prob,'%')+'</span><span class="amount">'+val(d.mm,'',1)+'</span></div>';}).join('');
    $('daily-title').textContent=days.length+' Tage';
  }
  function render(force){
    updateClock();renderCurrent();status();var now=Date.now()/1000,key=Math.floor(now/3600)+'-'+W.dateKey(now)+'-'+mode+'-'+document.body.className;
    if(force||key!==renderKey){renderKey=key;chart();daily();}
  }
  function fail(){error=true;loading=false;status();if(!data){$('current-label').textContent='Wetterdaten fehlen';$('condition').textContent='Verbindung wird benötigt';$('chart-area').innerHTML='<div class="error-message">Die Wetter-API ist gerade nicht erreichbar. Mit ↻ kannst du die Daten erneut laden. Auch ein Neuladen über die Kiosk-App startet einen neuen Abruf.</div>';$('daily-list').innerHTML='<div class="error-message">Noch keine Vorhersage verfügbar.</div>';}}
  function refresh(){
    if(loading)return;loading=true;status();
    var xhr=new XMLHttpRequest();xhr.open('GET',W.url(),true);xhr.timeout=20000;
    xhr.onload=function(){
      if(xhr.status<200||xhr.status>=300){fail();return;}
      try{var result=W.validate(JSON.parse(xhr.responseText));if(result.hourly.time[result.hourly.time.length-1]<Date.now()/1000)throw new Error('Vorhersage abgelaufen');data=result;fetchedAt=Date.now();loading=false;error=false;save(CACHE,JSON.stringify({data:data,fetchedAt:fetchedAt}));render(true);}catch(e){fail();}
    };
    xhr.onerror=fail;xhr.ontimeout=fail;xhr.onabort=fail;xhr.send();
  }
  function setMode(next){mode=next;selected=0;render(true);}
  function openModal(title,html){previousFocus=document.activeElement;$('modal-title').textContent=title;$('modal-content').innerHTML=html;$('modal').hidden=false;$('close-modal').focus();}
  function closeModal(){ $('modal').hidden=true;if(previousFocus&&previousFocus.focus)previousFocus.focus(); }
  function hoursModal(){
    if(!shownHours.length){openModal('Stundenwerte','<p>Sobald die Wetterdaten geladen sind, findest du hier alle Stundenwerte.</p>');return;}
    openModal(mode==='today'?'Der heutige Tag':'Die nächsten 24 Stunden','<p>Temperatur, Niederschlagswahrscheinlichkeit und Niederschlagsmenge. Die Mengen gelten für die Stunde bis zum angegebenen Zeitpunkt; alle Zeiten in Düsseldorf.</p><table class="detail-table"><thead><tr><th>Uhrzeit</th><th>Temperatur</th><th>Wahrsch.</th><th>Menge</th><th>Wind</th></tr></thead><tbody>'+shownHours.map(function(h){return '<tr><td>'+W.time(h.time)+'<span class="table-date">'+W.dayName(h.time)+'</span></td><td>'+icon(h.code,h.isDay===1)+val(h.temp,'°')+'</td><td>'+val(h.prob,'%')+'</td><td>'+val(h.mm,' mm',1)+'</td><td>'+val(h.wind,' km/h')+'</td></tr>';}).join('')+'</tbody></table>');
  }
  function info(){openModal('Dein Fenster zum Rhein','<p><strong>Düsseldorf · 51,2277° N, 6,7735° O</strong><br>Wetterdaten von <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>, Lizenz <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Die Angaben sind Modellprognosen, keine Messung direkt vor deiner Haustür. Die langsam weiterziehende Stadtlandschaft wird abschnittsweise prozedural erzeugt. Durchgehende Gleise und ein Fluss verbinden wechselnde Wohnviertel, Bahnhöfe, Güteranlagen, Parks und Flughafenabschnitte. ICE, Doppelstock-Regionalzüge und Güterzüge prägen die Szene; in Güteranlagen rangiert eine Lok mit zwei Wagen. Die Landschaft ist frei an Düsseldorf angelehnt, keine echte Karte. Flugzeuge, Züge und Verkehr sind animierte Szenen, keine echten Flug- oder Verkehrsdaten.</p><p><strong>Für dein Kiosk-Tablet.</strong> Bei jedem Öffnen oder Neuladen werden neue Wetterdaten abgerufen. Regelmäßige Aktualisierungen übernimmt deine Kiosk-App. Die Webseite lädt sich nicht selbst neu und fragt die API nicht im Hintergrund erneut ab. Uhr und Stadt folgen den bereits geladenen Zeitreihen. Bei Verbindungsfehlern werden gespeicherte Daten gekennzeichnet. Bei mehr als 36 Stunden alten Daten ist ein neuer Abruf erforderlich.</p><p><strong>So liest du die Vorhersage:</strong> Die Kurve zeigt stündliche Temperaturen. Die hellblauen Balken zeigen Niederschlag pro Stunde in Millimetern. Die beschriftete Skala passt sich dem Zeitraum an; alle Balkenhöhen sind proportional zur Menge. Σ zeigt die Summe im gewählten Zeitraum. Niederschlag umfasst Regen und Schnee, inklusive Wasseräquivalent von Schnee; 1 mm entspricht 1 Liter pro Quadratmeter. Prozentwerte stehen für die Wahrscheinlichkeit von Niederschlag. „Heute Regen“ und die Wochenübersicht zeigen die höchste stündliche Wahrscheinlichkeit des jeweiligen Tages; daneben steht jeweils die Tagesmenge. Das ist keine Angabe zur Dauer des Regens. „Heute“ enthält auch bereits vergangene Modellwerte, keine rückwirkenden Messwerte.</p><p><strong>Tag, Nacht und Wetter:</strong> Licht und Fenster folgen Sonnenauf- und -untergang in Düsseldorf. Regentropfen, Schneeflocken und Nebel folgen dem Wettercode. Die Pause-Taste hält Kamerafahrt und Animation an. Beim Fortsetzen geht es an derselben Stelle weiter. Mit dem Augen-Symbol blendest du die Wetter-Overlays aus und wieder ein. Im Vollbild wird, sofern der Browser es unterstützt, die Displaysperre verhindert.</p><p><strong>Die Stadt ausprobieren</strong><br>Nur die Illustration ändert sich für 60 Sekunden; die Wetterwerte bleiben aktuell.</p><div class="demo-buttons"><button data-demo="day">Sonniger Tag</button><button data-demo="night">Klare Nacht</button><button data-demo="partly">Wolkenlücken</button><button data-demo="cloud">Bedeckt</button><button data-demo="rain">Regen</button><button data-demo="snow">Schnee</button><button data-demo="sleet">Winterregen</button><button data-demo="fog">Nebel</button><button data-demo="storm">Gewitter</button><button data-demo="auto">Aktuelles Wetter</button></div>');}
  function notify(message){$('notice').textContent=message;$('notice').hidden=false;window.setTimeout(function(){$('notice').hidden=true;},7000);}
  function updateMotion(){city.pause(paused);$('motion-button').setAttribute('aria-pressed',String(paused));$('motion-button').setAttribute('aria-label',paused?'Animation einschalten':'Animation pausieren');$('motion-button').title=paused?'Animation einschalten':'Animation pausieren';$('motion-path').setAttribute('d',paused?'M8 5l11 7-11 7Z':'M8 5v14M16 5v14');}
  function acquireWake(){if(navigator.wakeLock&&navigator.wakeLock.request){navigator.wakeLock.request('screen').then(function(lock){wakeLock=lock;}).catch(function(){notify('Bitte die automatische Displaysperre am Tablet ausschalten.');});}}
  function fullscreen(){
    var doc=document,el=doc.documentElement,exit=doc.exitFullscreen||doc.webkitExitFullscreen,request=el.requestFullscreen||el.webkitRequestFullscreen;
    if(doc.fullscreenElement||doc.webkitFullscreenElement){if(exit){var v=exit.call(doc);if(v&&v.catch)v.catch(function(){notify('Vollbild bitte über den Browser beenden.');});}return;}
    if(!request){notify('Vollbild ist hier nicht verfügbar. Öffne die Seite über „Zum Startbildschirm hinzufügen“ und deaktiviere die Displaysperre.');return;}
    try{var promise=request.call(el);if(promise&&promise.then)promise.then(function(){acquireWake();}).catch(function(){notify('Vollbild ist in diesem Browserfenster nicht erlaubt. Öffne die Seite direkt im Browser.');});else acquireWake();}catch(e){notify('Vollbild ist in diesem Browserfenster nicht verfügbar.');}
  }
  function fullscreenChanged(){var active=!!(document.fullscreenElement||document.webkitFullscreenElement);$('fullscreen-button').setAttribute('aria-label',active?'Vollbild beenden':'Vollbild einschalten');$('fullscreen-button').title=active?'Vollbild beenden':'Vollbild einschalten';if(!active&&wakeLock){wakeLock.release();wakeLock=null;}}
  $('scene-button').addEventListener('click',function(){var only=!document.body.classList.contains('scene-only');document.body.classList.toggle('scene-only',only);$('scene-button').setAttribute('aria-pressed',String(only));$('scene-button').setAttribute('aria-label',only?'Wetter-Overlays einblenden':'Wetter-Overlays ausblenden');$('scene-button').title=only?'Wetter-Overlays einblenden':'Wetter-Overlays ausblenden';});
  $('refresh-button').addEventListener('click',refresh);$('next-tab').addEventListener('click',function(){setMode('next');});$('today-tab').addEventListener('click',function(){setMode('today');});
  $('chart-area').addEventListener('click',function(e){var value=e.target.getAttribute('data-hour');if(value!==null){selected=Number(value);inspectHour();}});
  $('hours-button').addEventListener('click',hoursModal);$('info-button').addEventListener('click',info);$('close-modal').addEventListener('click',closeModal);
  $('modal').addEventListener('click',function(e){if(e.target===$('modal'))closeModal();var key=e.target.getAttribute('data-demo');if(key){window.clearTimeout(demoTimer);var demos={day:{light:1,kind:'clear',label:'Sonniger Tag'},night:{light:0,kind:'clear',label:'Klare Nacht'},rain:{light:.25,kind:'rain',label:'Regen'},snow:{light:.35,kind:'snow',label:'Schnee',wind:12},cloud:{light:.6,kind:'cloud',label:'Bedeckt',wind:15},partly:{light:1,kind:'partly',label:'Wolkenlücken',wind:18},fog:{light:.55,kind:'fog',label:'Nebel',wind:3},storm:{light:.2,kind:'storm',label:'Gewitter',wind:48},sleet:{light:.4,kind:'sleet',label:'Winterregen',wind:20}};demo=demos[key]||null;closeModal();render(true);if(demo)demoTimer=window.setTimeout(function(){demo=null;render(true);},60000);}});
  document.addEventListener('keydown',function(e){if($('modal').hidden)return;if(e.key==='Escape'){closeModal();return;}if(e.key==='Tab'){var items=$('modal').querySelectorAll('button,a[href],[tabindex="0"]'),first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  $('motion-button').addEventListener('click',function(){paused=!paused;save('rheinwetter-motion',paused?'paused':'playing');updateMotion();});$('fullscreen-button').addEventListener('click',fullscreen);
  document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('webkitfullscreenchange',fullscreenChanged);
  function expire(){if(!data||Date.now()-fetchedAt<=36*3600000)return;data=null;fetchedAt=0;['temperature','feels','high-low','current-prob','current-mm','current-wind','sunrise','sunset'].forEach(function(id){$(id).textContent='–';});$('condition-icon').innerHTML='';$('hour-inspector').textContent='Gespeicherte Prognose abgelaufen';shownHours=[];fail();}
  function resume(){if(document.hidden)return;expire();render(true);if((document.fullscreenElement||document.webkitFullscreenElement)&&(!wakeLock||wakeLock.released))acquireWake();}
  var resizeTimer;window.addEventListener('resize',function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(function(){chart();},200);});
  window.addEventListener('online',status);window.addEventListener('offline',status);document.addEventListener('visibilitychange',resume);window.addEventListener('pageshow',resume);
  try{var cached=JSON.parse(read(CACHE));if(cached&&W.number(cached.fetchedAt)&&Date.now()-cached.fetchedAt>=0&&Date.now()-cached.fetchedAt<36*3600000){data=W.validate(cached.data);fetchedAt=cached.fetchedAt;}}catch(e){data=null;fetchedAt=0;}
  updateMotion();render(true);refresh();
  window.setInterval(function(){var minute=Math.floor(Date.now()/60000);if(minute!==lastMinute){lastMinute=minute;expire();render(false);}},10000);
  // Cache the app shell for recoverable network interruptions on standalone hosting.
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js?v='+$('app-version').getAttribute('data-version'),{updateViaCache:'none'}).catch(function(){});
}());

