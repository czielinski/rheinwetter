(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WeatherCore = factory();
}(this, function () {
  'use strict';
  var TZ = 'Europe/Berlin';
  function number(v) { return typeof v === 'number' && isFinite(v); }
  function fmt(v, digits) { var d=digits||0, scale=Math.pow(10,d); return number(v) ? (Math.round(v*scale)/scale+0).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'; }
  function time(t) { return new Date(t * 1000).toLocaleTimeString('de-DE', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }); }
  function dateKey(t) {
    var p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t * 1000)).split('/');
    return p[2] + '-' + p[1] + '-' + p[0];
  }
  function dayName(t) { return new Date(t * 1000).toLocaleDateString('de-DE', { timeZone: TZ, weekday: 'short' }).replace('.', ''); }
  function dateLabel(t) { return new Date(t * 1000).toLocaleDateString('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit' }); }
  function at(a, i) { return a && i >= 0 && i < a.length && number(a[i]) ? a[i] : null; }
  function nearestPast(times, now) {
    if (!times || !times.length || now < times[0]) return -1;
    for (var i = times.length - 1; i >= 0; i--) if (times[i] <= now) return i;
    return -1;
  }
  function kind(code) {
    if (code === null || code === undefined) return 'unknown';
    if (code >= 95) return 'storm';
    if ([71,73,75,77,85,86].indexOf(code) !== -1) return 'snow';
    if ([56,57,66,67].indexOf(code) !== -1) return 'sleet';
    if ((code >= 51 && code <= 65) || (code >= 80 && code <= 82)) return 'rain';
    if (code === 45 || code === 48) return 'fog';
    if (code === 3) return 'cloud';
    if (code === 1 || code === 2) return 'partly';
    if (code === 0) return 'clear';
    return 'unknown';
  }
  function description(code) {
    var names = {0:'Klarer Himmel',1:'Überwiegend klar',2:'Teilweise bewölkt',3:'Bedeckt',45:'Nebel',48:'Reifnebel',51:'Leichter Nieselregen',53:'Nieselregen',55:'Dichter Nieselregen',56:'Gefrierender Nieselregen',57:'Gefrierender Nieselregen',61:'Leichter Regen',63:'Regen',65:'Kräftiger Regen',66:'Gefrierender Regen',67:'Gefrierender Regen',71:'Leichter Schneefall',73:'Schneefall',75:'Kräftiger Schneefall',77:'Schneegriesel',80:'Leichte Regenschauer',81:'Regenschauer',82:'Kräftige Regenschauer',85:'Schneeschauer',86:'Kräftige Schneeschauer',95:'Gewitter',96:'Gewitter mit Hagel',99:'Gewitter mit Hagel'};
    return names[code] || 'Wetterdaten fehlen';
  }
  function validate(d) {
    if (!d || !d.hourly || !d.daily || !Array.isArray(d.hourly.time) || !Array.isArray(d.daily.time) || d.hourly.time.length < 24 || d.daily.time.length < 7) throw new Error('Die Wetterdaten sind unvollständig.');
    ['temperature_2m','precipitation_probability','precipitation','weather_code','is_day'].forEach(function (key) {
      if (!Array.isArray(d.hourly[key]) || d.hourly[key].length !== d.hourly.time.length) throw new Error('Stundenwerte fehlen.');
    });
    ['temperature_2m_max','temperature_2m_min','precipitation_sum','precipitation_probability_max','weather_code','sunrise','sunset'].forEach(function (key) {
      if (!Array.isArray(d.daily[key]) || d.daily[key].length !== d.daily.time.length) throw new Error('Tageswerte fehlen.');
    });
    if (!d.hourly.time.every(number) || !d.daily.time.every(number) || !d.hourly.temperature_2m.some(number)) throw new Error('Ungültige Wetterdaten.');
    return d;
  }
  function hour(d, i) {
    var h=d.hourly;
    return {time:h.time[i],temp:at(h.temperature_2m,i),feels:at(h.apparent_temperature,i),prob:at(h.precipitation_probability,i),mm:at(h.precipitation,i),code:at(h.weather_code,i),isDay:at(h.is_day,i),wind:at(h.wind_speed_10m,i),cloud:at(h.cloud_cover,i),snow:at(h.snowfall,i)};
  }
  function hours(d, now, mode) {
    var out=[], start=nearestPast(d.hourly.time,now), key=dateKey(now);
    if (mode === 'today') {
      d.hourly.time.forEach(function(t,i){ if(dateKey(t)===key)out.push(hour(d,i)); });
    } else if (start >= 0 && now-d.hourly.time[start] < 3600) {
      for(var i=start;i<Math.min(start+24,d.hourly.time.length);i++)out.push(hour(d,i));
    }
    return out;
  }
  function dailyIndex(d, now) {
    var key=dateKey(now);
    // Daily timestamps encode local midnight using the API's fixed offset.
    // Read calendar dates with that response offset, not the device timezone.
    for(var i=0;i<d.daily.time.length;i++) {
      var fixed=new Date((d.daily.time[i]+(d.utc_offset_seconds||0))*1000).toISOString().slice(0,10);
      if(fixed===key)return i;
    }
    return -1;
  }
  function daily(d, now) {
    var out=[], j=dailyIndex(d,now), a=d.daily;
    if(j<0)return out;
    for(var i=j+1;i<Math.min(j+8,a.time.length);i++)out.push({time:a.time[i]+43200,low:at(a.temperature_2m_min,i),high:at(a.temperature_2m_max,i),prob:at(a.precipitation_probability_max,i),mm:at(a.precipitation_sum,i),code:at(a.weather_code,i)});
    return out;
  }
  function current(d, now) {
    var i=nearestPast(d.hourly.time,now), c=i>=0&&now-d.hourly.time[i]<3600?hour(d,i):{temp:null,feels:null,wind:null,code:null,prob:null,mm:null,cloud:null,snow:null};
    if(d.current&&number(d.current.time)&&Math.abs(now-d.current.time)<1200){
      var keys={temperature_2m:'temp',apparent_temperature:'feels',weather_code:'code',wind_speed_10m:'wind',cloud_cover:'cloud',snowfall:'snow'};
      Object.keys(keys).forEach(function(k){if(number(d.current[k]))c[keys[k]]=d.current[k];});
    }
    var m=d.minutely_15, mi=m?nearestPast(m.time,now):-1;
    if(mi>=0&&now-m.time[mi]<900){
      if(number(at(m.temperature_2m,mi)))c.temp=at(m.temperature_2m,mi);
      if(number(at(m.weather_code,mi)))c.code=at(m.weather_code,mi);
      if(number(at(m.snowfall,mi)))c.snow=at(m.snowfall,mi);
    }
    var di=dailyIndex(d,now), rise=di>=0?at(d.daily.sunrise,di):null, set=di>=0?at(d.daily.sunset,di):null;
    var hh=Number(time(now).slice(0,2));
    c.day=number(rise)&&number(set)?now>=rise&&now<set:hh>=7&&hh<19;
    c.light=c.day?1:0;
    if(number(rise)&&number(set))c.light=Math.max(0,Math.min(1,(now-rise+1500)/3000,(set-now+1500)/3000));
    c.sunrise=rise;c.sunset=set;c.low=di>=0?at(d.daily.temperature_2m_min,di):null;c.high=di>=0?at(d.daily.temperature_2m_max,di):null;
    c.todayProb=di>=0?at(d.daily.precipitation_probability_max,di):null;
    c.todayMM=di>=0?at(d.daily.precipitation_sum,di):null;
    c.kind=kind(c.code);
    return c;
  }
  // Linear precipitation axis. A visible, rounded ceiling keeps drizzle
  // readable while retaining the real ratio between small and large amounts.
  function rainScale(hours){
    var peak=0,total=0,known=0;
    hours.forEach(function(h){if(number(h.mm)&&h.mm>=0){peak=Math.max(peak,h.mm);total+=h.mm;known++;}});
    var stops=[.5,1,2,5,10,20,50,100],max=stops[stops.length-1];
    for(var i=0;i<stops.length;i++)if(peak<=stops[i]){max=stops[i];break;}
    if(peak>max)max=Math.ceil(peak/50)*50;
    return {max:max,peak:peak,total:total,known:known,complete:known===hours.length};
  }
  function url() {
    return 'https://api.open-meteo.com/v1/forecast?latitude=51.2277&longitude=6.7735&timezone=Europe%2FBerlin&timeformat=unixtime&forecast_days=9&current=temperature_2m,apparent_temperature,is_day,weather_code,cloud_cover,wind_speed_10m,snowfall&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,is_day,wind_speed_10m,cloud_cover,snowfall&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset&minutely_15=temperature_2m,weather_code,snowfall&forecast_minutely_15=192';
  }
  return {TZ:TZ,number:number,fmt:fmt,time:time,dateKey:dateKey,dayName:dayName,dateLabel:dateLabel,kind:kind,description:description,validate:validate,hours:hours,daily:daily,current:current,rainScale:rainScale,url:url};
}));

