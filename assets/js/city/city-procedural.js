(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./city-world.js'));else root.ProceduralCity=factory(root.CityWorld);}(typeof window!=='undefined'?window:this,function(W){
  'use strict';
  // An endless, deterministic corridor. All tiles share the same rail, road and
  // river boundaries. The seed varies parcels, never the transport connections.
  var LENGTH=960,SPEED=12,TRACKS=[-110,-78,-142,-174],PERIOD=LENGTH*6,SEED=73129;
  var MASTS=[-194,-48],YARD={main:-236,branch:-258,loop:-208,storage:-280};
  // Public streets stay outside this complete airfield, including its apron.
  var AIRPORT={x:36,y:-690,w:888,d:266};
  function mod(n,d){return (n%d+d)%d;}
  function random(seed){var n=seed|0;return function(){n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};}
  function type(id){if(mod(id,6)===0)return 'station';var kinds=['yard','garden','city','rural','industrial','garden','city','airport'];return kinds[Math.floor(random(Math.imul(id,374761393)^SEED)()*kinds.length)];}
  function roadNetwork(id,kind){
    var roads=[],west=136+mod(id*7,3)*52,east=752+mod(id*5,3)*46;
    function road(id,x,y,w,d,axis,through){roads.push({id:id,x:x,y:y,w:w,d:d,axis:axis,through:!!through});}
    [34,390,630,858,1088,1308].forEach(function(y){road('main'+y,0,y,LENGTH,26,'x',true);});
    [-1040,-400].forEach(function(y){road('north'+y,0,y,LENGTH,24,'x',true);});
    road('south-west',west-11,390,22,494,'y');road('south-east',east-11,390,22,266,'y');
    road('south-lower-west',west+73,858,22,476,'y');road('south-lower-east',east-107,630,22,484,'y');
    road('north-west',8,-1040,20,664,'y');road('north-east',932,-1040,20,664,'y');
    if(kind!=='airport'){
      [-850,-630].forEach(function(y){road('north'+y,18,y,924,24,'x');});
      road('north-local',300+mod(id*11,3)*152,-1040,20,664,'y');
    }
    return roads;
  }
  function plan(id){
    var rng=random(Math.imul(id,374761393)^SEED),kind=type(id),theme=kind==='station'?['oldtown','residential','modern'][mod(Math.floor(id/3),3)]:kind==='city'?(mod(id,2)?'oldtown':'modern'):kind==='yard'||kind==='industrial'?'industrial':kind==='rural'?'rural':kind==='garden'?'villas':'residential',buildings=[],trees=[],shrubs=[],parks=[],details=[],lots=[],access=[],hedges=[],roads=roadNetwork(id,kind);
    var formal=kind==='garden'?{x:378,y:440,w:330,d:175,formal:true}:null;
    if(formal){parks.push(formal);details.push({kind:'fountain',x:526,y:510,w:34,d:34});access.push({x:541,y:416,w:4,d:24,roadId:'main390',owner:'park'});}
    if(kind==='station'){details.push({kind:'market',x:64,y:-38,w:133,d:58});access.push({x:278,y:19,w:20,d:15,roadId:'main34',owner:'station'});}
    if(kind==='city'){details.push({kind:'tower',x:502,y:-336,w:36,d:36});access.push({x:517,y:-376,w:6,d:40,roadId:'north-400',owner:'tower'});}
    if(kind==='airport')access.push({x:431,y:AIRPORT.y+AIRPORT.d,w:38,d:-400-AIRPORT.y-AIRPORT.d,roadId:'north-400',owner:'airport'});
    function street(name){return roads.filter(function(r){return r.id===name;})[0];}
    function band(upper,lower,low){
      var U=street(upper),D=lower?street(lower):null,y0=U.y+U.d+8,y1=D?D.y-8:190,local=low?'villas':theme,target=local==='oldtown'?72:local==='industrial'?190:local==='rural'?176:local==='villas'?148:124;
      // Cut blocks around the actual side streets before placing any plot.
      var cuts=roads.filter(function(r){return r.axis==='y'&&r.y<y1&&r.y+r.d>y0;}).map(function(r){return [Math.max(20,r.x-9),Math.min(940,r.x+r.w+9)];}).sort(function(a,b){return a[0]-b[0];}),segments=[],cursor=20;
      cuts.forEach(function(c){if(c[0]>cursor)segments.push([cursor,c[0]]);cursor=Math.max(cursor,c[1]);});if(cursor<940)segments.push([cursor,940]);
      segments.forEach(function(seg){var count=Math.floor((seg[1]-seg[0])/target);if(!count&&seg[1]-seg[0]>62)count=1;if(!count)return;var pitch=(seg[1]-seg[0])/count;
        for(var col=0;col<count;col++){
          var lot={x:seg[0]+col*pitch+4,y:y0,w:pitch-8,d:y1-y0,tone:rng(),theme:local};if(formal&&W.overlap(lot,formal,9))continue;lots.push(lot);
          var face=D&&mod(col+Math.floor(seg[0]/70)+id,3)===0?1:-1,R=face===1?D:U,edge=face===1?R.y:R.y+R.d;
          if(rng()<(kind==='rural'?.38:kind==='garden'?.30:.10)){
            var park={x:lot.x+3,y:lot.y+3,w:lot.w-6,d:lot.d-6,style:kind==='rural'?(rng()<.55?'field':'orchard'):kind==='industrial'?'yard':rng()<.6?'grove':'garden',tone:rng()};parks.push(park);
            access.push({x:park.x+park.w/2-2,y:face<0?edge:park.y+park.d,w:4,d:face<0?park.y-edge:edge-park.y-park.d,roadId:R.id,owner:'park'});continue;
          }
          var width=local==='oldtown'?40+rng()*16:local==='industrial'?125+rng()*34:local==='modern'?64+rng()*38:local==='rural'?42+rng()*20:42+rng()*35,depth=low?34+rng()*29:local==='industrial'?70+rng()*21:40+rng()*37;
          width=Math.min(Math.floor(width),lot.w-16);depth=Math.min(Math.floor(depth),lot.d-46);
          var setback=local==='oldtown'?12+rng()*7:local==='industrial'?23+rng()*13:17+rng()*17,x=lot.x+(lot.w-width)*.5+(rng()-.5)*5,y=face<0?edge+setback:edge-setback-depth;
          var h=low?18+rng()*13:local==='oldtown'?28+rng()*22:local==='industrial'?17+rng()*12:local==='rural'||local==='villas'?18+rng()*15:local==='modern'?36+rng()*66:34+rng()*35,architecture=local==='modern'&&rng()<.65?'office':local==='industrial'?'warehouse':'home';
          var b={x:x,y:y,w:width,d:depth,h:Math.floor(h),tone:Math.floor(rng()*5),pitched:architecture==='home'&&(local==='oldtown'||local==='rural'||rng()<.62),variant:Math.floor(rng()*4),architecture:architecture,theme:local,facing:face,roadId:R.id,lot:lot};
          b.entrance={x:x+width/2,y:face<0?y:y+depth};var aw=architecture==='warehouse'?20:7;b.access={x:b.entrance.x-aw/2,y:Math.min(edge,b.entrance.y),w:aw,d:Math.abs(edge-b.entrance.y),roadId:R.id,owner:'building',building:buildings.length};buildings.push(b);access.push(b.access);
          var back=face<0?y+depth+9:lot.y+7,backEnd=face<0?lot.y+lot.d-8:y-9;
          if(backEnd-back>17){for(var n=0;n<(local==='industrial'?1:3);n++)trees.push({x:lot.x+13+rng()*(lot.w-26),y:back+8+rng()*Math.max(1,backEnd-back-16),r:7+rng()*4,form:rng()<.8?'round':'pine',tone:rng()});}
          if(local!=='industrial'&&local!=='oldtown'){
            var hy=face<0?lot.y+lot.d-3:lot.y;hedges.push({x:lot.x+3,y:hy,w:lot.w-6,d:2.4});
          }
        }
      });
    }
    band('main34',null,true);band('main390','main630');band('main630','main858');band('main858','main1088');band('main1088','main1308');
    if(kind!=='airport'){band('north-1040','north-850',true);band('north-850','north-630');band('north-630','north-400');}
    // Mixed river avenues and loose clusters make planting a landscape layer.
    for(var x=26;x<LENGTH-20;x+=48){trees.push({x:x,y:184,r:7,form:'round',tone:rng()});trees.push({x:x+12,y:382,r:4,form:'round',tone:rng()});}
    parks.forEach(function(q){if(q.formal){for(var x=q.x+18;x<q.x+q.w-12;x+=45){trees.push({x:x,y:q.y+19,r:9,form:'round',tone:rng()});trees.push({x:x,y:q.y+q.d-19,r:9,form:'round',tone:rng()});}}
      else if(q.style==='orchard'){for(var x=q.x+14;x<q.x+q.w-10;x+=28)for(var y=q.y+14;y<q.y+q.d-10;y+=30)trees.push({x:x,y:y,r:7,form:'round',tone:rng()});}
      else if(q.style==='grove'){for(var n=0;n<6;n++)trees.push({x:q.x+13+rng()*(q.w-26),y:q.y+15+rng()*(q.d-30),r:8+rng()*5,form:rng()<.8?'round':'pine',tone:rng()});}
    });
    // The full rail yard and airport are reserved, including their support buildings.
    var reserved=[{x:0,y:MASTS[0]-4,w:LENGTH,d:MASTS[1]-MASTS[0]+8},{x:0,y:220,w:LENGTH,d:130}];
    if(kind==='yard')reserved.push({x:30,y:-374,w:905,d:225});
    if(kind==='airport')reserved.push({x:28,y:-692,w:904,d:352});
    if(kind==='station')reserved.push({x:205,y:-105,w:540,d:140});
    function clear(box,pad){return box.x>3&&box.x+box.w<LENGTH-3&&!roads.some(function(r){return W.overlap(box,r,pad);})&&!access.some(function(a){return W.overlap(box,a,2);})&&!reserved.some(function(a){return W.overlap(box,a,3);})&&!details.some(function(a){return W.overlap(box,a,5);})&&!buildings.some(function(b){return W.overlap(box,{x:b.x-4,y:b.y-5,w:b.w+8,d:b.d+10},3);});}
    for(var x=34;x<LENGTH-22;x+=49){[-1124,-1082,-344,-300,-254,-206,1384,1430].forEach(function(y){if(rng()>.74)return;var r=8+rng()*5,tx=x+(rng()-.5)*24,ty=y+(rng()-.5)*22;if(clear({x:tx-r,y:ty-r,w:2*r,d:2*r},5))trees.push({x:tx,y:ty,r:r,form:rng()<.76?'round':'pine',tone:rng()});});}
    trees=trees.filter(function(t){var box={x:t.x-t.r,y:t.y-t.r,w:t.r*2,d:t.r*2};return clear(box,4)&&!parks.some(function(a){if(a.formal)return W.overlap(box,{x:a.x+a.w/2-5,y:a.y,w:10,d:a.d})||W.overlap(box,{x:a.x,y:a.y+a.d/2-5,w:a.w,d:10});if(a.style==='orchard')return W.overlap(box,{x:a.x+a.w/2-3,y:a.y,w:6,d:a.d});if(a.style==='garden'||a.style==='grove'){if(W.overlap(box,{x:a.x+8,y:a.y+a.d-9,w:13,d:5}))return true;if(a.style==='garden')return W.overlap(box,{x:a.x+7,y:a.y+9,w:Math.min(a.w-30,44)+2,d:36});}return false;});});
    // Spread the limited planting budget across gardens, riverbanks and rail-side groves.
    for(var n=trees.length-1;n>0;n--){var k=Math.floor(rng()*(n+1)),swap=trees[n];trees[n]=trees[k];trees[k]=swap;}
    // Thin overlapping crowns, not whole patches, and bound static detail cost.
    var kept=[];trees.forEach(function(t){if(kept.length<230&&!kept.some(function(k){return Math.hypot(t.x-k.x,t.y-k.y)<(t.r+k.r)*.72;}))kept.push(t);});trees=kept;
    for(var i=0;i<trees.length;i+=3){var t=trees[i],r=2.4,box={x:t.x+t.r-1,y:t.y+3,w:r*2,d:r*2};if(clear(box,3))shrubs.push({x:box.x+r,y:box.y+r,r:r,tone:t.tone});}
    hedges=hedges.filter(function(h){return clear(h,4);});
    var crossovers=kind==='station'?[{x0:36,x1:176,y0:-142,y1:-110},{x0:770,x1:910,y0:-110,y1:-78}]:[{x0:310,x1:470,y0:-142,y1:-110},{x0:550,x1:710,y0:-110,y1:-78}];
    crossovers.push({x0:770,x1:910,y0:TRACKS[3],y1:TRACKS[2]});
    return {id:id,x:id*LENGTH,kind:kind,theme:theme,buildings:buildings,trees:trees,shrubs:shrubs,hedges:hedges,lots:lots,access:access,parks:parks,details:details,crossovers:crossovers,roads:roads,airport:kind==='airport'?{x:AIRPORT.x,y:AIRPORT.y,w:AIRPORT.w,d:AIRPORT.d}:null,river:{x:0,y:220,w:LENGTH,d:130},tracks:TRACKS.slice(),platforms:kind==='station'?[{x:205,y:-101,w:535,d:14},{x:205,y:-66,w:535,d:16}]:[],yard:kind==='yard'?{x:35,y:-292,w:895,d:107}:null,yardLead:kind==='yard'?{x0:40,x1:240,y0:TRACKS[3],y1:YARD.main}:null,storageTrack:kind==='yard'?{x0:600,x1:740,y0:YARD.branch,y1:YARD.storage,end:900,wagons:[770,808,846]}:null,yardLoop:kind==='yard'?[{x0:270,x1:430,y0:YARD.main,y1:YARD.loop},{x0:690,x1:850,y0:YARD.loop,y1:YARD.main}]:null};
  }
  function tint(c,k){return c.map(function(x){return Math.min(1,x*k);});}
  function roomLight(p,seed){
    // Stable variation: rooms never flicker when a district is regenerated.
    var colors=['#ffd08a','#ffe2ad','#f4b76d','#fff0ce'];
    return W.emit(W.mix(colors[mod(seed,4)],p.glass,p.light),.95);
  }
  function lightPool(m,x,y,z,rx,ry,base,p,strength){
    if(p.light>=.65)return;
    var night=1-p.light/.65,ambient=tint(base,.42+.58*p.light);
    // Six cached rings soften the edge without blur or a full-screen effect.
    for(var ring=6;ring>=1;ring--){var f=ring/6,amount=strength*night*Math.pow(1-f*.94,1.5);
      m.disc(x,y,z+(6-ring)*.002,rx*f,ry*f,W.emit(W.mix(ambient,'#ffc779',amount)));
    }
  }
  function building(m,b,p){
    if(b.facing===-1){var local={};Object.keys(b).forEach(function(k){local[k]=b[k];});local.x=local.y=0;local.facing=1;local.reverseView=true;m.at(b.x+b.w,b.y+b.d,0,Math.PI,1,function(g){building(g,local,p);});return;}
    var colors=b.theme==='oldtown'?['#e3cfb1','#b97661','#cda77c','#d6bdab','#b69a83']:b.architecture==='warehouse'?['#bcbdb5','#9a7661','#93a09b','#a6adb0','#93a7aa']:['#d9c6a5','#c4856b','#b5c8bc','#c9c8b3','#9bb9bd'],wall=W.mix(tint(W.rgb(colors[b.tone]),.49),colors[b.tone],p.light),x=b.x,y=b.y,w=b.w,d=b.d,h=b.h,fy=b.reverseView?y-.15:y+d+.15,sx=b.reverseView?x-.15:x+w+.15;
    m.surface(x-3,y-3,w+6,d+7,-.05,p.pavement);m.box(x,y,0,w,d,h,wall);
    if(b.pitched){var roof=p.snow?p.roof:W.mix('#694d48','#a76f5d',p.light),ridge=h+12;
      m.poly([[x-1,y-1,h],[x+w+1,y-1,h],[x+w+1,y+d/2,ridge],[x-1,y+d/2,ridge]],tint(roof,1.08));m.poly([[x-1,y+d/2,ridge],[x+w+1,y+d/2,ridge],[x+w+1,y+d+1,h],[x-1,y+d+1,h]],roof);m.poly([[x+w,y,h],[x+w,y+d,h],[x+w,y+d/2,ridge]],wall);m.poly([[x,y,h],[x,y+d,h],[x,y+d/2,ridge]],wall);
    }else {m.box(x-1,y-1,h,w+2,d+2,2,p.roof);if(b.variant===1){m.box(x+7,y+6,h+2,w*.56,d*.48,5,p.wall);m.box(x+6,y+5,h+7,w*.56+2,d*.48+2,1,p.roof);}else{m.box(x+5,y+5,h+2,9,7,3,p.rail);if(!p.snow)for(var panel=0;panel<3;panel++)m.surface(x+19+panel*9,y+7,7,11,h+2.15,tint(p.glass,.55));}}
    if(b.pitched)m.box(x+w*.7,y+d*.45,h+4,4,5,12,p.wall);
    if(b.architecture==='warehouse'){
      // Loading doors face the local road; sawtooth rooflights make factory halls distinct.
      for(var door=8;door<w-22;door+=34){m.box(x+door,y+d+.15,1,24,.4,12,tint(p.roof,.8));for(var slat=3;slat<12;slat+=3)m.box(x+door,y+d+.6,slat,24,.2,.3,p.rail);m.box(x+door-1,y+d,13,26,3,.8,p.roof);}
      for(var tooth=8;tooth<w-24;tooth+=34){m.poly([[x+tooth,y+5,h+2],[x+tooth+25,y+5,h+7],[x+tooth+25,y+d-5,h+7],[x+tooth,y+d-5,h+2]],p.roof);m.box(x+tooth+25,y+5,h+2,.4,d-10,5,p.glass);}
      m.box(x+w-13,y+8,h+2,5,5,14,p.rail);
    }else if(b.architecture==='office'){
      for(var level=8;level<h-4;level+=12){m.box(x+3,fy,level,w-6,.25,7,level%24?roomLight(p,b.tone):p.glass);m.box(sx,y+3,level,.25,d-6,7,level%24?roomLight(p,b.tone+1):p.glass);}
      for(var a=8;a<w-5;a+=19)m.box(x+a,b.reverseView?y-.45:y+d+.5,6,1,.25,h-9,p.wall);
      m.box(x+w/2-5,y+d+.55,0,10,.3,9,p.glass);
    }else{
      for(var z=8;z<h-3;z+=13){for(var a=7;a<w-6;a+=14)m.poly([[x+a,fy,z],[x+a+5,fy,z],[x+a+5,fy,z+6],[x+a,fy,z+6]],mod(a+z+b.tone,5)?roomLight(p,a+z+b.tone):p.glass);
        for(var a=7;a<d-6;a+=15)m.poly([[sx,y+a,z],[sx,y+a+5,z],[sx,y+a+5,z+6],[sx,y+a,z+6]],mod(a+z+b.tone,5)?roomLight(p,a+z+b.tone):p.glass);}
      m.box(x+w/2-3,y+d+.2,0,6,.3,9,p.glass);
      if(b.variant===0){for(var shop=6;shop<w-12;shop+=18){m.box(x+shop,y+d+.22,1,13,.25,8,roomLight(p,shop+b.tone));lightPool(m,x+shop+6,y+d+2,-.025,8,1.8,p.pavement,p,.58);m.box(x+shop+6,y+d+.5,1,.45,.2,8,p.roof);m.box(x+shop-1,y+d,9.5,15,3.2,.7,shop%3?p.mark:W.mix('#754d43','#b96f55',p.light));}m.box(x+4,y+d+.3,11,w-8,.4,2.1,W.emit(W.mix('#e0a961',tint(wall,.65),p.light),.65));}
      if(b.variant===2&&h>40){for(var level=21;level<=34;level+=13){var bx=x+w*.32;m.box(bx,y+d,level,13,3.1,.7,p.pavement);m.beam([bx,y+d+3,level+3.8],[bx+13,y+d+3,level+3.8],.3,p.rail);[bx,bx+13].forEach(function(px){m.beam([px,y+d+3,level+.7],[px,y+d+3,level+3.8],.3,p.rail);m.beam([px,y+d,level+3.8],[px,y+d+3,level+3.8],.3,p.rail);});}}
      if(b.theme==='oldtown'){for(var z=17;z<h;z+=13)m.box(x-0.2,y+d+.35,z,w+.4,.3,.8,tint(wall,.7));m.box(x+3,y+d+.4,0,1.3,.3,h,p.wall);m.box(x+w-4,y+d+.4,0,1.3,.3,h,p.wall);}
    }

  }
  function tree(m,x,y,r,p,form,tone){
    var leaf=p.snow?p.tree:W.mix(p.tree,W.mix('#355b49',tone>.66?'#9cac70':'#639568',p.light),.38);
    m.poly([[x-.8,y,0],[x+.8,y,0],[x+.8,y,9],[x-.8,y,9]],p.trunk);m.poly([[x,y-.8,0],[x,y+.8,0],[x,y+.8,9],[x,y-.8,9]],tint(p.trunk,.8));
    if(form==='round'){for(var i=0;i<6;i++){var a=i*Math.PI/3,b=(i+1)*Math.PI/3,A=[x+Math.cos(a)*r,y+Math.sin(a)*r,10+r*.65],B=[x+Math.cos(b)*r,y+Math.sin(b)*r,10+r*.65],color=tint(leaf,.84+i*.025);m.poly([A,B,[x,y,10+r*1.6]],color);m.poly([B,A,[x,y,7]],tint(color,.85));}}
    else [[1,0],[0,1],[-1,0],[0,-1]].forEach(function(q,i,a){var b=a[(i+1)%4];m.poly([[x+q[0]*r,y+q[1]*r,7],[x+b[0]*r,y+b[1]*r,7],[x,y,7+r*1.8]],tint(leaf,.83+i*.06));});
  }
  function rail(m,y,x0,x1,p){
    m.surface(x0,y-8.5,x1-x0,17,.4,p.ballast);
    for(var x=x0;x<x1-1;x+=12)m.surface(x,y-6,Math.min(2,x1-x),12,.8,tint(p.wall,.67));
    [-3,3].forEach(function(d){m.box(x0,y+d-.3,1.2,x1-x0,.6,.7,p.rail);});
  }
  function curve(m,x0,x1,y0,y1,p){
    // Thin rail heads and flat sleepers need no hidden side faces. This keeps
    // four main tracks and their extra crossovers within the same mesh budget.
    var n=Math.ceil((x1-x0)/8),last=null;
    for(var i=0;i<=n;i++){var a=W.railPoint({x0:x0,x1:x1,y0:y0,y1:y1},i/n),nx=-Math.sin(a.heading),ny=Math.cos(a.heading);
      if(last){var b=last.q,mx=last.nx,my=last.ny;
        function strip(d,w,z,c){m.poly([[b.x+mx*(d-w),b.y+my*(d-w),z],[a.x+nx*(d-w),a.y+ny*(d-w),z],[a.x+nx*(d+w),a.y+ny*(d+w),z],[b.x+mx*(d+w),b.y+my*(d+w),z]],c);}
        strip(0,8.5,.45,p.ballast);strip(-3,.34,1.9,p.rail);strip(3,.34,1.9,p.rail);
      }
      m.at(a.x,a.y,0,a.heading,1,function(g){g.surface(-.9,-6,1.8,12,.8,tint(p.wall,.67));});last={q:a,nx:nx,ny:ny};
    }
  }
  function crossover(m,q,p,wire){
    curve(m,q.x0,q.x1,q.y0,q.y1,p);
    // Both ends connect to an existing line. The selected main route stays straight.
    [0,1].forEach(function(end){var x=end?q.x1:q.x0,y=end?q.y1:q.y0,dir=end?-1:1,side=q.y1>q.y0?1:-1;
      m.beam([x+dir*3,y+side*2.9,1.98],[x+dir*24,y+side*1.7,1.98],.16,p.rail);
      m.beam([x+dir*35,y-side*2,1.94],[x+dir*51,y-side*2,1.94],.2,p.rail);
      m.box(x+dir*8,y-side*10,.5,4,2,1,p.rail);
    });
    if(wire){var last=W.railPoint(q,0);for(var n=1;n<=12;n++){var next=W.railPoint(q,n/12);m.beam([last.x,last.y,24.5],[next.x,next.y,24.5],.15,p.rail);last=next;}}
  }
  function station(m,p,id){
    var variant=mod(Math.floor(id/6),3);
    var blue=W.mix('#143448','#27536b',p.light),brick=W.mix('#725248','#b77960',p.light);
    [{y:-101,d:14},{y:-66,d:16}].forEach(function(q,k){m.box(205,q.y,0,535,q.d,3.4,p.pavement);m.surface(206,q.y+1,533,.8,3.45,p.mark);m.surface(206,q.y+q.d-2,533,.8,3.45,p.mark);
      [260,520].forEach(function(x){[x+10,x+110].forEach(function(u){m.box(u,q.y+q.d/2,3.4,1,1,15,p.rail);});m.box(x,q.y+1,18.4,125,q.d-2,1.1,p.roof);m.surface(x+12,q.y+2,100,.9,18.35,p.lamp);lightPool(m,x+62,q.y+q.d/2,3.43,58,(q.d-3)/2,p.pavement,p,.48);});
      [222,470,610].forEach(function(x){m.box(x,q.y+q.d/2,3.4,1,1,9,p.rail);m.box(x-10,q.y+q.d/2-.4,11.5,23,1.2,4.2,blue);W.assets.signText(m,k?'RE':'ICE',x-8,q.y+q.d/2+.85,15,.35,p.mark);});
      [282,542].forEach(function(x){bench(m,x,q.y+q.d/2-1,3.4,p);});
      for(var n=0;n<12;n++){var px=231+n*42;if(px>=645||[270,370,530,630].some(function(post){return Math.abs(px-post)<7;}))continue;W.assets.person(m,px,q.y+q.d/2+2,3.4,mod(n+id,5),0,p,p.wet);}
    });
    if(variant===0){
    m.surface(260,-48,360,67,.4,p.pavement);m.box(330,-43,0,240,40,25,brick);m.box(328,-45,25,244,44,2,p.roof);
    m.box(401,-45,0,24,44,47,brick);m.box(400,-46,47,26,46,2,p.roof);W.assets.clockFace(m,413,-.6,37,p);
    for(var x=340;x<565;x+=25){if(x>395&&x<425)continue;m.box(x,-2.8,4,13,.4,14,p.interior);}
    m.box(438,-2.5,18.2,100,.7,5.6,blue);W.assets.signText(m,'RHEIN HBF',442,-1.7,22.9,.55,p.mark);
    [348,464,538].forEach(function(x){m.box(x,-25,27,17,10,3,p.glass);m.box(x-1,-26,30,19,12,1,p.roof);});
    m.box(430,-3,15.2,110,13,1.1,p.roof);[434,534].forEach(function(x){m.box(x,8,0,1.2,1.2,15.2,p.rail);});
    }else{
      // Same reserved footprint and platform access, distinct station architecture.
      m.surface(260,-48,360,67,.4,p.pavement);
      var modern=variant===1,bx=modern?345:380,bw=modern?220:150,bh=modern?18:22;
      m.box(bx,-40,0,bw,36,bh,modern?p.glass:brick);
      m.box(bx-3,-43,bh,bw+6,42,2,p.roof);
      for(var wx=bx+8;wx<bx+bw-10;wx+=24)m.box(wx,-3.8,3,12,.5,12,p.interior);
      m.box(bx+12,-3,15,85,1,5,blue);
      W.assets.signText(m,modern?'RHEIN WEST':'RHEIN OST',bx+15,-1.8,19,.45,p.mark);
      if(modern){for(var sx=bx;sx<=bx+bw;sx+=22)m.box(sx,-4,0,1.3,1.3,bh,p.rail);}
      else{m.box(bx+50,-39,24,16,12,5,brick);}
    }
    [300,600,675].forEach(function(x){streetLamp(m,x,14,p);lightPool(m,x,10,.425,17,7,p.pavement,p,.4);});
    // Supported footbridge, above both pantographs and contact wires. Stairs
    // occupy reserved platform space, beyond the canopies and waiting passengers.
    m.surface(620,-48,120,80,.4,p.pavement);m.box(710,-101,31,10,109,2,p.roof);
    [-94,-58,4].forEach(function(y){var base=y<0?3.4:.4;m.box(714,y-1,base,1.3,1.3,31-base,p.rail);
      for(var n=0;n<20;n++){var top=base+(31-base)*(n+1)/20;m.box(650+n*3,y-3,base,3,6,top-base,p.pavement);}
      [-3.5,3.5].forEach(function(side){m.beam([650,y+side,base+4],[710,y+side,35],.45,p.rail);});
    });
    [710,720].forEach(function(x){m.beam([x,-101,36],[x,8,36],.45,p.rail);for(var y=-101;y<=8;y+=18)m.beam([x,y,33],[x,y,36],.4,p.rail);});

  }
  function yard(m,p,q){
    m.surface(35,-376,895,84,.2,p.pavement);
    m.surface(q.yard.x,q.yard.y,q.yard.w,q.yard.d,.25,W.mix(p.ground,p.ballast,.55));
    rail(m,YARD.main,90,900,p);curve(m,400,560,YARD.main,YARD.branch,p);rail(m,YARD.branch,560,900,p);curve(m,q.yardLead.x0,q.yardLead.x1,q.yardLead.y0,q.yardLead.y1,p);
    q.yardLoop.forEach(function(c){crossover(m,c,p,false);});rail(m,YARD.loop,430,690,p);
    curve(m,600,740,YARD.branch,YARD.storage,p);rail(m,YARD.storage,740,900,p);W.assets.bufferStop(m,900,YARD.storage,p);W.assets.pointsDrive(m,612,YARD.branch,p,false);
    [770,808,846].forEach(function(x,i){m.at(x,YARD.storage,2.1,0,1,function(g){W.assets.freightWagon(g,0,i+1,p);});});
    W.assets.bufferStop(m,90,YARD.main,p);W.assets.bufferStop(m,900,YARD.main,p);W.assets.bufferStop(m,900,YARD.branch,p);
    m.box(625,-345,0,185,43,23,W.mix('#676c68','#b4b6a2',p.light));m.box(623,-347,23,189,47,2,p.roof);
    for(var x=640;x<800;x+=28)m.box(x,-301.8,1,18,.3,17,p.glass);
    // Gantry legs stand outside the active and storage track clearance envelopes.
    [260,520].forEach(function(x){[-367,-300].forEach(function(y){m.box(x-2,y-2,0,4,4,38,p.rail);m.box(x-4,y-4,0,8,8,1,p.pavement);});m.box(x-2,-369,38,4,73,3,W.mix('#805e3b','#d0a256',p.light));m.box(x-3,-339,35,6,9,3,p.rail);m.beam([x,-335,35],[x,-335,26],.35,p.rail);});
    m.box(75,-352,0,44,33,23,p.wall);m.box(73,-354,23,48,37,2,p.roof);m.box(80,-318.8,13,33,.3,7,p.glass);
    for(var n=0;n<4;n++){var c=W.mix(['#684c45','#345c64'][n%2],['#bc7859','#7dadae'][n%2],p.light);m.box(180+n*83,-343,.5,66,22,17,c);}
  }
  function airport(m,p,a){
    m.surface(a.x,a.y,a.w,a.d,.2,p.pavement);
    m.surface(42,-666,876,43,.5,p.road);m.surface(40,-581,875,18,.5,p.road);
    m.surface(55,-666,18,103,.55,p.road);m.surface(890,-666,18,103,.55,p.road);
    for(var x=50;x<920;x+=38){m.surface(x,-645,20,1,.6,p.mark);m.box(x,-619,.6,1.5,1.5,.9,p.lamp);}
    for(var x=90;x<860;x+=8)if(x<140||x>810)m.surface(x,-660,2,31,.6,p.mark);
    m.box(190,-477,0,560,51,24,p.wall);m.box(188,-479,24,564,55,2,p.roof);
    for(var x=199;x<740;x+=20)m.box(x,-425.8,3,12,.3,17,p.glass);
    [300,560,720].forEach(function(x){W.assets.aircraft(m,x,-524,0,0,.7,p,true);});
    m.box(100,-459,0,24,28,47,p.wall);m.box(94,-465,47,36,40,12,p.glass);m.box(93,-466,59,38,42,2,p.roof);
    // Low perimeter fence makes the separation from public roads legible.
    [[a.x,a.y,a.x+a.w,a.y],[a.x,a.y,a.x,a.y+a.d],[a.x+a.w,a.y,a.x+a.w,a.y+a.d],[a.x,a.y+a.d,431,a.y+a.d],[469,a.y+a.d,a.x+a.w,a.y+a.d]].forEach(function(e){
      var len=Math.hypot(e[2]-e[0],e[3]-e[1]),count=Math.ceil(len/48);
      m.beam([e[0],e[1],3.5],[e[2],e[3],3.5],.3,p.rail);
      for(var i=0;i<=count;i++)m.box(e[0]+(e[2]-e[0])*i/count-.25,e[1]+(e[3]-e[1])*i/count-.25,.2,.5,.5,4,p.rail);
    });
  }
  function bench(m,x,y,z,p){m.box(x,y,z+1.5,11,2.7,.8,p.trunk);m.box(x,y+2.2,z+2.3,11,.5,2.6,p.trunk);[x+1,x+9].forEach(function(a){m.box(a,y,z,1,2.7,1.5,p.rail);});}
  function details(m,q,p){
    q.access.forEach(function(a){m.surface(a.x,a.y-.1,a.w,a.d+.2,.43,a.w>12?W.mix(p.road,p.pavement,.42):p.pavement);});
    q.hedges.forEach(function(h){m.box(h.x,h.y,.1,h.w,h.d,3,p.tree);});
    q.shrubs.forEach(function(t){for(var i=0;i<6;i++){var a=i*Math.PI/3,b=(i+1)*Math.PI/3;m.poly([[t.x+Math.cos(a)*t.r,t.y+Math.sin(a)*t.r,.2],[t.x+Math.cos(b)*t.r,t.y+Math.sin(b)*t.r,.2],[t.x,t.y,4]],tint(p.tree,.83+t.tone*.14));}});
    q.parks.forEach(function(a){if(a.formal){m.surface(a.x,a.y+a.d/2-4,a.w,8,.12,p.pavement);m.surface(a.x+a.w/2-4,a.y,8,a.d,.12,p.pavement);[a.x+42,a.x+a.w-55].forEach(function(x){bench(m,x,a.y+a.d/2+9,.2,p);});}
      else if(a.style==='garden'||a.style==='grove')bench(m,a.x+9,a.y+a.d-8,.1,p);
      if(a.style==='field'){var soil=W.mix('#4a5140',a.tone<.5?'#b4a66f':'#9dab77',p.light);m.surface(a.x,a.y,a.w,a.d,0,p.snow?p.grass:soil);for(var furrow=a.y+5;furrow<a.y+a.d;furrow+=9)m.surface(a.x+2,furrow,a.w-4,2,.08,p.snow?p.grass:tint(soil,.8));}
      else if(a.style==='orchard'){m.surface(a.x+a.w/2-2,a.y,4,a.d,.1,p.pavement);}
      else if(a.style==='yard'){m.surface(a.x,a.y,a.w,a.d,0,p.pavement);for(var stack=0;stack<3;stack++)m.box(a.x+8+stack*20,a.y+10,0,14,12,4,p.trunk);}
      else if(a.style==='garden'){for(var bed=0;bed<3;bed++){m.box(a.x+8,a.y+10+bed*13,.1,Math.min(a.w-30,44),8,.7,p.trunk);m.surface(a.x+9,a.y+11+bed*13,Math.min(a.w-32,42),6,.9,p.snow?p.grass:W.mix('#506443',['#ccaa77','#8da77b','#bb8976'][bed],p.light));}}
    });
    q.details.forEach(function(a){
      if(a.kind==='market'){
        m.surface(a.x,a.y,a.w,a.d,.3,p.pavement);
        for(var i=0;i<3;i++){var x=a.x+10+i*41,y=a.y+10;m.box(x,y,0,25,11,4.2,p.trunk);[x,x+24].forEach(function(xx){[y,y+10].forEach(function(yy){m.box(xx,yy,4.2,.6,.6,8,p.rail);});});for(var stripe=0;stripe<5;stripe++)m.box(x-1+stripe*5.4,y-1,12.2,5.4,13,.6,stripe%2?p.mark:W.mix('#80534a','#be7a62',p.light));W.assets.person(m,x+9,y+17,.3,i,0,p,p.wet);}
        [a.x+12,a.x+83].forEach(function(x){bench(m,x,a.y+44,.3,p);});
      }else if(a.kind==='tower'){
        var x=a.x+a.w/2,y=a.y+a.d/2;m.cylinder(x,y,0,15,2,p.pavement,10);m.cylinder(x,y,2,4.5,112,p.wall,10);m.cylinder(x,y,107,14,7,p.roof,12);m.cylinder(x,y,114,11.5,9,p.glass,12);m.cylinder(x,y,123,12,2,p.roof,12);m.cylinder(x,y,125,1.2,24,p.rail,6);m.cylinder(x,y,110,14.2,1.1,p.lamp,12);
      }else if(a.kind==='fountain'){
        var x=a.x+a.w/2,y=a.y+a.d/2;m.cylinder(x,y,.2,16,2,p.wall,12);m.disc(x,y,2.3,13,13,p.water);m.cylinder(x,y,2.3,2,6,p.wall,8);m.disc(x,y,8.4,5,5,p.wave);
      }
    });
    for(var x=84;x<LENGTH;x+=240){bench(m,x,212,.2,p);m.box(x+19,212,.2,2.5,2.5,4,p.rail);bench(m,x+73,369,.2,p);}
  }
  function streetLamp(m,x,y,p){
    m.box(x-.5,y-.5,.2,1,1,17,p.rail);m.box(x-1.6,y-1,17.2,3.2,2,1.1,p.lamp);
    lightPool(m,x,y,.24,10,2.4,p.pavement,p,.55);
  }
  function streets(m,q,p){
    q.roads.forEach(function(r){m.surface(r.x-4,r.y-4,r.w+8,r.d+8,.1,p.pavement);});
    q.roads.forEach(function(r){m.surface(r.x,r.y,r.w,r.d,.4,p.road);});
    q.roads.forEach(function(r){var horizontal=r.axis==='x',length=horizontal?r.w:r.d;for(var n=12;n<length-14;n+=32){var mark={x:horizontal?r.x+n:r.x+r.w/2-.4,y:horizontal?r.y+r.d/2-.4:r.y+n,w:horizontal?13:.8,d:horizontal?.8:13};if(!q.roads.some(function(other){return other.axis!==r.axis&&W.overlap(mark,other,7);}))m.surface(mark.x,mark.y,mark.w,mark.d,.46,p.mark);}});
    q.roads.forEach(function(r){var horizontal=r.axis==='x',length=horizontal?r.w:r.d;for(var n=30;n<length-24;n+=110){var x=horizontal?r.x+n:r.x-2,y=horizontal?r.y-2:r.y+n;if(!q.roads.some(function(other){return other!==r&&W.overlap({x:x-6,y:y-3,w:12,d:6},other,3);}))m.at(x,y,0,horizontal?0:Math.PI/2,1,function(g){streetLamp(g,0,0,p);});}});
  }
  // Low-poly cast shadows are baked once into each district. Intersect them
  // with the actual ground faces, so paths, lane markings and platform tops
  // keep their own colour/height. Shared depth testing hides them under objects.
  function shadowStyle(p){var sun=p.kind==='clear'?1:p.kind==='partly'?.72:.3;return {length:.14+.86*p.light*sun,strength:.10+.20*p.light*sun};}
  function hull(points){
    var a=points.slice().sort(function(p,q){return p[0]-q[0]||p[1]-q[1];}),lo=[],hi=[];
    function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
    a.forEach(function(q){while(lo.length>1&&cross(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);});
    for(var i=a.length-1;i>=0;i--){var q=a[i];while(hi.length>1&&cross(hi[hi.length-2],hi[hi.length-1],q)<=0)hi.pop();hi.push(q);}lo.pop();hi.pop();return lo.concat(hi);
  }
  function shadowCasters(q,p){
    var a=[],style=shadowStyle(p);
    function cast(points,h,base){var dx=h*.65*style.length,dy=h*.28*style.length;a.push(hull((base||points).concat(points.map(function(v){return [v[0]+dx,v[1]+dy];}))));}
    function box(x,y,w,d,h,elevated){
      if(elevated){cast([[x,y],[x+w,y],[x+w,y+d],[x,y+d]],h);return;}
      var X=x+w,Y=y+d,dx=h*.65*style.length,dy=h*.28*style.length;
      // Do not generate invisible shadow triangles underneath solid buildings.
      a.push([[X,y],[X+dx,y+dy],[X+dx,Y+dy],[X,Y]]);
      a.push([[x,Y],[X,Y],[X+dx,Y+dy],[x+dx,Y+dy]]);
    }
    q.buildings.forEach(function(b){box(b.x-1,b.y-1,b.w+2,b.d+2,b.h+(b.pitched?8:2));});
    q.trees.forEach(function(t){var crown=[],base=[];for(var i=0;i<6;i++){var r=i*Math.PI/3;crown.push([t.x+Math.cos(r)*t.r,t.y+Math.sin(r)*t.r]);base.push([t.x+Math.cos(r)*t.r*.55,t.y+Math.sin(r)*t.r*.55]);}cast(crown,10+t.r,base);});
    if(q.kind==='station'){
      box(328,-45,244,44,27);box(400,-46,26,46,49);box(430,-3,110,13,16.3,true);box(710,-101,10,109,33,true);
      [-100,-65].forEach(function(y){[260,520].forEach(function(x){box(x,y,125,12,19.5,true);});});
      for(var i=0;i<3;i++)box(73+i*41,-29,27,13,12.8,true);
    }
    if(q.kind==='yard'){box(623,-347,189,47,25);box(73,-354,48,37,25);for(var i=0;i<4;i++)box(180+i*83,-343,66,22,17);}
    if(q.airport){box(188,-479,564,55,26);box(93,-466,38,42,61);[300,560,720].forEach(function(x){cast([[x-22,-527],[x-8,-542],[x+5,-527],[x+22,-524],[x+5,-521],[x-8,-506],[x-22,-521]],6);});}
    q.details.forEach(function(d){if(d.kind==='tower'){var points=[],base=[];for(var n=0;n<8;n++){var v=n*Math.PI/4;points.push([d.x+18+Math.cos(v)*14,d.y+18+Math.sin(v)*14]);base.push([d.x+18+Math.cos(v)*5,d.y+18+Math.sin(v)*5]);}cast(points,123,base);}});
    return a;
  }
  function clipShadow(poly,tri){
    var sign=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);sign=sign<0?-1:1;
    for(var edge=0;edge<3&&poly.length;edge++){
      var a=tri[edge],b=tri[(edge+1)%3],out=[],last=poly[poly.length-1],ld=sign*((b[0]-a[0])*(last[1]-a[1])-(b[1]-a[1])*(last[0]-a[0]));
      for(var i=0;i<poly.length;i++){var point=poly[i],d=sign*((b[0]-a[0])*(point[1]-a[1])-(b[1]-a[1])*(point[0]-a[0]));
        if((d>=0)!==(ld>=0)){var f=ld/(ld-d);out.push([last[0]+(point[0]-last[0])*f,last[1]+(point[1]-last[1])*f]);}if(d>=0)out.push(point);last=point;ld=d;
      }poly=out;
    }
    // Clipping at shared corners can produce repeated/collinear vertices.
    // Remove those before triangulation rather than spending raster work on them.
    var clean=poly.filter(function(v,i){var prev=poly[(i+poly.length-1)%poly.length];return Math.abs(v[0]-prev[0])+Math.abs(v[1]-prev[1])>.00001;});
    return clean.filter(function(v,i){var a=clean[(i+clean.length-1)%clean.length],b=clean[(i+1)%clean.length];return Math.abs((v[0]-a[0])*(b[1]-a[1])-(v[1]-a[1])*(b[0]-a[0]))>.00001;});
  }
  function bakeShadows(m,q,p){
    var receivers=[],grid={},v=m.v,style=shadowStyle(p),start=v.length;
    for(var i=0;i<start;i+=18){var z=v[i+2];if(m.emissions[i/6]||z>3.6||v[i+8]!==z||v[i+14]!==z)continue;
      var tri=[[v[i],v[i+1]],[v[i+6],v[i+7]],[v[i+12],v[i+13]]],area=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);if(Math.abs(area)<.001)continue;
      var r={tri:tri,z:z+.015,color:[v[i+3]*(1-style.strength),v[i+4]*(1-style.strength),v[i+5]*(1-style.strength)],seen:-1},id=receivers.length;receivers.push(r);
      for(var x=Math.floor(Math.min(v[i],v[i+6],v[i+12])/96);x<=Math.floor(Math.max(v[i],v[i+6],v[i+12])/96);x++)for(var y=Math.floor(Math.min(v[i+1],v[i+7],v[i+13])/96);y<=Math.floor(Math.max(v[i+1],v[i+7],v[i+13])/96);y++){var key=x+','+y;(grid[key]||(grid[key]=[])).push(id);}
    }
    // Include incoming shadows from the previous district, so a tall building
    // never loses its shadow at the shared boundary. Sun direction has +x only.
    var casters=shadowCasters(q,p);shadowCasters(plan(q.id-1),p).forEach(function(poly){var shifted=poly.map(function(v){return [v[0]-LENGTH,v[1]];});if(shifted.some(function(v){return v[0]>=0;}))casters.push(shifted);});
    casters.forEach(function(poly,index){var minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,candidates=[];poly.forEach(function(v){minX=Math.min(minX,v[0]);maxX=Math.max(maxX,v[0]);minY=Math.min(minY,v[1]);maxY=Math.max(maxY,v[1]);});
      for(var x=Math.floor(minX/96);x<=Math.floor(maxX/96);x++)for(var y=Math.floor(minY/96);y<=Math.floor(maxY/96);y++)(grid[x+','+y]||[]).forEach(function(id){if(receivers[id].seen!==index){receivers[id].seen=index;candidates.push(id);}});
      candidates.sort(function(a,b){return a-b;});candidates.forEach(function(id){var r=receivers[id],clipped=clipShadow(poly,r.tri);if(clipped.length<3)return;m.poly(clipped.map(function(v){return [v[0],v[1],r.z];}),r.color);});
    });
    return {start:start,triangles:(m.v.length-start)/18};
  }
  function chunk(id,p){
    var q=plan(id),m=new W.Mesh();m.fixedView=true;
    // Complete ground under each footprint; only water lies below river traffic.
    m.surface(0,-1800,LENGTH,2020,-.8,W.mix(p.ground,p.grass,.55));m.surface(0,350,LENGTH,1850,-.8,W.mix(p.ground,p.grass,.55));m.surface(0,220,LENGTH,130,-5,p.water);
    m.surface(0,198,LENGTH,22,.2,p.pavement);m.surface(0,350,LENGTH,24,.2,p.pavement);
    m.box(0,218,-5,LENGTH,2,5.2,tint(p.pavement,.76));m.box(0,350,-5,LENGTH,2,5.2,tint(p.pavement,.76));
    for(var x=14;x<LENGTH;x+=37)m.surface(x,234+mod(x*7,98),13,.6,-4.8,p.wave);
    q.lots.forEach(function(a){var c=p.snow?p.grass:W.mix(p.grass,p.ground,.12+a.tone*.25);m.surface(a.x,a.y,a.w,a.d,-.2,c);});
    streets(m,q,p);
    TRACKS.forEach(function(y){rail(m,y,0,LENGTH,p);m.beam([0,y,24.5],[LENGTH,y,24.5],.15,tint(p.rail,.7));});
    for(var x=24;x<LENGTH;x+=120){MASTS.forEach(function(y){m.box(x,y,0,1.3,1.3,30,p.rail);});m.beam([x,MASTS[0],29],[x,MASTS[1],29],.65,p.rail);TRACKS.forEach(function(y){m.beam([x,y,29],[x,y,24.5],.2,p.rail);});}
    // Station furniture is below contact wire height and clear of all tracks.
    q.crossovers.forEach(function(c){crossover(m,c,p,true);});
    if(q.kind==='station')station(m,p,id);
    if(q.kind==='yard')yard(m,p,q);
    if(q.airport)airport(m,p,q.airport);
    q.parks.forEach(function(a){m.surface(a.x,a.y,a.w,a.d,0,p.grass);});
    details(m,q,p);q.buildings.forEach(function(b){building(m,b,p);});q.trees.forEach(function(t){tree(m,t.x,t.y,t.r,p,t.form,t.tone);});
    for(var x=42;x<LENGTH;x+=120){[209,365].forEach(function(y){streetLamp(m,x,y,p);});}
    var shadows=bakeShadows(m,q,p);return {id:id,x:q.x,plan:q,mesh:m.toArray(p.light),shadows:shadows};
  }
  // Repeated services have global trajectories. Loading/unloading a chunk never
  // resets a train or teleports a vehicle still inside the visible world.
  // Distinct cruising speeds, independent of the scrolling camera. Each
  // passenger service needs its own journey time to keep every station stop.
  var TRAIN_SPEEDS=[56,29,22,20],ACCEL=12,DWELL=15,CYCLE=DWELL+ACCEL+PERIOD/TRAIN_SPEEDS[1];
  function service(t,index){
    var v=TRAIN_SPEEDS[index];
    if(index>=2)return {distance:t*v+(index===2?1100:250),doors:false,phase:'passing',direction:index===2?1:-1};
    var cruise=(PERIOD-v*ACCEL)/v,cycle=DWELL+2*ACCEL+cruise,u=mod(t+(index?51:8),cycle),d=0,phase='stopped';
    if(u>=DWELL&&u<DWELL+ACCEL){var a=u-DWELL;d=v*a*a/(2*ACCEL);phase='departing';}
    else if(u>=DWELL+ACCEL&&u<DWELL+ACCEL+cruise){d=v*ACCEL/2+v*(u-DWELL-ACCEL);phase='passing';}
    else if(u>=DWELL+ACCEL+cruise){var a=u-DWELL-ACCEL-cruise;d=PERIOD-v*ACCEL/2+v*a-v*a*a/(2*ACCEL);phase='arriving';}
    return {distance:d,doors:u>2&&u<DWELL-2,phase:phase,direction:index?-1:1};
  }
  function shuntPath(route){var a=[{x:90,y:YARD.main,heading:0,d:0}],d=0;for(var x=94;x<=900;x+=4){var last=a[a.length-1],q=route&&x>400&&x<560?W.railPoint({x0:400,x1:560,y0:YARD.main,y1:YARD.branch},(x-400)/160):{x:x,y:route&&x>=560?YARD.branch:YARD.main,heading:0};d+=Math.hypot(q.x-last.x,q.y-last.y);q.d=d;a.push(q);}return a;}
  var SHUNT_PATHS=[shuntPath(0),shuntPath(1)];
  function shunt(t,index){
    var u=mod(t,224),route=u>=56&&u<168?1:0,s=650;
    function ease(v){return v*v*(3-2*v);}
    if(u>=8&&u<52)s=650-590*ease((u-8)/44);else if(u>=52&&u<60)s=60;else if(u>=60&&u<104)s=60+590*ease((u-60)/44);else if(u>=120&&u<164)s=650-590*ease((u-120)/44);else if(u>=164&&u<172)s=60;else if(u>=172&&u<216)s=60+590*ease((u-172)/44);
    s+=[0,34,72][index];var a=SHUNT_PATHS[route],lo=0,hi=a.length-1;while(lo+1<hi){var mid=(lo+hi)>>1;if(a[mid].d<s)lo=mid;else hi=mid;}var A=a[lo],B=a[hi],f=(s-A.d)/(B.d-A.d);
    return {x:A.x+(B.x-A.x)*f,y:A.y+(B.y-A.y)*f,heading:A.heading+(B.heading-A.heading)*f,route:route};
  }
  function rounded(points){
    var result=[points[0]];for(var i=1;i<points.length-1;i++){var a=points[i-1],b=points[i],c=points[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(9,l1/3,l2/3),A=[b[0]-(b[0]-a[0])*r/l1,b[1]-(b[1]-a[1])*r/l1],B=[b[0]+(c[0]-b[0])*r/l2,b[1]+(c[1]-b[1])*r/l2];result.push(A);for(var n=1;n<=12;n++){var t=n/12;result.push([(1-t)*(1-t)*A[0]+2*t*(1-t)*b[0]+t*t*B[0],(1-t)*(1-t)*A[1]+2*t*(1-t)*b[1]+t*t*B[1]]);}}result.push(points[points.length-1]);return result;
  }
  var TAXI=rounded([[180,-524],[180,-574],[64,-574],[64,-644],[80,-644]]),TAXI_LENGTH=W.pathAt(TAXI,0).length;
  function flight(t){var u=mod(t,168),f={x:180,y:-524,z:0,heading:Math.PI/2,visible:true},v;
    if(u<8)return f;
    if(u<36){v=(u-8)/28;f=W.pathAt(TAXI,TAXI_LENGTH*v*v*(3-2*v));if(f.x>171&&f.y>-574)f.heading=-f.heading;}
    else if(u<51){v=(u-36)/15;f.x=80+520*v*v;f.y=-644;f.heading=0;}
    else if(u<85){v=u-51;f.x=600+520*2/15*v+.4*v*v;f.y=-644;f.z=.45*v*v;f.heading=0;}
    else if(u<100){f.x=6000;f.y=-644;f.z=700;f.visible=false;}
    else if(u<126){v=(u-100)/26;f.x=3420-2640*v;f.y=-644;f.z=520*(1-v)*(1-v);f.heading=Math.PI;}
    else if(u<140){v=(u-126)/14;f.x=780-700*(2*v-v*v);f.y=-644;f.heading=Math.PI;}
    else {v=(u-140)/28;f=W.pathAt(TAXI,TAXI_LENGTH*(1-v*v*(3-2*v)));f.heading+=Math.PI;}
    if(f.z===undefined)f.z=0;if(f.visible===undefined)f.visible=true;return f;
  }
  function assets(p){var models={};function model(id,draw){var m=new W.Mesh();draw(m);
      // Small land-vehicle contact shadows are cached with the model, not a
      // second render pass. Boats keep their shaded hull and wake: an opaque
      // ground-shadow polygon on water looks like a plate beneath the boat.
      var x0=Infinity,x1=-Infinity,z=.49,color=null,width=0;
      if(id.indexOf('car')===0||id==='bus'){color=p.road;width=id==='bus'?4.1:3.7;}
      else if(id.indexOf('train')===0||id.indexOf('freight')===0){color=p.ballast;width=7.1;}
      else if(id==='shunter'||id.indexOf('wagon')===0){color=p.ballast;width=6.7;z=-1.60;}
      if(color){for(var n=0;n<m.v.length;n+=6){x0=Math.min(x0,m.v[n]);x1=Math.max(x1,m.v[n]);}
        var c=tint(color,.73);m.poly([[x0,-width*.65,z],[x0+2,-width,z],[x1-2,-width,z],[x1,width*.15,z],[x1-2,width,z],[x0+2,width,z],[x0,width*.65,z]],c);
      }models[id]=m.toArray(p.light);
    }
    for(var i=0;i<4;i++)model('car'+i,function(m){W.assets.vehicle(m,0,0,0,0,'car',i,p);});
    model('bus',function(m){W.assets.vehicle(m,0,0,0,0,'bus',0,p);});
    for(var i=0;i<2;i++)for(var door=0;door<2;door++)model('train'+i+'-'+door,function(m){W.assets.train(m,{x:0,y:0,heading:i===1?Math.PI:0,doors:!!door},p,i);});
    for(var load=0;load<3;load++)model('freight'+load,function(m){W.assets.train(m,{x:0,y:0,heading:0,doors:false,freightKind:load},p,2);});
    model('boat',function(m){W.assets.boat(m,0,0,0,p);});model('plane',function(m){W.assets.aircraft(m,0,0,0,0,.8,p,true);});
    model('shunter',function(m){W.shunter(m,p);});for(var i=1;i<3;i++)model('wagon'+i,function(m){W.assets.freightWagon(m,0,i,p);});
    for(var r=0;r<2;r++)model('points'+r,function(m){W.assets.pointsDrive(m,0,0,p,!!r);[-1,1].forEach(function(s){m.beam([-8,s*2.9,1.97],[15,s*2.6-(r?1.9:0),1.97],.2,p.rail);});});
    for(var state=0;state<2;state++)model('signal'+state,function(m){m.box(-.5,-.5,0,1,1,13,p.rail);m.box(-1.7,-.7,13,3.4,1.4,6,tint(p.rail,.35));m.box(-.7,.75,state?14:17,1.4,.15,1.2,W.rgb(state?'#8fce97':'#f27867'));});
    for(var i=0;i<5;i++)model('walker'+i,function(m){W.assets.person(m,0,0,0,i,0,p,p.wet);});return models;
  }
  function create(p){
    var cache={},chunks=[],actors=[],models=assets(p),camera=0,pool=[],result={chunks:chunks,actors:actors,camera:0};
    function actor(model,x,y,z,angle,group){var n=actors.length,a=pool[n]||(pool[n]={grade:0,visible:true});a.model=model;a.x=x;a.y=y;a.z=z||0;a.angle=angle||0;a.group=group;a.lane=-1;a.service=0;actors.push(a);return a;}
    function repeats(base,spacing,min,max,visit){for(var k=Math.ceil((min-base)/spacing);k*spacing+base<=max;k++)visit(base+k*spacing,k);}
    function update(t){
      camera=t*SPEED;result.camera=camera;var center=Math.floor(camera/LENGTH),first=center-2,last=center+2;chunks.length=0;actors.length=0;
      for(var id=first;id<=last;id++){if(!cache[id])cache[id]=chunk(id,p);chunks.push(cache[id]);}
      Object.keys(cache).forEach(function(id){if(+id<first||+id>last)delete cache[id];});
      var min=camera-1350,max=camera+2050;
      for(var tr=0;tr<TRACKS.length;tr++){var f=service(t,tr);repeats(480+f.direction*f.distance,PERIOD,min-220,max+220,function(x,k){var a=actor(tr>=2?'freight'+mod(k+tr-2,3):'train'+tr+'-'+(f.doors?1:0),x,TRACKS[tr],0,tr===3?Math.PI:0,'train');a.lane=tr;a.service=k;});}
      // Keep the unwrapped global index: wrapping the phase changed every car's model.
      [42,53,398,409,638,649].forEach(function(y,lane){var dir=lane%2?1:-1;repeats(t*dir*18+lane*71,310,min-20,max+20,function(x,k){var a=actor(mod(k+lane,9)===0?'bus':'car'+mod(k+lane,4),x,y,0,dir<0?Math.PI:0,'road');a.lane=lane;a.service=k;});});
      [258,315].forEach(function(y,lane){var dir=lane?-1:1;repeats(mod(t*dir*8+lane*330,900),900,min-50,max+50,function(x){actor('boat',x,y,0,dir<0?Math.PI:0,'ship');});});
      [204,359].forEach(function(y,lane){repeats(t*(lane?1.5:-1.5),100,min,max,function(x,k){actor('walker'+mod(k,5),x,y,.4,lane?0:Math.PI,'person');});});
      chunks.forEach(function(c){if(c.plan.kind==='station'){for(var line=0;line<TRACKS.length;line++){var f=service(t,line),green=f.phase==='departing'||f.phase==='passing';actor('signal'+(green?1:0),c.x+(f.direction<0?180:760),TRACKS[line]+f.direction*10,0,f.direction<0?Math.PI:0,'signal');}}if(c.plan.kind==='yard'){for(var i=0;i<3;i++){var f=shunt(t+c.id*13,i);actor(i?'wagon'+i:'shunter',c.x+f.x,f.y,2.1,f.heading,'shunt');}actor('points'+shunt(t+c.id*13,0).route,c.x+410,YARD.main,0,0,'points');}
      });
      // Flights, like trains and boats, outlive the district that spawned them.
      for(var id=Math.floor((min-3500)/LENGTH);id<=Math.floor(max/LENGTH);id++)if(type(id)==='airport'){var f=flight(t+id*9),x=id*LENGTH+f.x;if(f.visible&&x>min-50&&x<max+50)actor('plane',x,f.y,f.z,f.heading,'plane');}
      return result;
    }
    return {models:models,update:update,get cacheSize(){return Object.keys(cache).length;},get actorPoolSize(){return pool.length;}};
  }
  return {create:create,plan:plan,chunk:chunk,service:service,shunt:shunt,flight:flight,airport:airport,station:station,shadowStyle:shadowStyle,shadowCasters:shadowCasters,bakeShadows:bakeShadows,assets:assets,length:LENGTH,speed:SPEED,tracks:TRACKS,railMasts:MASTS,yardTracks:YARD,period:PERIOD,cycle:CYCLE};
}));

