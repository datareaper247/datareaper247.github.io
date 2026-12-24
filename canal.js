// The pixel illustrations remain the fallback. Each layer uses its artwork's
// original coordinate system, including when CSS crops it on a phone.
(() => {
  const {sin, cos, round, PI} = Math;
  const tau = 2 * PI;
  const pause = document.querySelector('#still-scenes');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 600px)');
  const gallery = document.querySelector('#gallery');
  const scenes = new Map();

  function buffer(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // Cache a small section of sky behind each rotor using the horizon colours
  // on either side. The original towers and skyline stay perfectly still.
  // drawImage also works offline, without reading cross-origin pixel data.
  function rotorSky(image, left, top, right, bottom, tower) {
    const w=right-left, h=bottom-top;
    const tile=buffer(w,h);
    const p=tile.getContext('2d');
    p.imageSmoothingEnabled=false;
    p.drawImage(image,left-3,top,3,h,0,0,w,h);
    for(let i=0;i<w;i++){
      p.globalAlpha=i/(w-1);
      p.drawImage(image,right+(i%3),top,1,h,i,0,1,h);
    }
    p.globalAlpha=1;
    p.translate(-left,-top);
    p.beginPath();
    for(const [x,y] of tower) p.lineTo(x,y);
    p.closePath();
    p.clip();
    p.drawImage(image,0,0);
    return pen=>pen.drawImage(tile,left,top);
  }

  function windFarm(image) {
    // Hub, length, starting angle, angular speed, silhouette and clear sky limits.
    const mills=[
      [435,366,35,-1.30, .98,'#301936',399,328,464,393,3],
      [831,391,15,-1.59,1.08,'#a64462',813,381,846,403,1.5],
      [898,345,41,-1.84, .83,'#43254b',863,301,940,371,3.8],
      [959,391,17,-1.67,1.17,'#7c3a59',941,376,978,405,1.8],
      [1216,383,26,-1.22,1.04,'#502147',1191,354,1236,406,2.4]
    ].map(([x,y,r,a,v,ink,l,u,right,b,half])=>({
      x,y,r,a,v,ink,
      sky:rotorSky(image,l,u,right,b,[[x-half,y],[x+half,y],[x+half,b],[x-half,b]])
    }));
    return (p,t)=>{
      for(const {x,y,r,a,v,ink,sky} of mills){
        sky(p);
        p.fillStyle=ink;
        // A shared breeze with a little variation from one ridge to the next.
        const theta=a+v*t+.052*sin(t*.71+x*.03);
        for(let i=0;i<3;i++){
          const angle=theta+tau*i/3;
          const dx=cos(angle),dy=sin(angle);
          // Rasterise the taper in the same small blocks as the skyline.
          for(let d=0;d<r;d+=1.2) {
            const size=Math.max(2,round(r*(.133-.065*d/r)));
            const sweep=.045*d*d/r;
            p.fillRect(round(x+dx*d-dy*sweep-size/2),round(y+dy*d+dx*sweep-size/2),size,size);
          }
        }
        const hub=Math.max(4,round(r*.19));
        p.fillRect(x-hub/2,y-hub/2,hub,hub);
      }
    };
  }

  function windmill(image) {
    const sky=rotorSky(image,817,246,934,364,[
      [861,364],[865,323],[873,302],[883,300],[896,310],[906,364]
    ]);
    // Four lattice sails share one shaft. The slight foreshortening follows
    // the perspective of the mill house on the far bank.
    return (p,t)=>{
      sky(p);
      p.save();
      p.translate(875,306);
      p.scale(.965,1);
      p.rotate(-1.09-.54*t-.05*sin(.61*t));
      for(let i=0;i<4;i++){
        p.fillStyle='#080720';
        p.fillRect(-2,-2,64,4);
        p.fillRect(15,-10,47,2);
        for(let j=15;j<=61;j+=5) p.fillRect(j,-9,1.7,10);
        p.fillRect(60,-10,2,12);
        p.fillStyle='#171337';
        p.fillRect(18,1,42,1);
        p.rotate(PI/2);
      }
      p.restore();
      p.fillStyle='#0a0824';
      p.fillRect(870,301,10,10);
      p.fillStyle='#302049';
      p.fillRect(873,303,4,4);
    };
  }

  function lights(p,image,t,points) {
    p.save();
    p.globalCompositeOperation='lighter';
    points.forEach(([x,y,r],i)=>{
      p.globalAlpha=.07+.085*(1+sin(t*(1.3+i*.21)+i*4));
      p.drawImage(image,x-r,y-r,2*r,2*r,x-r,y-r,2*r,2*r);
    });
    p.restore();
  }

  function ripples(p,image,t,x,y,width,depth,amplitude) {
    for(let row=0;row<depth;row+=4) {
      const sway=amplitude*(.3+.7*row/depth);
      const shift=round(sway*(sin(row*.15+t*2)+.55*cos(row*.39-t*2.6)));
      p.drawImage(image,x,y+row,width,4,x+shift,y+row,width,4);
    }
  }

  async function canal(p,backdrop,w,h) {
    const farm=windFarm(backdrop);
    const launch=new Image(), gulls=new Image();
    launch.src='assets/launch.webp';
    gulls.src='assets/gulls.webp';
    const vessels=await Promise.all([launch.decode(),gulls.decode()]).then(()=>true,()=>false);
    const glints = [[821,484,20],[1360,460,24],[1687,448,27],[1109,531,14],[925,96,4],[1198,43,3],[767,32,3]];
    const frames = [[88,111,113,113],[335,137,129,84],[581,169,171,50],[890,179,105,73]];
    const cycle = [0,1,2,3,3,2,1,0,1,2,2,2,2,2,2,2];
    const flock = [
      [0, 0, 1], [-53,-22,.83],[-107,-40,.66],[-64,25,.89],[-142,39,.63],[-191,25,.79]
    ];
    function birds(t, offset, speed, altitude, count, size) {
      const lead = (offset + t * speed) % (w + 340) - 40;
      for(let i=0;i<count;i++) {
        const [dx,dy,scale] = flock[i];
        const x = lead + dx * size + 8*sin(t*.71+i*5);
        const y = altitude + dy * size + 21*sin(.23*t + i*.12) + 6*sin(t*1.6+i);
        const frame = cycle[Math.floor(t * (8.5+scale*2) + i*4) % cycle.length];
        const [sx,sy,sw,sh] = frames[frame];
        const spread = size * scale * [.22,.21,.2,.24][frame];
        // The tips move, but the body stays on the same flight path.
        p.drawImage(gulls,sx,sy,sw,sh,round(x-sw*spread/2),round(y-sh*spread*[.77,.7,.56,.34][frame]),round(sw*spread),round(sh*spread));
      }
    }
    function boat(t, center, water, width, direction) {
      const x = round(center), y = round(water + 1.8*sin(t*2.15+center*.01));
      const height = round(width*launch.height/launch.width);
      p.save();
      p.translate(x,y);
      p.scale(direction,1);
      // Ripple the inverted reflection in separate bands beneath the hull.
      p.save();
      p.scale(1,-1);
      for(let row=0; row<height; row+=4) {
        p.globalAlpha = .52*(1-row/height);
        const shift=round((3+.14*row)*sin(row*.68 + t*3));
        p.drawImage(launch,0,Math.max(0,launch.height*(1-(row+4)/height)),launch.width,launch.height*4/height,-width/2+shift,-row-4,width,4);
      }
      p.restore();
      // Two diverging ripples trail behind each stern.
      for(let i=0;i<32;i++) {
        const life=(i/32+t*.32)%1;
        p.globalAlpha=(1-life)*.65;
        p.fillStyle=i%3===0?'#ffd496':'#ffb2b1';
        p.fillRect(round(-width*(.32+life*.86)),round(1+(i%2?1:-1)*life*width*.09 + sin(i*8)*3),round(4+life*16),2);
      }
      p.globalAlpha=1;
      p.drawImage(launch,-width/2,-height+1,width,height);
      p.restore();
    }
    // Twinkling stars, a breathing sun, an occasional shooting star and fireflies.
    function sky(t) {
      for(let i=0;i<46;i++){
        const x=round(520+(i*347.3)%1220), y=round(10+(i*83.7)%150);
        const a=Math.max(0,sin(t*(.7+(i%5)*.23)+i*2.4))**3;
        if(a<.05) continue;
        p.fillStyle='rgba(255,240,214,'+a.toFixed(2)+')';
        p.fillRect(x-1,y-4,3,11);
        p.fillRect(x-5,y,11,3);
      }
      const glow=p.createRadialGradient(1067,360,70,1067,360,200+18*sin(t*.8));
      glow.addColorStop(0,'rgba(255,170,90,.20)');
      glow.addColorStop(1,'rgba(255,120,90,0)');
      p.save();
      p.globalCompositeOperation='lighter';
      p.fillStyle=glow;
      p.fillRect(850,150,440,280);
      p.restore();
      const cycle=(t+5.2)%7;
      if(cycle<1.1){
        const u=cycle/1.1, x=1560-u*560, y=25+u*170;
        for(let k=0;k<22;k++){
          p.fillStyle='rgba(255,236,205,'+((1-k/22)*(1-u)).toFixed(2)+')';
          p.fillRect(round(x+k*9),round(y-k*2.7),k<3?6:4,k<3?6:3);
        }
      }
    }
    function fireflies(t) {
      for(let i=0;i<22;i++){
        const x=round((i<12?110+(i*53)%520:1460+(i*41)%290)+18*sin(t*.5+i*1.7));
        const y=round(610+(i*29)%70-26*sin(t*.37+i*.9));
        const a=.5+.5*sin(t*2.1+i*3.1);
        p.fillStyle='rgba(255,214,110,'+(a*.22).toFixed(2)+')';
        p.fillRect(x-4,y-4,11,11);
        p.fillStyle='rgba(255,240,160,'+a.toFixed(2)+')';
        p.fillRect(x,y,3,3);
      }
    }
    const winter=[11,0,1].includes(new Date().getMonth());
    function snow(t) {
      for(let i=0;i<120;i++){
        const size=3+i%3;
        const x=round((i*149.7+14*sin(t*.6+i)+t*(5+i%7))%w);
        const y=round((i*83.3+t*(22+(i%9)*5))%h);
        p.fillStyle='rgba(245,240,255,'+(.35+.15*(i%4)).toFixed(2)+')';
        p.fillRect(x,y,size,size);
      }
    }
    // A returned parcel making its way home along the canal.
    function parcel(t) {
      const x=round((t*17+760)%(w+120))-60, y=round(792+3*sin(t*1.9));
      p.fillStyle='#ffb45f55';
      for(let i=0;i<4;i++) p.fillRect(x+round(4*sin(t*3+i)),y+30+i*7,42-i*6,3);
      p.fillStyle='#b9713f';
      p.fillRect(x,y,42,28);
      p.fillStyle='#e6a366';
      p.fillRect(x,y,42,7);
      p.fillStyle='#ff6f3c';
      p.fillRect(x+18,y,7,28);
      p.fillStyle='#ffd9a355';
      p.fillRect(x-18,y+28,78,3);
    }
    return t=>{
      sky(t);
      farm(p,t);
      ripples(p,backdrop,t,0,700,w,h-700,5.7);
      lights(p,backdrop,t,glints);
      parcel(t);
      if(winter) snow(t); else fireflies(t);
      if(!vessels) return;
      birds(t,1120,66,201,6,1);
      // Stagger the flocks so one is crossing the lit sky as the other leaves.
      birds(t,2177,66,257,4,.78);
      // Two distant launches pass in the opposite direction to the foreground one.
      const passage = 320 + t*28;
      boat(t,w+100-((passage+w/2+100)%(w+200)),725,100,-1);
      boat(t,w+100-(passage%(w+200)),755,132,-1);
      boat(t,(1170+t*38)%(w+250)-125,823,210,1);
    };
  }

  function nightfall(p,image,w,h) {
    const mill=windmill(image);
    const glints=[[877,336,5],[1016,339,14],[1234,352,12],[1462,299,10],[1718,317,15],[1153,118,4],[1478,453,9]];
    return t=>{
      mill(p,t);
      ripples(p,image,t,0,466,1355,h-466,4);
      ripples(p,image,t,1355,495,w-1355,h-495,4);
      lights(p,image,t,glints);
    };
  }

  function utrecht(p,image,w,h) {
    const points=[[774,210,22],[1021,323,8],[1295,270,18],[1439,199,13],[629,309,9]];
    return t=>{
      ripples(p,image,t,0,455,530,h-455,3.8);
      ripples(p,image,t,730,479,322,h-479,3.2);
      lights(p,image,t,points);
    };
  }

  function bengaluru(p,image) {
    const lamps=[[1112,438,9],[857,335,15],[1239,291,11],[1401,173,10],[1079,253,7]];
    return t=>{
      lights(p,image,t,lamps);
      // Slanting rain against the train. Small rings expand on the wet road.
      for(let i=1;i<=140;i++){
        const f=(t*(.82+(i%11)*.047)+i*.38196)%1;
        const x=round((i*637.7)%1630-f*74),y=round(f*518);
        p.fillStyle=i%3?'#d7eaff36':'#aedfff51';
        p.fillRect(x,y,1,6);
        p.fillRect(x-1,y+6,1,i%6+2);
      }
      for(let i=0;i<17;i++){
        const f=(t*1.25+i*.61)%1;
        const x=round(509+i*139%950),y=round(474+i*17%49);
        p.fillStyle='rgba(201,225,249,'+(.6*(1-f))+')';
        p.fillRect(x-round(f*13),y,round(f*7)+3,2);
        p.fillRect(x+round(f*7),y,round(f*6)+2,2);
      }
    };
  }

  function garden(p,image) {
    return t=>{
      // Air stones under the roots. Each bubble grows and drifts as it rises
      // and the brightest part of the bubble breaks into a surface ripple.
      const surface=375;
      for(let i=0;i<24;i++){
        const u=(i*.618+t*(.34+.05*(i%4)))%1;
        const x=round([130,237,360,427][i%4]+10*sin(i*3.4+u*5)+3*cos(u*13+i));
        const y=round(463-u*88);
        const r=round(2.2+u*(2.5+i%3));
        p.fillStyle='#66eaff90';
        p.fillRect(x-r,y-r+2,2*r,2*r-4);
        p.fillRect(x-r+2,y-r,2*r-4,2*r);
        p.fillStyle='#047c9fc9';
        p.fillRect(x-r+2,y-r+2,2*r-4,2*r-4);
        p.fillStyle='#c1ffff';
        p.fillRect(x-r+1,y-r+1,r,2);
        if(u>.9){
          const d=round((u-.9)*132);
          p.fillRect(x-d,surface,5,2);
          p.fillRect(x+d,surface,6,2);
        }
      }
      for(let i=0;i<12;i++){
        const x=round(107+(i*75+t*25)%326);
        const y=round(surface+3*sin(.07*x-t*2.2));
        p.fillStyle=i%3?'#82fafba0':'#edffffcc';
        p.fillRect(x,y,6+i%4*3,2);
      }
      // A packet of light travels from the probe to the controller.
      const f=(t*.62)%1;
      p.fillStyle='#82fff3';
      if(f<.3) p.fillRect(512,round(479-104*f),3,9);
      if(f>.3 && f<.5) p.fillRect(512+round(70*(f-.3)),447,5,3);
      for(let i=0;i<3;i++){
        const x=534+i*11;
        const active=f>.48+i*.09 && f<.65+i*.09;
        p.fillStyle=active?'#fffbd4':'#573510ae';
        p.fillRect(x-4,423,8,8);
        if(active){
          p.fillStyle='#ffe48977';
          p.fillRect(x-7,420,14,14);
        }
      }
      lights(p,image,t,[[164,82,16],[286,83,15],[430,83,15],[543,427,17]]);
    };
  }

  function workbench(p,image) {
    const points=[[859,431,7],[879,429,6],[615,245,8],[155,442,22],[238,437,10]];
    return t=>{
      lights(p,image,t,points);
      // Warm coffee, a terminal cursor and quiet activity on the home server.
      for(let i=0;i<34;i++){
        const f=(i/34+t*.46)%1;
        const x=round(234+8*sin(f*8-t*2)+4*sin(t*3+f*10));
        p.fillStyle='rgba(255,230,202,'+(.45*(1-f))+')';
        p.fillRect(x,round(610-88*f),5,4);
      }
      if(t%1.4<.8) {
        p.fillStyle='#f8b5a0';
        p.fillRect(569,500,11,5);
      }
      for(let i=0;i<3;i++){
        p.fillStyle=sin(t*3.7+i*2)>.15?'#b4fff5':'#00444699';
        p.fillRect(845+i*9,430-i,6,6);
      }
    };
  }

  const factories={canal,utrecht,bengaluru,garden,workbench,nightfall};
  let raf=0;
  // Share one frame clock and spend no frames on scenes outside the viewport.
  function render(layer) {
    layer.pen.clearRect(0,0,layer.w,layer.h);
    layer.draw(layer.time);
  }
  function sizeBuffer(layer) {
    const {w,h,canvas,pen}=layer;
    const target=phone.matches ? Math.min(w,w===3*h ? 1122 : 1120) : w;
    canvas.width=target;
    canvas.height=round(h*target/w);
    pen.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    pen.imageSmoothingQuality='high';
    render(layer);
  }
  function frame(now) {
    for(const layer of scenes.values()) {
      if(!layer.visible || !layer.draw) continue;
      const delta=now-layer.last;
      if(delta < 1000/(phone.matches?20:25)) continue;
      if(layer.last) layer.time+=Math.min(.1,delta/1000);
      layer.last=now;
      render(layer);
    }
    raf=requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf);
    let active=false;
    for(const layer of scenes.values()){
      layer.last=0;
      if(layer.visible && layer.draw) active=true;
    }
    if(active && !pause.checked && !document.hidden && !gallery.open) raf=requestAnimationFrame(frame);
  }
  async function prepare(layer) {
    const {img,pen,name}=layer;
    layer.preparing=true;
    // Keep the original illustration visible even if a sprite fails to decode.
    try {
      await img.decode();
      layer.w=img.naturalWidth;
      layer.h=img.naturalHeight;
      layer.draw=await factories[name](pen,img,layer.w,layer.h);
      sizeBuffer(layer);
      sync();
    } catch {
      layer.draw=null;
    } finally {
      layer.preparing=false;
    }
  }
  if(!('IntersectionObserver' in window)) return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const layer=scenes.get(entry.target);
      layer.visible=entry.isIntersecting;
      if(layer.visible && !layer.draw && !layer.preparing) prepare(layer);
    }
    sync();
  });
  document.querySelectorAll('[data-scene]').forEach(element=>{
    const canvas=element.querySelector('canvas'),pen=canvas.getContext('2d');
    if(!pen) return;
    scenes.set(element,{name:element.dataset.scene,canvas,pen,img:element.querySelector('img'),
      visible:false,preparing:false,draw:null,time:0,last:0});
    observer.observe(element);
  });
  pause.checked=reduce.matches;
  pause.parentElement.hidden=false;
  pause.addEventListener('change',sync);
  reduce.addEventListener('change',()=>{pause.checked=reduce.matches;sync()});
  phone.addEventListener('change',()=>{
    for(const layer of scenes.values()) if(layer.draw) sizeBuffer(layer);
  });
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(gallery,{attributes:true,attributeFilter:['open']});
  // Escape still belongs to the menu and image viewer when either is open.
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !event.repeat && !gallery.open && !document.querySelector('nav.visible')){
      pause.checked=reduce.matches || !pause.checked;
      sync();
    }
  },true);
})();
