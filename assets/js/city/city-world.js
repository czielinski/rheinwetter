(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CityWorld=factory();}(typeof window!=='undefined'?window:this,function(){
  'use strict';
  function rgb(hex){var n=parseInt(hex.replace('#',''),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
  function mix(a,b,t){if(typeof a==='string')a=rgb(a);if(typeof b==='string')b=rgb(b);return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,a[2]*(1-t)+b[2]*t];}
  function emit(c,strength){var color=c.slice();color.emission=strength===undefined?1:strength;return color;}
  function shade(c,k){var color=c.map(function(v){return Math.min(1,v*k);});color.emission=c.emission||0;return color;}
  function Mesh(){this.v=[];this.emissions=[];this.transform=null;}
  // Bake ambient lighting once. Emissive materials bypass night dimming in
  // both WebGL and the software renderer, with no extra rendering pass.
  Mesh.prototype.toArray=function(light){var data=new Float32Array(this.v),ambient=.42+.58*Math.max(0,Math.min(1,light));for(var i=0;i<data.length;i+=6){var gain=ambient+(1-ambient)*(this.emissions[i/6]||0);data[i+3]*=gain;data[i+4]*=gain;data[i+5]*=gain;}return data;};
  Mesh.prototype.vertex=function(p,c){if(this.transform)p=this.transform(p);this.v.push(p[0],p[1],p[2],c[0],c[1],c[2]);this.emissions.push(c.emission||0);};
  Mesh.prototype.poly=function(points,c){for(var i=1;i<points.length-1;i++){this.vertex(points[0],c);this.vertex(points[i],c);this.vertex(points[i+1],c);}};
  Mesh.prototype.surface=function(x,y,w,d,z,c){this.poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],c);};
  Mesh.prototype.box=function(x,y,z,w,d,h,c){var X=x+w,Y=y+d,Z=z+h,vx=1,vy=1,fixed=this.fixedView;
    // Static scenery never turns relative to the isometric camera. Omit only
    // the two permanently hidden box faces; reusable rotating models keep all.
    if(fixed&&this.transform){var o=this.transform([0,0,0]),a=this.transform([1,0,0]),b=this.transform([0,1,0]);vx=a[0]+a[1]-o[0]-o[1];vy=b[0]+b[1]-o[0]-o[1];if(Math.min(Math.abs(a[0]-o[0]),Math.abs(a[1]-o[1]))>1e-8||Math.min(Math.abs(b[0]-o[0]),Math.abs(b[1]-o[1]))>1e-8)fixed=false;}
    if(!fixed||vy<0)this.poly([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],shade(c,.71));
    if(!fixed||vx<0)this.poly([[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]],shade(c,.77));
    if(!fixed||vy>=0)this.poly([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],shade(c,.94));
    if(!fixed||vx>=0)this.poly([[X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]],shade(c,.76));
    this.surface(x,y,w,d,Z,shade(c,1.13));};
  Mesh.prototype.disc=function(x,y,z,rx,ry,c){var pts=[];for(var i=0;i<16;i++){var a=i*Math.PI/8;pts.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry,z]);}this.poly(pts,c);};
  Mesh.prototype.cylinder=function(x,y,z,r,h,c,n){n=n||10;var top=[];for(var i=0;i<n;i++){var a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n,p=[x+r*Math.cos(a),y+r*Math.sin(a)],q=[x+r*Math.cos(b),y+r*Math.sin(b)];this.poly([[p[0],p[1],z],[q[0],q[1],z],[q[0],q[1],z+h],[p[0],p[1],z+h]],shade(c,.78+.18*Math.cos(a-1)));top.push([p[0],p[1],z+h]);}this.poly(top,shade(c,1.1));};
  Mesh.prototype.beam=function(a,b,r,c){var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.sqrt(dx*dx+dy*dy+dz*dz),u;if(len<.001)return;u=Math.abs(dz/len)<.95?[-dy,dx,0]:[1,0,0];var ul=Math.sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]);u=u.map(function(q){return q*r/ul;});var v=[(dy*u[2]-dz*u[1])/len,(dz*u[0]-dx*u[2])/len,(dx*u[1]-dy*u[0])/len],p=[],q=[];for(var i=0;i<4;i++){var co=Math.cos(i*Math.PI/2),si=Math.sin(i*Math.PI/2),off=u.map(function(z,k){return z*co+v[k]*si;});p.push(a.map(function(z,k){return z+off[k];}));q.push(b.map(function(z,k){return z+off[k];}));}for(var j=0;j<4;j++)this.poly([p[j],p[(j+1)%4],q[(j+1)%4],q[j]],shade(c,j%2?.8:1));this.poly(q,c);};
  Mesh.prototype.at=function(x,y,z,angle,scale,fn){var old=this.transform,co=Math.cos(angle),si=Math.sin(angle);scale=scale||1;this.transform=function(p){var q=[x+scale*(p[0]*co-p[1]*si),y+scale*(p[0]*si+p[1]*co),z+p[2]*scale];return old?old(q):q;};fn(this);this.transform=old;};
  function palette(l,kind){var p={ground:mix('#233c3e','#bdc9b1',l),road:mix('#263c48','#899d9e',l),pavement:mix('#536969','#d4d9c5',l),mark:mix('#9ba99b','#eee9d4',l),grass:mix('#294b45',kind==='snow'?'#dce6d8':'#a7bf8d',l),water:mix('#1b4656','#6ab4bf',l),wave:mix('#376c79','#9bd5d3',l),wall:mix('#71878c','#dbdac8',l),glass:mix('#456975','#79a7b4',l),roof:mix('#405861',kind==='snow'?'#edf2e6':'#96ada5',l),tree:mix('#3e6454',kind==='snow'?'#c6dbca':'#79a772',l),trunk:mix('#6d6757','#9a876a',l),window:mix('#efc787','#6e969f',l),lamp:mix('#ffdb99','#eee8c9',l),rail:mix('#6d7f83','#bac6c1',l),ballast:mix('#354b50','#9eaea7',l),shadow:mix('#31494c','#acbba8',l),light:l,snow:kind==='snow',wet:/rain|sleet|storm/.test(kind)};if(p.wet){p.road=mix(p.road,'#34576a',.28);p.ground=mix(p.ground,'#5d7e89',.15);p.water=mix(p.water,'#315c70',.3);p.wave=mix(p.water,'#b6dae7',.62);}if(kind==='snow'){p.grass=mix('#7b9ba4','#e8eee2',l);p.ground=mix('#658590','#dce6dc',l);p.roof=mix('#acc5cb','#eff5e9',l);p.tree=mix('#9bbec0','#d9e8d8',l);p.pavement=mix('#8ea7ae','#e1e8dd',l);}if(kind==='storm'){p.ground=shade(p.ground,.83);p.water=shade(p.water,.83);}p.window=emit(p.window);p.lamp=emit(p.lamp);p.interior=emit(mix('#ffdd9e','#79a7b4',l),.9);p.tail=emit(rgb('#ff4939'));p.kind=kind;return p;}
  function overlap(a,b,pad){pad=pad||0;return a.x-pad<b.x+b.w&&a.x+a.w+pad>b.x&&a.y-pad<b.y+b.d&&a.y+a.d+pad>b.y;}
  function layout(){
    var buildings=[],roads=[],parks=[],paths=[],trees=[],yard={x:350,y:-180,w:550,d:122};
    function road(x,y,w,d,id){roads.push({x:x,y:y,w:w,d:d,id:id});}
    road(-2400,156,4800,26,'river-north');road(-2400,416,4800,28,'river-south');road(-2400,-46,4800,28,'station-front');road(-2400,618,4800,28,'south-main');road(-2400,840,4800,28,'south-lower');road(-2400,-288,4800,26,'airport-access');
    [-850,-500,-190,120,930].forEach(function(x){road(x,-46,26,228,'north-cross');});
    [-930,-500,140,1048].forEach(function(x){road(x,416,26,1000,'south-cross');});
    // Only the approaches exist at ground level. The river crossing is exclusively
    // the elevated bridge mesh; a ground-level road here would dam the river.
    road(572,-46,32,116,'bridge-approach-north');
    road(572,520,32,126,'bridge-approach-south');
    var rows=[{y:-152,d:86,x:[[-1400,-880],[-812,-530],[-458,-220],[420,544],[642,906],[990,1450]]},{y:4,d:126,x:[[-1400,-880],[-812,-530],[-458,-220],[-145,100],[166,542],[642,906],[990,1450]]},{y:468,d:126,x:[[-1400,-960],[-888,-548],[-446,112],[198,542],[642,1018],[1100,1510]]},{y:686,d:128,x:[[-1400,-960],[-888,-548],[-446,112],[198,542],[642,1018],[1100,1510]]},{y:920,d:180,x:[[-1400,-960],[-888,-548],[-446,112],[198,542],[642,1018],[1100,1510]]}];
    rows.forEach(function(row,r){row.x.forEach(function(range,k){var x=range[0],w=range[1]-x,seed=r*11+k;
      if((r===2&&k===2)||(r===3&&k===4)){parks.push({x:x,y:row.y,w:w,d:row.d});return;}
      var count=Math.max(1,Math.floor(w/(r===0?72:93))),pitch=w/count;
      for(var col=0;col<count;col++){
        var back=r===0?1:2;
        for(var band=0;band<back;band++){
          var n=seed*37+col*7+band*13,ww=Math.min(pitch-18,42+n%19),dd=r===0?45+n%13:38+n%9,xx=x+10+col*pitch+(pitch-ww-20)*.35,yy=row.y+10+band*(row.d/2);
          var h=25+(n%4)*11,type=n%5;
          if(r===1&&k===5){h=80+(col%2)*22;type=3;}
          if(r===3&&col===0){ww=Math.min(pitch-20,75);h=36;type=4;}
          buildings.push({x:xx,y:yy,w:ww,d:dd,h:h,type:type,seed:n});
        }
      }
    });});
    // Cafe footprints live in the park strip, not in roads or the bridge approach.
    [-420,240,880].forEach(function(x,i){buildings.push({x:x,y:365,w:43,d:26,h:18,type:0,seed:800+i});});
    parks.push({x:-1900,y:351,w:2425,d:55},{x:644,y:351,w:1500,d:55});
    parks.forEach(function(p){
      paths.push({x:p.x,y:p.y+(p.d<60?p.d-10:p.d/2),w:p.w,d:5});
      for(var x=p.x+16;x<p.x+p.w-12;x+=43)for(var y=p.y+12;y<p.y+p.d-9;y+=48){var t={x:x,y:y,w:15,d:15};if(!buildings.some(function(b){return overlap(t,b,8);}))trees.push({x:x+7,y:y+7,size:8+((x+y)%4)});}
    });
    for(var tx=-1700;tx<1700;tx+=88){if(tx>550&&tx<625)continue;trees.push({x:tx,y:140,size:7});}
    buildings=buildings.filter(function(b){return !overlap(b,{x:411,y:88,w:44,d:47},3)&&!overlap({x:b.x-2,y:b.y-2,w:b.w+4,d:b.d+7},yard,4);});
    // Keep the complete crown clear of roads, pavements and park paths.
    trees=trees.filter(function(t){var crown={x:t.x-t.size,y:t.y-t.size,w:t.size*2,d:t.size*2};return !roads.some(function(r){return overlap(crown,r,3);})&&!paths.some(function(q){return overlap(crown,q,1);});});
    return {buildings:buildings,roads:roads,parks:parks,paths:paths,trees:trees,tracks:[-218,-187,-246],railway:{yard:yard,crossovers:[{x0:-560,x1:-360,y0:-246,y1:-218},{x0:-470,x1:-250,y0:-218,y1:-187},{x0:405,x1:625,y0:-187,y1:-218},{x0:530,x1:730,y0:-218,y1:-246}],sidings:[{x0:400,x1:575,y0:-187,y1:-145,end:850},{x0:575,x1:710,y0:-145,y1:-112,end:850}],wireHeight:24.5,corridor:{x:-2400,y:-256,w:4800,d:90},platforms:[{x:-170,y:-208,w:515,d:11},{x:-170,y:-176,w:515,d:16}],footbridge:{x:-76,y:-207,w:12,d:56,z:30,h:2.5}},station:{x:-168,y:-167,w:510,d:102},runway:{x:-245,y:-532,w:925,d:45},river:{x:-2600,y:198,w:5200,d:134,z:-5},bridge:{x:572,y:70,w:32,d:450}};
  }
  var PLAN=layout();
  function roadMarkings(){
    var marks=[];PLAN.roads.forEach(function(r){var horizontal=r.w>r.d,length=horizontal?r.w:r.d;
      for(var d=0;d<length-13;d+=32){var q={x:horizontal?r.x+d:r.x+r.w/2,y:horizontal?r.y+r.d/2:r.y+d,w:horizontal?13:.9,d:horizontal?.9:13};
        if(!PLAN.roads.some(function(other){return other!==r&&overlap(q,other,4);}))marks.push(q);
      }
    });return marks;
  }
  function building(m,b,p){var tones=['#ddbea0','#d6dcc7','#bd927c','#9ebfc0','#e2d9c3'],c=mix(shade(rgb(tones[b.type]),.5),rgb(tones[b.type]),p.light),x=b.x,y=b.y,w=b.w,d=b.d,h=b.h;
    m.box(x,y,0,w,d,h,c);
    var roof=p.snow?p.roof:b.type===0?mix('#745852','#bc8976',p.light):p.roof;
    if(b.type===0){var a=[x-1,y-1,h],bb=[x+w+1,y-1,h],cc=[x+w+1,y+d+1,h],dd=[x-1,y+d+1,h],r1=[x-1,y+d/2,h+13],r2=[x+w+1,y+d/2,h+13];m.poly([a,bb,r2,r1],shade(roof,1.1));m.poly([r1,r2,cc,dd],roof);m.poly([bb,cc,r2],shade(c,.8));m.poly([a,dd,r1],c);m.box(x+7,y+7,h+3,4,5,12,p.wall);}else{m.box(x-1,y-1,h,w+2,d+2,2,roof);m.box(x+5,y+6,h+2,w*.37,d*.35,4,shade(p.wall,.8));if(b.type===3)m.box(x+w-9,y+5,h+2,4,d-10,3,p.glass);}
    var cols=Math.max(2,Math.floor(w/12)),floors=Math.max(1,Math.floor((h-6)/12));
    for(var f=0;f<floors;f++)for(var i=0;i<cols;i++){var wx=x+5+i*(w-6)/cols,z=7+f*12,win=(f*7+i*3+b.seed)%7<4?p.window:shade(p.glass,.7);m.poly([[wx,y+d+.25,z],[wx+5,y+d+.25,z],[wx+5,y+d+.25,z+6],[wx,y+d+.25,z+6]],win);}
    for(var fl=0;fl<floors;fl++)for(var j=0;j<Math.floor(d/12);j++){var yy=y+5+j*12,zz=7+fl*12;m.poly([[x+w+.25,yy,zz],[x+w+.25,yy+4,zz],[x+w+.25,yy+4,zz+6],[x+w+.25,yy,zz+6]],(fl+j+b.seed)%4?p.window:shade(p.glass,.6));}
    m.box(x+w*.45,y+d+.3,0,6,.5,10,shade(p.glass,.8));
    if(b.type===4||b.h<25){for(var aw=0;aw<Math.floor(w/8);aw++)m.poly([[x+aw*8,y+d+.4,12],[x+aw*8+8,y+d+.4,12],[x+aw*8+8,y+d+5,9],[x+aw*8,y+d+5,9]],aw%2?mix('#936e61','#d5987d',p.light):p.mark);}
  }
  function tree(m,x,y,r,p){m.cylinder(x,y,0,1,10,p.trunk,6);for(var band=0;band<3;band++){var z=9+band*6,rr=r*(band===1?1:.7),top=z+7,pts=[];for(var i=0;i<8;i++){var a=i*Math.PI/4,b=(i+1)*Math.PI/4;m.poly([[x,y,top],[x+rr*Math.cos(a),y+rr*Math.sin(a),z],[x+rr*Math.cos(b),y+rr*Math.sin(b),z]],shade(p.tree,.8+i*.045));pts.push([x+rr*Math.cos(a),y+rr*Math.sin(a),z]);}m.poly(pts,p.tree);}}
  function lamp(m,x,y,z,p){m.cylinder(x,y,z,1,22,shade(p.rail,.8),6);m.beam([x,y,z+22],[x+4,y,z+22],.7,p.rail);m.box(x+2.6,y-1.3,z+21,3.6,2.6,1.3,p.lamp);if(p.light<.65)m.disc(x+2,y,z+.06,2.2,1.4,mix(p.pavement,'#d6b976',(1-p.light)*.15));}
  var FONT={D:['1110','1001','1001','1001','1001','1001','1110'],U:['1001','1001','1001','1001','1001','1001','0110'],S:['0111','1000','1000','0110','0001','0001','1110'],H:['1001','1001','1001','1111','1001','1001','1001'],B:['1110','1001','1001','1110','1001','1001','1110'],F:['1111','1000','1000','1110','1000','1000','1000']};
  function lettering(m,word,x,y,z,s,c){word.split('').forEach(function(ch,k){FONT[ch].forEach(function(row,r){row.split('').forEach(function(on,col){if(on==='1')m.surface(x+(k*6+col)*s,y+r*s,s*.85,s*.85,z,c);});});});}
  function bridgeZ(y){return y<70?0:y<150?(y-70)*18/80:y<=440?18:y<520?(520-y)*18/80:0;}
  function bridge(m,p){[70,90,110,130,150,200,250,300,350,400,440,460,480,500].forEach(function(y){var end=y===150?200:y>=200&&y<400?y+50:y===400?440:y+20,z=bridgeZ(y)+.6,zz=bridgeZ(end)+.6;m.poly([[572,y,z],[604,y,z],[604,end,zz],[572,end,zz]],p.road);m.poly([[572,y,z-3],[572,end,zz-3],[572,end,zz],[572,y,z]],p.wall);m.poly([[604,y,z-3],[604,end,zz-3],[604,end,zz],[604,y,z]],shade(p.wall,.7));for(var x=573;x<=603;x+=30){m.beam([x,y,z+4],[x,end,zz+4],.6,p.rail);m.beam([x,y,z],[x,y,z+4],.45,p.rail);}});[201,330].forEach(function(y){m.box(573,y,-5,5,5,20.6,p.wall);m.box(598,y,-5,5,5,20.6,p.wall);});for(var yy=76;yy<517;yy+=18)m.poly([[587,yy,bridgeZ(yy)+.8],[589,yy,bridgeZ(yy)+.8],[589,yy+8,bridgeZ(yy+8)+.8],[587,yy+8,bridgeZ(yy+8)+.8]],p.mark);}
  // Lettering is geometry as well, so signs respect buildings and trains in depth.
  Object.assign(FONT,{
    ' ':['0000','0000','0000','0000','0000','0000','0000'],
    A:['0110','1001','1001','1111','1001','1001','1001'],
    C:['0111','1000','1000','1000','1000','1000','0111'],
    E:['1111','1000','1000','1110','1000','1000','1111'],
    G:['0111','1000','1000','1011','1001','1001','0111'],
    I:['1111','0110','0110','0110','0110','0110','1111'],
    L:['1000','1000','1000','1000','1000','1000','1111'],
    N:['1001','1101','1101','1011','1011','1001','1001'],
    O:['0110','1001','1001','1001','1001','1001','0110'],
    R:['1110','1001','1001','1110','1010','1001','1001'],
    T:['1111','0110','0110','0110','0110','0110','0110'],
    '0':['0110','1001','1001','1001','1001','1001','0110'],
    '1':['0010','0110','0010','0010','0010','0010','0111'],
    '2':['0110','1001','0001','0010','0100','1000','1111'],
    '3':['1110','0001','0001','0110','0001','0001','1110'],
    '4':['1001','1001','1001','1111','0001','0001','0001'],
    '5':['1111','1000','1000','1110','0001','0001','1110'],
    '6':['0111','1000','1000','1110','1001','1001','0110'],
    'Ü':['1001','0000','1001','1001','1001','1001','0110'],
    '8':['0110','1001','1001','0110','1001','1001','0110']
  });
  function signText(m,word,x,y,z,s,c){word.split('').forEach(function(ch,k){(FONT[ch]||FONT[' ']).forEach(function(row,r){row.split('').forEach(function(on,col){if(on==='1'){var X=x+(k*6+col)*s,Z=z-r*s;m.poly([[X,y,Z],[X+s*.82,y,Z],[X+s*.82,y,Z-s*.82],[X,y,Z-s*.82]],c);}});});});}
  function railwayTrack(m,y,p){
    m.surface(-2400,y-8.5,4800,17,.4,p.ballast);
    for(var x=-2400;x<2400;x+=9)m.box(x,y-6,.5,2.2,12,.8,shade(p.wall,.68));
    [-3,3].forEach(function(d){m.box(-2400,y+d-.3,1.3,4800,.6,.8,p.rail);});
  }
  function railPoint(q,t){var d=q.y1-q.y0,dx=q.x1-q.x0;return {x:q.x0+dx*t,y:q.y0+d*t*t*(3-2*t),heading:Math.atan2(d*6*t*(1-t),dx)};}
  function railPath(m,points,p){
    for(var i=1;i<points.length;i++){var a=points[i-1],b=points[i],nx=-Math.sin(a.heading),ny=Math.cos(a.heading),mx=-Math.sin(b.heading),my=Math.cos(b.heading);
      m.poly([[a.x+nx*8.5,a.y+ny*8.5,.45],[b.x+mx*8.5,b.y+my*8.5,.45],[b.x-mx*8.5,b.y-my*8.5,.45],[a.x-nx*8.5,a.y-ny*8.5,.45]],p.ballast);
      [-3,3].forEach(function(d){m.beam([a.x+nx*d,a.y+ny*d,1.9],[b.x+mx*d,b.y+my*d,1.9],.34,p.rail);});
    }
    points.forEach(function(q){m.at(q.x,q.y,.55,q.heading,1,function(g){g.box(-.9,-6,0,1.8,12,.75,shade(p.wall,.68));});});
  }
  function pointsDrive(m,x,y,p,diverge){
    var dark=shade(p.rail,.47);m.box(x,y-12,.6,5,3,1.6,dark);m.beam([x+2,y-10,1.1],[x+2,y+3.5,1.1],.2,dark);
    m.box(x+1.5,y-11,2.2,.7,.7,2.4,dark);m.box(x+.6,y-11.4,4.6,2.5,1.5,2.5,dark);
    if(diverge===false)m.beam([x+1.8,y-9.85,4.9],[x+1.8,y-9.85,6.8],.22,p.mark);
    else m.beam([x+.9,y-9.85,5],[x+2.7,y-9.85,6.7],.22,p.mark);
  }
  function turnout(m,q,p){
    var points=[],steps=Math.ceil((q.x1-q.x0)/8);for(var i=0;i<=steps;i++)points.push(railPoint(q,i/steps));railPath(m,points,p);
    // Main-line crossovers are operated below rail level; tall lanterns there
    // would intrude into the adjacent crossover. Yard drives have clear space.
    if(q.end&&q.x0!==575){pointsDrive(m,q.x0+10,q.y0,p);pointsDrive(m,q.x1-18,q.y1,p);}
    // Switch blades and guard rails sit inside the gauge, below wheel tops.
    [0,1].forEach(function(end){if(q.x0===575&&end===0)return;var x=end?q.x1:q.x0,y=end?q.y1:q.y0,dir=end?-1:1,side=q.y1>q.y0?1:-1;
      m.beam([x+dir*4,y+side*2.8,1.94],[x+dir*24,y+side*1.7,1.94],.15,shade(p.rail,1.15));
      m.beam([x+dir*35,y-side*2,1.92],[x+dir*52,y-side*2,1.92],.2,shade(p.rail,.76));
    });
    if(!q.end){for(var j=1;j<points.length;j++)m.beam([points[j-1].x,points[j-1].y,24.5],[points[j].x,points[j].y,24.5],.15,shade(p.rail,.7));}
  }
  function yardPoints(m,p,diverge){
    var q=PLAN.railway.sidings[1],x=q.x0,y=q.y0;pointsDrive(m,x+10,y,p,diverge);
    [-1,1].forEach(function(side){m.beam([x+2,y+side*2.9,1.97],[x+25,y+side*2.6+(diverge?2.1:0),1.97],.2,shade(p.rail,1.13));});
  }
  function bufferStop(m,x,y,p){
    [-4,4].forEach(function(d){m.beam([x-5,y+d,1.3],[x,y+d,6.6],.65,shade(p.rail,.5));m.beam([x+4,y+d,1.3],[x,y+d,6.6],.65,shade(p.rail,.5));});
    m.box(x-.7,y-5,5.5,1.4,10,2,p.mark);m.box(x-.9,y-3.3,5.7,.25,2,1.6,rgb('#c96c55'));m.box(x-.9,y+1.3,5.7,.25,2,1.6,rgb('#c96c55'));
  }
  function depot(m,p){
    var q=PLAN.railway.yard;m.surface(q.x,q.y,q.w,q.d,.35,mix(p.ground,p.ballast,.45));
    PLAN.railway.sidings.forEach(function(s){turnout(m,s,p);var points=[];for(var x=s.x1;x<s.end;x+=8)points.push({x:x,y:s.y1,heading:0});points.push({x:s.end,y:s.y1,heading:0});railPath(m,points,p);bufferStop(m,s.end,s.y1,p);});
    // Independent headshunt: the entire short consist clears the turnout before
    // reversing. It never needs the occupied passenger or freight main lines.
    var lead=[];for(var x=360;x<575;x+=8)lead.push({x:x,y:-145,heading:0});lead.push({x:575,y:-145,heading:0});railPath(m,lead,p);bufferStop(m,360,-145,p);
    // A low workshop and equipment cabinets have their own clear service area.
    m.surface(638,-96,70,35,.55,p.pavement);m.box(650,-89,.6,42,22,12,mix('#6b7370','#b7b8a3',p.light));m.box(648,-91,12.6,46,26,1.2,p.roof);
    m.box(655,-66.8,2,12,.35,8,p.glass);m.box(674,-66.8,1,12,.35,10,shade(p.rail,.55));m.box(424,-86,.5,7,5,8,p.wall);m.box(435,-86,.5,7,5,6,p.wall);
  }
  function portalFront(x){return x>=370&&x<=930?-58:-155;}
  function clockFace(m,x,y,z,p){
    var a=[];for(var i=0;i<24;i++){var t=i*Math.PI/12;a.push([x+Math.cos(t)*4.5,y,z+Math.sin(t)*4.5]);}m.poly(a,p.mark);
    for(var j=0;j<12;j++){var q=j*Math.PI/6;m.beam([x+Math.sin(q)*3.5,y+.15,z+Math.cos(q)*3.5],[x+Math.sin(q)*4,y+.15,z+Math.cos(q)*4],.16,shade(p.rail,.4));}
    m.beam([x,y+.2,z],[x+2.5,y+.2,z+1.1],.24,shade(p.rail,.35));m.beam([x,y+.2,z],[x-1.1,y+.2,z+3],.2,shade(p.rail,.35));
  }
  // Continuous vector strokes replace the dotted bitmap on the main facade.
  // Everything stays in the facade plane and participates in the depth test.
  function facadeName(m,text,x,y,z,s,c){
    var glyphs={
      D:[[[0,0],[0,9],[3.5,9],[6,7],[6,2],[3.5,0],[0,0]]],
      U:[[[0,0],[0,7],[1.5,9],[4.5,9],[6,7],[6,0]]],
      S:[[[6,1],[4.5,0],[1.5,0],[0,1.5],[0,3.5],[1.5,4.5],[4.5,4.5],[6,5.5],[6,7.5],[4.5,9],[1.5,9],[0,8]]],
      E:[[[6,0],[0,0],[0,9],[6,9]],[[0,4.5],[4.5,4.5]]],
      L:[[[0,0],[0,9],[6,9]]],
      O:[[[1.5,0],[4.5,0],[6,1.5],[6,7.5],[4.5,9],[1.5,9],[0,7.5],[0,1.5],[1.5,0]]],
      R:[[[0,9],[0,0],[4,0],[6,1.5],[6,3.5],[4,4.5],[0,4.5]],[[3,4.5],[6,9]]],
      F:[[[0,9],[0,0],[6,0]],[[0,4.5],[4.5,4.5]]],
      H:[[[0,0],[0,9]],[[6,0],[6,9]],[[0,4.5],[6,4.5]]],
      B:[[[0,0],[0,9],[4,9],[6,7.5],[6,6],[4,4.5],[0,4.5]],[[0,0],[4,0],[6,1.5],[6,3],[4,4.5]]]
    };
    function stroke(points,ox){for(var i=1;i<points.length;i++){var a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.sqrt(dx*dx+dz*dz),nx=-dz/len*.57,nz=dx/len*.57;
      m.poly([[x+(ox+a[0]+nx)*s,y,z-(a[1]+nz)*s],[x+(ox+b[0]+nx)*s,y,z-(b[1]+nz)*s],[x+(ox+b[0]-nx)*s,y,z-(b[1]-nz)*s],[x+(ox+a[0]-nx)*s,y,z-(a[1]-nz)*s]],c);
    }}
    var cursor=0;text.split('').forEach(function(ch){if(ch===' '){cursor+=5;return;}var letter=ch==='Ü'?'U':ch;(glyphs[letter]||[]).forEach(function(path){stroke(path,cursor);});if(ch==='Ü'){
      [1,5].forEach(function(px){m.poly([[x+(cursor+px-.55)*s,y,z+1.5*s],[x+(cursor+px+.55)*s,y,z+1.5*s],[x+(cursor+px+.55)*s,y,z+2.6*s],[x+(cursor+px-.55)*s,y,z+2.6*s]],c);});
    }cursor+=8;});
  }
  function stationHall(m,p){
    var brick=mix('#78564d','#b7785e',p.light),stone=mix('#8d9991','#d4d3bd',p.light),roof=p.snow?p.roof:mix('#344c57','#72878a',p.light),blue=mix('#173448','#244e68',p.light),glass=mix(p.glass,p.window,(1-p.light)*.22);
    m.surface(-180,-157,535,90,.5,p.pavement);
    // Four adjoining, distinct volumes; the tower has full depth down to the ground.
    [{x:27,w:74},{x:222,w:80}].forEach(function(wing){
      m.box(wing.x,-149,0,wing.w,38,25,brick);
      m.box(wing.x,-149,0,wing.w,38,2.2,stone);
      m.box(wing.x-1,-150,25,wing.w+2,40,1.4,stone);
      m.box(wing.x,-149,26.4,wing.w,38,1.4,roof);
      for(var x=wing.x+7;x<wing.x+wing.w-10;x+=18){
        m.box(x-1,-110.8,6,12,.6,15,stone);m.box(x,-110.1,7,10,.3,13,glass);
        m.box(x+4.6,-109.7,7,.8,.4,13,stone);m.box(x,-109.7,14,10,.4,.8,stone);
        m.box(x-1.5,-110,5.2,13,1.6,.9,stone);
      }
    });
    m.box(125,-153,0,97,52,35,brick);m.box(125,-153,0,97,52,2.2,stone);
    m.box(124,-154,35,99,54,1.5,stone);m.box(125,-153,36.5,97,52,1.5,roof);
    // Low clerestory gives the entrance hall a recognisable station roof.
    m.box(143,-143,38,61,27,4,glass);m.box(141,-145,42,65,31,1.5,roof);
    for(var mullion=149;mullion<203;mullion+=10)m.box(mullion,-115.7,38,.8,.5,4,stone);
    // Glazed entrance bays and a supported canopy, entirely below the nameplate.
    [136,155,174,193].forEach(function(x){
      m.box(x-1,-100.8,2.2,16,.6,17.5,stone);m.box(x,-100.1,2.8,14,.3,16.2,glass);
      m.box(x+6.5,-99.7,2.8,.8,.4,16.2,stone);m.box(x,-99.7,14.7,14,.4,.7,stone);
      m.box(x+5.4,-99.3,6,.3,.4,2,p.rail);m.box(x+8,-99.3,6,.3,.4,2,p.rail);
    });
    m.box(131,-101,19.8,84,11,1.2,roof);
    [134,211].forEach(function(x){m.box(x,-93,1,1.1,1.1,18.8,stone);});
    // One centred, wall-mounted sign; no free-standing rooftop word fragments.
    m.box(130,-100.8,24.3,87,1.1,9.4,stone);
    m.box(131,-99.6,25.1,85,.35,7.8,blue);
    facadeName(m,'DÜSSELDORF HBF',139.5,-99.15,30.9,.65,p.mark);
    // Compact brick clock tower, rather than a thin clock panel sticking out of a roof.
    m.box(101,-153,0,24,50,63,brick);m.box(101,-153,0,24,50,2.2,stone);
    m.box(100,-154,62,26,52,1.6,stone);m.box(101,-153,63.6,24,50,2,roof);
    [106,117].forEach(function(x){m.box(x,-102.7,9,3,.5,24,glass);m.box(x-1,-102.3,8,5,1,.8,stone);});
    m.box(101,-102.8,38,24,.8,1.2,stone);
    m.at(113,-102.3,51,0,1.42,function(g){clockFace(g,0,0,0,p);});
    // A planted sign with two visible legs and stone feet, not a board-like slab.
    infoSign(m,p);
    [73,81].forEach(function(x){m.box(x,-98,.5,5,4,9,mix('#9d4542','#bd4b47',p.light));m.box(x+.8,-93.8,4,3,.3,3,p.glass);});
    [-120,-60,0,60,240,300].forEach(function(x){m.box(x,-83,.5,12,4,3,p.trunk);lamp(m,x,-72,.5,p);});
  }
  function infoSign(m,p){
    var steel=shade(p.rail,.8),blue=mix('#173448','#244e68',p.light);
    [-26,-15].forEach(function(x){m.box(x-1.8,-109.5,.5,5,5,1.1,p.wall);m.box(x,-108,1.6,1.6,1.6,12,steel);});
    m.box(-28,-108.6,11.8,16,2.8,12.5,blue);
    m.box(-21.1,-105.8,14.1,2.2,.35,5.5,p.mark);m.box(-21.1,-105.8,21,2.2,.35,1.7,p.mark);
  }
  function station(m,p){
    var blue=mix('#193e60','#295679',p.light),brick=mix('#775a50','#bb7960',p.light),steel=shade(p.rail,.83),white=p.mark;
    // The third line is a freight through track, without a platform stop.
    PLAN.tracks.forEach(function(y){railwayTrack(m,y,p);});
    PLAN.railway.crossovers.forEach(function(q){turnout(m,q,p);});depot(m,p);
    PLAN.railway.platforms.forEach(function(q){
      m.box(q.x,q.y,0,q.w,q.d,3.5,p.pavement);
      m.surface(q.x+2,q.y+1.2,q.w-4,.65,3.56,white);m.surface(q.x+2,q.y+q.d-1.9,q.w-4,.65,3.56,white);
      for(var edge=q.x+2;edge<q.x+q.w-2;edge+=4){m.surface(edge,q.y+.25,2.4,.6,3.58,white);m.surface(edge,q.y+q.d-.85,2.4,.6,3.58,white);}
    });
    // Separate canopy sections leave the staircase and much of each train visible.
    [-202.5,-164].forEach(function(y,index){
      [26,196].forEach(function(x){
        var d=index?14:10;
        for(var post=x+8;post<x+126;post+=42){m.box(post,y-.45,3.5,.9,.9,16.7,steel);m.beam([post,y,18],[post,y-d/2,20],.4,steel);m.beam([post,y,18],[post,y+d/2,20],.4,steel);}
        m.box(x,y-d/2,20.2,128,d,1,p.roof);
        m.box(x,y-d/2,20.1,128,.6,1.5,steel);m.box(x,y+d/2-.6,20.1,128,.6,1.5,steel);
      });
      [index?-125:-163,5,170,330].forEach(function(x,signIndex){
        m.box(x,y,3.5,1.2,1.2,10,steel);m.box(x-13,y-.5,12.5,26,1.8,5,blue);
        signText(m,index?'1':'2',x-10,y+1.35,16.3,.42,white);signText(m,index?'RE':'ICE',x-5,y+1.35,15.9,.35,white);
        if(index||signIndex){var bx=x===330?300:x+16;m.box(bx,y-1.5,3.5,10,3,1.7,p.trunk);m.box(bx,y+1,5.2,10,.6,2.4,p.trunk);}
      });
      // Two hangers visibly connect the departure board to the platform roof.
      [77,107].forEach(function(x){m.box(x,y-.4,18.8,.9,.9,2,steel);});
      m.box(71,y-.65,14.3,42,1.3,5,blue);signText(m,index?'RE 1':'ICE',74,y+.7,18.3,.5,white);
    });
    // Catenary portals: posts outside the clearance envelope, wires over rail centres.
    for(var pole=-2150;pole<2300;pole+=140){
      [-257,portalFront(pole)].forEach(function(y){m.box(pole-1,y-1,0,2,2,29,steel);m.box(pole-2,y-2,0,4,4,1.4,p.wall);});
      m.beam([pole,-257,28],[pole,portalFront(pole),28],.55,steel);
      PLAN.tracks.forEach(function(y){
        m.beam([pole,y-2,28],[pole,y,24.5],.3,p.trunk);
        m.beam([pole,y,24.5],[pole+140,y,24.5],.19,shade(p.rail,.7));
        // Sagging messenger wire and droppers, not floating parallel lines.
        var last=[pole,y,27.5];
        for(var d=1;d<=4;d++){var q=d/4,next=[pole+140*q,y,27.5-1.4*Math.sin(Math.PI*q)];m.beam(last,next,.15,steel);m.beam(next,[next[0],y,24.5],.12,steel);last=next;}
      });
    }
    // Public access: footbridge with stairs fully inside the platforms.
    var fb=PLAN.railway.footbridge;m.box(fb.x,fb.y,fb.z,fb.w,fb.d,fb.h,p.pavement);
    [fb.x,fb.x+fb.w].forEach(function(x){m.beam([x,fb.y,fb.z+6],[x,fb.y+fb.d,fb.z+6],.4,steel);for(var y=fb.y;y<=fb.y+fb.d;y+=7)m.beam([x,y,fb.z+2.5],[x,y,fb.z+6],.3,steel);});
    [-202,-165].forEach(function(y){m.box(-74,y-1,3.5,2,2,26.5,steel);});
    for(var step=0;step<18;step++){
      var rise=(fb.z+fb.h-3.5)/18,h=(step+1)*rise;m.box(-151+step*4.2,-206,3.5,4.2,7,h,p.pavement);
      m.box(-64+step*4.2,-173,3.5,4.2,8,(18-step)*rise,p.pavement);
    }
    [-206,-199].forEach(function(y){m.beam([-151,y,7],[-75.4,y,36],.45,steel);});
    [-173,-165].forEach(function(y){m.beam([-64,y,36],[11.6,y,7],.45,steel);});
    // Broad, shallow entrance steps connect the forecourt to platform one.
    m.box(-48,-160,.5,45,6,1.5,p.pavement);m.box(-48,-160,2,45,3,1.5,p.pavement);
    stationHall(m,p);
  }
  var WING=[[7,2,4],[-12,28,3],[-19,28,3],[-9,3,4]];
  function aircraft(m,x,y,z,heading,scale,p,gear){m.at(x,y,z+.6,heading,scale,function(g){var c=mix('#bbcdd0','#f5f4e6',p.light),blue=mix('#38778a','#337d92',p.light),rings=[[-31,1],[-24,3],[17,3],[26,1.6],[31,.1]];for(var j=0;j<rings.length-1;j++)for(var k=0;k<8;k++){var a=k*Math.PI/4,b=(k+1)*Math.PI/4,r=rings[j],q=rings[j+1];g.poly([[r[0],Math.cos(a)*r[1],5+Math.sin(a)*r[1]],[q[0],Math.cos(a)*q[1],5+Math.sin(a)*q[1]],[q[0],Math.cos(b)*q[1],5+Math.sin(b)*q[1]],[r[0],Math.cos(b)*r[1],5+Math.sin(b)*r[1]]],shade(c,.84+.12*Math.sin(a)));}
      [-1,1].forEach(function(side){g.poly(WING.map(function(v){return[v[0],v[1]*side,v[2]];}),c);g.poly([[-23,side*2,5],[-32,side*11,5],[-36,side*11,5],[-29,side,5]],c);g.box(-15,side*13-1.4,1.6,9,2.8,2.2,shade(c,.8));g.box(-14,side*27,3,2,1.5,.8,side===1?rgb('#d98677'):rgb('#83baa3'));});
      g.poly([[-23,0,7],[-29,0,18],[-35,0,18],[-31,0,7]],blue);for(var wx=-19;wx<17;wx+=5){g.box(wx,-3.1,5.5,1.6,.3,1.1,p.glass);g.box(wx,2.8,5.5,1.6,.3,1.1,p.glass);}g.box(21,-1.8,6.2,3,3.6,.8,p.glass);if(gear===undefined?z<70:gear){g.box(-9,-5,0,3,1.4,2,rgb('#31454d'));g.box(-9,3.6,0,3,1.4,2,rgb('#31454d'));g.box(21,-.7,0,2,1.4,2,rgb('#31454d'));}
    });}
  function airport(m,p){m.surface(-300,-570,1065,308,.2,p.grass);m.surface(-245,-532,925,45,.6,p.road);m.surface(-240,-464,915,18,.5,p.pavement);[-210,590].forEach(function(x){m.surface(x-13,-530,26,99,.5,p.pavement);});m.surface(-200,-431,720,79,.5,p.pavement);
    for(var x=-225;x<661;x+=40)m.surface(x,-511,19,2,.9,p.mark);[-225,640].forEach(function(x){for(var j=0;j<5;j++)m.surface(x,-528+j*8,20,3,.9,p.mark);});for(var lampx=-238;lampx<680;lampx+=50){m.box(lampx,-533,1,1.3,1.3,1,p.lamp);m.box(lampx,-486,1,1.3,1.3,1,p.lamp);}
    m.box(-161,-346,0,475,39,25,p.wall);m.box(-163,-348,25,479,43,3,p.roof);for(var pane=-154;pane<310;pane+=12)m.poly([[pane,-306.7,5],[pane+8,-306.7,5],[pane+8,-306.7,21],[pane,-306.7,21]],p.glass);lettering(m,'DUS',37,-341,28.3,3,p.mark);
    [-105,70,235].forEach(function(gate,i){m.surface(gate-1,-400,2,44,.9,p.mark);m.box(gate+12,-363,0,8,7,5,p.wall);if(i)aircraft(m,gate,-394,0,Math.PI/2,.73,p);});
    m.box(359,-336,0,12,16,43,p.wall);m.box(352,-341,43,26,26,8,p.glass);m.box(351,-342,51,28,28,2,p.roof);m.beam([366,-328,53],[366,-328,64],.6,p.rail);
    m.surface(422,-348,100,53,.7,p.pavement);for(var car=0;car<12;car++){var px=430+car%6*14,py=-338+Math.floor(car/6)*23;m.at(px+4,py+2.5,.1,0,.65,function(g){vehicle(g,0,0,0,0,'car',car,p);});}
  }
  function tower(m,p){var x=433,y=112;m.cylinder(x,y,0,6,112,p.wall,12);m.cylinder(x,y,112,16,7,p.wall,16);m.cylinder(x,y,115,16.2,3,p.window,16);m.cylinder(x,y,120,11,4,p.roof,16);m.cylinder(x,y,124,1.5,26,p.rail,6);m.cylinder(x,y,150,.5,10,p.lamp,6);}
  function staticScene(p){var m=new Mesh();m.surface(-2600,-2200,5200,2398,0,p.ground);m.surface(-2600,332,5200,2300,0,p.ground);m.surface(-2600,198,5200,134,-5,p.water);m.box(-2600,196,-5,5200,2,6,p.pavement);m.box(-2600,330,-5,5200,2,6,p.pavement);
    PLAN.roads.forEach(function(r){m.surface(r.x-5,r.y-5,r.w+10,r.d+10,.3,p.pavement);});
    PLAN.roads.forEach(function(r){m.surface(r.x,r.y,r.w,r.d,.6,p.road);});
    // Lane markings stop at intersections; no dashed lines run through crossings.
    roadMarkings().forEach(function(q){m.surface(q.x,q.y,q.w,q.d,.64,p.mark);});
    m.surface(-2600,183,5200,13,.8,p.pavement);m.surface(-2600,332,5200,17,.8,p.pavement);
    PLAN.parks.forEach(function(q){m.surface(q.x,q.y,q.w,q.d,.4,p.grass);});PLAN.paths.forEach(function(q){m.surface(q.x,q.y,q.w,q.d,.7,p.pavement);});
    airport(m,p);station(m,p);PLAN.buildings.forEach(function(b){building(m,b,p);});PLAN.trees.forEach(function(t){tree(m,t.x,t.y,t.size,p);});tower(m,p);bridge(m,p);
    for(var x=-1800;x<1800;x+=90){if(x>550&&x<630)continue;lamp(m,x,194,.8,p);lamp(m,x,347,.8,p);m.box(x+18,342,.8,12,3,3,p.trunk);}
    return m.toArray(p.light);
  }
  function pathAt(points,distance){var lengths=[],total=0;for(var i=1;i<points.length;i++){var a=points[i-1],b=points[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);lengths.push(d);total+=d;}var dist=Math.max(0,Math.min(distance,total));for(var j=0;j<lengths.length;j++){if(dist<=lengths[j]||j===lengths.length-1){var f=lengths[j]?dist/lengths[j]:0;return {x:points[j][0]+(points[j+1][0]-points[j][0])*f,y:points[j][1]+(points[j+1][1]-points[j][1])*f,heading:Math.atan2(points[j+1][1]-points[j][1],points[j+1][0]-points[j][0]),length:total};}dist-=lengths[j];}}
  var TAXI_OUT=[[-105,-394],[-105,-455],[-210,-455],[-210,-510]],TAXI_IN=[[-210,-510],[-210,-455],[-105,-455],[-105,-394]];
  function flightState(seconds){var t=((seconds+19)%112+112)%112,f;
    if(t<14){f=pathAt(TAXI_OUT,t/14*221);f.z=0;f.phase='taxi';}
    else if(t<26){var u=(t-14)/12;f={x:-210+330*u*u,y:-510,z:0,heading:0,phase:'takeoff-roll'};}
    else if(t<44){var a=t-26;f={x:120+55*a,y:-510,z:5*a+a*a,heading:0,phase:'climb'};}
    else if(t<55){f={x:2100,y:-510,z:350,heading:0,phase:'away'};}
    else if(t<72){var v=(t-55)/17;f={x:1100-1050*v,y:-510,z:280*Math.pow(1-v,1.4),heading:Math.PI,phase:'approach'};}
    else if(t<84){var w=(t-72)/12;f={x:50-260*(2*w-w*w),y:-510,z:0,heading:Math.PI,phase:'landing-roll'};}
    else{f=pathAt(TAXI_IN,(t-84)/28*221);f.z=0;f.phase='taxi-in';}return f;
  }
  function carModel(g,index,p){
    var c=mix(['#66878b','#9f6355','#a99f82','#637d71'][index%4],['#c2d5d1','#c78365','#dbd0b3','#92b4a4'][index%4],p.light),glass=shade(p.glass,.65),tyre=rgb('#203039'),rim=mix('#85999c','#bbc7c6',p.light);
    // Tapered bumpers and bonnet; x is the direction of travel.
    var sections=[[-6.35,2.15,1.9],[-5.25,2.65,2.55],[3.4,2.65,2.55],[6.35,2.15,2.05]];
    for(var i=1;i<sections.length;i++){var a=sections[i-1],b=sections[i];
      [-1,1].forEach(function(side){g.poly([[a[0],side*a[1],1.05],[b[0],side*b[1],1.05],[b[0],side*b[1],b[2]],[a[0],side*a[1],a[2]]],shade(c,side>0?.94:.72));});
      g.poly([[a[0],-a[1],a[2]],[b[0],-b[1],b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]]],shade(c,1.1));
    }
    [-1,1].forEach(function(end){var q=sections[end<0?0:3];g.poly([[q[0],-q[1],1.05],[q[0],q[1],1.05],[q[0],q[1],q[2]],[q[0],-q[1],q[2]]],shade(c,.83));});
    // Sloped windscreens, a painted roof and side pillars replace the old glass box.
    var wagon=index%4===1,rear=wagon?-4.8:-3.7,roofRear=wagon?-3.8:-2.2,roofFront=1.35,front=3.1,z=4.65;
    g.poly([[rear,-2.42,2.56],[rear,2.42,2.56],[roofRear,1.96,z],[roofRear,-1.96,z]],glass);
    g.poly([[front,-2.42,2.56],[front,2.42,2.56],[roofFront,1.96,z],[roofFront,-1.96,z]],glass);
    [-1,1].forEach(function(side){
      g.poly([[rear,side*2.42,2.56],[front,side*2.42,2.56],[roofFront,side*1.96,z],[roofRear,side*1.96,z]],shade(glass,side>0?1.05:.83));
      g.beam([-.65,side*2.44,2.58],[-.65,side*1.98,z],.13,c);
      g.beam([rear,side*2.44,2.58],[roofRear,side*1.98,z],.14,c);g.beam([front,side*2.44,2.58],[roofFront,side*1.98,z],.14,c);
      g.box(.25,side*2.65-.08,2.15,.7,.16,.15,rim);g.box(2.5,side*2.9-.25,2.8,.65,.5,.35,c);
    });
    g.poly([[roofRear,-1.99,z+.06],[roofFront,-1.99,z+.06],[roofFront,1.99,z+.06],[roofRear,1.99,z+.06]],shade(c,1.12));
    // Four round tyres, with sidewalls and small inset hubs, touch the road.
    [-4.15,4.15].forEach(function(x){[-1,1].forEach(function(side){var outer=[],hub=[];
      for(var j=0;j<10;j++){var a=j*Math.PI/5,b=(j+1)*Math.PI/5,A=[x+Math.cos(a)*1.08,1.1+Math.sin(a)*1.08],B=[x+Math.cos(b)*1.08,1.1+Math.sin(b)*1.08];
        g.poly([[A[0],side*2.45,A[1]],[B[0],side*2.45,B[1]],[B[0],side*2.94,B[1]],[A[0],side*2.94,A[1]]],tyre);
        outer.push([A[0],side*2.95,A[1]]);hub.push([x+Math.cos(a)*.48,side*2.98,1.1+Math.sin(a)*.48]);
      }g.poly(outer,tyre);g.poly(hub,rim);
    });});
    [-1,1].forEach(function(side){g.box(6.32,side*1.35-.45,1.6,.1,.9,.48,p.lamp);g.box(-6.43,side*1.35-.45,1.5,.1,.9,.5,p.tail);});
    g.box(6.36,-.65,1.15,.09,1.3,.38,p.mark);g.box(-6.45,-.65,1.15,.09,1.3,.38,p.mark);
  }
  function vehicle(m,x,y,z,angle,type,index,p,grade){m.at(x,y,z+.6,angle,1,function(g){
    if(grade){var base=g.transform;g.transform=function(v){var q=base(v);q[2]+=grade*v[0];return q;};}
    if(type==='car'){carModel(g,index,p);return;}
    var len=type==='tram'?38:26,h=7,c=mix(['#98b6b9','#c79b85','#d3cbaa','#95b0a5'][index%4],['#d3ded9','#dca27d','#e2d6ab','#a9c7bb'][index%4],p.light);
    g.box(-len/2,-3,1,len,6,h,c);g.box(-len/2+2,-2.5,h+1,len-5,5,1.1,c);
    for(var xx=-len/2+3;xx<len/2-2;xx+=7){g.box(xx,-3.2,3,4,.4,3,p.interior);g.box(xx,2.8,3,4,.4,3,p.interior);}
    [-1,1].forEach(function(side){g.box(-len/2+2,side*3-.6,0,3,1.2,2,rgb('#23363f'));g.box(len/2-5,side*3-.6,0,3,1.2,2,rgb('#23363f'));});
    g.box(len/2+.1,-2.5,2,.4,1,1.3,p.lamp);g.box(len/2+.1,1.5,2,.4,1,1.3,p.lamp);
  });}
  // Three independent trains use fixed tracks; only the passenger services stop.
  var TRAIN_SPECS=[{kind:'ice',name:'ICE 3',cars:8,pitch:36},{kind:'regional',name:'Doppelstock RE',cars:6,pitch:38},{kind:'freight',name:'Guterzug',cars:11,pitch:38}];
  function trainState(seconds,track){
    if(track===2){var ft=((seconds+55)%150+150)%150;return {x:-2400+ft*36,y:PLAN.tracks[2],heading:0,phase:'passing',doors:false,kind:'freight'};}
    var t=((seconds+(track?47:8))%92+92)%92,x,phase;
    if(t<25){var u=t/25;x=-1450+1600*(2*u-u*u);phase='arriving';}
    else if(t<39){x=150;phase='stopped';}
    else if(t<67){var v=(t-39)/28;x=150+1700*v*v;phase='departing';}
    else{x=1850+(t-67)*40;phase='away';}
    return {x:track?300-x:x,y:PLAN.tracks[track],heading:track?Math.PI:0,phase:phase,doors:t>26&&t<37,kind:TRAIN_SPECS[track].kind};
  }
  function wheelset(g,x,p){
    var dark=mix('#172b32','#37434a',p.light);
    g.box(x-3.6,-3.3,.5,7.2,6.6,1.8,dark);
    [-2.1,2.1].forEach(function(ax){[-1,1].forEach(function(side){var pts=[];for(var i=0;i<10;i++){var a=i*Math.PI/5;pts.push([x+ax+Math.cos(a)*1.15,side*3.8,1.1+Math.sin(a)*1.15]);}g.poly(pts,dark);g.box(x+ax-.4,side*3.85-.1,.8,.8,.2,.6,p.rail);});});
  }
  function pantograph(g,x,base,p,raised){
    var metal=shade(p.rail,.56),top=raised?22.4:base+1.2,mid=(base+top)/2;
    g.box(x-3,-2,base-.3,6,4,.6,metal);
    [-1.15,1.15].forEach(function(y){g.beam([x-2.5,y,base],[x+2.4,y,mid],.25,metal);g.beam([x+2.4,y,mid],[x-.6,y,top],.25,metal);});
    g.beam([x-.6,-3,top],[x-.6,3,top],.3,metal);
  }
  function coachShell(g,start,end,height,color,p){
    var section=[[-4,2.3],[-4,height-2],[-2.9,height],[2.9,height],[4,height-2],[4,2.3]];
    for(var i=0;i<section.length;i++){var a=section[i],b=section[(i+1)%section.length];g.poly([[start,a[0],a[1]],[end,a[0],a[1]],[end,b[0],b[1]],[start,b[0],b[1]]],shade(color,i===2?1.08:i<2?.8:.96));}
    [start,end].forEach(function(x){g.poly(section.map(function(q){return [x,q[0],q[1]];}),shade(color,.8));});
  }
  function trainLights(g,x,width,z,tail,p){var color=tail?p.tail:p.lamp;[-1,1].forEach(function(s){g.box(x,s*width-.5,z,.35,1,.65,color);});if(!tail)g.box(x-.9,-.4,z+2.6,.35,.8,.65,p.lamp);}
  function gangway(g,x,p){g.box(x,-2.7,3,2.2,5.4,5.5,shade(p.rail,.42));}
  function carriageWindows(g,start,end,levels,p){
    [-1,1].forEach(function(side){levels.forEach(function(z){for(var x=start;x<end;x+=5.1)g.box(x,side*4-.08,z,3.7,.16,2.25,p.interior);});});
  }
  function coachDoors(g,x,p,opened,side,red,height){
    [-1,1].forEach(function(s){var y=s*4-.09,open=opened&&s===side;
      g.box(x,y,2.8,2.8,.18,height,open?shade(p.glass,.38):shade(p.wall,.8));
      if(open){g.box(x-.8,y+s*.08,3,.8,.2,height,red);g.box(x+2.8,y+s*.08,3,.8,.2,height,red);}
      else g.box(x+.55,y+s*.11,5,1.7,.18,2.1,p.glass);
    });
  }
  function iceCoach(g,cx,end,p,f){g.at(cx,0,0,end===-1?Math.PI:0,1,function(m){
    var body=mix('#b9ccce','#f2f1e7',p.light),red=mix('#af5250','#d84f49',p.light),isEnd=end!==0,front=isEnd?11:17,side=(f.heading? -1:1)*(end===-1?-1:1);
    coachShell(m,-17,front,10.2,body,p);wheelset(m,-10,p);wheelset(m,8,p);
    [-1,1].forEach(function(s){m.box(-17,s*4-.09,4.5,front+17,.18,.85,red);});
    carriageWindows(m,-11,isEnd?5:12,[6.2],p);coachDoors(m,-15.2,p,f.doors,side,body,5.7);if(!isEnd)coachDoors(m,13,p,f.doors,side,body,5.7);
    m.box(-8,-2.4,10.2,14,4.8,.45,p.roof);gangway(m,-19.1,p);
    if(isEnd){
      var rings=[[11,4,10.2,2.3],[17,3.5,8,2.3],[24,.9,4.8,2.9],[25,.35,3.8,3.1]];
      for(var i=0;i<rings.length-1;i++){var a=rings[i],b=rings[i+1];m.poly([[a[0],-a[1],a[3]],[b[0],-b[1],b[3]],[b[0],-b[1],b[2]],[a[0],-a[1],a[2]]],shade(body,.82));m.poly([[a[0],a[1],a[3]],[b[0],b[1],b[3]],[b[0],b[1],b[2]],[a[0],a[1],a[2]]],body);m.poly([[a[0],-a[1],a[2]],[b[0],-b[1],b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]]],shade(body,1.04));}
      m.poly([[12,-2.9,9.9],[16.4,-2.7,8.4],[16.4,2.7,8.4],[12,2.9,9.9]],p.glass);trainLights(m,23.7,1,3.6,end===-1,p);
    }
    signText(m,'ICE',-6,4.16,4.1,.27,shade(p.rail,.65));
  });}
  function locomotive(g,cx,p,f,number){g.at(cx,0,0,0,1,function(m){
    var red=mix('#a84641','#c94e45',p.light);coachShell(m,-15,15,11.8,red,p);wheelset(m,-9,p);wheelset(m,9,p);
    m.box(-9,-3,11.8,18,6,.8,p.roof);m.box(-7,-3.2,2,14,6.4,2,shade(p.rail,.42));
    [-1,1].forEach(function(s){m.box(-12,s*4-.12,7.7,4,.24,2.3,p.glass);m.box(8,s*4-.12,7.7,4,.24,2.3,p.glass);m.box(-3,s*4-.13,4.3,7,.26,2.2,p.mark);signText(m,number,-1,4.19,5.9,.23,red);for(var v=-5;v<7;v+=1.5)m.box(v,s*4-.11,8.1,.7,.22,2.6,shade(red,.65));});
    m.box(15,-3,7.5,.4,6,2.8,p.glass);m.box(15,-4,3.3,.4,8,1.2,p.mark);trainLights(m,15.5,2.7,4.9,false,p);
    pantograph(m,6,12.7,p,true);pantograph(m,-7,12.7,p,false);m.box(-20,-.6,2,5,1.2,1,shade(p.rail,.42));
  });}
  function doubleDeck(g,cx,tail,p,f){g.at(cx,0,0,0,1,function(m){
    var red=mix('#a84641','#ce5248',p.light);coachShell(m,-17,17,14.2,red,p);wheelset(m,-11,p);wheelset(m,11,p);
    carriageWindows(m,-9,9,[4.3,9.2],p);[-1,1].forEach(function(side){m.box(-17,side*4-.11,7.7,34,.22,.55,p.mark);});
    coachDoors(m,-15,p,f.doors,f.heading?-1:1,red,6.3);coachDoors(m,12.2,p,f.doors,f.heading?-1:1,red,6.3);
    m.box(-10,-2.4,14.2,20,4.8,.7,p.roof);gangway(m,-19,p);m.box(17,-.6,2,3,1.2,1,shade(p.rail,.42));
    if(tail){m.box(-17.3,-3,8.5,.4,6,2.7,p.glass);m.at(0,0,0,Math.PI,1,function(k){trainLights(k,17.5,2.7,4.3,true,p);});}
    signText(m,'RE',-3,4.18,3.6,.29,p.mark);
  });}
  function tankBody(g,x0,x1,z,r,c){
    var ends=[[],[]];for(var i=0;i<12;i++){var a=i*Math.PI/6,b=(i+1)*Math.PI/6,A=[Math.cos(a)*r,z+Math.sin(a)*r],B=[Math.cos(b)*r,z+Math.sin(b)*r];g.poly([[x0,A[0],A[1]],[x1,A[0],A[1]],[x1,B[0],B[1]],[x0,B[0],B[1]]],shade(c,.84+.12*Math.sin(a)));ends[0].push([x0,A[0],A[1]]);ends[1].push([x1,A[0],A[1]]);}g.poly(ends[0],shade(c,.8));g.poly(ends[1],c);
  }
  function freightWagon(g,cx,index,p){g.at(cx,0,0,0,1,function(m){
    var frame=mix('#554e46','#877762',p.light);m.box(-17,-4,2,34,8,1.3,frame);wheelset(m,-11,p);wheelset(m,11,p);m.box(-19,-.6,2,2,1.2,1,shade(p.rail,.5));m.box(17,-.6,2,3,1.2,1,shade(p.rail,.5));
    if(index%4===2){
      tankBody(m,-14,14,7,3.6,mix('#8eaaa8','#d0d5c5',p.light));m.box(-3,-1,10.6,6,2,.6,p.rail);m.box(5,3.7,5,2,.3,1,rgb('#cf8e51'));for(var rung=3.3;rung<11;rung+=1.5)m.beam([-1,3.9,rung],[1,3.9,rung],.17,p.rail);
      [-1,1].forEach(function(x){m.beam([x,3.9,3.3],[x,3.9,10.6],.2,p.rail);m.beam([x,3.9,10.6],[x,1,11],.2,p.rail);});
    }else if(index%4===3){
      m.box(-16,-4,3.3,32,8,3.6,frame);m.surface(-15,-3.2,30,6.4,7,shade(p.rail,.52));for(var load=-13;load<14;load+=5)m.box(load,-2.5,7,4,5,1.1,shade(p.rail,.65));
    }else{
      var c=mix(['#875f4f','#3f7176','#52647b'][index%3],['#b16b50','#518a8b','#697f9b'][index%3],p.light);m.box(-15.5,-3.8,3.3,31,7.6,7.7,c);
      for(var rib=-14;rib<15;rib+=2.6){m.box(rib,-3.95,3.6,.5,.2,7.1,shade(c,.7));m.box(rib,3.75,3.6,.5,.2,7.1,shade(c,.8));}
      m.box(-15.7,-3.5,4,.25,7,6.4,shade(c,.75));
    }
  });}
  function shunter(g,p){
    var red=mix('#984c43','#ce604c',p.light),dark=shade(p.rail,.4);
    g.box(-13,-4,2,26,8,1.5,dark);wheelset(g,-8,p);wheelset(g,8,p);
    g.box(-3,-3.3,3.5,15,6.6,4.6,red);g.box(-10,-3.5,3.5,7,7,9.5,red);
    [-1,1].forEach(function(side){g.box(-9.5,side*3.55-.08,9,6,.16,2.5,p.glass);g.box(-11.8,side*3.55-.08,4,1.3,.16,2.8,p.mark);
      for(var rib=4;rib<10;rib+=1.3)g.box(rib,side*3.35-.08,4.5,.55,.16,2.4,dark);
      g.beam([-12,side*4,4],[-12,side*4,7],.16,p.mark);g.beam([12,side*4,4],[12,side*4,7],.16,p.mark);g.beam([-12,side*4,7],[-10,side*4,7],.16,p.mark);g.beam([1,side*4,7],[12,side*4,7],.16,p.mark);
    });
    g.box(-10.2,-2.8,9,.2,5.6,2.5,p.glass);g.box(-2.9,-2.8,9,.2,5.6,2.5,p.glass);g.box(-11,-4,13,9,8,1,p.roof);g.box(4,-.5,8.1,1,1,3,dark);
    [-1,1].forEach(function(end){g.box(end>0?13:-16,-.6,2,3,1.2,1,dark);[-2.8,2.8].forEach(function(y){g.box(end>0?13:-13.3,y-.45,4,.3,.9,.7,p.lamp);});});
  }
  // Arc-length samples keep every wagon on the curved rails. Only three small
  // cached models change pose; no train mesh is rebuilt in the animation loop.
  var SHUNT_PATHS=[[],[]];
  [0,1].forEach(function(route){var distance=0,previous=null;
    function add(x,y,heading){if(previous)distance+=Math.hypot(x-previous.x,y-previous.y);var point={x:x,y:y,heading:heading,distance:distance};SHUNT_PATHS[route].push(point);previous=point;}
    for(var x=370;x<=575;x+=5)add(x,-145,0);
    if(route){for(var i=1;i<=54;i++){var f=railPoint(PLAN.railway.sidings[1],i/54);add(f.x,f.y,f.heading);}for(var x=715;x<=850;x+=5)add(x,-112,0);}
    else for(var x=580;x<=850;x+=5)add(x,-145,0);
  });
  function shuntState(seconds,index){
    var t=((seconds%224)+224)%224,distance=370,direction=0,phase='stopped',route=t>=56&&t<168?1:0;
    function move(a,b,start,end){var u=(t-start)/(end-start);distance=a+(b-a)*u*u*(3-2*u);direction=b>a?1:-1;phase=direction>0?'pushing':'pulling';}
    if(t>=8&&t<52)move(370,50,8,52);
    else if(t>=52&&t<60){distance=50;phase='points';}
    else if(t>=60&&t<104)move(50,370,60,104);
    else if(t>=120&&t<164)move(370,50,120,164);
    else if(t>=164&&t<172){distance=50;phase='points';}
    else if(t>=172&&t<216)move(50,370,172,216);
    var target=distance+[0,34,72][index],points=SHUNT_PATHS[route],lo=0,hi=points.length-1;
    while(hi-lo>1){var mid=(lo+hi)>>1;if(points[mid].distance<target)lo=mid;else hi=mid;}
    var a=points[lo],b=points[hi],u=(target-a.distance)/(b.distance-a.distance);
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:2.1,heading:a.heading+(b.heading-a.heading)*u,route:route,distance:target,direction:direction,phase:phase};
  }
  function train(m,f,p,index){m.at(f.x,f.y,2.1,f.heading,1,function(g){
    if(index===0){for(var i=0;i<8;i++)iceCoach(g,126-i*36,i===0?1:i===7?-1:0,p,f);pantograph(g,90,10.8,p,true);pantograph(g,-90,10.8,p,false);}
    else if(index===1){locomotive(g,95,p,f,'146');for(var j=0;j<5;j++)doubleDeck(g,57-j*38,j===4,p,f);}
    else{locomotive(g,190,p,f,'185');for(var k=0;k<10;k++)freightWagon(g,152-k*38,f.freightKind===0?k%2:f.freightKind===1?2:f.freightKind===2?3:k,p);g.at(-207,0,0,Math.PI,1,function(end){trainLights(end,0,2.8,3.4,true,p);});}
  });}
  function signals(m,t,p){
    [0,1,2].forEach(function(track){var f=trainState(t,track),reverse=track===1,x=reverse?-205:370,y=PLAN.tracks[track]+(reverse?-10:10),clear=track===2||f.phase==='departing'||f.phase==='away';
      m.box(x-.55,y-.55,0,1.1,1.1,15,p.rail);m.box(x-2,y-.8,14,4,1.6,7,shade(p.rail,.3));
      m.box(x-.75,y+.85,clear?15.4:18.7,1.5,.2,1.5,clear?rgb('#8bd390'):rgb('#f27a62'));
      m.box(x-.5,y+.9,3.5,1,.2,2,p.mark);
    });
  }
  function boat(m,x,y,index,p){m.at(x,y,-4.2,index%2?Math.PI:0,1,function(g){var len=index%2?35:48,c=mix('#92abae','#e7e5cf',p.light);var hull=[[-len/2,-5,0],[len/2-4,-5,0],[len/2+5,0,1],[len/2-4,5,0],[-len/2,5,0]];g.poly(hull,shade(c,.9));for(var edge=0;edge<hull.length;edge++){var a=hull[edge],b=hull[(edge+1)%hull.length];g.poly([a,b,[b[0]*.94,b[1]*.75,-1.5],[a[0]*.94,a[1]*.75,-1.5]],shade(c,.65));}g.box(-len/2+3,-4,0,len-8,8,3,c);g.box(-len/2+8,-3,3,len-20,6,4,p.wall);g.box(-len/2+10,3.1,4,len-24,.3,2,p.glass);g.box(-len/2+9,-3,7,len-22,6,1,p.roof);g.surface(-len/2-16,-3,12,.7,-.75,p.wave);g.surface(-len/2-19,3,15,.7,-.75,p.wave);});}
  function person(m,x,y,z,i,t,p,wet){var c=mix(['#bd8b70','#81a5a6','#b1746e','#b4b393','#8693b5'][i%5],['#d9ad83','#99c4bf','#cf8c7f','#ded0a4','#a7b4d1'][i%5],p.light),step=Math.sin(t*5+i)*.8;m.box(x-1,y-.6,z+2,2,1.5,3.5,c);m.box(x-.8,y-.6,z+5.6,1.6,1.6,1.6,mix('#bda58c','#e1bc96',p.light));m.beam([x-.5,y,z+2],[x-1,y+step,z],.4,shade(p.wall,.6));m.beam([x+.5,y,z+2],[x+1,y-step,z],.4,shade(p.wall,.6));if(wet&&i%3===0){var ux=x+1.8,uy=y+.5;for(var a=0;a<8;a++){var r=a*Math.PI/4,q=(a+1)*Math.PI/4;m.poly([[ux,uy,z+8.6],[ux+Math.cos(r)*3.4,uy+Math.sin(r)*3.4,z+7.2],[ux+Math.cos(q)*3.4,uy+Math.sin(q)*3.4,z+7.2]],shade(c,.86+a*.018));}m.beam([ux,uy,z+3.8],[ux,uy,z+8.6],.18,p.rail);m.beam([x+.7,y,z+4.3],[ux,uy,z+4.1],.32,c);}}
  var BRIDGE_ROUTE=[[-2200,-24],[568,-24]];
  for(var turn=1;turn<=12;turn++){var a=-Math.PI/2+turn*Math.PI/24;BRIDGE_ROUTE.push([568+14*Math.cos(a),-10+14*Math.sin(a)]);}
  BRIDGE_ROUTE.push([582,624]);
  for(var turn2=1;turn2<=12;turn2++){var a2=Math.PI-turn2*Math.PI/24;BRIDGE_ROUTE.push([596+14*Math.cos(a2),624+14*Math.sin(a2)]);}
  BRIDGE_ROUTE.push([2300,638]);var ROUTE_LEN=pathAt(BRIDGE_ROUTE,0).length;
  function bridgeVehicleState(t,index){return pathAt(BRIDGE_ROUTE,((t*18+index*ROUTE_LEN/8)%ROUTE_LEN+ROUTE_LEN)%ROUTE_LEN);}
  function boatState(t,index){return {x:((t*(index%2?-9:8)+index*650+12000)%3600+3600)%3600-1800,y:index%2?226:294,heading:index%2?Math.PI:0};}
  function pedestrianState(t,index,zone){
    if(zone==='platform')return {x:20+(index%17)*18,y:index%2?-172.4:-198.2,z:3.5};
    if(zone==='forecourt')return {x:-130+index*19+Math.sin(t*.3+index)*4,y:index%2?-78:-88,z:.5};
    return {x:((index*43+t*(index%2?2:-2)+10000)%2700+2700)%2700-1350,y:index%3===0?(index%2?339:336):(index%2?189:186),z:.8};
  }
  function dynamicScene(t,p,kind){var m=new Mesh(),wet=/rain|sleet|storm/.test(kind);
    for(var water=0;water<120;water++){var x=-2200+(water*113)%4400+Math.sin(t*.7+water)*3,y=211+(water*17)%111;m.surface(x,y,-water%3+9,.55,-4.7,p.wave);}
    if(wet){for(var ripple=0;ripple<90;ripple++){var phase=(t*1.35+ripple*.317)%1,rx=-1900+(ripple*173)%3800,ry=211+(ripple*37)%106,rr=.8+phase*3.8,col=mix(p.water,p.wave,(1-phase)*.85);for(var seg=0;seg<8;seg++){var aa=seg*Math.PI/4,bb=(seg+1)*Math.PI/4;m.beam([rx+Math.cos(aa)*rr,ry+Math.sin(aa)*rr,-4.65],[rx+Math.cos(bb)*rr,ry+Math.sin(bb)*rr,-4.65],.18,col);}}}
    for(var i=0;i<5;i++){var ship=boatState(t,i);boat(m,ship.x,ship.y,i,p);}
    [164,176,424,436,-38].forEach(function(y,lane){var reverse=!(lane%2),amount=lane<4?13:8;for(var car=0;car<amount;car++){var x=((t*(reverse?-16:16)+car*4400/amount+15000)%4400)-2200;vehicle(m,x,y,0,reverse?Math.PI:0,car%7===0?'bus':'car',car,p);}});
    for(var cross=0;cross<8;cross++){var f=bridgeVehicleState(t,cross);vehicle(m,f.x,f.y,Math.abs(f.x-582)<1?bridgeZ(f.y):0,f.heading,'car',cross,p,Math.abs(f.x-582)<1?(bridgeZ(f.y+.1)-bridgeZ(f.y-.1))/.2:0);}
    for(var pedestrian=0;pedestrian<138;pedestrian++){var walker=pedestrianState(t,pedestrian,'river');person(m,walker.x,walker.y,walker.z,pedestrian,t,p,wet);}
    for(var passenger=0;passenger<24;passenger++){var visitor=pedestrianState(t,passenger,'forecourt');person(m,visitor.x,visitor.y,visitor.z,passenger+200,t,p,wet);}
    for(var tr=0;tr<3;tr++){var tf=trainState(t,tr);train(m,tf,p,tr);}
    for(var sh=0;sh<3;sh++){var sf=shuntState(t,sh);m.at(sf.x,sf.y,sf.z,sf.heading,1,function(g){if(sh===0)shunter(g,p);else freightWagon(g,0,sh,p);});}
    yardPoints(m,p,!!shuntState(t,0).route);
    signals(m,t,p);
    for(var onPlatform=0;onPlatform<34;onPlatform++){var waiting=pedestrianState(t,onPlatform,'platform');person(m,waiting.x,waiting.y,waiting.z,onPlatform+250,t*.15,p,wet);}
    var f=flightState(t);if(f.phase!=='away')aircraft(m,f.x,f.y,f.z,f.heading,.92,p);
    return m.toArray(p.light);
  }
  // Build geometry once per light/weather palette. Animation changes only poses.
  // The original mesh API remains available for geometric regression tests.
  function createMotion(p,kind){
    var models={},instances=[],wet=/rain|sleet|storm/.test(kind),extra=new Mesh();
    function model(id,draw){var m=new Mesh();draw(m);models[id]=m.toArray(p.light);}
    function actor(id,group,index){var a={model:id,group:group,index:index,x:0,y:0,z:0,angle:0,grade:0,visible:true};instances.push(a);return a;}
    for(var color=0;color<4;color++){
      model('car'+color,function(m){vehicle(m,0,0,0,0,'car',color,p);});
      model('bus'+color,function(m){vehicle(m,0,0,0,0,'bus',color,p);});
    }
    for(var ship=0;ship<2;ship++)model('ship'+ship,function(m){boat(m,0,0,ship,p);});
    for(var personId=0;personId<15;personId++)for(var pose=0;pose<2;pose++)model('person'+personId+'-'+pose,function(m){person(m,0,0,0,personId,pose*Math.PI/5,p,wet);});
    for(var tr=0;tr<3;tr++)for(var doors=0;doors<(tr===2?1:2);doors++)model('train'+tr+'-'+doors,function(m){train(m,{x:0,y:0,heading:tr===1?Math.PI:0,doors:!!doors},p,tr);});
    for(var point=0;point<2;point++)model('yard-points'+point,function(m){yardPoints(m,p,!!point);});
    model('shunter',function(m){shunter(m,p);});
    for(var wagon=1;wagon<3;wagon++)model('shunt-wagon'+wagon,function(m){freightWagon(m,0,wagon,p);});
    model('plane-ground',function(m){aircraft(m,0,0,0,0,.92,p,true);});
    model('plane-air',function(m){aircraft(m,0,0,0,0,.92,p,false);});
    for(var sig=0;sig<3;sig++)for(var green=0;green<2;green++)model('signal'+sig+'-'+green,function(m){
      var x=sig===1?-205:370,y=PLAN.tracks[sig]+(sig===1?-10:10);
      m.box(x-.55,y-.55,0,1.1,1.1,15,p.rail);m.box(x-2,y-.8,14,4,1.6,7,shade(p.rail,.3));
      m.box(x-.75,y+.85,green?15.4:18.7,1.5,.2,1.5,green?rgb('#8bd390'):rgb('#f27a62'));m.box(x-.5,y+.9,3.5,1,.2,2,p.mark);
    });
    // Waiting passengers and fine water details do not need per-frame geometry.
    for(var water=0;water<120;water++)extra.surface(-2200+(water*113)%4400,211+(water*17)%111,9-water%3,.55,-4.7,p.wave);
    if(wet)for(var ring=0;ring<36;ring++){
      var rx=-1900+(ring*173)%3800,ry=211+(ring*37)%106,r=1.3+ring%3*.7;
      for(var seg=0;seg<8;seg++){var a=seg*Math.PI/4,b=(seg+1)*Math.PI/4;extra.beam([rx+Math.cos(a)*r,ry+Math.sin(a)*r,-4.65],[rx+Math.cos(b)*r,ry+Math.sin(b)*r,-4.65],.16,mix(p.water,p.wave,.45));}
    }
    ['forecourt','platform'].forEach(function(zone){for(var i=0;i<(zone==='forecourt'?24:34);i++){var f=pedestrianState(0,i,zone);person(extra,f.x,f.y,f.z,i+(zone==='forecourt'?200:250),0,p,wet);}});
    for(var i=0;i<5;i++)actor('ship'+i%2,'ship',i);
    [164,176,424,436,-38].forEach(function(y,lane){var amount=lane<4?13:8;for(var i=0;i<amount;i++){var a=actor((i%7===0?'bus':'car')+i%4,'road',i);a.y=y;a.reverse=!(lane%2);a.amount=amount;a.angle=a.reverse?Math.PI:0;}});
    for(var i=0;i<8;i++)actor('car'+i%4,'bridge',i);
    for(var i=0;i<138;i++)actor('person'+i%15+'-0','person',i);
    for(var i=0;i<3;i++){actor('train'+i+'-0','train',i);actor('signal'+i+'-0','signal',i);}
    actor('yard-points0','points',0);
    for(var sh=0;sh<3;sh++)actor(sh?'shunt-wagon'+sh:'shunter','shunt',sh);
    actor('plane-ground','plane',0);
    var city=staticScene(p),staticMesh=new Float32Array(city.length+extra.v.length);staticMesh.set(city);staticMesh.set(extra.toArray(p.light),city.length);
    function update(t){
      for(var i=0;i<instances.length;i++){
        var a=instances[i],f;
        if(a.group==='road')a.x=((t*(a.reverse?-16:16)+a.index*4400/a.amount+15000)%4400)-2200;
        else if(a.group==='ship'){f=boatState(t,a.index);a.x=f.x;a.y=f.y;}
        else if(a.group==='person'){f=pedestrianState(t,a.index,'river');a.x=f.x;a.y=f.y;a.z=f.z;a.model='person'+a.index%15+'-'+(Math.floor(t*2.5+a.index)%2);}
        else if(a.group==='bridge'){f=bridgeVehicleState(t,a.index);var on=Math.abs(f.x-582)<1;a.x=f.x;a.y=f.y;a.z=on?bridgeZ(f.y):0;a.angle=f.heading;a.grade=on?(bridgeZ(f.y+.1)-bridgeZ(f.y-.1))/.2:0;}
        else if(a.group==='train'){f=trainState(t,a.index);a.x=f.x;a.y=f.y;a.model='train'+a.index+'-'+(f.doors?1:0);}
        else if(a.group==='points')a.model='yard-points'+shuntState(t,0).route;
        else if(a.group==='shunt'){f=shuntState(t,a.index);a.x=f.x;a.y=f.y;a.z=f.z;a.angle=f.heading;}
        else if(a.group==='signal'){f=trainState(t,a.index);a.model='signal'+a.index+'-'+(a.index===2||f.phase==='departing'||f.phase==='away'?1:0);}
        else {f=flightState(t);a.x=f.x;a.y=f.y;a.z=f.z;a.angle=f.heading;a.visible=f.phase!=='away';a.model=f.z<70?'plane-ground':'plane-air';}
      }
      return instances;
    }
    update(0);return {models:models,staticMesh:staticMesh,instances:instances,update:update};
  }
  return {Mesh:Mesh,emit:emit,carModel:carModel,shuntState:shuntState,shunter:shunter,railPoint:railPoint,portalFront:portalFront,mix:mix,rgb:rgb,palette:palette,plan:PLAN,overlap:overlap,bridgeZ:bridgeZ,pathAt:pathAt,flightState:flightState,trainState:trainState,trainSpecs:TRAIN_SPECS,wing:WING,roadMarkings:roadMarkings,infoSign:infoSign,bridgeVehicleState:bridgeVehicleState,boatState:boatState,pedestrianState:pedestrianState,staticScene:staticScene,dynamicScene:dynamicScene,createMotion:createMotion,assets:{train:train,vehicle:vehicle,boat:boat,aircraft:aircraft,person:person,freightWagon:freightWagon,railPath:railPath,bufferStop:bufferStop,pointsDrive:pointsDrive,signText:signText,clockFace:clockFace}};
}));

