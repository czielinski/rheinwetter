(function(){
  'use strict';
  // Clouds live in the same isometric world as the scenery. Enumerate only
  // nearby global cells; never wrap a visible cloud back across the screen.
  function clouds(camera,distance,w,h,partly,visit){
    var R=window.CityRenderer,v=R.view(w,h),rows=partly?2:4,spacing=1220;
    for(var row=0;row<rows;row++){
      var y=-380+row*(partly?1120:610),base=row*397-distance;
      for(var cell=Math.ceil((camera-base-1800)/spacing);cell*spacing+base<=camera+2800;cell++){
        var size=(130+((cell*7+row*11)%5+5)%5*11)*v.scale;
        var q=R.project(cell*spacing+base-camera,y,190+(row%2)*20,v);
        if(q[0]+size*2.2<0||q[0]-size*2.2>w||q[1]+size<0||q[1]-size>h)continue;
        visit(row,cell,q[0],q[1],size);
      }
    }
  }
  function City(canvas){
    this.world=window.CityWorld;this.renderer=window.CityRenderer.create(canvas,false);this.canvas=this.renderer.canvas;this.light=0;this.kind='unknown';this.paused=false;this.visible=!document.hidden;this.frame=0;this.last=0;this.pending=0;this.key='';this.quality=1;this.samples=0;this.cost=0;this.cloudDistance=0;this.cloudFrame=0;
    this.effects=document.createElement('canvas');this.effects.setAttribute('aria-hidden','true');this.effects.style.position='absolute';this.effects.style.left='0';this.effects.style.top='0';this.canvas.parentNode.appendChild(this.effects);this.fx=this.effects.getContext('2d');this.canvas.setAttribute('data-renderer',this.renderer.name);this.resize();this.build();
    var self=this;window.addEventListener('resize',function(){self.resize();self.draw();});document.addEventListener('visibilitychange',function(){self.visible=!document.hidden;self.last=0;self.pending=0;if(self.visible)self.draw();});
    this.canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();var old=self.canvas,copy=old.cloneNode(false);old.parentNode.replaceChild(copy,old);self.renderer=window.CityRenderer.create(copy,true);self.canvas=self.renderer.canvas;self.canvas.setAttribute('data-renderer','software');self.resize();self.build();self.draw();});
    function loop(now){
      requestAnimationFrame(loop);if(!self.visible||self.paused){self.last=0;self.pending=0;return;}
      if(!self.last){self.last=now;return;}
      var elapsed=Math.min(250,now-self.last),interval=1000/(self.renderer.name==='software'?30:60);self.last=now;self.frame+=elapsed/1000;self.pending+=elapsed;
      // Keep the remainder, so a 60 Hz display produces evenly spaced 30 Hz
      // software frames instead of alternating long and short frame intervals.
      if(self.pending<interval-.5)return;self.pending=Math.max(0,self.pending-interval);if(self.pending>interval)self.pending%=interval;
      var start=performance.now();self.draw();var cost=performance.now()-start;
      if(++self.samples>30)self.cost+=cost;
      if(self.samples>=150){
        var budget=self.renderer.name==='software'?23:16;
        // Browser throttling or a paused debugger is not rendering load.
        // Adapt only to measured drawing cost, not gaps between callbacks.
        if(self.quality>.56&&self.cost/120>budget){self.quality=Math.max(.55,self.quality*.85);self.resize();}
        self.samples=0;self.cost=0;
      }
    }requestAnimationFrame(loop);
  }
  City.prototype.resize=function(){
    this.samples=0;this.cost=0;
    var r=this.canvas.getBoundingClientRect(),software=this.renderer.name==='software',budget=software?480000:1100000;
    // Only the decorative canvas changes resolution. Text and weather graphs
    // retain the browser's full resolution, even on high-density tablet screens.
    var ratio=Math.min(window.devicePixelRatio||1,software?.85:1,Math.sqrt(budget/Math.max(1,r.width*r.height)))*this.quality;
    this.canvas.width=Math.max(1,Math.round(r.width*ratio));this.canvas.height=Math.max(1,Math.round(r.height*ratio));this.canvas.setAttribute('data-resolution',this.canvas.width+'x'+this.canvas.height);
    this.effects.width=Math.max(1,Math.round(r.width));this.effects.height=Math.max(1,Math.round(r.height));
  };
  City.prototype.build=function(){this.p=this.world.palette(this.light,this.kind);this.travel=!!window.ProceduralCity;this.motion=this.travel?window.ProceduralCity.create(this.p):this.world.createMotion(this.p,this.kind);this.renderer.setScene(this.motion.staticMesh||new Float32Array(0),this.motion.models);};
  City.prototype.set=function(light,kind,wind){this.wind=typeof wind==='number'&&isFinite(wind)?wind:0;this.light=Math.max(0,Math.min(1,light));this.kind=kind;
    // Composite only the landscape: UI and precipitation keep their contrast.
    // No extra geometry, mesh uploads or per-frame pixel processing.
    var brightness=.42+.58*this.light;
    this.canvas.style.filter=this.light>=1?'none':'brightness('+brightness.toFixed(3)+')';
    var key=Math.round(light*20)+'-'+kind;if(key!==this.key){this.key=key;this.build();}this.draw();};
  City.prototype.pause=function(value){this.paused=value;this.last=0;this.pending=0;this.draw();};
  City.prototype.draw=function(){
    if(!this.p)return;
    var scene=this.motion.update(this.frame);if(this.travel)this.renderer.renderWorld(scene);else this.renderer.renderActors(scene);
    var ctx=this.fx,w=this.effects.width,h=this.effects.height,t=this.frame,day=this.light>.5,k=this.kind;
    var wet=/rain|sleet|storm/.test(k),snow=k==='snow'||k==='sleet',area=Math.max(.8,Math.min(1.7,w*h/614400));
    var wind=Math.max(0,Math.min(60,this.wind||0)),drift=wet?65+wind*2:12+wind*.7;
    // Integrate wind so an hourly weather update cannot relocate all clouds.
    this.cloudDistance+=Math.max(0,t-this.cloudFrame)*(8+wind*.5);this.cloudFrame=t;
    ctx.clearRect(0,0,w,h);
    // Atmosphere is drawn behind the dashboard, never over text or graphs.
    if(k==='clear'||k==='partly'){
      if(day){var sun=ctx.createRadialGradient(w*.12,-h*.04,8,w*.12,-h*.04,w*.8);sun.addColorStop(0,'rgba(255,229,155,.24)');sun.addColorStop(.4,'rgba(255,230,164,.09)');sun.addColorStop(1,'rgba(255,236,187,0)');ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);}
    }
    if(k==='partly'||k==='cloud'||wet||snow){
      var storm=k==='storm';
      clouds(this.travel?scene.camera:0,this.cloudDistance,w,h,k==='partly',function(row,cell,cx,cy,size){
        ctx.save();ctx.translate(cx,cy);ctx.scale(size,size*.45);
        ctx.fillStyle=storm?'rgba(19,40,54,.38)':day?(k==='partly'?'rgba(246,250,244,.36)':'rgba(216,229,228,.34)'):'rgba(38,53,72,.25)';
        ctx.beginPath();ctx.moveTo(-1.6,.5);ctx.bezierCurveTo(-2,-.1,-1.6,-.7,-.95,-.6);ctx.bezierCurveTo(-.9,-1.55,.6,-1.7,.85,-.65);ctx.bezierCurveTo(1.55,-1.1,2.15,-.1,1.6,.5);ctx.closePath();ctx.fill();ctx.restore();
      });
      var haze=ctx.createLinearGradient(0,0,0,h*.75);haze.addColorStop(0,storm?'rgba(8,25,40,.24)':day?'rgba(126,157,169,.12)':'rgba(18,30,48,.09)');haze.addColorStop(1,'rgba(90,120,140,0)');ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
    }
    if(k==='fog'){
      ctx.fillStyle=day?'rgba(209,222,220,.24)':'rgba(44,59,76,.20)';ctx.fillRect(0,0,w,h);
      for(var fog=0;fog<4;fog++){
        var fy=h*(.18+fog*.22)+Math.sin(t*.11+fog)*h*.035,band=ctx.createLinearGradient(0,fy-h*.14,0,fy+h*.14);
        band.addColorStop(0,'rgba(213,227,225,0)');band.addColorStop(.5,day?'rgba(224,234,229,.34)':'rgba(65,81,98,.24)');band.addColorStop(1,'rgba(213,227,225,0)');ctx.fillStyle=band;ctx.fillRect(0,fy-h*.14,w,h*.28);
      }
    }
    if(wet){
      ctx.lineCap='round';
      for(var layer=0;layer<3;layer++){
        var count=Math.round((layer===0?80:layer===1?72:48)*area*(k==='storm'?1.35:1)),len=13+layer*10,speed=250+layer*105;
        ctx.lineWidth=.85+layer*.55;
        // Two-tone trails stay visible against both pale roofs and dark streets.
        ctx.strokeStyle=day?(layer===0?'rgba(37,87,113,.38)':layer===1?'rgba(218,242,250,.78)':'rgba(238,251,255,.93)'):(layer===0?'rgba(156,199,222,.40)':layer===1?'rgba(190,224,240,.68)':'rgba(224,245,255,.90)');
        ctx.beginPath();
        for(var i=0;i<count;i++){var x=((i*137.31+layer*57-t*drift*(1+layer*.23))%(w+70)+w+70)%(w+70)-35,y=((i*73.91+layer*139+t*speed)%(h+50))-25;ctx.moveTo(x,y);ctx.lineTo(x-len*(.23+wind*.005),y+len);}
        ctx.stroke();
      }
      if(k==='storm'){
        var flash=(t+9)%19;if(flash<.65){var a=Math.sin(flash/.65*Math.PI)*.7;ctx.strokeStyle='rgba(232,244,247,'+a+')';ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(w*.78,h*.09);ctx.lineTo(w*.75,h*.17);ctx.lineTo(w*.79,h*.16);ctx.lineTo(w*.74,h*.25);ctx.stroke();}
      }
    }
    if(snow){
      for(var sl=0;sl<3;sl++){
        var flakes=Math.round((sl===0?65:sl===1?55:32)*area*(k==='sleet'?.6:1));ctx.fillStyle=sl===0?'rgba(227,241,246,.66)':sl===1?'rgba(244,250,252,.86)':'rgba(255,255,251,.98)';ctx.strokeStyle='rgba(250,254,255,.94)';ctx.lineWidth=1.2;
        ctx.beginPath();
        for(var s=0;s<flakes;s++){
          var sx=((s*131.73+sl*47-t*drift*(sl+1)*.45+Math.sin(t*.8+s)*14)%(w+30)+w+30)%(w+30)-15,sy=((s*67.97+sl*67+t*(22+sl*22+s%6))%(h+24))-12,r=1.3+sl*1.15;
          ctx.moveTo(sx+r,sy);ctx.arc(sx,sy,r,0,Math.PI*2);
        }ctx.fill();
        if(sl===2){ctx.beginPath();for(var s=0;s<flakes;s+=4){
          var sx=((s*131.73+sl*47-t*drift*(sl+1)*.45+Math.sin(t*.8+s)*14)%(w+30)+w+30)%(w+30)-15,sy=((s*67.97+sl*67+t*(22+sl*22+s%6))%(h+24))-12;
          ctx.moveTo(sx-5,sy);ctx.lineTo(sx+5,sy);ctx.moveTo(sx-2.5,sy-4.3);ctx.lineTo(sx+2.5,sy+4.3);ctx.moveTo(sx-2.5,sy+4.3);ctx.lineTo(sx+2.5,sy-4.3);
        }ctx.stroke();}
      }
    }
    if(wind>24&&!snow){
      ctx.lineWidth=1.2;ctx.strokeStyle=day?'rgba(229,242,239,.38)':'rgba(192,217,228,.27)';
      for(var gust=0;gust<7;gust++){var gx=((gust*241+t*wind*2)%(w+200))-100,gy=h*(.17+gust*.11);ctx.beginPath();ctx.moveTo(gx,gy);ctx.bezierCurveTo(gx+22,gy-7,gx+54,gy+8,gx+78,gy);ctx.stroke();}
    }
  };
  City.clouds=clouds;
  window.RheinCity=City;
}());

