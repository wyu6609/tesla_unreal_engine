// Original parametric Model Y Premium exterior and cabin. Coordinates in mm, X aft, Y up, Z left.
export function body(T, add) {
  const {sin,cos,abs,sqrt,PI,exp,pow,sign}=Math, mix=(a,b,t)=>a+(b-a)*t, clamp=t=>Math.max(0,Math.min(1,t));
  const curve=p=>x=>{
    let i=0;
    while(i<p.length-2 && p[i+1][0]<x)i++;
    const [a,b]=p[i],[c,d]=p[i+1], t=clamp((x-a)/(c-a)), l=p[i-1]??p[i],r=p[i+2]??p[i+1];
    return mix(b,d,t*t*(3-2*t))+(c-a)*t*(1-t)*((1-t)*(d-l[1])/(c-l[0])-t*(r[1]-b)/(r[0]-a));
  };
  const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  let output;
  function part(key,label,info,offset,group='body',optic){
    output=(g,m)=>{
      if(group==='cabin'||key.startsWith('windCam')||key==='cabinCam'){
        // Higher crossover seating and hip points relative to floor and steering shaft.
        let dy=118;
        if(key==='carpet')dy=32;
        if(key==='frunkBin'||key==='cargo')dy=0;
        if(key==='windCamCover')dy=124;
        if(key==='windCamL'||key==='windCamR'||key==='cabinCam'||key==='rearview')dy=133;
        if(key.startsWith('seatFront')||key==='seatRear'||key==='console'||key==='rearTouch')dy=93;
        g.translate(0,dy,0);
      }
      add(group,key,label,info,g,m,offset,'',optic);
    };
  }
  function surface(m,n,k,f,normal,finish){
    const a=[],idx=[], g=new T.BufferGeometry();
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      a.push(...f(i/n,j/k));
      if(i<n&&j<k){
        const p=j*(n+1)+i,q=p+n+1;
        idx.push(p,p+1,q,q,p+1,q+1);
      }
    }
    if(normal){
      const mid=new T.Vector3(...f(.5,.5));
      const du=new T.Vector3(...f(.501,.5)).sub(mid),dv=new T.Vector3(...f(.5,.501)).sub(mid);
      if(du.cross(dv).dot(new T.Vector3(...normal))<0)idx.reverse();
    }
    g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();if(finish)finish(g,n,k);output(g,m);
  }
  function sweep(m,r,pts,facets=8){
    const c=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    output(new T.TubeGeometry(c,Math.max(4,Math.ceil(pts.length*1.25)),r,facets),m);
  }
  function box(m,c,d,r=2,angle=0,ry=0,rx=0){
    r=Math.min(r,...d.map(v=>v*.49));
    const g=new T.BoxGeometry(1,1,1,7,7,7),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=[p.getX(i),p.getY(i),p.getZ(i)],h=a.map(x=>Math.max(0,abs(x)-.071429)*sign(x));
      const q=new T.Vector3(...h).normalize();
      p.setXYZ(i,...a.map((v,j)=>sign(v)*(d[j]/2-r)+q.getComponent(j)*r));
    }
    g.computeVertexNormals();output(g.rotateX(rx).rotateY(ry).rotateZ(angle).translate(...c),m);
  }
  function oval(m,c,d,angle=0,ry=0){
    output(new T.SphereGeometry(1,36,20).scale(...d).rotateY(ry).rotateZ(angle).translate(...c),m);
  }
  function camera(key,label,info,c,v,offset){
    const axis=new T.Vector3(...v).normalize();
    part(key,label,info,offset,'sensors',axis.toArray());
    const pose=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
    // Original sectional profiles, in mm. The lens module is schematic.
    const place=(g,m)=>output(g.applyQuaternion(pose).translate(...c),m);
    const lathe=(mat,p)=>place(new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),80),mat);
    const ring=(mat,r,t,y)=>place(new T.TorusGeometry(r,t,10,80).rotateX(PI/2).translate(0,y,0),mat);
    lathe('satin',[[0,-11],[12,-11],[12.8,-10.9],[13.3,-10.6],[13.65,-10],[13.7,-9.5],[13.7,-4.1],[14,-3.8],[16,-3.8],[16.55,-3.5],[16.95,-3],[17,-2.6],[17,-.5],[16.8,.15],[16,.6],[15.5,.62],[11.9,.62],[11.9,0],[0,0]]);
    ring('rubber',14.9,.55,.72);
    lathe('black',[[0,-.25],[12.45,-.25],[12.45,.9],[12.1,1.7],[11.85,1.9],[11.85,4.4],[11.5,4.95],[10.75,5.2],[10.75,6.8],[10.55,7.2],[10.05,7.5],[8.5,7.5],[8.1,7.05],[7.9,6.9],[7.4,6.9],[7,6.45],[6.9,4.1],[0,4.1]]);
    ring('steel',11.78,.18,3.75);
    ring('chrome',9.85,.12,7.49);
    for(const y of [2.12,2.6,3.08])ring('satin',11.85,.14,y);
    // Backing iris, convex coated element, inner pupil and thin retainer.
    lathe('blue',[[0,4.2],[7.05,4.2],[7.05,5.85],[6.5,6.05],[5.65,6.26],[4.95,6.31],[4.4,6.24],[3.8,6.03],[3.8,5.7],[0,5.7]]);
    lathe('black',[[0,5.74],[4.55,5.74],[4.44,6.31],[4,6.44],[2.6,6.52],[0,6.55]]);
    ring('steel',6.8,.16,6.32);
    place(new T.SphereGeometry(1,72,28).scale(6.85,1.8,6.85).translate(0,6,0),'glass');
    for(let j=0;j<4;j++){
      const r=15.52,a=PI*(j+.5)/2,x=r*cos(a),z=r*sin(a);
      place(new T.CylinderGeometry(.85,.95,.22,22).translate(x,.7,z),'steel');
      place(new T.CylinderGeometry(.43,.43,.05,6).translate(x,.82,z),'black');
    }
  }

  // Master body sections. The belt line rises toward the rear of the car.
  const nose=-2090,tail=2260;
  // The two NHTSA overhead views (22/05-06) show the quarter turning
  // inward well ahead of the lamp. These are fitted visual stations,
  // independent of the two registrations of the rescue sheet.
  const width=curve([[nose,797],[-1970,867],[-1820,922],[-1610,949],[-1445,955.35],
    [-1190,947],[-990,936],[-610,923],[-240,922],[260,921],[690,925],
    [1010,942],[1280,952.8],[1445,956.5],[1610,953.8],[1790,940],[1910,920],
    [2010,894],[2120,853],[2200,813],[tail,776]]);
  const belt=curve([[nose,824],[-1870,915],[-1530,995],[-1210,1021],[-995,1025],
    [-760,1034],[-330,1049],[160,1073],[630,1106],[980,1134],[1330,1167],
    [1620,1190],[1870,1182],[2060,1159],[tail,1146]]);
  // Keep the crest at its measured height. Give the windshield a longer,
  // gentler foot, and tighten the roll from the backlight into the ducktail.
  const top=curve([[nose,801],[-1880,873],[-1610,951],[-1320,1012],[-1082,1068],
    [-912,1145],[-681,1275],[-393,1415],[-152,1517],[112,1588],[328,1619],
    [455,1624],[622,1619],[820,1601],[1090,1558],[1370,1491],[1640,1409],
    [1890,1321],[2070,1263],[2180,1232],[tail,1238]]);
  const rise=x=>Math.max(0,top(x)-belt(x));
  const outer=(x,y)=>{
    const t=clamp(y/belt(x)),a=clamp((abs(x)-835)/430),wheel=a*a*(3-2*a);
    const door=1-wheel, rear=clamp((x-1490)/770);
    const hollow=.392+.092*clamp((x+955)/1970);
    // A continuous shoulder roll above the handle and a broad undercut,
    // with the crease climbing toward the rear wheel (22/01,02,21,26).
    const crown=20*(1-t)**2+55*(1-t)**4+35*t**13;
    const valley=door*(22*exp(-(((t-hollow)/.147)**2))+9*exp(-(((t-hollow+.066)/.042)**2))
      +9*exp(-(((t-.751)/.175)**2))-4.5*exp(-(((t-.884)/.065)**2)));
    const lowerTuck=rear*rear*(41*(1-t)**2+21*t**6);
    return width(x)-crown-valley-lowerTuck;
  };
  const rim=x=>outer(x,belt(x));
  const roofEdge=x=>rim(x)-rise(x)*.365-23-18*clamp((x-1100)/650);
  const edgeY=x=>Math.max(belt(x)+8,top(x)-Math.min(55,Math.max(10,rise(x)*.195)));
  const side=(s,x,t,d=0)=>[x,mix(belt(x),edgeY(x),t),s*(mix(rim(x),roofEdge(x),t)+Math.min(16,3+rise(x)*.031)*sin(t*PI)+d)];
  const upper=(x,t,d=0)=>{
    // Paired hood character lines fade into the cowl. The outer shoulder rolls toward the arch.
    const q=abs(t), hood=clamp((-x-1082)/195);
    const line=.635+.14*clamp((x-nose)/1008);
    const channel=hood*(8*exp(-(((q-line+.058)/.084)**2))-6*exp(-(((q-line)/.036)**2))
      +12*exp(-(((q-.887)/.115)**2))-6*q*q*(1-q));
    return [x,mix(top(x),edgeY(x),.64*t*t+.36*t**4)+d+channel,t*roofEdge(x)];
  };
  // Phase 2: E014, E013 and E328 are local section measurements, not
  // global offsets. Derive orthogonal tangent/normal frames from the original
  // exterior surface. Nominal dimensions below are in millimetres.
  const glassWidth=.96, glassThickness=4; // illustrative edge thickness
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const localFrame=(x,t)=>{
    const point=new T.Vector3(...upper(x,t));
    const along=new T.Vector3(...upper(x+.25,t)).sub(new T.Vector3(...upper(x-.25,t))).normalize();
    const cross=new T.Vector3(...upper(x,t+.0002)).sub(new T.Vector3(...upper(x,t-.0002))).normalize();
    const normal=cross.clone().cross(along).normalize();
    const seamAlong=along.clone().addScaledVector(cross,-along.dot(cross)).normalize();
    const seamCross=cross.clone().addScaledVector(along,-cross.dot(along)).normalize();
    return {point,normal,seamAlong,seamCross};
  };
  function glassPoint(x,t,key,depth=0){
    const {point,normal,seamAlong,seamCross}=localFrame(x,t);
    const side=smooth((abs(t)-.81)/(glassWidth-.81));
    point.addScaledVector(seamCross,-sign(t)*3.125*side);
    for(const [boundary,shift,flush] of key==='screenFront'?[[-140,-1.65,0]]:key==='sunroof'?[[-140,1.65,-1],[1400,-3.15,0]]:[[1400,3.15,0]]){
      const w=smooth(1-abs(x-boundary)/65);
      point.addScaledVector(seamAlong,shift*w).addScaledVector(normal,flush*w);
    }
    return point.addScaledVector(normal,-depth).toArray();
  }
  const roofRailEdge=(x,s)=>{
    const {point,normal,seamCross}=localFrame(x,s*glassWidth);
    return point.addScaledVector(seamCross,s*3.125).addScaledVector(normal,3.4).toArray();
  };
  const floorY=x=>x<-1850?mix(237,215,smooth((x-nose)/240)):x>1850?mix(215,255,smooth((x-1850)/410)):215;
  // Evaluate the same normal on adjacent painted patches. One-sided
  // triangle averages would otherwise leave a visible vertical joint.
  function flankNormals(s){
    return g=>{
      const {position:p,normal:n}=g.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),a=Math.max(nose,x-.5),b=Math.min(tail,x+.5);
        const dx=(outer(b,y)-outer(a,y))/(b-a),dy=outer(x,y+.5)-outer(x,y-.5);
        const len=Math.hypot(dx,dy,1);
        n.setXYZ(i,-dx/len,-dy/len,s/len);
      }
    };
  }
  function flank(s,xa,xb,n,base=floorY){
    surface('paint',n,56,(u,v)=>{
      const x=mix(xa,xb,u), y=mix(base(x),belt(x),v);
      return [x,y,s*outer(x,y)];
    },[0,0,s],flankNormals(s));
  }
  for(const s of [1,-1]){
    const L=s>0?'L':'R', loc=s>0?'Left ':'Right ';
    for(const e of [-1,1]){
      const x0=e*1445;
      part((e<0?'fender':'quarter')+L,loc+(e<0?'front fender':'rear quarter panel'),
        'The curved opening provides tire clearance. The shoulder links the front and rear body contours.',[0,0,s*795]);
      if(e<0){flank(s,nose,-1854,23,floorY);flank(s,-1036,-894,16,floorY);}
      else {flank(s,1854,tail,27,floorY);flank(s,1024,1036,5,floorY);}
      // The service-pose arrows in 18/01-02 are comparison points only.
      // The longitudinal openings still meet the original rocker returns.
      const arch=(t,r=409)=>[x0-r*cos(PI*t),356+(r+(e<0?22:12)*sin(PI*t)**2)*sin(PI*t)];
      surface('paint',128,48,(u,v)=>{
        const [x,h]=arch(u),y=mix(h,belt(x),v);
        return [x,y,s*outer(x,y)];
      },[0,0,s],flankNormals(s));
      // The arch moulding continues into the low corner returns, wrapping
      // under toward the shields rather than leaving an open lower edge.
      const corner=e<0?nose:tail;
      surface('black',42,12,(u,v)=>{
        const x=mix(e*1854,corner,u),y=floorY(x)+(e<0?54:79)*v;
        return [x,y,s*(outer(x,y)+3+2*sin(PI*v))];
      },[0,0,s]);
      surface('satin',42,8,(u,v)=>{
        const x=mix(e*1854,corner,u),y=floorY(x);
        return [x,y-12*sin(v*PI/2),s*mix(outer(x,y)+3,630,v)];
      },[0,-1,0]);
      const archPt=(u,r,d)=>{const [x,y]=arch(u,r);return [x,y,s*(outer(x,y)+d)]};
      surface('black',128,9,(u,v)=>archPt(u,409+(34+5*sin(PI*u))*v,1+5.7*(1-v)**2+1.2*sin(v*PI)),[0,0,s]);
      sweep('rubber',1.7,seq(72,u=>archPt(u,443+5*sin(PI*u),1.3)));
      const linerInner=670;
      surface('black',104,6,(u,v)=>{
        const [x,y]=arch(u,409+14*v*v);
        return [x,y,s*mix(outer(x,y)+5,linerInner,v)];
      },[0,-1,0]);
      surface('black',104,7,(u,v)=>{
        const notch=1-clamp((abs(u-.5)-.137)/.08);
        const [x,y]=arch(u,mix(423,362+51*notch,v));
        return [x,y,s*linerInner];
      },[0,0,s]);
      for(const j of [-1,1]){
        const x=x0+409*j;
        surface('black',6,3,(u,v)=>{
          const px=x+j*14*u*u,py=mix(floorY(px),356,v);
          return [px,py,s*mix(outer(px,py)+5,linerInner,u)];
        },[-j,0,0]);
        surface('black',5,6,(u,v)=>{
          const y=mix(floorY(x),356,v),px=x+j*38*u;
          return [px,y,s*(outer(px,y)+6*(1-u)**2+1)];
        },[0,0,s]);
      }
    }
    for(const [a,b,front] of [[-894,215,true],[215,1024,false]]){
      part((front?'frontDoor':'rearDoor')+L,loc+(front?'front door':'rear door'),
        'The outer skin covers a side impact structure. A flush handle keeps the air path smooth until the door is opened.',[front?-46:37,20,s*(front?1060:1035)]);
      const doorX=(x,v)=>x+(x===215?14:0)*(1-v)**1.6;
      for(const x of [a,b]){
        sweep('black',2.8,seq(28,v=>{
          const px=doorX(x,v),y=mix(215,belt(px),v);return [px,y,s*(outer(px,y)+1.3)];
        }));
      }
      // A shallow lower crease follows the sill.
      surface('paint',84,82,(u,v)=>{
        const x=mix(doorX(a,v),doorX(b,v),u),y=mix(215,belt(x),v);return [x,y,s*outer(x,y)];
      },[0,0,s],flankNormals(s));
      const cx=b-137,cy=belt(cx)-111;
      const handle=(u,v,d)=>{
        const x=cx+(u-.5)*176,y=cy+u*11+(v-.5)*(12+20*u)*Math.pow(Math.sin(PI*u)+.005,.24);
        return [x,y,s*(outer(x,y)+d)];
      };
      surface('black',28,4,(u,v)=>handle(u,v,2),[0,0,s]);
      sweep('satin',2.8,seq(18,u=>handle(u,.1,3)));
      sweep('black',2,seq(18,u=>{
        const x=mix(a,b,u);return [x,274,s*(outer(x,274)+.5)];
      }));
    }
    part('sill'+L,loc+'rocker cover','A low side cover shapes airflow along the edge of the floor and shields the sill from road spray.',[0,-125,s*580]);
    surface('black',96,8,(u,v)=>{
      const x=mix(-1036,1036,u),y=mix(174,275,v);
      return [x,y,s*(outer(x,y)+6-24*(1-v)**4)];
    },[0,0,s]);
    box('black',[0,204,s*827],[2070,67,126],18);
    sweep('satin',8,seq(32,u=>{const x=mix(-1045,1045,u);return [x,195,s*outer(x,195)]}));

    // The daylight opening is bounded by a swept roof rail, belt moulding and rear sail.
    const x1=-1082,x2=1890;
    part('rail'+L,loc+'roof frame','The roof pillars link the upper body to the sill and frame the side windows.',[0,480,s*475]);
    const t0=x=>{
      const k=Math.min(x,1700);
      return Math.max(.045,Math.min(.69,(15+97*clamp((k-935)/741)**2.6)/Math.max(1,edgeY(k)-belt(k))));
    };
    const t1=x=>1-Math.min(.27,37/Math.max(1,edgeY(x)-belt(x)));
    const aft=t=>mix(1596,1661,t)+13*sin(t*PI);
    const fore=t=>mix(-963,-742,t);
    const glazing=(x,t,d=2)=>side(s,x,mix(t0(x),t1(x),t),d);
    for(const t of [0,1])surface('paint',100,5,(u,v)=>{
      const x=mix(fore(t),aft(t),u);
      return side(s,x,mix(t?t1(x):t0(x),t,v));
    },[0,.2,s]);
    for(const [a,b] of [[v=>x1,fore],[aft,v=>x2]])surface('paint',32,32,(u,v)=>{
      // Parameterise the pillar from a vertical end to the outline of its window.
      const x=mix(a(v),b(v),u);
      return side(s,x,mix(t0(x),t1(x),v));
    },[0,.2,s]);
    for(const j of [0,1])for(const [p,q] of [[x1,fore(j)],[aft(j),x2]])surface('paint',24,4,(u,v)=>{
      const x=mix(p,q,u);
      return side(s,x,mix(j? t1(x):t0(x),j,v));
    },[0,.2,s]);
    // E013: painted outboard shoulder, recessed flange and separate glass.
    // The rail's outer edge still shares the original side surface boundary.
    surface('paint',54,6,(u,v)=>{
      const x=mix(-140,1400,u),a=roofRailEdge(x,s),b=upper(x,s);
      return a.map((p,i)=>mix(p,b[i],v));
    },[0,1,s*.35]);
    surface('black',54,3,(u,v)=>{
      const x=mix(-140,1400,u),f=localFrame(x,s*glassWidth);
      return f.point.addScaledVector(f.seamCross,s*mix(-4,4,v)).addScaledVector(f.normal,-4.5).toArray();
    },[0,1,0]);
    // A recessed reveal and fabric facing finish the quarter window from inside.
    const quarterJamb=(u,v,d)=>glazing(mix(1043+86*v,aft(v),u),v,-d);
    surface('satin',40,6,(u,v)=>quarterJamb(u,0,mix(2,65,v)),[0,1,0]);
    surface('fabric',40,6,(u,v)=>quarterJamb(u,1,mix(2,81,v)),[0,-1,0]);
    surface('satin',35,8,(u,v)=>quarterJamb(1,u,mix(2,70,v)),[-1,0,0]);
    surface('fabric',30,12,(u,v)=>{
      const x=mix(1050,1720,u),h=glazing(x,0,-61);
      return [x,mix(944,h[1]-2,v),mix(746*s,h[2],v)];
    },[0,0,-s]);
    sweep('fabric',17,seq(30,t=>glazing(1043+86*t,t,-37)));
    sweep('satin',7,seq(38,t=>quarterJamb(t,0,52)));
    part('window'+L,loc+'side glazing','The front and rear windows sit above the doors. The small fixed pane closes the space at the rear pillar.',[0,340,s*839]);
    // Phase 2 LH raised rear glass: 8 mm opening and zero flush step
    // at the B-pillar applique and fixed-quarter pane. RH is a mirrored
    // reconstruction, not an independently measured factory specification.
    const bEdge=v=>272+115*v,qEdge=v=>1043+86*v;
    const acrossSeam=(bound,v,d)=>{
      const x=bound(v),along=new T.Vector3(...glazing(x+.25,v,d)).sub(new T.Vector3(...glazing(x-.25,v,d))).normalize();
      const edge=new T.Vector3(...glazing(bound(v+.0002),v+.0002,d)).sub(new T.Vector3(...glazing(bound(v-.0002),v-.0002,d))).normalize();
      return along.addScaledVector(edge,-along.dot(edge)).normalize();
    };
    const shifted=(bound,v,d,shift)=>new T.Vector3(...glazing(bound(v),v,d)).addScaledVector(acrossSeam(bound,v,d),shift);
    const rearStart=v=>shifted(bEdge,v,6,8),rearEnd=v=>shifted(qEdge,v,2,-4),quarterStart=v=>shifted(qEdge,v,2,4);
    const blendEdge=(base,nominal,target,w)=>new T.Vector3(...base).addScaledVector(target.clone().sub(new T.Vector3(...nominal)),w);
    surface('glass',52,14,(u,v)=>glazing(mix(fore(v),210+115*v,u),v),[0,0,s]);
    surface('glass',52,14,(u,v)=>{
      const base=glazing(mix(bEdge(v),qEdge(v),u),v);
      const first=blendEdge(base,glazing(bEdge(v),v),rearStart(v),smooth(1-u/.15));
      return blendEdge(first.toArray(),glazing(qEdge(v),v),rearEnd(v),smooth(1-(1-u)/.15)).toArray();
    },[0,0,s]);
    surface('glass',52,14,(u,v)=>blendEdge(glazing(mix(qEdge(v),aft(v),u),v),glazing(qEdge(v),v),quarterStart(v),smooth(1-u/.15)).toArray(),[0,0,s]);
    // Recessed weatherstrips leave the measured glass edges visible.
    for(const [a,b] of [[v=>new T.Vector3(...glazing(bEdge(v),v,6)),rearStart],[rearEnd,quarterStart]]){
      surface('black',3,28,(u,v)=>a(v).lerp(b(v),u).add(new T.Vector3(0,0,-s*4)).toArray(),[0,0,s]);
    }
    for(const t of [0,1]) sweep('black',10,seq(92,u=>glazing(mix(fore(t),aft(t),u),t,5)));
    for(const t of [0,1])sweep('satin',3,seq(48,u=>quarterJamb(u,t,-13)));
    for(const bound of [fore,aft])sweep('black',9,seq(30,v=>glazing(bound(v),v,5)));
    for(const bound of [fore,aft])for(const v of [0,1])oval('black',glazing(bound(v),v,5),[10,10,10]);
    surface('black',8,20,(u,v)=>glazing(139+u*133+v*115,v,6),[0,0,s]);
    const [px,py,pz]=glazing(226,.2,8);
    camera('pillarCam'+L,loc+'pillar camera','The side camera looks outward from the pillar between the doors to monitor nearby traffic.',[px,py,pz],[-.41,.2,s],[0,400,s*1080]);
    part('mirror'+L,loc+'door mirror','The rearward-facing mirror gives the driver a view along the side of the car.',[-260,270,s*1010]);
    sweep('black',24,[[-767,1070,s*876],[-724,1086,s*936],[-672,1129,s*977]]);
    oval('black',[-683,1130,s*981],[68,40,84],.06,.18*s);
    oval('paint',[-683,1148,s*981],[65,39,84],.06,.18*s);
    oval('chrome',[-642,1140,s*980],[16,36,83],.03,.13*s);
    part('repeater'+L,loc+'fender repeater','A compact lamp signals a turn to road users alongside the car. It shares the housing with a camera.',[-342,92,s*707],'sensors');
    const fx=-991,fy=857,fz=s*outer(fx,fy);
    surface('black',20,10,(u,v)=>{
      const x=fx+mix(-67,59,u),y=fy+mix(18,-48*u,v)+u*20;
      return [x,y,s*(outer(x,y)+3+10*u)];
    },[0,0,s]);
    sweep('amber',3,seq(12,u=>{const x=fx+mix(-58,44,u);return [x,fy+9+u*16,s*(outer(x,fy+9+u*16)+8+10*u)]}));
    camera('fenderCam'+L,loc+'rear-facing side camera','The camera below the mirror looks back beside the car, covering the adjacent lane.',[fx+57,fy,s*(abs(fz)+12)],[.85,0,.5*s],[-315,88,s*921]);
  }

  function lid(x,t,d=0){
    const z=t*rim(x),k=roofEdge(x)/rim(x);
    if(abs(t)<=k)return upper(x,t/k,d);
    // Invert the shoulder section so the end cap meets the curved fender
    // rather than drawing a straight chord between its end points.
    let lo=0,hi=1;
    for(let i=0;i<15;i++){
      const f=(lo+hi)/2;
      if(side(1,x,f)[2]>abs(z))lo=f;
      else hi=f;
    }
    return [x,mix(belt(x),edgeY(x),(lo+hi)/2)+d,z];
  }
  for(const [x1,x2,key,title,desc,offset,material] of [
    [nose,-1082,'hood','Front trunk lid','The hood closes the storage compartment above the front drive and thermal hardware.',[-470,620,0],'paint'],
    [-1082,-140,'screenFront','Windshield','The raked windshield shelters the cabin. Two outward-facing cameras look through the top of the glass.',[-322,775,0],'glass'],
    [-140,1400,'sunroof','Panoramic glass roof','The fixed glass panel brings daylight into the cabin between the roof rails.',[0,940,0],'roof'],
    [1400,1890,'screenRear','Rear roof glass','The curved backlight carries the roof line over the rear seat to the trunk.',[299,768,0],'roof'],
    [1890,tail,'deck','Rear liftgate','The powered liftgate closes the luggage compartment. A raised trailing edge shapes the air leaving the car.',[486,564,0],'paint']
  ]){
    part(key,title,desc,offset);
    if(material==='paint'){
      for(const s of [-1,1]){
        const cuts=54;
        surface(material,cuts,48,(u,v)=>upper(mix(x1,x2,u),s*v),[0,1,0]);
        surface('paint',cuts,6,(u,v)=>side(s,mix(x1,x2,u),v),[0,.6,s]);
        if(key==='deck'){
          // A short, turned-up trailing lip and its shadow gap wrap the hatch.
          const lip=(u,v)=>{const t=u*.97,x=2164+96*v,p=upper(x,t*s);
            return [p[0]+v*v*23*(1-t**4),p[1]+(1-t**3)*v*v*14,p[2]];};
          surface('paint',42,12,(u,v)=>lip(u,v),[0,1,0]);
          surface('paint',42,4,(u,v)=>{const a=lip(u,1),b=upper(tail,s*u*.97);
            return a.map((p,i)=>mix(p,b[i],v));},[1,-.6,0]);
          sweep('black',2.1,seq(46,u=>upper(tail,s*u*.97,-2.5)));
        }
        sweep('black',2.3,seq(46,u=>upper(mix(x1,x2,u),s*mix(key==='hood'?.63:.79,.86,u),.8)));
      }
      if(x2!==tail)sweep('black',3,seq(52,u=>upper(x2,2*u-1,.5)));
    }else{
      // Independently trimmed glass surfaces with real edge separation.
      // Use a continuous transverse grid rather than duplicate center seams.
      surface(material,96,96,(u,v)=>glassPoint(mix(x1,x2,u),(2*v-1)*glassWidth,key),[0,1,0]);
      for(const x of [x1,x2])surface('black',96,1,(u,v)=>glassPoint(x,(2*u-1)*glassWidth,key,glassThickness*v),[x===x1?-1:1,0,0]);
      for(const s of [-1,1]){
        surface('black',96,1,(u,v)=>glassPoint(mix(x1,x2,u),s*glassWidth,key,glassThickness*v),[0,0,s]);
        if(key!=='sunroof')surface('black',96,5,(u,v)=>{
          const x=mix(x1,x2,u),a=glassPoint(x,s*glassWidth,key,.8),b=upper(x,s,-.8);
          // Keep the border on its pane at the measured transverse joint.
          const f=localFrame(x,s);
          const d=key==='screenFront'?-1.65*smooth(1-abs(x+140)/65):3.15*smooth(1-abs(x-1400)/65);
          const out=new T.Vector3(...b).addScaledVector(f.seamAlong,d).toArray();
          return a.map((p,i)=>mix(p,out[i],v));
        },[0,1,0]);
      }
      // Phase 2 rack alignment marks follow the actual curved glass edge;
      // no holes or mounting points are inferred from these visual indexes.
      if(key==='sunroof')for(const s of [-1,1]){
        const steps=800,arc=[0];
        let last=new T.Vector3(...glassPoint(x1,s*glassWidth,key));
        for(let i=1;i<=steps;i++){
          const next=new T.Vector3(...glassPoint(mix(x1,x2,i/steps),s*glassWidth,key));
          arc.push(arc.at(-1)+last.distanceTo(next));last=next;
        }
        for(const distance of [227,arc.at(-1)-412]){
          const j=arc.findIndex(a=>a>=distance),u=(j-1+(distance-arc[j-1])/(arc[j]-arc[j-1]))/steps,x=mix(x1,x2,u);
          surface('satin',2,3,(u,v)=>glassPoint(x+(u-.5)*1.2,s*(glassWidth-.001-v*.008),key,-.25),[0,1,0]);
        }
      }
      // The elastic backing sits under, rather than over, the seam. It
      // does not mask the gap or weld the two top surfaces together.
      if(key==='sunroof')for(const [x,other] of [[x1,'screenFront'],[x2,'screenRear']]){
        surface('black',96,2,(u,v)=>{
          const t=(2*u-1)*glassWidth,a=glassPoint(x,t,key,5),b=glassPoint(x,t,other,5);
          return a.map((p,i)=>mix(p,b[i],v));
        },[0,1,0]);
      }
    }
  }
  part('wiper','Windscreen wipers','A pair of pivoting arms clears the windscreen so the driver and forward cameras have a clear view.',[-332,506,0]);
  for(const s of [-1,1]){
    sweep('black',7,seq(24,u=>upper(-1024+34*u,s*(u*.81+.07),8)));
    sweep('satin',9,seq(16,u=>upper(-1075+61*u,s*(.07+u*.46),13)));
  }

  // Tangent nose and tail caps have a rounded plan view, a rising corner, and a recessed lower lip.
  const frontOut=curve([[0,181],[.08,224],[.22,194],[.27,212],[.46,242.75],[.76,232],[1,197]]);
  const rearOut=curve([[0,111],[.11,164],[.32,181.5],[.435,178.5],[.57,159],[.79,124],[.97,129],[1,144]]);
  const round=(t,front)=>sqrt(Math.max(0,1-pow(abs(t),front?2.68:2.25)));
  const cap=(e,t,v,d=0)=>{
    const front=e<0,x=front?nose:tail;
    const y=mix(floorY(x),belt(x),v),z=t*outer(x,y);
    const q=round(t,front);
    // Begin turning before the cap; match the side station derivative
    // instead of ending the quarter with a near-vertical flat wall.
    const run=front?frontOut(v):rearOut(v), roll=front?.51:.615;
    const zw=z-t*run*q*roll*pow(abs(t),2);
    return [x+e*(run*q+d),y+q*mix(front?-13:0,front?-57:22,v),zw];
  };
  const capTop=(e,t,v,d=0)=>{
    const a=cap(e,t,1),b=lid(e<0?nose:tail,t);
    // Match the panel slope at the hood and liftgate joins. The cap rolls more
    // sharply at its outer lip, above the light bar.
    const seam=lid((e<0?nose:tail)-e,t);
    const tangent=(seam[1]-b[1])*abs(b[0]-a[0]);
    const slope=b[1]-a[1];
    const lip=e<0?slope*.81:1.67*slope;
    const dy=v*(1-v)*((lip-slope)*(1-v)-(tangent-slope)*v);
    return [mix(a[0],b[0],v),mix(a[1],b[1],v)+d+dy,mix(a[2],b[2],v)];
  };
  for(const e of [-1,1]){
    const front=e<0;
    part(front?'nose':'bumperRear',front?'Front fascia':'Rear bumper cover',front?
      'A broad closed nose guides air around the car. The low intake admits cooling air to the front heat exchangers.':
      'The rear bumper cover wraps the impact beam. The lower valance blends the flat floor into the wake.',
      [e*740,0,0]);
    for(const s of [-1,1]){
      // The width derivative of the side skin continues through the
      // perimeter of each bumper. Blend across the final five stations.
      surface('paint',88,76,(u,v)=>cap(e,s*sin(u*PI/2),v),[e,0,s*.25],(g,n,k)=>{
        const normals=g.attributes.normal,x=front?nose:tail;
        for(let j=0;j<=k;j++){
          const y=mix(floorY(x),belt(x),j/k),w=outer(x,y);
          const seamNormal=new T.Vector3(e*(outer(x-e,y)-w),outer(x,y-1)-w,s).normalize();
          for(let d=0;d<5;d++){
            const i=j*(n+1)+n-d;
            const p=new T.Vector3().fromBufferAttribute(normals,i).lerp(seamNormal,(1-d/5)**2).normalize();
            normals.setXYZ(i,p.x,p.y,p.z);
          }
        }
      });
      const atEdge=roofEdge(front?nose:tail)/rim(front?nose:tail);
      surface('paint',86,17,(u,v)=>capTop(e,s*atEdge*u,v),[0,1,0]);
      surface('paint',28,17,(u,v)=>capTop(e,s*mix(atEdge,.99996,sin(u*PI/2)),v),[0,.55,s]);
    }
    // The black splitter and diffuser return past the outer grille to
    // the arch trim. Use the cap itself to follow the bumper radius.
    for(const s of [-1,1]){
      surface('black',80,10,(u,v)=>{
        const t=sin(u*PI/2),k=smooth((t-(front?.59:.72))/(front?.41:.28));
        const p=cap(e,s*t,v*mix(.042,front?.092:.089,k),3);
        p[2]+=s*k*(3+2*sin(PI*v));
        return p;
      },[e,0,s*.4]);
      surface('satin',80,8,(u,v)=>{
        const t=sin(u*PI/2),p=cap(e,s*t,0,3);
        const k=smooth((t-(front?.59:.72))/(front?.41:.28));
        return [mix(p[0],front?nose:tail,v),p[1]-12*sin(v*PI/2),mix(p[2]+3*s*k,630*s*t,v)];
      },[0,-1,0]);
    }
    const valance=(u,v,d=3)=>{
      const t=(u*2-1)*(front?mix(.823,.692,smooth(v)):mix(.982,.873,smooth(v)));
      const h=front?.263*(1-pow(abs(2*u-1),14))+.012:.361*(1-pow(abs(2*u-1),16))+.025;
      return cap(e,t,mix(.002,h,v),d);
    };
    surface('black',106,14,(u,v)=>valance(u,v),[e,0,0]);
    sweep('satin',7,seq(84,u=>valance(u,1,7)));
    if(front){
      for(const s of [-1,1]){
        sweep('black',2.3,seq(26,v=>capTop(-1,s*mix(.625,.635*roofEdge(nose)/rim(nose),v),v,1.3)));
        sweep('black',2.1,seq(22,v=>capTop(-1,s*.625*v,0,1.4)));

      }
      // Deep lower cooling grille with staggered vertical struts and louver lips.
      for(const v of [.18,.40,.62,.84]){
        surface('satin',62,3,(u,k)=>valance(u,v+.042*k,6+10*k),[-1,.4,0]);
        sweep('black',2.8,seq(68,u=>valance(u,v+.04,16)));
      }
      for(let j=-17;j<=17;j++)sweep('satin',2.9,seq(10,v=>valance(.5+j*.027,v,7)));
      sweep('black',5,seq(68,u=>valance(u,.03,8)));
      part('frontLightbar','Front light bar','Three light sections span the nose above the headlamps. The slim upper assembly provides the daylight signature.',[-829,380,0]);
      for(const s of [1,-1]){
        const light=(u,v,d=3)=>{
          const t=u*.994;
          const width=.037+.029*smooth((u-.612)/.32);
          const base=cap(-1,t*s,1-width*(1-v),d);
          const lift=clamp((u-.65)/.35)**2;
          base[0]-=lift*6*v;
          base[1]+=lift*10*v;
          base[2]+=s*(d+2)*lift;
          return base;
        };
        surface('black',95,9,(u,v)=>light(u,v),[-1,.25,s*.15]);
        for(const [a,b] of [[0,.625],[.633,1]]){
          surface('led',66,4,(u,v)=>light(mix(a,b,u),mix(.25,.82,v),6),[-1,.25,s*.15]);
          sweep('white',2.3,seq(46,u=>light(mix(a,b,u),.18,7)));
        }
        // Continue the daytime lamp around the side before it tapers into the fender.
        const wrap=(u,v,d=4)=>{
          const a=light(1,v,d),x=mix(a[0],-1976+v*31,u),y=mix(a[1],861+v*19,u);
          return [x,y,s*mix(abs(a[2]),outer(x,y)+d,clamp(u*3))];
        };
        surface('black',20,6,(u,v)=>wrap(u,v),[0,0,s]);
        surface('led',24,6,(u,v)=>wrap(u*.89,mix(.25,.82,v),6),[0,0,s]);
      }
      for(const s of [1,-1]){
        part('headlight'+(s===1?'L':'R'),(s===1?'Left':'Right')+' LED headlamp',
          'The low headlight module sits below the daylight strip in the outer bumper. Its optics direct light onto the road.',[-717,203,403*s]);
        const lamp=(u,v,d=5)=>{
          const t=mix(.568,.964,u)+.076*(1-v)*(1-u);
          return cap(-1,s*t,mix(.526-.022*u,.609+.026*u,v),d);
        };
        // Outer black pocket, inner lamp carrier, lens and finned regulator.
        surface('black',48,12,(u,v)=>lamp(u,v),[-1,0,s*.48]);
        surface('roof',48,8,(u,v)=>lamp(.045+.91*u,.10+.75*v,7),[-1,0,s*.48]);
        surface('satin',36,5,(u,v)=>lamp(u,1,5-60*v),[0,1,0]);
        for(const u of [0,1])surface('black',8,5,(v,t)=>lamp(u,v,5-60*t),[0,0,s*(u?1:-1)]);
        surface('black',32,8,(u,v)=>lamp(u,v,-54),[1,0,0]);
        for(let j=1;j<=9;j++)sweep('satin',2.1,seq(5,v=>lamp(.22+j*.046,.10+.75*v,-61)));
        sweep('chrome',2.5,seq(30,u=>lamp(u,.04,8)));
        sweep('satin',4.2,seq(30,u=>lamp(u,.84,8)));
        sweep('amber',4,seq(12,u=>lamp(mix(.84,.95,u),.56,9)));
        for(const t of [.175,.37,.57]){
          oval('roof',lamp(t,.5,7),[10,17,21],0,.34*s);
          sweep('chrome',2.4,seq(10,u=>lamp(t+.065*Math.cos(u*PI),.4+.26*Math.sin(u*PI),18)));
          sweep('led',3.3,seq(8,u=>lamp(t+mix(-.045,.045,u),.36,18)));
        }
        part('curtain'+(s===1?'L':'R'),(s===1?'Left':'Right')+' air curtain',
          'A narrow passage outboard of the lamp guides air around the spinning tire.',[-587,67,s*599]);
        surface('black',8,22,(u,v)=>cap(-1,s*mix(.94-.042*(1-v),.966,u),mix(.107,.55,v),5),[-1,0,s]);
      }
      // 23/04-06: central camera recess above the grille.
      box('black',cap(-1,0,.298,1),[9,43,66],4);
      camera('noseCam','Front bumper camera','The low camera above the grille provides a view immediately ahead of the car.',cap(-1,0,.298,4),[-1,0,0],[-1040,0,0]);
    }else{
      for(const s of [-1,1]){
        // The powered hatch return wraps around each corner lamp.
        sweep('black',2.5,seq(42,v=>cap(1,s*(.816+.067*(1-v)**2),mix(.343,.806,v),1.7)));
        sweep('black',2.5,seq(38,v=>cap(1,s*v*.887,.343,1.5)));
        sweep('black',2.5,seq(12,v=>cap(1,s*.849,mix(.938,1,v),2.3)));
        sweep('black',2.5,seq(19,v=>capTop(1,s*mix(.849,.86*roofEdge(tail)/rim(tail),v),v,1.5)));
      }
      for(const s of [1,-1]){
        // Reflector surrounds and lower diffuser ridges.
        surface('satin',22,5,(u,v)=>cap(1,mix(.507,.782,u)*s,mix(.294,.344,v),5),[1,0,s*.5]);
        sweep('black',4.5,seq(36,u=>cap(1,mix(.172,.83,u)*s,.04,5)));
        for(let j=0;j<3;j++)sweep('satin',4.1,seq(14,v=>cap(1,s*(.26+.082*j),mix(.005,.105,v),7)));
      }
      // A separate raised diffuser center, tapering vertical returns and
      // lower corner lights follow 23/10,17,24-26.
      surface('satin',64,6,(u,v)=>cap(1,(u*2-1)*mix(.73,.59,v),.018+.097*v,6+v*9),[1,-.6,0]);
      for(const s of [-1,1]){
        sweep('black',6,seq(32,u=>cap(1,s*mix(.53,.94,u),.298-.131*smooth((u-.68)/.32),9)));
        surface('red',28,4,(u,v)=>cap(1,s*mix(.567,.836,u),.294+.026*v-.025*u**3,11),[1,0,s*.3]);
      }
      // A crisp return below the liftgate lip separates it from the rear lamp.
      sweep('black',2.4,seq(112,t=>cap(1,mix(-.849,.849,t),.953,3)));
      part('plate','Rear number plate carrier','The number plate is recessed into the dark lower valance.',[879,-272,0]);
      box('black',[2441,428,0],[18,178,347],8);
      box('satin',[2452,428,0],[8,153,305],4);
      for(const s of [1,-1])oval('chrome',[2453,488,s*96],[3,6,6]);
      camera('rearCam','Reversing camera','The rear camera above the plate covers the area immediately behind the car.',[2393,1048,0],[1,-.42,0],[1130,45,0]);
      part('rearBar','Indirect rear light bar','The cross-car lamp directs light onto a rear panel below the dark trim. Its broad reflected glow helps other drivers see the car.',[910,309,0]);
      for(const s of [1,-1]){
        const strip=(u,v,d=6)=>cap(1,s*.935*u,mix(.814-.015*u**4,.951,v),d);
        surface('black',66,10,(u,v)=>strip(u,v),[1,0,s*.4]);
        // Dark brow shades a curved red receiver (23/29-32). The narrower
        // upper emitter remains distinct in an isolated lamp view.
        surface('roof',72,6,(u,v)=>strip(u,mix(.68,.96,v),11+6*sin(PI*v)),[1,0,s*.4]);
        surface('red',72,9,(u,v)=>strip(u,mix(.21,.66,v),9+5*sin(PI*v)),[1,0,s*.4]);
        surface('tail',72,5,(u,v)=>strip(u,mix(.553,.635,v),16),[1,0,s*.4]);
        sweep('satin',4,seq(72,u=>strip(u,.73,14)));
      }
      // Spaced raised rear lettering, drawn as original single strokes.
      const letters=[
        [[[-1,1],[1,1]],[[0,1],[0,-1]]],
        [[[-1,1],[1,1]],[[-1,0],[1,0]],[[-1,-1],[1,-1]]],
        [[[1,1],[-1,1],[-1,0],[1,0],[1,-1],[-1,-1]]],
        [[[-1,1],[-1,-1],[1,-1]]],
        [[[-1,1],[1,1]],[[-1,-1],[-1,.08],[1,.08],[1,-1]]]
      ];
      letters.forEach((glyph,i)=>{
        for(const stroke of glyph)for(let j=1;j<stroke.length;j++){
          const points=stroke.slice(j-1,j+1).map(([p,q])=>cap(1,((2-i)*141-p*21)/902,.781+.016*q,6));
          sweep('satin',3,points);
        }
      });
      for(const s of [1,-1]){
        part('rearLight'+(s>0?'L':'R'),(s>0?'Left':'Right')+' tail lamp',
          'The lamp wraps around the rear corner, combining signal and brake lighting.',[720,240,s*397]);
        const lamp=(u,v,d=4)=>{
          if(u<.66){
            const t=mix(.933,1,sin(u/.66*PI/2)), h=mix(.799,.951,v);
            const p=cap(1,t*s,h,d);
            p[2]+=s*d*clamp((u-.39)/.27);
            return p;
          }
          const k=(u-.66)/.34,x=mix(tail+d,1975,k);
          const y=mix(mix(floorY(tail),belt(tail),mix(.799,.951,v)),1115-21*(1-v),k);
          return [x,y,s*(outer(x,y)+d)];
        };
        surface('black',80,16,(u,v)=>lamp(u,v),[1,0,s]);
        surface('satin',22,6,(u,v)=>lamp(mix(.026,.373,u),mix(.087,.167,v),8),[1,0,s]);
        sweep('satin',4,seq(45,u=>lamp(mix(.02,.376,u),.03,8)));
        surface('red',44,5,(u,v)=>lamp(mix(.002,s<0?.952:.676,u),mix(.338+.09*u,.61,v),12),[1,0,s]);
        sweep('satin',3,seq(29,u=>lamp(mix(.012,.452,u),.12+.16*sin(PI*u),10)));
        surface('satin',28,7,(u,v)=>{
          const k=mix(.018,.449,u);
          return lamp(k,mix(.08,.14+.14*sin(PI*u),v),11);
        },[1,0,s]);
        sweep('tail',6,seq(26,u=>cap(1,mix(.54,.736,u)*s,.316,10)));
      }
      part('chargeDoor','Charge port door','This flap keeps road spray out of the charging inlet at the driver-side rear corner.',[502,216,775]);
      const flap=(u,v,d=8)=>{
        const x=2155+mix(-51-100*v,98,u),y=971+mix(-64+16*(1-u)**1.6,143,v);
        return [x,y,outer(x,y)+d+1.5];
      };
      surface('black',22,12,(u,v)=>flap(u,v),[0,0,1]);
      sweep('satin',2,seq(24,t=>flap(t,.03,10)));
      surface('red',22,3,(u,v)=>flap(u,mix(.57,.704,v),15),[0,0,1]);
    }
  }

  // An instrument-panel light line and two screens replace a conventional gauge pod.
  const interior=(key,label,info,offset)=>part(key,label,info,offset,'cabin');
  interior('instrumentPanel','Dashboard','A concealed vent runs across the cabin. The driver reads speed and driving information on the center display.',[-316,353,0]);
  // 05/01, 05/08-10 and 21/08-10: arc the grille, air slot and
  // cloth fascia across the car. All profile dimensions are illustrative.
  // Closed panel with matching perimeter returns, in local X/Y/Z.
  function cabinPanel(mat,n,m,point){
    for(const y of [0,1])surface(mat,n,m,(u,v)=>point(u,y,v),[0,2*y-1,0]);
    for(const x of [0,1])surface(mat,1,m,(u,v)=>point(x,u,v),[2*x-1,0,0]);
    for(const z of [0,1])surface(mat,n,1,(u,v)=>point(u,v,z),[0,0,2*z-1]);
  }
  const dashCurve=(z)=>47*(z/758)**2+24*(z/758)**8;
  const dashLayer=(mat,x0,x1,y0,y1,span,drop=0)=>{
    cabinPanel(mat,5,52,(u,v,t)=>{
      const z=mix(-span,span,t),q=z/span;
      return [mix(x0,x1,u)+dashCurve(z)+2*sin(PI*v),
        mix(y0,y1,v)-drop*q*q+3*sin(PI*u),z];
    });
  };
  box('black',[-751,704,0],[151,208,1440],42);
  dashLayer('leather',-932,-639,808,843,753,14);
  dashLayer('fabric',-690,-625,756,803,749,13);
  dashLayer('black',-696,-632,723,754,748,13);
  dashLayer('leather',-698,-619,676,722,748,13);
  // Slotted defroster / speaker grille rolls around the foot of the screen.
  dashLayer('black',-914,-807,842,848,728,14);
  for(const x of [-896,-867,-838])sweep('rubber',2.2,seq(36,t=>{
    const z=mix(-711,711,t);return [x+dashCurve(z),851-14*(z/728)**2,z];
  }));
  for(const [m,r,x,y] of [['blue',2.4,-622,804],['satin',2.1,-623,754],['satin',2.6,-617,723]]){
    sweep(m,r,seq(48,t=>{const z=mix(-750,750,t);return [x+dashCurve(z),y-13*(z/749)**2,z]}));
  }
  // Glovebox door, lower knee bolster and a hollow mount for the screen.
  box('black',[-663,596,-385],[88,161,588],28,.08);
  box('leather',[-621,605,-385],[24,132,570],11,.08);
  box('black',[-652,571,400],[73,185,621],31,.12);
  for(const z of [-41,41])box('satin',[-609,800,z],[71,64,7],3,.15);
  for(const y of [770,830])box('black',[-609,y,0],[70,8,86],3,.15);
  // Flared ducts on the back of the carrier with circular inlet and
  // flattened outlet. The visible horizontal slot stays uninterrupted.
  for(const side of [-1,1]){
    surface('black',14,32,(u,v)=>{
      const a=v*2*PI,t=smooth(u),r=mix(39,13,t);
      return [mix(-895,-680,u),mix(584,735,t)+r*sin(a),
        side*mix(242,403,u)+mix(39,142,t)*cos(a)];
    },[0,0,-1]);
    output(new T.TorusGeometry(39,4,6,36).rotateY(PI/2).translate(-895,584,242*side),'rubber');
    for(const z of [226,568])box('satin',[-688,527,side*z],[40,32,78],6);
  }
  interior('steerWheel','Steering wheel','The steering column links the wheel to the electric power steering rack. The spokes carry thumb controls.',[-82,294,350]);
  const center=[-445,825,405],wheel=(x,y,z)=>[center[0]+x*.917-y*.398,center[1]+x*.398+y*.917,center[2]+z];
  output(new T.TorusGeometry(174,18,16,92).rotateY(PI/2).rotateZ(.41).translate(...center),'leather');
  box('leather',center,[83,144,175],37,.41);
  for(const s of [-1,1]){
    sweep('leather',20,seq(28,t=>{
      const a=(s>0?-.61:PI-.61)+1.22*t;
      return wheel(-1,174*sin(a),174*cos(a));
    }),12);
    sweep('satin',6,[wheel(13,9,75*s),wheel(14,6,128*s),wheel(9,1,155*s)]);
  }
  // Cast crest in relief on the central steering pad.
  surface('satin',16,5,(u,v)=>wheel(43,mix(16,21,v)+4*Math.cos((u-.5)*PI),mix(-19,19,u)),[1,.45,0]);
  surface('satin',16,5,(u,v)=>wheel(43,mix(6,11,v)+5*Math.cos((u-.5)*PI),mix(-17,17,u)),[1,.45,0]);
  surface('satin',8,10,(u,v)=>wheel(43,mix(-20,12,v),mix(-1-4*v,1+4*v,u)),[1,.45,0]);
  box('black',wheel(-84,0,0),[106,90,115],30,.41);
  // 05/01-02: the lower spoke forks around an open triangular center.
  for(const s of [-1,1]){
    const spoke=t=>wheel(0,mix(-157,-56,t),s*(12+41*t*t));
    sweep('black',11,seq(12,spoke));
    sweep('satin',3.5,seq(12,t=>wheel(10,mix(-157,-56,t),s*(12+41*t*t))));
  }
  sweep('black',39,[wheel(-135,0,0),wheel(-196,0,0),[-685,722,405]]);
  sweep('satin',11,[wheel(-125,18,54),wheel(-102,32,108),wheel(-85,37,178)]);
  box('black',wheel(-85,37,182),[32,34,54],14,.41);
  for(const s of [-1,1]){
    box('satin',wheel(1,7,125*s),[42,54,85],16,.41);
    box('black',wheel(20,9,113*s),[18,45,54],8,.41);
    box('chrome',wheel(30,8,112*s),[7,15,18],3,.41);
    for(let j=-2;j<=2;j++)box('satin',wheel(34,8+2.5*j,112*s),[1,1,15],.4,.41);
    box('white',wheel(30,8,128*s),[2,4,4],.8,.41);
  }

  interior('pedalSet','Driver pedals','The accelerator requests motor torque electronically. The separate brake pedal adds stopping force through the brake system.',[-265,139,332]);
  for(const [z,w,h,x] of [[267,58,130,-562],[400,115,71,-544]]){
    sweep('satin',11,[[-674,500,z],[-640,432,z],[x-20,304,z]]);
    box('rubber',[x,305,z],[26,h,w],12,.27);
    for(let j=-2;j<=2;j++)box('black',[x+14,309,z+j*w*.165],[5,h*.84,5],2,.27);
  }

  function display(front){
    const w=front?354:177,h=front?199:100;
    const c=front?[-568,805,0]:[413,516,0];
    const a=front?.15:.18;
    const p=(x,y,z)=>[c[0]+x*cos(a)-y*sin(a),c[1]+x*sin(a)+y*cos(a),z];
    if(front)interior('frontTouch','Center touchscreen','This screen combines driving information, maps, charging controls and climate functions in one place.',[-170,640,0]);
    else interior('rearTouch','Rear touchscreen','Rear passengers have a separate display for climate controls and entertainment.',[350,380,0]);
    box('black',c,[23,h+17,w+17],9,a);
    box('satin',p(9,0,0),[6,h+14,w+14],3,a);
    box('black',p(11,0,0),[3,h+10,w+10],1.4,a);
    box('screen',p(12,0,0),[3,h,w],1.3,a);
    box('satin',p(14,-h*.42,0),[1,h*.15,w*.986],.3,a);
    for(let j=0;j<9;j++)box(j===3?'blue':'white',p(15,-h*.42,w*(j-4)*.094),[1,h*.04,h*.048],.3,a);
    if(front){
      box('blue',p(14,62,111),[1,5,40],.3,a);
      for(const s of [-1,1])sweep('white',1,seq(8,t=>p(13.7,-52+90*t,108+s*(18+23*(1-t)))));
      box('white',p(14,-18,109),[2,29,14],.95,a);
      for(const n of [-1,1]){
        sweep('satin',1,[p(14,84,-78+n*39),p(14,-27,-47+n*72),p(14,-63,-57+n*65)]);
        sweep('satin',1,[p(14,n*49,44),p(14,n*45,-71),p(14,n*25,-165)]);
      }
      const road=[p(14,82,-132),p(14,51,-71),p(14,26,-65),p(14,5,-52),p(14,-61,-85)];
      sweep('blue',2,road);
    }
  }
  display(true);display(false);
  interior('console','Center console','A raised console supplies storage, cup holders and charging space. Rear passengers use the vents and controls at its back.',[114,462,0]);
  // 05/20-22, 21/11-12: stepped center tunnel with two charging
  // pads, a sliding lid, separate cup rims and floor-mounted side feet.
  box('satin',[-42,398,0],[905,227,298],47);
  box('black',[-68,509,0],[855,72,277],28);
  box('leather',[198,561,0],[366,77,286],30);
  sweep('fabric',1.8,seq(24,t=>[mix(51,343,t),600-1.8*(2*t-1)**8,0]));
  for(const x of [-302,-213])box('satin',[x,550,0],[86,14,249],6);
  box('chrome',[-258,557,0],[5,4,232],1);
  box('black',[-421,589,0],[176,22,264],10,-.50);
  for(const s of [-1,1]){
    box('rubber',[-415,600,62*s],[160,6,116],2,-.50);
    box('satin',[-414,601,129*s],[172,8,6],2,-.50);
    box('black',[-346,565,62*s],[11,23,119],5,-.50);
    output(new T.CylinderGeometry(43,43,6,36).translate(-78,546,61*s),'black');
    output(new T.TorusGeometry(45,4,8,42).rotateX(PI/2).translate(-78,551,61*s),'satin');
    for(const x of [-407,289]){
      box('cast',[x,286,s*123],[79,66,16],6);
      box('cast',[x,255,s*130],[81,12,37],4);
      output(new T.CylinderGeometry(7,7,6,16).translate(x,265,s*140),'steel');
    }
  }
  // 21/15-16: console owns the end module, twin louvers and ports.
  // Rear display glass remains separately selectable on rearTouch.
  box('black',[380,455,0],[44,241,263],20,.10);
  box('rubber',[409,418,0],[9,55,216],4);
  for(const s of [-1,1]){
    for(const y of [401,413,425,437])box('satin',[415,y,54*s],[10,3,95],1,-.12);
    box('black',[421,418,54*s],[10,24,8],3);
    box('satin',[410,367,35*s],[7,13,30],3);
    box('rubber',[414,367,35*s],[5,8,23],2);
  }
  interior('carpet','Cabin floor','The flat floor covers the battery enclosure and provides mounting space for the seat rails.',[0,209,0]);
  box('fabric',[-187,295,0],[1494,30,1580],14);
    for(const s of [-1,1]){
      box('black',[34,356,s*395],[456,68,389],23);
      // Riser feet connect the seat rail platforms to the steel crossmembers.
      for(const x of [-175,245])for(const z of [245,545]){
        box('cast',[x,342,s*z],[55,40,48],4);
      }
    }
  box('black',[782,478,0],[411,47,1280],22);
  box('fabric',[-754,466,0],[27,374,1540],12,.22);
  box('fabric',[809,436,0],[514,38,1495],18);
  for(const s of [1,-1]){
    const loc=s>0?'Left ':'Right ',L=s>0?'L':'R';
    interior('innerDoor'+L,loc+'door trim','An inner panel houses a pull, a storage pocket and a speaker grille. Its upper trim continues the dashboard line.',[0,205,s*655]);
    for(const c of [-313,614]){
      const h=c<0?993:749;
      // 21/03-07: rear cards taper toward the wheelhouse. Give the
      // wraparound upper shoulder a visible backing and a return at the
      // armrest, with a deep pocket and circular speaker below the pull.
      const rear=c>0, frontX=c-h*.49, endX=c+h*.49;
      const doorPoint=(u,v,w)=>{
        const lower=1-smooth(v/.72);
        const x=mix(frontX+lower*(rear?55:36),endX-lower*(rear?142:44),u);
        const y=mix(360+17*(2*u-1)**4,874+(rear?42:20)*u,v);
        const z=mix(753+16*(2*v-1)**2+6*(2*u-1)**4,832,w);
        return [x,y,s*z];
      };
      const card=(u,v,w)=>doorPoint(u,v,s>0?w:1-w);
      for(const t of [0,1]){
        surface('leather',18,16,(u,v)=>card(u,v,t),[0,0,2*t-1]);
        surface('leather',18,2,(u,w)=>card(u,t,w),[0,2*t-1,0]);
        surface('leather',16,2,(v,w)=>card(t,v,w),[2*t-1,0,0]);
      }
      const trimPath=(u,v,d=0)=>{
        const x=mix(frontX+8,endX-8,u);
        return [x,744+mix(0,103,v)+(rear?42:20)*u+12*sin(PI*u),s*(749-8*sin(PI*u)+d)];
      };
      surface('fabric',26,6,(u,v)=>trimPath(u,v),[0,0,-s]);
      for(const v of [0,1])surface('satin',26,2,(u,t)=>trimPath(u,v,26*t),[0,2*v-1,0]);
      sweep('blue',2.7,seq(26,u=>trimPath(u,.97,-1)));
      const pull=t=>[c+h*(.36-.66*t),621+139*smooth((t-.37)/.63),s*(715+26*t**3)];
      for(const d of [-1,1])sweep('black',21,seq(17,t=>{const a=pull(t);a[2]+=d*12;return a}));
      sweep('satin',3,seq(17,t=>{const a=pull(t);a[2]-=s*32;return a}));
      box('leather',[c+h*.169,627,s*724],[h*.4,58,80],25);
      box('black',[c+h*.075,656,s*715],[100,9,47],4);
      const switches=s>0&&!rear?4:1;
      for(let j=0;j<switches;j++){
        box('satin',[c+h*.075+(switches===1?0:16*(2*(j%2)-1)),662,
          s*(715+(switches===1?0:10*(2*Math.floor(j/2)-1)))],[23,8,15],3);
      }
      const grilleX=c-h*.336,grilleY=rear?652:498,radius=rear?53:72;
      oval('black',[grilleX,grilleY,s*751],[radius,radius,10]);
      output(new T.TorusGeometry(radius-4,2.3,6,36).translate(grilleX,grilleY,s*745),'satin');
      for(let j=-4;j<=4;j++){
        const b=j*.18;
        const extent=radius*sqrt(.76-b*b);
        sweep('fabric',1.25,[[-extent,0],[0,-2],[extent,0]].map(([dx,dz])=>
          [grilleX+dx,grilleY+radius*b,(742+dz)*s]),5);
      }
      box('black',[c+23,506,s*734],[h*.46,95,62],28,-.075);
      box('leather',[c+23,479,s*712],[h*.47,103,35],17,-.075);
      for(const u of [.13,.5,.81]){
        const [x,y]=doorPoint(u,.18,1);
        output(new T.CylinderGeometry(8,8,15,12).rotateX(PI/2).translate(x,y,839*s),'black');
      }
    }
    interior('seatFront'+L,loc+'front seat','The front seat slides along floor rails. The shaped cushion, side bolsters and head restraint locate and support the occupant.',[0,484,s*292]);
    const z=395*s;
      for(const q of [-1,1]){
        box('satin',[30,356,z+q*150],[440,42,34],8);
        for(const x of [-175,235]){
          box('cast',[x,333,z+q*150],[58,25,46],5);
          output(new T.CylinderGeometry(10,10,5,18).translate(x,380,z+q*150),'chrome');
        }
      }
    box('black',[35,388,z],[422,80,452],35);
    box('leather',[2,462,z],[480,119,468],55,-.073);
    box('fabric',[-22,508,z],[390,39,300],18,-.07);
    // 05/03, 05/13-16 and 20/01. Taper at shoulder height; the
    // rear shell and pocket track the rake of the seat back. Adjustment
    // rockers sit on the outboard face of the cushion (LHD driver).
    const seatProfile=(u,v,w)=>{
      const t=2*w-1,width=219-58*smooth((v-.51)/.49)+12*sin(PI*v);
      const x=194+140*v+mix(-62,62,u)+21*t*t;
      return [x,457+641*v-12*t*t,z+t*width];
    };
    for(const end of [0,1]){
      surface('leather',18,18,(v,w)=>seatProfile(end,v,w),[2*end-1,0,0]);
      surface('leather',5,18,(u,w)=>seatProfile(u,end,w),[0,2*end-1,0]);
      surface('leather',5,18,(u,v)=>seatProfile(u,v,end),[0,0,2*end-1]);
    }
    box('fabric',[196,795,z],[48,457,284],23,-.21);
    box('black',[346,770,z],[45,507,334],22,-.215);
    box('leather',[343,672,z],[49,238,299],23,-.215);
    sweep('fabric',3,seq(16,t=>[394-7*(2*t-1)**2,785-7*sin(t*PI),z+mix(-138,138,t)]));
    box('leather',[321,1132,z],[168,236,286],73,-.13);
    box('black',[14,408,z+226*s],[301,64,26],12,-.07);
    box('satin',[-68,406,z+241*s],[79,18,11],5,-.07);
    box('satin',[11,410,z+241*s],[17,44,12],5,-.28);
    if(s>0)output(new T.CylinderGeometry(19,19,12,24).rotateX(PI/2).translate(77,405,z+242*s),'satin');
    for(const q of [-1,1]){
      oval('leather',[187,748,z+q*183],[104,282,64],-.24);
      oval('leather',[2,482,z+q*177],[229,72,54],-.11);
      box('satin',[321,1023,z+q*76],[21,107,22],10,-.19);
      sweep('satin',2,seq(16,t=>[103+123*t,569+420*t,z+139*q]));
    }
    box('red',[145,492,z-223*s],[45,25,37],6,-.4);
    // Retracted belts run along the outboard edge of each backrest.
    const beltPath=[[179,431,z+262*s],[285,720,z+270*s],[298,1025,z+269*s],[288,1134,z+245*s]];
    const c=new T.CatmullRomCurve3(beltPath.map(p=>new T.Vector3(...p)));
    surface('fabric',28,2,(u,v)=>{
      const p=c.getPoint(u);return [p.x+(v-.5)*43,p.y,p.z];
    },[0,0,s]);
    box('black',[288,1134,z+245*s],[68,39,27],12);
    box('chrome',[277,1011,z+269*s],[44,23,12],6,.26);
  }
  interior('seatRear','Rear bench','Three rear seating positions share the bench above the raised rear floor. The folding seat backs extend the cargo space.',[478,430,0]);
  box('leather',[812,518,0],[482,135,1381],63,-.063);
  // 20/02, 05/17-19: outboard recline releases on the seat shoulders
  // and recessed covers at the lower latch junctions.
  for(const side of [-1,1]){
    box('black',[1168,1034,593*side],[82,25,69],10,-.34);
    box('satin',[1169,1046,593*side],[49,10,44],4,-.34);
    for(const z of [298,577]){
      box('black',[929,586,z*side],[56,28,53],12,-.10);
      box('satin',[931,600,z*side],[8,6,30],2,-.10);
    }
  }
  // Phase 2 seat reference: single cushion above independent LH 60% and
  // RH 40% support frames. Keep the original assembly key and explosion.
  const split=-131.5, seatOuter=657.5, splitGap=7;
  for(const [lo,hi,centerSection] of [[-seatOuter,split-splitGap/2,false],[split+splitGap/2,seatOuter,true]]){
    const z=(lo+hi)/2,w=hi-lo;
    box('leather',[1080,765,z],[161,592,w],Math.min(43,w*.08),-.34);
    // Visible structural frame below the cushion; coordinates and sections
    // are schematic, based on the isolated assembly photographs.
    for(const side of [lo+35,hi-35]){
      box('black',[815,431,side],[418,31,31],4);
      box('cast',[1019,468,side],[82,66,27],7,-.26);
    }
    for(const x of [643,952])box('black',[x,431,z],[34,33,w-56],4);
    box('satin',[988,470,z],[24,34,w-44],4);
    const joints=centerSection?[lo+43,z,hi-43]:[lo+43,hi-43];
    for(const zz of joints)box('cast',[643,411,zz],[68,20,50],5);
    for(const zz of [lo+43,hi-43])box('cast',[971,411,zz],[68,20,50],5);
  }
  for(const z of [-218,-84,218]){
    box('black',[1004,537,z],[35,54,35],6,-.22);
    box('red',[1001,561,z],[31,12,28],3,-.22);
  }
  for(const j of [-1,0,1]){
    const z=j*441;
    box('fabric',[1005,779,z],[49,421,j===0?244:338],23,-.34);
    box('leather',[1170,j?1093:1032,z],[154,187,224],57,-.17);
    box('fabric',[793,566,z],[399,54,324],24,-.05);
    for(const q of [-1,1])oval('leather',[1024,772,z+(j===0&&q<0?100:177)*q],[83,277,j===0&&q<0?25:46],-.34);
  }
  interior('cargo','Rear storage well','Above the drive unit, a flat load floor connects the cargo compartment to the folding rear seats.',[656,436,0]);
  // 20/10-13: the shaped front board follows the wheelhouse, while a
  // separate curved aft board has a finger recess at the liftgate.
  cabinPanel('fabric',28,24,(u,v,w)=>[
    mix(1154,1580,u),mix(613,649,v),(2*w-1)*(455-21*sin(PI*u))
  ]);
  cabinPanel('fabric',18,96,(u,v,w)=>{
    const t=2*w-1,notch=24*smooth((.15-abs(t))/.045);
    return [mix(1586,2144-70*t*t-notch,u),mix(613,649,v),455*t];
  });
  box('black',[1583,617,0],[15,14,896],5);
  box('rubber',[2127,614,0],[49,14,164],5);
  box('satin',[2111,650,0],[27,4,64],1.8);
  for(const s of [-1,1]){
    box('fabric',[1692,770,469*s],[1011,309,26],12);
    box('fabric',[1731,916,s*605],[919,37,298],16);
    for(const [x,n] of [[1447,250],[1791,396]])box('satin',[x,651,s*393],[n,8,24],3);
  }
  box('black',[2159,704,0],[28,149,912],13);
  interior('frunkBin','Front storage tub','A shallow storage tub fits above the forward drive unit, ahead of the heat pump and beneath the hood.',[-481,345,0]);
  box('black',[-1660,632,0],[348,34,677],16);
  for(const s of [-1,1]){
    box('satin',[-1658,702,334*s],[358,175,29],14,0,0,.03*s);
    box('satin',[-1660+s*165,702,0],[29,175,647],14,-s*.094);
  }
  interior('rearview','Interior mirror','The mirror gives the driver a direct rearward view through the cabin and rear glass.',[66,477,0]);
  sweep('black',13,[[-356,1242,0],[-282,1216,0],[-217,1196,0]]);
  box('black',[-218,1180,0],[48,83,258],23,.04,-.125);
  box('chrome',[-195,1181,0],[9,67,232],4,.04,-.125);
  part('windCamCover','Windscreen camera housing','The cowl shields the forward cameras from cabin reflections near the upper edge of the windshield.',[-330,869,0],'sensors');
  box('black',[-305,1274,0],[205,77,196],36,.44);
  for(const s of [1,-1]){
    camera('windCam'+(s>0?'L':'R'),(s>0?'Left':'Right')+' forward camera','A forward-facing camera looks through the windshield at the road and its surroundings.',[-404,1251,s*45],[-1,.22,0],[-565,875,186*s]);
  }
  camera('cabinCam','Cabin camera','The interior camera above the mirror supports driver attention monitoring.',[-222,1297,0],[1,-.31,0],[80,748,0]);
}
