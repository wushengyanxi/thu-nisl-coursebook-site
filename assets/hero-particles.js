'use strict';

(() => {
  const canvas = document.querySelector('.hero-particles');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const stage = canvas.closest('.hero-particle-stage');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2, HOLD = 14, MORPH = 2400;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const t = clamp(v); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  const fract = (v) => v-Math.floor(v);
  const noise = (i,s=0) => fract(Math.sin(i*127.1+s*311.7)*43758.5453);
  const lerp = (a,b,u) => a.map((v,k)=>mix(v,b[k],u));
  const length = (p) => Math.hypot(...p);
  const normalize = (p,r=1) => p.map(v=>v/length(p)*r);
  const glow = (u,t,speed=.08) => .62+.38*Math.exp(-Math.pow((fract(u-t*speed)+.5)%1-.5,2)/.009);

  // All geometry stays in XYZ until projection. Lines describe surfaces or
  // fibers, never messages; each scene is a complete, continuously moving form.
  function model(label, pose) {
    return {label, pose, vertices:[], links:[]};
  }
  function add(m,p,alpha=.7,size=1,emphasis=0,data={}) {
    m.vertices.push({p,alpha,size,emphasis,...data}); return m.vertices.length-1;
  }
  function path(m,vertices,count,alpha=.6,data={}) {
    const lengths=vertices.slice(1).map((p,i)=>length(p.map((v,k)=>v-vertices[i][k])));
    const total=lengths.reduce((a,b)=>a+b,0), start=m.vertices.length;
    for(let i=0;i<count;i++) {
      let distance=i/(count-1)*total, edge=0;
      while(edge<lengths.length-1 && distance>lengths[edge]) distance-=lengths[edge++];
      add(m,lerp(vertices[edge],vertices[edge+1],distance/lengths[edge]),alpha,.75+noise(i,2)*.4,0,{u:i/(count-1),...data});
      if(i) m.links.push([start+i-1,start+i,.17]);
    }
  }
  function sphere(i,count,r=1) {
    const y=1-(i+.5)/count*2, angle=i*2.3999632297, rr=Math.sqrt(1-y*y);
    return [Math.cos(angle)*rr*r,y*r,Math.sin(angle)*rr*r];
  }
  function rotate([x,y,z],yaw=0,pitch=0,roll=0) {
    const a=x*Math.cos(yaw)+z*Math.sin(yaw), b=z*Math.cos(yaw)-x*Math.sin(yaw);
    const c=y*Math.cos(pitch)-b*Math.sin(pitch), d=y*Math.sin(pitch)+b*Math.cos(pitch);
    return [a*Math.cos(roll)-c*Math.sin(roll),a*Math.sin(roll)+c*Math.cos(roll),d];
  }
  function cube(m,center,half,count,alpha,data={}) {
    const corners=Array.from({length:8},(_,i)=>half.map((h,k)=>center[k]+(i&(1<<k)?h:-h)));
    corners.forEach((a,i)=>corners.forEach((b,j)=>{
      if(j>i && [1,2,4].includes(i^j)) path(m,[a,b],count,alpha,data);
    }));
  }
  function bezier(a,b,c,d,u) {
    return a.map((v,k)=>(1-u)**3*v+3*(1-u)**2*u*b[k]+3*(1-u)*u*u*c[k]+u**3*d[k]);
  }

  const scenes=[];

  // 1. Orthogonal traces, real chip pins and separated floating silicon planes.
  {
    const m=model('系统 · 悬浮计算内核',
      t=>[.62+t*.035,-.48+Math.sin(t*.16)*.06,-.08]);
    const levels=[{r:88,y:51},{r:71,y:1},{r:55,y:-48}];
    levels.forEach(({r,y},layer)=>{
      path(m,[[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r],[-r,y,-r]],160,.7,{layer});
      for(let i=0;i<180;i++) {
        const x=(i%15/14-.5)*r*1.86,z=(Math.floor(i/15)/11-.5)*r*1.86;
        add(m,[x,y,z],.3,.65,0,{layer});
      }
      for(let side=0;side<4;side++) for(let lane=0;lane<5;lane++) {
        const v=-r*.7+lane*r*.35;
        const line=[[v*.45,y,12],[v*.45,y,r*.53],[v,y,r*.53],[v,y,r]];
        path(m,line.map(p=>rotate(p,side*Math.PI/2)),12,.72,{layer,trace:true,phase:noise(lane,side)});
      }
    });
    for(let side=0;side<4;side++) for(let pin=0;pin<11;pin++) {
      const x=-73+pin*14.6;
      path(m,[[x,51,88],[x,56,99],[x,64,104]].map(p=>rotate(p,side*Math.PI/2)),7,.8,{layer:0});
    }
    for(let i=0;i<330;i++) {
      const p=[(noise(i,1)-.5)*50,(noise(i,2)-.5)*31-17,(noise(i,3)-.5)*50];
      p[i%3]=(i%2?1:-1)*[25,15.5,25][i%3]+(i%3===1?-17:0);
      add(m,p,.85,1,0,{core:true});
    }
    m.move=(v,i,t)=>{
      const p=v.p.slice();
      if(v.core) p.forEach((x,k)=>p[k]=x*(1+.025*Math.sin(t*.7)));
      else p[1]+=Math.sin(t*.65+v.layer*1.3)*3.6;
      return [...p,v.alpha*(v.trace?glow(v.u+v.phase,t,.11):.84+.16*Math.sin(t*.6+i*.08)),v.size,v.emphasis];
    };
    scenes.push(m);
  }

  // 2. Clustered hubs and sparse links sit inside a circular silhouette.
  {
    const m=model('网络 · 立体互联球',t=>[0,0,.08+t*.012]);
    const radius=128, nodes=[], connections=[];
    const hubs=Array.from({length:8},(_,i)=>sphere(i,8,radius));
    hubs.forEach((hub,h)=>{
      for(let n=0;n<7;n++) {
        const p=normalize(hub.map((v,k)=>v+(noise(n+h*7,k+7)-.5)*(n?59:0)),radius);
        const node=nodes.length;nodes.push(p);
        const count=n===0?36:15,r=n===0?6.5:2.3+noise(n,h)*2;
        for(let i=0;i<count;i++) {
          const offset=sphere(i,count,r*Math.cbrt(noise(i,node+9)));
          add(m,normalize(p.map((v,k)=>v+offset[k]),radius),.8,n===0?1.1:.8,0,{node});
        }
      }
    });
    nodes.forEach((_,i)=>{
      const hub=Math.floor(i/7)*7;
      if(i!==hub)connections.push([hub,i]);
      if(i%7>1)connections.push([i-1,i]);
    });
    for(let i=0;i<8;i++)connections.push([i*7,((i+1)%8)*7],[i*7,((i+3)%8)*7]);
    const arc=(a,b,u)=>normalize(lerp(a,b,u),radius);
    connections.forEach(([a,b],link)=>{
      const start=m.vertices.length;
      for(let i=0;i<10;i++) {
        add(m,arc(nodes[a],nodes[b],i/9),.36,.7);
        if(i)m.links.push([start+i-1,start+i,.2]);
      }
      for(let i=0;i<3;i++)add(m,arc(nodes[a],nodes[b],i/3),.95,1.15,0,{flow:[a,b],u:(i+noise(link))/3});
    });
    // The camera-facing tangent circle keeps the outline round as the hubs rotate.
    const rimZ=radius*radius/650,rimRadius=Math.sqrt(radius*radius-rimZ*rimZ);
    const rimStart=m.vertices.length,rimCount=144;
    for(let i=0;i<rimCount;i++) {
      const a=i/rimCount*TAU;
      add(m,[Math.cos(a)*rimRadius,Math.sin(a)*rimRadius,rimZ],.4,.65,0,{rim:true});
      m.links.push([rimStart+i,rimStart+(i+1)%rimCount,.15]);
    }
    m.move=(v,i,t)=>{
      let p=v.flow?arc(nodes[v.flow[0]],nodes[v.flow[1]],fract(v.u+t*.075)):v.p;
      if(!v.rim)p=rotate(p,.2+t*.055,-.12+Math.sin(t*.12)*.12);
      const active=v.node===undefined?1:.7+.3*Math.sin(t*.9+v.node*.72);
      return [...p,v.alpha*active,v.size,0];
    };
    scenes.push(m);
  }

  // 3. Nested cutaway surfaces: the data core remains visible through the opening.
  {
    const m=model('协议 · 层叠数据壳',
      t=>[-.51+Math.sin(t*.18)*.13,.2+Math.sin(t*.14)*.07,-.13]);
    const cut=(p,h)=>p[2]>h[2]*.65 && p[0]>-h[0]*.28 && p[1]<h[1]*.24;
    for(let layer=0;layer<4;layer++) {
      const h=[119-layer*25,83-layer*17,66-layer*14];
      for(let face=0;face<6;face++) {
        const axis=Math.floor(face/2), other=[0,1,2].filter(k=>k!==axis);
        for(let i=0;i<72;i++) {
          const p=[0,0,0];p[axis]=h[axis]*(face%2?1:-1);
          p[other[0]]=(i%12/11*2-1)*h[other[0]];
          p[other[1]]=(Math.floor(i/12)/5*2-1)*h[other[1]];
          if(!cut(p,h)) add(m,p,.32,.7,0,{layer});
        }
      }
      const corners=Array.from({length:8},(_,i)=>h.map((v,k)=>v*(i&(1<<k)?1:-1)));
      corners.forEach((a,i)=>corners.forEach((b,j)=>{
        if(j<=i || ![1,2,4].includes(i^j)) return;
        let previous=null;
        for(let s=0;s<24;s++) {
          const p=lerp(a,b,s/23);
          if(cut(p,h)){previous=null;continue;}
          const id=add(m,p,.8,.9,0,{layer,edge:true,u:s/23});
          if(previous!==null) m.links.push([previous,id,.18]); previous=id;
        }
      }));
      // The cut lip is continuous, making the nested shells readable as shells.
      path(m,[[-h[0]*.28,-h[1],h[2]],[-h[0]*.28,h[1]*.24,h[2]],[h[0],h[1]*.24,h[2]]],46,.85,{layer,edge:true});
    }
    for(let i=0;i<180;i++) add(m,[(i%6-2.5)*5,(Math.floor(i/6)%6-2.5)*5,(Math.floor(i/36)-2)*5],.8,1,0,{core:true});
    m.move=(v,i,t)=>{
      const p=v.p.slice(), layer=v.layer||0;
      if(!v.core){p[0]+=Math.sin(t*.55+layer*.7)*3;p[1]+=Math.cos(t*.6+layer*.8)*3;p[2]+=Math.sin(t*.4+layer)*2;}
      return [...p,v.alpha*(v.edge?glow((v.u||i*.013)+layer*.15,t,.07):.8+.2*Math.sin(t*.7+i*.03)),v.size,0];
    };
    scenes.push(m);
  }

  // 4. A Sierpinski tetrahedral sculpture repeats the same rule at three scales.
  {
    const m=model('算法 · 递归分形体',
      t=>[.25+t*.035,-.08+Math.sin(t*.15)*.07,.05]);
    const tetra=[[0,-143,0],[-124,79,87],[124,79,87],[0,79,-139]];
    function subdivide(vertices,depth,ancestry=[]) {
      const center=vertices[0].map((_,k)=>vertices.reduce((s,p)=>s+p[k],0)/4);
      if(depth<3) {
        vertices.forEach(corner=>subdivide(vertices.map(p=>lerp(corner,p,.5)),depth+1,[...ancestry,center]));return;
      }
      for(let a=0;a<4;a++) for(let b=a+1;b<4;b++) path(m,[vertices[a],vertices[b]],5,.7,{center,ancestry});
    }
    subdivide(tetra,0);
    m.move=(v,i,t)=>{
      const p=v.p.slice();
      v.ancestry.forEach((c,k)=>p.forEach((x,axis)=>p[axis]+=(x-c[axis])*.011*Math.sin(t*.62-k*.7)));
      p.forEach((x,k)=>p[k]+=(x-v.center[k])*.07*Math.sin(t*.62-2.1));
      return [...p,v.alpha*(.72+.28*Math.cos(t*.62+v.center[1]*.028)),v.size,0];
    };
    scenes.push(m);
  }

  // 5. Coaxial gear rings protect a real negative-space keyhole through the core.
  {
    const m=model('密码学 · 旋转锁芯',
      t=>[.18+Math.sin(t*.15)*.17,-.12+Math.sin(t*.12)*.09,-.05]);
    const rings=[134,109,84,62];
    rings.forEach((r,layer)=>{
      for(let i=0;i<250;i++) {
        const a=i/250*TAU, tooth=(Math.cos(a*(layer%2?32:40))>.45?3:0);
        add(m,[(r+tooth)*Math.cos(a),(r+tooth)*Math.sin(a),-28+layer*15+(i%2?3:-3)],.75,.9,0,{ring:layer,a,r:r+tooth});
      }
      for(let tick=0;tick<40;tick++) {
        const a=tick/40*TAU;
        path(m,[[Math.cos(a)*(r-6),Math.sin(a)*(r-6),-28+layer*15],[Math.cos(a)*(r+2),Math.sin(a)*(r+2),-28+layer*15]],4,.7,{ring:layer});
      }
    });
    const keyhole=(x,y)=>Math.hypot(x,y+14)<17 || y>=-4&&y<40&&Math.abs(x)<7+(y+4)*.15;
    for(let i=0;i<1200;i++) {
      const x=(noise(i,1)-.5)*104,y=(noise(i,2)-.5)*104;
      if(Math.hypot(x,y)>51||keyhole(x,y))continue;
      add(m,[x,y,noise(i,3)*22+12],.85,.9,0,{core:true});
    }
    // A thin inner rim gives the cutout depth without filling its negative space.
    for(let i=0;i<105;i++) {
      const a=Math.PI+.54+i/104*(TAU-1.08);
      add(m,[Math.sin(a)*18,-14-Math.cos(a)*18,35],.85,1,0,{core:true});
    }
    path(m,[[-8,1,35],[-14,41,35],[14,41,35],[8,1,35]],55,.85,{core:true});
    m.move=(v,i,t)=>{
      const p=v.ring===undefined?v.p:rotate(v.p,0,0,t*(v.ring%2?-.055:.045)*(1+v.ring*.16));
      return [...p,v.alpha*(v.core?.85+.15*Math.sin(t*.5+i*.07):glow((v.a||i*.01)/TAU,t,.035)),v.size,0];
    };
    scenes.push(m);
  }

  // 6. Three separate volumes, each containing its own bounded circulation.
  {
    const m=model('隔离 · 独立粒子舱',
      t=>[-.34+Math.sin(t*.16)*.1,-.22+Math.sin(t*.12)*.08,.02]);
    const centers=[[-96,-14,4],[0,14,-9],[96,-6,2]],half=[29,49,27];
    cube(m,[0,0,0],[145,78,53],22,.32,{frame:true});
    centers.forEach((c,cell)=>{
      cube(m,c,half,15,.65,{cell,shell:true});
      for(let i=0;i<100;i++) {
        const p=[(noise(i,1)-.5)*58,(noise(i,2)-.5)*98,(noise(i,3)-.5)*54];
        p[i%3]=half[i%3]*(i%2?1:-1);
        add(m,p.map((v,k)=>v+c[k]),.22,.65,0,{cell,shell:true});
      }
      for(let i=0;i<190;i++) add(m,c,.8,.85,0,{cell,inside:true,phase:noise(i,4)*TAU,r:.45+noise(i,5)*.55});
    });
    m.move=(v,i,t)=>{
      let p=v.p;
      if(v.inside) {
        const c=centers[v.cell],a=v.phase+t*[.42,-.35,.3][v.cell];
        const local=v.cell===0?[Math.cos(a)*23*v.r,Math.sin(a*.71+v.phase)*43*v.r,Math.sin(a)*22*v.r]
          :v.cell===1?[Math.sin(a*.67+v.phase)*24*v.r,Math.cos(a)*41*v.r,Math.sin(a)*22*v.r]
            :[Math.cos(a)*24*v.r,Math.sin(a)*42*v.r,Math.sin(a*.8+v.phase)*22*v.r];
        p=local.map((x,k)=>x+c[k]);
      }
      return [...p,v.alpha*(v.inside?.62+.38*Math.sin(t*.7+v.phase)**2:1),v.size,0];
    };
    scenes.push(m);
  }

  // 7. A permanently ruptured membrane under concentrated diagonal pressure.
  {
    const m=model('攻击 · 聚焦破界',
      t=>[-.22+Math.sin(t*.13)*.06,.08,-.08]);
    const grid=new Map();
    for(let row=0;row<29;row++) for(let col=0;col<24;col++) {
      const x=-72+col*9.2,y=-132+row*9.4;
      const distance=Math.hypot(x+14,y-5),angle=Math.atan2(y-5,x+14);
      if(distance<24+5*Math.sin(angle*5))continue;
      const id=add(m,[x,y,9+15*Math.sin(y/100)+x*x*.001],.47,.9,.12,{membrane:true,distance,angle});
      grid.set(`${row},${col}`,id);
      for(const key of [`${row-1},${col}`,`${row},${col-1}`]) if(grid.has(key))m.links.push([grid.get(key),id,.16]);
    }
    for(let i=0;i<1000;i++) add(m,[0,0,0],.86,.8,0,{stream:true,u:noise(i,5),a:noise(i,6)*TAU,r:Math.sqrt(noise(i,7))});
    for(let i=0;i<110;i++) {
      const a=noise(i)*TAU,r=26+noise(i,2)*19;
      add(m,[-14+Math.cos(a)*r,5+Math.sin(a)*r,15+noise(i,4)*22],.7,1,.32,{fragment:true,a});
    }
    m.move=(v,i,t)=>{
      let p=v.p.slice(),a=v.alpha,emphasis=v.emphasis;
      if(v.stream) {
        const u=fract(v.u+t*.21);
        p=u<.7?lerp([-150,-96,91],[-14,5,10],u/.7):lerp([-14,5,10],[86,69,-99],(u-.7)/.3);
        const r=(u<.7?17*(1-u/.7)**1.3+1.4:2.6+(u-.7)*16)*v.r;
        p[1]+=Math.cos(v.a+t*.2)*r;p[2]+=Math.sin(v.a+t*.2)*r;
        a*=(.55+.45*Math.sin(u*Math.PI))*clamp(u*12)*clamp((1-u)*12);emphasis=u>.57?.22:0;
      } else if(v.membrane) {
        const tension=Math.exp(-Math.max(0,v.distance-25)/25);
        p[0]+=Math.cos(v.angle)*tension*Math.sin(t*2.1+v.angle*4)*7;
        p[1]+=Math.sin(v.angle)*tension*Math.sin(t*1.8+v.angle*3)*5;
        p[2]+=tension*(12+Math.sin(t*2.3+v.angle*5)*16);a+=tension*.3;
      } else {p[2]+=Math.sin(t*1.7+v.a)*7;p[0]+=Math.cos(t*1.5+v.a)*2;}
      return [...p,a,v.size,emphasis];
    };
    scenes.push(m);
  }

  // 8. A curved, two-surface shield: disturbance flows around a stable core.
  {
    const m=model('防御 · 稳定屏障',
      t=>[-.31+Math.sin(t*.14)*.1,.07+Math.sin(t*.12)*.04,.04]);
    const shield=(u,v)=>{
      const w=Math.sqrt((1-v)*(1-v+.1)/1.1)*(106+106*v);
      return [u*w,-118+v*258-22*Math.sqrt(1-u*u)*(1-v)**7,12+38*(1-u*u)*Math.sin(v*Math.PI)**.6];
    };
    for(let row=0;row<32;row++) for(let col=0;col<31;col++) {
      const u=col/30*2-1,v=row/31,p=shield(u,v),front=m.vertices.length;
      add(m,p,.46,.85,0,{surface:true,u,v});
      if(row%4===0&&col) m.links.push([front-1,front,.15]);
      if(col%5===0&&row) m.links.push([front-31,front,.12]);
    }
    for(let i=0;i<240;i++) {
      const u=noise(i,2)*2-1,v=noise(i,3),p=shield(u,v);p[2]-=11;
      add(m,p,.32,.7,0,{surface:true,u,v,back:true});
    }
    for(let side of [-1,1]) {
      let previous=null;
      for(let i=0;i<100;i++) {
        const id=add(m,shield(side,i/99),.8,1,0,{rim:true});
        if(previous!==null)m.links.push([previous,id,.25]);previous=id;
      }
    }
    path(m,Array.from({length:31},(_,i)=>shield(i/30*2-1,0)),80,.8,{rim:true});
    for(let i=0;i<180;i++) add(m,sphere(i,180,29).map((v,k)=>v+[0,-9,-46][k]),.85,1,0,{core:true});
    for(let side of [-1,1]) for(let i=0;i<310;i++) add(m,[0,0,0],.72,.8,0,{flow:true,side,u:noise(i,4),lane:noise(i,5)});
    m.move=(v,i,t)=>{
      let p=v.p.slice(),a=v.alpha;
      if(v.flow) {
        const u=fract(v.u+t*.085),s=v.side,l=v.lane;
        p=bezier([s*(174+l*9),-143,59],[s*(124+l*12),-103,66],[s*(164+l*18),89,32],[s*61,173,-45],u);
        a*=Math.sin(u*Math.PI)**.5;
      } else if(v.surface) {
        const d=Math.hypot(p[0]+64,p[1]+57);
        p[2]+=Math.sin(d*.085-t*.9)*1.7*(1-Math.abs(v.u))*Math.sin(v.v*Math.PI);
      } else if(v.core) p=rotate([p[0],p[1]+9,p[2]+46],t*.035,0,0).map((x,k)=>x+[0,-9,-46][k]);
      return [...p,a,v.size,0];
    };
    scenes.push(m);
  }

  function sample(index,t) {
    const scene=scenes[index],pose=scene.pose(t);
    return scene.vertices.map((v,i)=>{
      const p=scene.move(v,i,t);return [...rotate(p.slice(0,3),...pose),p[3],p[4],p[5]];
    });
  }
  let current=0,sceneTime=0,transition=null,points=sample(0,0);
  let playing=true,visible=true,manual=false,speed=1;
  let animationFrame=0,lastTime=null,width=0,height=0,scale=1,lastLabel='';

  function updateAccessibleLabel() {
    const scene=scenes[transition?transition.index:current];
    const label=scene.label;
    if(lastLabel!==label){stage.setAttribute('aria-label',label);lastLabel=label;}
  }
  function moveTo(index) {
    const target=sample(index,0),count=Math.max(points.length,target.length),from=[],to=[];
    for(let i=0;i<count;i++) {
      const a=points[i],b=target[i];
      from.push(a||[b[0],b[1],b[2],0,b[4],b[5]]);
      to.push(b||[a[0],a[1],a[2],0,a[4],a[5]]);
    }
    transition={index,elapsed:0,from,to,
      duration:motionPreference.matches?800:MORPH};
    updateAccessibleLabel();
  }
  function project(p) {
    const perspective=650/(650-p[2]);
    return [width/2+p[0]*perspective*scale,height/2+p[1]*perspective*scale,perspective];
  }
  function draw() {
    context.clearRect(0,0,width,height);
    if(!width||!height)return;
    const projected=points.map(project);
    const progress=transition?clamp(transition.elapsed/transition.duration):0;
    const scene=scenes[transition?transition.index:current];
    const lineOpacity=transition?ease((progress-.76)/.24):1;
    if(lineOpacity>0) {
      context.lineWidth=.65;
      scene.links.forEach(([a,b,opacity])=>{
        if(!projected[a]||!projected[b])return;
        const depth=clamp((points[a][2]+points[b][2]+300)/600);
        context.strokeStyle=`rgba(52,113,165,${opacity*lineOpacity*(.5+depth*.5)})`;
        context.beginPath();context.moveTo(projected[a][0],projected[a][1]);context.lineTo(projected[b][0],projected[b][1]);context.stroke();
      });
    }
    const order=points.map((_,i)=>i).sort((a,b)=>points[a][2]-points[b][2]);
    order.forEach(i=>{
      const p=points[i];if(p[3]<.01)return;
      const [x,y,perspective]=projected[i],depth=clamp((p[2]+160)/320);
      const alpha=clamp(p[3]*(.7+depth*.6)),r=p[4]*(.8+depth*.4)*perspective*Math.min(scale,1.6);
      const strength=clamp(depth+p[5]*.22);
      const rgb=[mix(107,36,strength),mix(152,112,strength),mix(185,175,strength)].map(Math.round);
      context.fillStyle=`rgba(${rgb.join(',')},${alpha})`;
      context.beginPath();context.arc(x,y,r,0,TAU);context.fill();
    });
  }
  function animate(now) {
    animationFrame=0;
    const delta=lastTime===null?0:Math.min(64,now-lastTime);lastTime=now;
    if(transition) {
      transition.elapsed+=delta;
      const progress=clamp(transition.elapsed/transition.duration);
      points=transition.from.map((p,i)=>{
        const u=ease((progress-noise(i,6)*.1)/.9),curl=Math.sin(Math.PI*u)**2*(motionPreference.matches?0:29);
        return p.map((v,k)=>mix(v,transition.to[i][k],u)+(k<3?(noise(i,k+11)-.5)*curl:0));
      });
      if(progress===1){current=transition.index;sceneTime=0;transition=null;points=sample(current,0);updateAccessibleLabel();}
    } else {
      sceneTime+=delta/1000*speed*(motionPreference.matches?.35:1);
      points=sample(current,sceneTime);
      if(!manual&&sceneTime>=HOLD)moveTo((current+1)%scenes.length);
    }
    draw();
    if(playing&&visible&&!document.hidden)animationFrame=requestAnimationFrame(animate);
  }
  function syncPlayback() {
    cancelAnimationFrame(animationFrame);animationFrame=0;lastTime=null;updateAccessibleLabel();
    if(playing&&visible&&!document.hidden)animationFrame=requestAnimationFrame(animate);
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;
    scale=Math.min(width/448,height/414);
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);draw();
  }
  stage.addEventListener('click',()=>{
    manual=false;playing=true;moveTo(((transition?transition.index:current)+1)%scenes.length);syncPlayback();
  });
  stage.addEventListener('keydown',event=>{
    if(event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
    const key=event.key.toLowerCase();if(!['p','r','arrowleft','arrowright','-','+','='].includes(key))return;
    event.preventDefault();
    if(key==='p')playing=!playing;
    else if(['-','+','='].includes(key))speed=Math.max(.5,Math.min(1.5,speed+(key==='-'?-.25:.25)));
    else{manual=true;playing=true;const index=transition?transition.index:current;moveTo((index+(key==='arrowleft'?-1:key==='arrowright'?1:0)+scenes.length)%scenes.length);}
    syncPlayback();
  });
  motionPreference.addEventListener('change',()=>{if(transition)moveTo(transition.index);syncPlayback();});
  document.addEventListener('visibilitychange',syncPlayback);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncPlayback();}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize',resize,{passive:true});
  resize(); syncPlayback();
})();
