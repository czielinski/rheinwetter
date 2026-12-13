(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CityRenderer=factory();}(typeof window!=='undefined'?window:this,function(){
  'use strict';
  // Screen projection and depth share one world coordinate system. The viewing
  // direction is perpendicular to both screen axes: [1, 1, .86].
  function view(w,h){var scale=Math.max(w/1600,h/1000),ox=(w-1600*scale)/2,oy=(h-1000*scale)/2;if(w/h<1){scale=h/1000;ox=w*.62-1000*scale;}return {w:w,h:h,scale:scale,ox:ox,oy:oy};}
  function project(x,y,z,v){return [(610+.88*(x-y))*v.scale+v.ox,(280+.43*(x+y)-z)*v.scale+v.oy,x+y+.86*z];}
  function bounds(mesh){
    var lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(var i=0;i<mesh.length;i+=6)for(var j=0;j<3;j++){lo[j]=Math.min(lo[j],mesh[i+j]);hi[j]=Math.max(hi[j],mesh[i+j]);}
    return {cx:(lo[0]+hi[0])/2,cy:(lo[1]+hi[1])/2,cz:(lo[2]+hi[2])/2,rx:(hi[0]-lo[0])/2,ry:(hi[1]-lo[1])/2,rz:(hi[2]-lo[2])/2};
  }
  function screenBounds(b,a,v){
    var co=Math.cos(a.angle||0),si=Math.sin(a.angle||0),grade=a.grade||0;
    var xx=.88*(co-si),xy=.88*(-si-co),yx=.43*(co+si)-grade,yy=.43*(co-si);
    var x=(610+.88*(a.x-a.y)+xx*b.cx+xy*b.cy)*v.scale+v.ox,y=(280+.43*(a.x+a.y)-a.z+yx*b.cx+yy*b.cy-b.cz)*v.scale+v.oy;
    var rx=(Math.abs(xx)*b.rx+Math.abs(xy)*b.ry)*v.scale+2,ry=(Math.abs(yx)*b.rx+Math.abs(yy)*b.ry+b.rz)*v.scale+2;
    return {x:x-rx,y:y-ry,w:rx*2,h:ry*2};
  }
  function visible(b,a,v){var q=screenBounds(b,a,v);return q.x<v.w&&q.y<v.h&&q.x+q.w>0&&q.y+q.h>0;}
  function GPU(canvas){
    var gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:false,antialias:true,depth:true});if(!gl)throw new Error('WebGL unavailable');this.gl=gl;this.canvas=canvas;
    var vs='attribute vec3 a_position;attribute vec3 a_color;uniform vec2 u_size;uniform vec3 u_view;uniform vec3 u_origin;uniform vec3 u_basis;varying vec3 v_color;void main(){vec3 p=vec3(a_position.x*u_basis.x-a_position.y*u_basis.y,a_position.x*u_basis.y+a_position.y*u_basis.x,a_position.z+u_basis.z*a_position.x)+u_origin;float x=(610.0+.88*(p.x-p.y))*u_view.x+u_view.y;float y=(280.0+.43*(p.x+p.y)-p.z)*u_view.x+u_view.z;gl_Position=vec4(x/u_size.x*2.0-1.0,1.0-y/u_size.y*2.0,-(p.x+p.y+.86*p.z)/8192.0,1.0);v_color=a_color;}',fs='precision mediump float;varying vec3 v_color;void main(){gl_FragColor=vec4(v_color,1.0);}';
    function shader(type,text){var sh=gl.createShader(type);gl.shaderSource(sh,text);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;}
    var pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vs));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);this.program=pr;this.pos=gl.getAttribLocation(pr,'a_position');this.col=gl.getAttribLocation(pr,'a_color');this.size=gl.getUniformLocation(pr,'u_size');this.camera=gl.getUniformLocation(pr,'u_view');this.origin=gl.getUniformLocation(pr,'u_origin');this.basis=gl.getUniformLocation(pr,'u_basis');this.staticBuffer=gl.createBuffer();this.dynamicBuffer=gl.createBuffer();this.count=0;this.models={};gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.clearColor(.08,.16,.19,1);
  }
  GPU.prototype.setStatic=function(mesh){var gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);this.count=mesh.length/6;};
  GPU.prototype.drawBuffer=function(buffer,count){var gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(this.pos);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(this.col);gl.vertexAttribPointer(this.col,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,count);};
  GPU.prototype.begin=function(){var gl=this.gl,v=view(this.canvas.width,this.canvas.height);gl.viewport(0,0,v.w,v.h);gl.uniform2f(this.size,v.w,v.h);gl.uniform3f(this.camera,v.scale,v.ox,v.oy);gl.uniform3f(this.origin,0,0,0);gl.uniform3f(this.basis,1,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawBuffer(this.staticBuffer,this.count);return v;};
  GPU.prototype.render=function(dynamic){var gl=this.gl;this.begin();gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,dynamic,gl.DYNAMIC_DRAW);this.drawBuffer(this.dynamicBuffer,dynamic.length/6);};
  GPU.prototype.setScene=function(mesh,models){
    var gl=this.gl;this.setStatic(mesh);Object.keys(this.models).forEach(function(k){gl.deleteBuffer(this.models[k].buffer);},this);this.models={};
    Object.keys(models).forEach(function(k){var buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,models[k],gl.STATIC_DRAW);this.models[k]={buffer:buffer,count:models[k].length/6,bounds:bounds(models[k])};},this);
  };
  GPU.prototype.renderActors=function(actors){
    var gl=this.gl,v=this.begin(),draws=0;
    for(var i=0;i<actors.length;i++){var a=actors[i],m=this.models[a.model];if(!a.visible||!visible(m.bounds,a,v))continue;
      gl.uniform3f(this.origin,a.x,a.y,a.z);gl.uniform3f(this.basis,Math.cos(a.angle),Math.sin(a.angle),a.grade);this.drawBuffer(m.buffer,m.count);draws++;
    }this.draws=draws;
  };
  // Exact depth-buffer fallback for devices without WebGL. Cache static color
  // AND static depth; moving objects are tested against the same depth values.
  var LITTLE_ENDIAN=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
  function raster(mesh,v,pixels,depth,offset){
    offset=offset||0;var w=v.w,h=v.h,scale=v.scale,ox=v.ox,oy=v.oy,colors=new Uint32Array(pixels.buffer,pixels.byteOffset,pixels.byteLength/4);
    // Scalar projection avoids three temporary arrays per triangle. One native
    // RGBA write replaces four byte stores, preserving the existing depth math.
    for(var i=0;i<mesh.length;i+=18){
      var x=mesh[i]+offset,y=mesh[i+1],z=mesh[i+2],ax=(610+.88*(x-y))*scale+ox,ay=(280+.43*(x+y)-z)*scale+oy,az=x+y+.86*z;
      x=mesh[i+6]+offset;y=mesh[i+7];z=mesh[i+8];var bx=(610+.88*(x-y))*scale+ox,by=(280+.43*(x+y)-z)*scale+oy,bz=x+y+.86*z;
      x=mesh[i+12]+offset;y=mesh[i+13];z=mesh[i+14];var cx=(610+.88*(x-y))*scale+ox,cy=(280+.43*(x+y)-z)*scale+oy,cz=x+y+.86*z;
      var den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.00001)continue;
      var x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));if(x0>x1||y0>y1)continue;
      var red=Math.round(mesh[i+3]*255),green=Math.round(mesh[i+4]*255),blue=Math.round(mesh[i+5]*255),packed=LITTLE_ENDIAN?(255<<24|blue<<16|green<<8|red):(red<<24|green<<16|blue<<8|255),uDx=(by-cy)/den,vDx=(cy-ay)/den;
      for(var Y=y0;Y<=y1;Y++){var u=((by-cy)*(x0+.5-cx)+(cx-bx)*(Y+.5-cy))/den,q=((cy-ay)*(x0+.5-cx)+(ax-cx)*(Y+.5-cy))/den;
        for(var X=x0;X<=x1;X++,u+=uDx,q+=vDx){var r=1-u-q;if(u<-.00001||q<-.00001||r<-.00001)continue;var Z=u*az+q*bz+r*cz,n=Y*w+X;if(Z<=depth[n])continue;depth[n]=Z;colors[n]=packed;}
      }
    }
  }
  // A sprite carries per-pixel depth as well as colour. Translating it preserves
  // the same depth test as the full mesh, including trains behind roofs/bridges.
  function bakeSprite(mesh,scale,angle,grade){
    var co=Math.cos(angle),si=Math.sin(angle),posed=new Float32Array(mesh.length),minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(var i=0;i<mesh.length;i+=6){var x=mesh[i]*co-mesh[i+1]*si,y=mesh[i]*si+mesh[i+1]*co,z=mesh[i+2]+grade*mesh[i];
      posed[i]=x;posed[i+1]=y;posed[i+2]=z;posed[i+3]=mesh[i+3];posed[i+4]=mesh[i+4];posed[i+5]=mesh[i+5];
      var sx=.88*(x-y)*scale,sy=(.43*(x+y)-z)*scale;minX=Math.min(minX,sx);minY=Math.min(minY,sy);maxX=Math.max(maxX,sx);maxY=Math.max(maxY,sy);
    }
    minX=Math.floor(minX)-1;minY=Math.floor(minY)-1;var w=Math.ceil(maxX)-minX+2,h=Math.ceil(maxY)-minY+2;
    var pixels=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h);depth.fill(-Infinity);
    raster(posed,{w:w,h:h,scale:scale,ox:-610*scale-minX,oy:-280*scale-minY},pixels,depth);
    var count=0;for(var i=0;i<depth.length;i++)if(depth[i]>-Infinity)count++;
    var sprite={x:minX,y:minY,w:w,h:h,px:new Int16Array(count),py:new Int16Array(count),colors:new Uint32Array(count),depth:new Float32Array(count),count:count},packed=new Uint32Array(pixels.buffer),n=0;
    for(var i=0;i<depth.length;i++)if(depth[i]>-Infinity){sprite.px[n]=i%w;sprite.py[n]=Math.floor(i/w);sprite.colors[n]=packed[i];sprite.depth[n++]=depth[i];}
    return sprite;
  }
  function blitSprite(sprite,a,v,colors,depth){
    var x=Math.round((610+.88*(a.x-a.y))*v.scale+v.ox)+sprite.x,y=Math.round((280+.43*(a.x+a.y)-a.z)*v.scale+v.oy)+sprite.y,z=a.x+a.y+.86*a.z;
    var inside=x>=0&&y>=0&&x+sprite.w<=v.w&&y+sprite.h<=v.h;
    for(var i=0;i<sprite.count;i++){
      var X=x+sprite.px[i],Y=y+sprite.py[i];if(!inside&&(X<0||Y<0||X>=v.w||Y>=v.h))continue;
      var j=Y*v.w+X,d=sprite.depth[i]+z;if(d<=depth[j])continue;depth[j]=d;colors[j]=sprite.colors[i];
    }
  }
  function CPU(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.mesh=null;this.key='';this.name='software';this.models={};this.sprites={};this.spritePixels=0;this.tick=0;}
  CPU.prototype.setStatic=function(mesh){this.mesh=mesh;this.key='';};
  CPU.prototype.setScene=function(mesh,models){this.setStatic(mesh);this.worldKey='';this.worldGeneration=(this.worldGeneration||0)+1;this.worldPending=null;this.worldReady=null;this.sprites={};this.spritePixels=0;this.models={};Object.keys(models).forEach(function(k){this.models[k]={mesh:models[k],bounds:bounds(models[k])};},this);};
  CPU.prototype.sprite=function(id,scale,angle,grade){
    // Bound the cache: cars on slopes need a small set of quantised poses.
    var ai=Math.round(angle*128/Math.PI),gi=Math.round(grade*40),key=id+'/'+ai+'/'+gi,s=this.sprites[key];
    if(!s){s=bakeSprite(this.models[id].mesh,scale,ai*Math.PI/128,gi/40);this.sprites[key]=s;this.spritePixels+=s.count;
      var keys=Object.keys(this.sprites);while(this.spritePixels>600000||keys.length>256){var oldest=null;keys.forEach(function(k){if(k!==key&&(!oldest||this.sprites[k].used<this.sprites[oldest].used))oldest=k;},this);if(!oldest)break;this.spritePixels-=this.sprites[oldest].count;delete this.sprites[oldest];keys=Object.keys(this.sprites);}
    }s.used=this.tick;return s;
  };
  CPU.prototype.begin=function(){
    var v=view(this.canvas.width,this.canvas.height),key=v.w+'x'+v.h,n=v.w*v.h;
    if(key!==this.key){
      this.key=key;this.background=this.ctx.createImageData(v.w,v.h);this.backDepth=new Float32Array(n);this.backDepth.fill(-Infinity);raster(this.mesh,v,this.background.data,this.backDepth);
      this.image=this.ctx.createImageData(v.w,v.h);this.colors=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(n);this.sprites={};this.spritePixels=0;
      // Warm common poses before the first moving frame, including open doors.
      Object.keys(this.models).forEach(function(k){this.sprite(k,v.scale,0,0);if(k.indexOf('car')===0||k.indexOf('bus')===0)this.sprite(k,v.scale,Math.PI,0);},this);
    }
    this.image.data.set(this.background.data);this.depth.set(this.backDepth);this.tick++;return v;
  };
  CPU.prototype.render=function(dynamic){var v=this.begin();raster(dynamic,v,this.image.data,this.depth);this.ctx.putImageData(this.image,0,0);};
  CPU.prototype.renderActors=function(actors){
    var v=this.begin(),draws=0;
    for(var i=0;i<actors.length;i++){var a=actors[i],model=this.models[a.model];if(!a.visible||!visible(model.bounds,a,v))continue;blitSprite(this.sprite(a.model,v.scale,a.angle,a.grade),a,v,this.colors,this.depth);draws++;}
    this.draws=draws;this.ctx.putImageData(this.image,0,0);
  };
  // Infinite scenery uses small local meshes and a rebased camera. GPU buffers
  // are uploaded only when a new district enters the five-chunk window.
  GPU.prototype.renderWorld=function(scene){
    var gl=this.gl,v=view(this.canvas.width,this.canvas.height),keep={},self=this;
    if(!this.chunks)this.chunks={};
    scene.chunks.forEach(function(c){var key=String(c.id),cached=self.chunks[key];keep[key]=true;
      if(!cached||cached.mesh!==c.mesh){if(cached)gl.deleteBuffer(cached.buffer);var buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,c.mesh,gl.STATIC_DRAW);cached=self.chunks[key]={buffer:buffer,count:c.mesh.length/6,bounds:bounds(c.mesh),mesh:c.mesh};}
    });
    Object.keys(this.chunks).forEach(function(k){if(!keep[k]){gl.deleteBuffer(self.chunks[k].buffer);delete self.chunks[k];}});
    gl.viewport(0,0,v.w,v.h);gl.uniform2f(this.size,v.w,v.h);gl.uniform3f(this.camera,v.scale,v.ox,v.oy);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(this.basis,1,0,0);
    var pose=this.worldPose||(this.worldPose={x:0,y:0,z:0,angle:0,grade:0}),draws=0;
    for(var i=0;i<scene.chunks.length;i++){var c=scene.chunks[i],m=this.chunks[String(c.id)];pose.x=c.x-scene.camera;pose.y=pose.z=pose.angle=pose.grade=0;if(!visible(m.bounds,pose,v))continue;gl.uniform3f(this.origin,pose.x,0,0);this.drawBuffer(m.buffer,m.count);draws++;}
    for(var i=0;i<scene.actors.length;i++){var a=scene.actors[i],m=this.models[a.model];pose.x=a.x-scene.camera;pose.y=a.y;pose.z=a.z;pose.angle=a.angle;pose.grade=a.grade;if(!a.visible||!visible(m.bounds,pose,v))continue;gl.uniform3f(this.origin,pose.x,pose.y,pose.z);gl.uniform3f(this.basis,Math.cos(a.angle),Math.sin(a.angle),a.grade);this.drawBuffer(m.buffer,m.count);draws++;}this.draws=draws;
  };
  // Software fallback caches a panorama with a 320-world-unit margin for
  // camera travel. Frames only copy/crop colour and depth, then blit actors.
  // A fractional drawImage translation makes even a slow pan move smoothly.
  CPU.prototype.panorama=function(scene,v,anchor){
    var w=v.w+Math.ceil(.88*320*v.scale)+8,h=v.h+Math.ceil(.43*320*v.scale)+8,depth=new Float32Array(w*h);depth.fill(-Infinity);
    return {key:v.w+'x'+v.h+'/'+anchor,anchor:anchor,view:{w:w,h:h,scale:v.scale,ox:v.ox+4,oy:v.oy+4},image:this.ctx.createImageData(w,h),depth:depth,chunks:scene.chunks.slice()};
  };
  CPU.prototype.preparePanorama=function(scene,v,anchor){
    var key=v.w+'x'+v.h+'/'+anchor;
    if((this.worldReady&&this.worldReady.key===key)||(this.worldPending&&this.worldPending.key===key))return;
    var self=this,job=this.panorama(scene,v,anchor),generation=this.worldGeneration,size=v.w+'x'+v.h,chunk=0,offset=0;
    this.worldPending=job;
    function step(){
      if(self.worldPending!==job||generation!==self.worldGeneration||self.worldSize!==size)return;
      // Small batches yield between raster work; no full-scene rebuild on the
      // animation callback when the camera reaches the next panorama window.
      var mesh=job.chunks[chunk].mesh,end=Math.min(mesh.length,offset+18*160);
      raster(mesh.subarray(offset,end),job.view,job.image.data,job.depth,job.chunks[chunk].x-anchor);offset=end;
      if(offset===mesh.length){chunk++;offset=0;}
      if(chunk===job.chunks.length){job.chunks=null;self.worldReady=job;self.worldPending=null;return;}
      schedule();
    }
    function schedule(){if(typeof requestIdleCallback==='function')requestIdleCallback(step,{timeout:25});else setTimeout(step,8);}
    schedule();
  };
  CPU.prototype.renderWorld=function(scene){
    var v=view(this.canvas.width,this.canvas.height),anchor=Math.floor(scene.camera/320)*320,key=v.w+'x'+v.h+'/'+anchor;
    if(this.worldKey!==key){
      var sized=this.worldSize!==v.w+'x'+v.h;if(sized){this.worldPending=null;this.worldReady=null;}this.worldSize=v.w+'x'+v.h;this.worldKey=key;this.worldAnchor=anchor;
      var ready=this.worldReady;
      if(ready&&ready.key===key){this.worldReady=null;}
      else {
        ready=this.panorama(scene,v,anchor);
        for(var i=0;i<ready.chunks.length;i++){var c=ready.chunks[i];raster(c.mesh,ready.view,ready.image.data,ready.depth,c.x-anchor);}
      }
      this.worldBackground=new Uint32Array(ready.image.data.buffer);this.worldDepth=ready.depth;this.worldWidth=ready.view.w;this.cropKey='';

      if(sized||!this.image){this.image=this.ctx.createImageData(v.w,v.h);this.colors=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(v.w*v.h);this.cropColors=new Uint32Array(v.w*v.h);this.cropDepth=new Float32Array(v.w*v.h);this.sprites={};this.spritePixels=0;}
      if(!this.stage&&typeof document!=='undefined'){this.stage=document.createElement('canvas');this.stageContext=this.stage.getContext('2d',{alpha:false});}
      if(this.stage){this.stage.width=v.w;this.stage.height=v.h;}
    }
    var delta=scene.camera-this.worldAnchor,dx=.88*delta*v.scale,dy=.43*delta*v.scale,sx=Math.floor(dx)+4,sy=Math.floor(dy)+4,fx=dx-Math.floor(dx),fy=dy-Math.floor(dy);
    // Slow panning often leaves the integer crop unchanged for several frames.
    // Reuse it and restore two contiguous buffers instead of allocating two
    // subarray views for every screen row on every animation frame.
    var cropKey=sx+','+sy;if(cropKey!==this.cropKey){this.cropKey=cropKey;
      for(var y=0;y<v.h;y++){var src=(y+sy)*this.worldWidth+sx,dst=y*v.w;this.cropColors.set(this.worldBackground.subarray(src,src+v.w),dst);this.cropDepth.set(this.worldDepth.subarray(src,src+v.w),dst);}
    }this.colors.set(this.cropColors);this.depth.set(this.cropDepth);
    var av={w:v.w,h:v.h,scale:v.scale,ox:v.ox-Math.floor(dx),oy:v.oy-Math.floor(dy)},pose=this.worldPose||(this.worldPose={}),draws=0;this.tick++;
    for(var i=0;i<scene.actors.length;i++){var a=scene.actors[i],m=this.models[a.model];pose.x=a.x-this.worldAnchor;pose.y=a.y;pose.z=a.z;pose.angle=a.angle;pose.grade=a.grade;if(!a.visible||!visible(m.bounds,pose,av))continue;blitSprite(this.sprite(a.model,v.scale,a.angle,a.grade),pose,av,this.colors,this.depth);draws++;}
    this.draws=draws;
    if(delta>=16&&typeof window!=='undefined')this.preparePanorama(scene,v,anchor+320);
    if(this.stage){this.stageContext.putImageData(this.image,0,0);this.ctx.drawImage(this.stage,-fx,-fy,v.w+1,v.h+1);}else this.ctx.putImageData(this.image,0,0);
  };
  function create(canvas,software){if(!software){try{var gpu=new GPU(canvas);gpu.name='webgl';return gpu;}catch(e){canvas.setAttribute('data-renderer-fallback',e.message);}}var test=canvas.getContext('2d',{alpha:false});if(!test){var replacement=canvas.cloneNode(false);canvas.parentNode.replaceChild(replacement,canvas);canvas=replacement;}return new CPU(canvas);}
  return {create:create,project:project,view:view,raster:raster,bakeSprite:bakeSprite,blitSprite:blitSprite,bounds:bounds,screenBounds:screenBounds};
}));

