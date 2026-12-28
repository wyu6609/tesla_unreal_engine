// Original parametric Model Y Premium exterior and cabin. Coordinates in mm, X aft, Y up, Z left.
import {doorMount,lidMount,support} from './Closures.mjs';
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
  function pin(m,a,b,r,n=16){
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a));
    const g=new T.CylinderGeometry(r,r,dir.length(),n);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    output(g.applyQuaternion(q).translate(...a.map((x,i)=>mix(x,b[i],.5))),m);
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
  // Three profile registrations put the screen below the roof-relative
  // envelope. Fair the cowl into the header without moving the peak or tail.
  // Intermediate sections are a visual fit, not surveyed glass coordinates.
  const top=curve([[nose,801],[-1880,876],[-1610,972],[-1320,1054],[-1082,1135],
    [-912,1226],[-681,1360],[-393,1478],[-152,1548],[112,1596],[328,1619],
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
  // The overhead pair (22/05-06) shows the roof narrowing while the rear
  // haunch widens. Fair a separate inset into the backlight and liftgate
  // without moving the belt or changing any longitudinal crown stations.
  // These are fitted sections, not millimetres inferred from image pixels.
  const inset=curve([[150,0],[300,0],[470,8],[630,22],[820,54],[1030,100],
    [1240,145],[1430,174],[1610,184],[1800,152],[1930,103],[2140,18],[tail,0]]);
  const roofEdge=x=>rim(x)-rise(x)*.365-23-18*clamp((x-1100)/650)-inset(x);
  const edgeY=x=>Math.max(belt(x)+8,top(x)-Math.min(55,Math.max(10,rise(x)*.195)));
  const side=(s,x,t,d=0)=>[x,mix(belt(x),edgeY(x),t),s*(mix(rim(x),roofEdge(x),t)+Math.min(16,3+rise(x)*.031)*sin(t*PI)+d)];
  // The hood shut lines feed the optical joints without reversing
  // direction at the hood-to-fascia transition (22/07,09).
  const hoodCut=x=>{
    const u=clamp((x-nose)/1008);
    return mix(529,.86*roofEdge(-1082),u*(1.2-.2*u))/roofEdge(x);
  };
  // 02/03,06,07 and 22/05,11,25: the hood has one broad crown and
  // a smooth rolled shoulder. The front edge sweeps down into the lamp.
  // Cowl, fender belt, wheel openings and lamp seats remain fixed.
  const hoodCrown=curve([[nose,842],[-1900,917],[-1700,976],[-1500,1022],
    [-1300,1067],[-1082,1135]]);
  const upper=(x,t,d=0)=>{
    const crown=x< -1082?hoodCrown(x):top(x);
    const shoulder=46*t**6*(1-t*t)*smooth((-1082-x)/385);
    return [x,mix(crown,edgeY(x),.64*t*t+.36*t**4)+d+shoulder,t*roofEdge(x)];
  };
  // Model the shut line as a recessed channel between two stamped
  // sheets. The same 2.8 mm visual gap follows both portions of the lid.
  // Its vertices coincide with the painted edges, including the nose join.
  const lightJoin=.693;
  const hoodSheets=(n,shape,cut,span)=>{
    const edge=(u,k)=>cut(u)+1.4*k/span(u);
    for(const inside of [true,false]){
      const m=inside?46:22;
      const at=(u,v)=>inside?v*edge(u,-1):mix(edge(u,1),1,v);
      surface('paint',n,m,(u,v)=>shape(u,at(u,v)),[0,1,0],g=>{
        // Use surface tangents across the die line and center joint so
        // the white paint reflects the same light on either side.
        const normals=g.attributes.normal;
        const vec=(u,t)=>new T.Vector3(...shape(u,t));
        for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
          const u=i/n,t=at(u,j/m),h=.0001;
          const along=vec(clamp(u+h),t).sub(vec(clamp(u-h),t));
          const across=vec(u,clamp(t+h)).sub(vec(u,clamp(t-h)));
          const normal=across.cross(along);
          if(t===0)normal.z=0;
          normal.normalize().multiplyScalar(normal.y<0?-1:1);
          normals.setXYZ(j*(n+1)+i,...normal.toArray());
        }
      });
    }
    surface('black',n,4,(u,v)=>{
      const p=shape(u,edge(u,2*v-1));
      p[1]-=1.15*sin(PI*v);
      return p;
    },[0,1,0]);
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
  // 22/05-06: the glass narrows inside a widening painted surround.
  // Trace a bowed lower edge on the existing crown. Preserve the E328
  // normal section at 1400 and the shoulder and spoiler locations.
  const backEnd=t=>2242-116*t*t;
  const backWidth=x=>glassWidth*mix(1,(roofEdge(1400)-55*clamp((x-1400)/726))/roofEdge(x),smooth((x-1400)/175));
  const backPoint=(u,t,depth=0)=>{
    const x=mix(1400,backEnd(t),u);
    return glassPoint(x,t*backWidth(x),'screenRear',depth);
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
  const opening=(e,t,r=409)=>[e*1445-r*cos(PI*t),356+(r+(e<0?22:12)*sin(PI*t)**2)*sin(PI*t)];
  // 04/04, 22/03, 19 and 21. The rear leaf follows the forward
  // arc into the rocker. Above the moulding its cut turns out past
  // the handle before tucking in again at the quarter glass.
  const arcEnd=48/128, arcStartRow=13, shoulderRow=49, rows=82;
  const [joinX,joinY]=opening(1,arcEnd);
  const quarterX=curve([[0,joinX],[.27,1315],[.64,1343],[.78,1348],[.83,1344],[1,1282]]);
  const shoulder=v=>{
    const x=quarterX(v);
    return [x,mix(joinY,belt(x),v)];
  };
  const rearEdge=v=>{
    const row=rows*v;
    if(row<=arcStartRow)return [1036,mix(215,356,row/arcStartRow)];
    if(row<=shoulderRow)return opening(1,arcEnd*(row-arcStartRow)/(shoulderRow-arcStartRow));
    return shoulder((row-shoulderRow)/(rows-shoulderRow));
  };
  for(const s of [1,-1]){
    const L=s>0?'L':'R', loc=s>0?'Left ':'Right ';
    let rearCladding;
    for(const e of [-1,1]){
      const x0=e*1445;
      part((e<0?'fender':'quarter')+L,loc+(e<0?'front fender':'rear quarter panel'),
        'The curved opening provides tire clearance. The shoulder links the front and rear body contours.',[0,0,s*795]);
      if(e<0){flank(s,nose,-1854,23,floorY);flank(s,-1036,-894,16,floorY);}
      else flank(s,1854,tail,27,floorY);
      // The service-pose arrows in 18/01-02 are comparison points only.
      // The longitudinal openings still meet the original rocker returns.
      const arch=(t,r)=>opening(e,t,r);
      surface('paint',e<0?128:80,e<0?48:rows-shoulderRow,(u,v)=>{
        const [base,h]=arch(e<0?u:mix(arcEnd,1,u));
        const x=base+(e<0?0:(quarterX(v)-joinX)*(1-u)**2),y=mix(h,belt(x),v);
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
      // The forward piece of the rear arch moulding clips onto the
      // moving leaf (04/04). Split both its rolled face and weatherstrip
      // on the actual shoulder curve, including the flared outer edge.
      const crossing=depth=>{
        let lo=arcEnd,hi=arcEnd+.0625;
        for(let j=0;j<20;j++){
          const t=(lo+hi)/2,[x,y]=arch(t,409+(34+5*sin(PI*t))*depth);
          if(x<quarterX((y-joinY)/(belt(x)-joinY)))lo=t;
          else hi=t;
        }
        return (lo+hi)/2;
      };
      const cladding=leaf=>{
        const station=(u,v)=>e<0?u:leaf?u*(crossing(v)-.0015):mix(crossing(v)+.0015,1,u);
        const n=e<0?128:leaf?48:80;
        surface('black',n,9,(u,v)=>{
          const t=station(u,v);
          return archPt(t,409+(34+5*sin(PI*t))*v,1+5.7*(1-v)**2+1.2*sin(v*PI));
        },[0,0,s]);
        sweep('rubber',1.7,seq(n/2,u=>{
          const t=station(u,1)+(e<0?0:leaf?-.001*u:.001*(1-u));
          return archPt(t,443+5*sin(PI*t),2.2);
        }));
        // Wrap the inner moulding over the splash return. At the door
        // end the flexible seal laps the stationary tub while the leaf
        // carries the entire bright-side flange away on separation.
        surface('black',n,4,(u,v)=>{
          const t=station(u,0)+(e<0?0:leaf?.0025*u:-.0025*(1-u))*v;
          return archPt(t,409-(e>0?8:1.5)*v,6.7-.8*v);
        },[0,-1,0]);
        const j=leaf?-1:e;
        for(const end of e<0?[-1,1]:[j])surface('black',5,6,(u,v)=>{
          const x=x0+end*(409+38*u),y=mix(floorY(x),356,v);
          return [x,y,s*(outer(x,y)+6*(1-u)**2+1)];
        },[0,0,s]);
        if(leaf){
          surface('black',4,6,(u,v)=>{
            const x=x0-409+5*u,y=mix(174,356,v);
            return [x,y,s*(outer(x,y)+6.7-.8*u)];
          },[0,0,s]);
          surface('rubber',4,9,(u,v)=>{
            const t=crossing(v)+mix(-.002,.002,u);
            return archPt(t,409+(34+5*sin(PI*t))*v,2.7+4.8*(1-v)**2);
          },[0,0,s]);
          surface('rubber',5,4,(u,v)=>archPt(arcEnd+mix(-.004,.004,u),409-8*v,7.5),[0,0,s]);
        }
      };
      cladding(false);
      if(e>0)rearCladding=()=>cladding(true);
      // Reverse the roll above the wishbone so the removable splash panel
      // clears the outboard knuckle and damper cap during separation.
      const pocket=u=>e<0?smooth((231-abs(-385*cos(PI*u)-36))/70):0;
      const linerInner=u=>mix(685,799,pocket(u));
      // Roll around the sill end plate at each inner foot and carry the
      // flange down to the bottom of the rocker, below the painted skin.
      const rocker=u=>smooth((e*cos(PI*u)-.961)/.039);
      const returnRadius=(u,v)=>mix(409+8*v*v,409-(e<0?39:46)*smooth(v/.18),rocker(u));
      const relief=u=>e>0?3*(1-smooth((u-arcEnd)/.05)):0;
      surface('rubber',104,12,(u,v)=>{
        const [x,y]=arch(u,returnRadius(u,v)-relief(u)*(1-v));
        return [x,y,s*mix(outer(x,y)+5,linerInner(u),v)];
      },[0,-1,0]);
      // 18/10 and 23/11: a formed splash liner returns behind the spring
      // pocket, leaving the hub and links open. Keep this with the fender
      // or quarter in Vehicle mode where the inner structural tub is hidden.
      // Dimensions are visual fits to this suspension, not service datums.
      const lip=u=>mix(e<0?576+58*smooth((sin(PI*u)-.25)/.75):653,770,pocket(u));
      // The charge conductors arc behind the forward wall of the rear well.
      const innerRadius=u=>returnRadius(u,1)-(e>0?30*sin(PI*u)**2:0);
      const shelf=(u,v)=>{
        const [x,y]=arch(u,mix(returnRadius(u,1),innerRadius(u),v)+4*sin(PI*v));
        return [x,y,s*mix(linerInner(u),lip(u),v)];
      };
      surface('rubber',104,12,shelf,[0,-1,0]);
      const liner=(u,v)=>{
        const clearance=380-22*sin(PI*u)**3;
        const radius=mix(285+22*sin(PI*u),clearance,smooth(pocket(u)*6));
        const [x,y]=arch(u,mix(innerRadius(u),radius,v));
        const bead=(5*exp(-(((v-.21)/.07)**2))+7*exp(-(((v-.81)/.06)**2)))*sin(PI*v);
        return [x,y,s*(lip(u)+bead+12*sin(PI*v)*(1-pocket(u)))];
      };
      surface('rubber',104,18,liner,[0,0,s]);
      if(e<0){
        // Return the two sides of the splash guard behind the tread.
        // The central service slot leaves the upright and wishbone visible.
        for(const k of [-1,1]){
          const guard=(u,v)=>{
            const dx=35+k*mix(k<0?133-29*v:78,k<0?257:245-35*v**4,u);
            const edge=k<0?709.5+37*smooth((-dx-92)/29):710+15*smooth((dx-151)/40);
            const y=mix(655-62*smooth(u/.73),edge,v);
            const z=mix(k<0?606:625,608,smooth((u-.55)/.45));
            return [x0+dx,y,s*(z+5*sin(PI*v)+3*sin(PI*u))];
          };
          surface('rubber',21,8,guard,[0,0,s]);
          // Fold the leading edge inward behind the control-arm cutout.
          // At grazing angles the radiused cheek shields the storage
          // tub and coolant manifold, leaving the spring pocket open.
          surface('rubber',8,10,(u,v)=>{
            const [x,y,z]=guard(0,mix(k<0?.62:.46,1,v));
            return [x+(k<0?-34:-22*v)*u,y+(k<0?-2:1)*u,z-s*(k<0?60:35)*u];
          },[-k,0,s*.4]);
          // Turn in a pair of stiffened lips. The notch between them
          // clears the knuckle as it swings out past the upper joint.
          const lipEnd=(u,v)=>{
            const [x,y,z]=guard(0,mix(.30,1,v));
            const tip=x0+(k<0?-64:61)+k*4*(1-v)**2;
            const rise=k<0?0:7*smooth(u/.6)*v*v;
            return [mix(x,tip,u),y-3*u+rise,mix(z,s*(614+3*sin(PI*v)),u)+s*4*sin(PI*u)];
          };
          surface('rubber',14,8,lipEnd,[0,0,s]);
          if(k>0){
            const mountingLip=(u,v)=>{
              const [x,y,z]=lipEnd(1,v);
              return [x+5*u,y,z+s*39*u];
            };
            surface('rubber',8,8,mountingLip,[-1,0,s*.3]);
            // A folded tab passes outboard of the knuckle, just below
            // the upper ball, to support the opposite side of the slot.
            const tongue=(u,v)=>[x0+mix(-46+15*v,16,u),669+42*v,s*(612+5*sin(u*PI))];
            surface('rubber',12,8,tongue,[0,0,s]);
            surface('rubber',4,6,(u,v)=>{
              const a=tongue(1,mix(.82,.90,u));
              return [a[0],a[1],s*mix(612,653,v)];
            },[-1,0,0]);
            surface('rubber',4,8,(u,v)=>{
              const a=tongue(1,mix(.82,.90,u)),b=mountingLip(1,mix(.80,.90,u));
              return [mix(a[0],b[0],v),mix(a[1],b[1],v),mix(s*653,b[2],v)+s*22*(1-(2*v-1)**6)];
            },[0,1,0]);
          }
          // Fold a mounting tab from the outboard edge into the liner.
          surface('rubber',4,3,(u,v)=>{
            const a=guard(1,mix(.25,.75,u)),b=liner((k<0?31:77)/104,mix(8,4,u)/18);
            return a.map((x,i)=>mix(x,b[i],v));
          },[-k,0,s*.3]);
        }
      }
      // Fold the forward/rear splash flanges back to the floor bulkhead,
      // around the lower link openings, leaving the center pocket open.
      for(const end of e<0?[-1,1]:[-1])surface('rubber',27,10,(u,v)=>{
        const t=end<0?u*27/104:1-u*27/104;
        const [x,y,z]=liner(t,1),flare=1-smooth((u-.8)/.2);
        if(e<0&&end<0){
          const r=Math.hypot(x-x0,y-356),k=mix(1,252/r,v);
          return [x0+(x-x0)*k,356+(y-356)*k,s*mix(s*z,486,v)];
        }
        return [x-end*35*v,y-16*v,s*mix(s*z,308+(e<0?135*(1-flare):258*smooth((u-.42)/.34)),v)];
      },[-end,0,s*.3]);
      for(const j of [-1,1]){
        const x=x0+409*j;
        const base=px=>j===-e?174:floorY(px);
        // Turn the same profile down at each end. The lower leg tapers
        // back towards the bumper or rocker, clear of the rolling tire.
        for(const [profile,n,normal] of [[shelf,12,[-j,0,0]],[liner,18,[0,0,s]]]){
          surface('rubber',n,8,(u,v)=>{
            const [px,,z]=profile(j<0?0:1,u);
            return [px,mix(base(px),356,v),z];
          },normal);
        }
        surface('rubber',12,8,(u,v)=>{
          const t=j<0?0:1,px=x0+j*(returnRadius(t,u)-relief(t)*(1-u)),py=mix(base(px),356,v);
          return [px,py,s*mix(outer(px,py)+5,linerInner(j<0?0:1),u)];
        },[-j,0,0]);
      }
    }
    for(const [a,b,front] of [[-894,215,true],[215,1036,false]]){
      part((front?'frontDoor':'rearDoor')+L,loc+(front?'front door':'rear door'),
        'The outer skin covers a side impact structure. A flush handle keeps the air path smooth until the door is opened.',[front?-46:37,20,s*(front?1060:1035)]);
      const doorX=(x,v)=>x+(x===215?14:0)*(1-v)**1.6;
      // A single visible waist seam belongs to the front door.
      if(front)for(const x of [a,b]){
        surface('black',5,56,(u,v)=>{
          const px=doorX(x,v)+5.6*(u-.5),y=mix(215,belt(px),v);
          return [px,y,s*(outer(px,y)+.8+1.4*sin(PI*u))];
        },[0,0,s]);
      }
      if(!front){
        rearCladding();
        surface('black',5,rows-shoulderRow,(u,v)=>{
          const [base,y]=shoulder(mix(.120,1,v)),x=base+4.8*(u-.5);
          return [x,y,s*(outer(x,y)+.9+1.2*sin(PI*u))];
        },[0,0,s]);
        // A hem under the arch trim folds inward at the jamb. It travels
        // with the painted leaf when the stationary quarter is isolated.
        surface('satin',rows,5,(v,d)=>{
          const [x,y]=rearEdge(v);
          return [x-7*d,y,s*(outer(x,y)-mix(6,25,smooth((y-772)/64))*d)];
        },[1,0,0]);
      }
      // CL 03-20 and EX 18-24. Each moving leaf closes onto its own pin.
      // The strap crosses the guide and ends inside the shell. Its length
      // is independent of the flexible corrugated electrical boot.
      const {at,heights,anchor,guide,boot,socket}=doorMount(front,s);
      for(const h of heights){
        pin('cast',at(0,h-12),at(0,h+12),12);
        box('satin',at(22,h),[39,21,15],3);
        box('steel',at(40,h),[9,64,28],3);
        for(const k of [-1,1])pin('chrome',at(41,h+k*20),at(49,h+k*20),6,6);
      }
      const strapEnd=at(136,704,-11);
      box('black',guide,[34,52,29],6);
      for(const k of [-1,1])pin('chrome',at(26,704+19*k,-11),at(37,704+19*k,-11),5,6);
      box('satin',at(55,704,-11),[strapEnd[0]-anchor[0],13,8],3);
      box('rubber',strapEnd,[10,22,14],3);
      const loom=u=>boot.map((p,i)=>mix(p,socket[i],u)+[0,-12,7*s][i]*sin(PI*u));
      sweep('rubber',11,seq(12,loom),12);
      for(let j=1;j<10;j++)pin('black',loom(j/10-.023),loom(j/10+.023),13,14);
      box('rubber',socket,[18,43,31],6);
      // Inner return, regulator channels, glass shoes and front tilt pad.
      const returnX=front?-835:294;
      surface('steel',18,5,(u,v)=>{
        const y=mix(366,1002,u),z=mix(825,outer(returnX,y)-3,v);
        return [returnX+5*sin(PI*v),y,s*z];
      },[-1,0,0]);
      for(const x of front?[-686,42]:[406,892]){
        const y=belt(x),w=rim(x)-19;
        pin('satin',[x+32,426,s*(w-8)],[x,y-62,s*w],8);
        box('black',[x,y-55,s*w],[67,44,23],4);
        for(const k of [-1,1])box('rubber',[x,y-27,s*(w+k*8)],[56,36,8],2);
        pin('chrome',[x,y-52,s*(w-16)],[x,y-52,s*(w-8)],6,6);
        // The hidden feet continue the pane into each shoe below the seal.
        surface('glass',6,5,(u,v)=>{
          const px=x+44*(2*u-1);
          return [px,mix(belt(px)-46,belt(px)+15,v),s*(rim(px)-19+15*v)];
        },[0,0,s]);
      }
      if(front){
        box('steel',[-655,457,s*841],[51,30,14],4);
        pin('satin',[-655,457,s*825],[-655,457,s*843],12);
        pin('chrome',[-655,457,s*819],[-655,457,s*825],8,6);
      }
      // A shallow lower crease follows the sill.
      surface('paint',84,rows,(u,v)=>{
        const [end,height]=front?[doorX(b,v),0]:rearEdge(v);
        const x=mix(doorX(a,v),end,u);
        const y=mix(215,belt(x),v)+(front?0:u*(height-mix(215,belt(end),v)));
        return [x,y,s*outer(x,y)];
      },[0,0,s],flankNormals(s));
      const cx=front?b-137:1144,cy=belt(cx)-(front?111:135);
      const handle=(u,v,d)=>{
        const x=cx+(u-.5)*176,y=cy+u*11+(v-.5)*(12+20*u)*Math.pow(Math.sin(PI*u)+.005,.24);
        return [x,y,s*(outer(x,y)+d)];
      };
      surface('black',28,4,(u,v)=>handle(u,v,2),[0,0,s]);
      sweep('satin',2.8,seq(18,u=>handle(u,.1,3)));
      sweep('black',2,seq(18,u=>{
        const x=mix(doorX(a,.07)+4,front?doorX(b,.07)-4:995,u);
        return [x,274,s*(outer(x,274)+.5)];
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
    const aft=t=>mix(1596,1633,t)+34*sin(t*PI);
    const fore=t=>mix(-951,-746,t)-22*sin(t*PI);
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
      return f.point.addScaledVector(f.seamCross,s*mix(-4,4,v)).addScaledVector(f.normal,-6).toArray();
    },[0,1,0]);
    // The fixed quarter surround has a hooked tip and a turned inner
    // lip. Keep this trim on the body when the pane separates for inspection.
    const qEdge=v=>1266+42*v;
    // Recess the round seals by their projected radius in the inclined
    // glass, so their crowns just touch the back face of the quarter pane.
    const quarterSeal=(x,t)=>{
      const dy=edgeY(x)-belt(x),f=mix(t0(x),t1(x),t);
      const dz=roofEdge(x)-rim(x)+PI*cos(f*PI)*Math.min(16,3+rise(x)*.031);
      return glazing(x,t,2-6.5*Math.hypot(1,dz/dy));
    };
    for(const t of [0,1])sweep('rubber',6,seq(36,u=>quarterSeal(mix(qEdge(t),aft(t),u),t)));
    sweep('satin',6,seq(26,t=>quarterSeal(aft(t),t)));
    surface('black',20,6,(u,v)=>glazing(aft(u)-40*v*(.5+.5*sin(PI*u)),u,-2),[0,0,s]);
    // A recessed reveal and fabric facing finish the quarter window from inside.
    const quarterJamb=(u,v,d)=>glazing(mix(qEdge(v),aft(v),u),v,-d);
    surface('satin',40,6,(u,v)=>quarterJamb(u,0,mix(2,65,v)),[0,1,0]);
    // The rear return shallows toward the lift-support head. Keep the
    // fabric lip outboard of the reinforcement below the roof flange.
    surface('fabric',40,6,(u,v)=>quarterJamb(u,1,mix(2,mix(44,16,u),v)),[0,-1,0]);
    surface('satin',35,8,(u,v)=>quarterJamb(1,u,mix(2,mix(46,16,u),v)),[-1,0,0]);
    surface('fabric',30,12,(u,v)=>{
      const x=mix(qEdge(0),aft(0)+36,u),h=glazing(x,0,-61);
      return [x,mix(944,h[1]-2,v),mix(832*s,h[2]+s*60*u*u,v)];
    },[0,0,-s]);
    sweep('fabric',17,seq(30,t=>glazing(qEdge(t),t,-37)));
    sweep('black',2.5,seq(8,u=>side(s,mix(quarterX(1),qEdge(0),u),u*t0(qEdge(0)),1.2)));
    sweep('satin',7,seq(38,t=>quarterJamb(t,0,52)));
    part('window'+L,loc+'side glazing','The front and rear windows sit above the doors. The small fixed pane closes the space at the rear pillar.',[0,340,s*839]);
    // Phase 2 LH raised rear glass: 8 mm opening and zero flush step
    // at the B-pillar applique and fixed-quarter pane. RH is a mirrored
    // reconstruction, not an independently measured factory specification.
    const bEdge=v=>272+115*v;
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
      surface('black',3,28,(u,v)=>{
        const t=mix(.045,.955,v);
        return a(t).lerp(b(t),u).add(new T.Vector3(0,0,-s*4)).toArray();
      },[0,0,s]);
    }
    // Fit the surround to the actual inclined glazing. A round sweep
    // cuts through the belt flange and the steeply raked sail panel.
    // The narrow crowned band laps the pane and the raised outer rim.
    for(const t of [0,1]){
      surface('black',132,6,(u,v)=>{
        const x=mix(fore(t),aft(t),u);
        const f=mix(t0(x),t1(x),t)+(v-.5)*18/Math.hypot(edgeY(x)-belt(x),roofEdge(x)-rim(x));
        return side(s,x,f,7+3*sin(PI*v));
      },[0,0,s]);
      sweep('satin',2,seq(48,u=>quarterJamb(u,t,-12)));
    }
    for(const bound of [fore,aft])surface('black',6,48,(u,v)=>{
      const x=bound(v)+18*(u-.5);
      return glazing(x,v,7+3*sin(PI*u));
    },[0,0,s]);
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
    [1400,backEnd(0),'screenRear','Rear roof glass','The curved backlight carries the roof line over the rear seat to the trunk.',[299,768,0],'roof'],
    [1890,tail,'deck','Rear liftgate','The powered liftgate closes the luggage compartment. A raised trailing edge shapes the air leaving the car.',[486,564,0],'paint']
  ]){
    part(key,title,desc,offset);
    if(material==='paint'){
      for(const s of [-1,1]){
        const front=key==='hood';
        const {pin:axis,leaf,foot,head}=lidMount(front,s);
        const p=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+s*z];
        // CL 21-41. The dogleg links the body pin to the inner lid.
        // The projected mounts below follow this lid, never the roof pane.
        pin('cast',p(axis,0,0,-9),p(axis,0,0,9),11);
        const mid=front?p(axis,-53,-13,0):p(axis,26,-12,0);
        sweep('steel',9,[axis,mid,p(leaf,front?39:-23,-4,0),leaf],12);
        for(const k of [-1,1]){
          const a=p(leaf,30*k,0,0),x=a[0],y=upper(x,a[2]/roofEdge(x))[1]-(front?16:22);
          pin('steel',a,[x,y,a[2]],6);
          box('satin',[x,y,a[2]],[42,10,31],3);
          pin('chrome',p(a,0,-10,0),a,7,6);
        }
        box('cast',leaf,[82,10,32],3);
        const link=support(foot,head,front?244:335);
        pin('chrome',link.exit,head,front?6:10);
        pin('black',link.at(link.span-26),head,front?10:15);
        oval('satin',head,[14,14,14]);
        const inner=lid(head[0],head[2]/rim(head[0]),-19);
        pin('steel',head,inner,9);
        box('cast',inner,[44,10,25],3);
        if(front){
          const a=upper(-2014,s*.70,-14);
          pin('rubber',a,p(a,0,-17,0),16);
          pin('black',p(a,0,-13,0),p(a,0,-22,0),18);
        }else{
          const a=lid(1876,s*.79,-14);
          pin('rubber',a,p(a,0,-31,0),12);
          box('black',p(a,0,-32,0),[36,21,27],4);
        }
        const cuts=54;
        if(front){
          const station=u=>mix(x1,x2,u);
          hoodSheets(cuts,(u,t)=>upper(station(u),s*t),u=>hoodCut(station(u)),u=>roofEdge(station(u)));
        }
        else{
          // Follow the backlight die line, including the two trailing
          // corners. A paint band fills the shoulder outside the seal.
          const edge=backEnd(1),split=backWidth(edge);
          surface('paint',14,48,(u,v)=>{
            const x=mix(backEnd(v),tail,u);
            return upper(x,s*v*backWidth(backEnd(v)));
          },[0,1,0]);
          surface('paint',14,16,(u,v)=>upper(mix(edge,tail,u),s*mix(split,1,v)),[0,1,0]);
          surface('paint',96,16,(u,v)=>{
            const x=mix(1400,edge,u);
            return upper(x,s*mix(backWidth(x),1,v));
          },[0,1,0]);
        }
        surface('paint',cuts,6,(u,v)=>side(s,mix(x1,x2,u),v),[0,.6,s]);
        if(!front)sweep('black',2.3,seq(46,u=>{
          const x=mix(backEnd(1),x2,u);
          return upper(x,s*mix(backWidth(backEnd(1))+.006,.86,u),.8);
        }));
      }
      if(key==='hood'){
        const y=hoodCrown(-2026)-4;
        sweep('steel',5,[[-2026,y,-24],[-2026,y-32,-20],[-2026,y-32,20],[-2026,y,24]],12);
      }
      if(x2!==tail)sweep('black',3,seq(52,u=>upper(x2,2*u-1,.5)));
    }else if(key==='screenRear'){
      surface('roof',96,96,(u,v)=>backPoint(u,2*v-1),[0,1,0]);
      for(const end of [0,1])surface('black',96,1,(u,v)=>backPoint(end,2*u-1,glassThickness*v),[end?1:-1,0,0]);
      surface('black',96,4,(u,v)=>{
        const t=2*u-1,p=backPoint(1,t);
        return [p[0]-5*v,p[1]+2.1+1.4*v,p[2]];
      },[0,1,0]);
      for(const s of [-1,1]){
        surface('black',96,4,(u,v)=>{
          const p=backPoint(u,s);
          return [p[0],p[1]+1.3+.6*sin(PI*v),p[2]-s*5*v];
        },[0,1,0]);
        surface('black',96,1,(u,v)=>backPoint(u,s,glassThickness*v),[0,0,s]);
        surface('black',96,4,(u,v)=>{
          const x=mix(1400,backEnd(1),u),a=backPoint(u,s,.8),b=upper(x,s*backWidth(x),-.8);
          return a.map((p,i)=>mix(p,b[i],v));
        },[0,1,0]);
      }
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
    const dx=abs(b[0]-a[0]);
    const seam=e<0?lid(nose+1,(b[2]+(b[2]-a[2])/Math.max(dx,1))/rim(nose+1)):lid(tail-1,t);
    const tangent=(seam[1]-b[1])*dx;
    const slope=b[1]-a[1];
    const lip=e<0?slope*1.12:1.67*slope;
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
      // One skin per section. Form the overhanging return in the cap
      // instead of placing a second, nearly coplanar skin on the deck.
      if(front)hoodSheets(20,(v,t)=>capTop(e,s*atEdge*t,v),
        v=>mix(lightJoin,529/rim(nose),v)/atEdge,()=>roofEdge(nose));
      else {
        const bumper=output;
        part('deck','Rear liftgate','The powered liftgate closes the luggage compartment. A raised trailing edge shapes the air leaving the car.',[486,564,0]);
        const lip=(u,v)=>{
          const p=capTop(1,s*atEdge*u,v),w=1-smooth((u-.66)/.34);
          p[0]+=w*37*(1-v)**2;
          p[1]+=w*(1-v)**2*(55+43*v);
          return p;
        };
        surface('paint',96,21,lip,[0,1,0]);
        // EX 08-11. Roll the edge underneath and seat the seal on the
        // lamp-side flange. Blend out the return at the quarter.
        const seat=(u,v)=>{
          const a=lip(u,0),b=cap(1,s*atEdge*u,1);
          const w=1-smooth((u-.66)/.34);
          return a.map((p,i)=>mix(p,b[i],v)+w*[7,-5,0][i]*sin(PI*v));
        };
        surface('paint',84,10,(u,v)=>seat(.982*u,v),[1,-.4,0]);
        sweep('rubber',3.3,seq(72,u=>seat(.985*u,.955)),12);
        sweep('black',2.1,seq(18,v=>lip(.86,v)));
        output=bumper;
      }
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
      const t=(u*2-1)*(front?mix(.823,.692,smooth(v)):mix(.986,.854,smooth(v)));
      const h=front?.263*(1-pow(abs(2*u-1),14))+.012:.357*(1-pow(abs(2*u-1),12))+.025;
      return cap(e,t,mix(.002,h,v),d);
    };
    surface('black',106,14,(u,v)=>valance(u,v),[e,0,0]);
    sweep('satin',7,seq(84,u=>valance(u,1,7)));
    if(front){
      const join=lightJoin;
      for(const s of [-1,1]){
        sweep('black',2.1,seq(22,v=>capTop(-1,s*join*v,0,1.4)));

      }
      const latchY=hoodCrown(-2026)-49;
      box('satin',[-2026,latchY-14,0],[54,32,105],6);
      for(const s of [-1,1]){
        const stop=upper(-2014,s*.70,-45);
        box('satin',stop,[47,9,49],4);
        sweep('steel',9,[stop,[-2054,stop[1]-37,s*422],[-2026,latchY-20,s*36]]);
        pin('chrome',[-2026,latchY+2,s*38],[-2026,latchY+7,s*38],6,6);
      }
      // Deep lower cooling grille with staggered vertical struts and louver lips.
      for(const v of [.18,.40,.62,.84]){
        surface('satin',62,3,(u,k)=>valance(u,v+.042*k,6+10*k),[-1,.4,0]);
        sweep('black',2.8,seq(68,u=>valance(u,v+.04,16)));
      }
      for(let j=-17;j<=17;j++)sweep('satin',2.9,seq(10,v=>valance(.5+j*.027,v,7)));
      sweep('black',5,seq(68,u=>valance(u,.03,8)));
      part('frontLightbar','Front light bar','Three light sections span the nose above the headlamps. The slim upper assembly provides the daylight signature.',[-829,380,0]);
      // 04/11-13, 22/07,09,25. A single central guide, a sealed join
      // on each hood cut, then swept outboard guides. Work in arc angle
      // to carry the lens tangent continuously around the fascia corner.
      const joinAngle=Math.asin(join),tip=PI/2+.31;
      const lampPoint=(angle,v,d)=>{
        const a=abs(angle),s=sign(angle),turn=smooth((a-.76)/.81);
        const h=.063+.031*smooth((a-.804)/.638);
        if(a<=PI/2){
          const p=cap(-1,s*sin(a),1-h*(1-v),d*(1-turn));
          p[2]+=s*d*turn;
          return p;
        }
        const r=(a-PI/2)/.31;
        const x=nose+r*(108+9*v*r),y=mix(824-.094*587*(1-v),841+29*v,r*(.41+.59*r));
        return [x,y,s*(outer(x,y)+d)];
      };
      for(const side of [0,-1,1]){
        const n=side===0?112:76,face=[-1,.1,side*.8];
        const angle=(u,margin=0)=>side?side*mix(joinAngle+margin,tip-2.4*margin,u):mix(-joinAngle+margin,joinAngle-margin,u);
        // 02/07: a clear rolled edge with a second refracting ridge
        // inside the swept tips. Leave the middle guide uninterrupted.
        const lensDepth=v=>17+2.2*sin(PI*v)+1.25*(1-(2*v-1)**10);
        const lens=(u,v)=>lampPoint(angle(u,.0025),v,lensDepth(v));
        surface('black',n,10,(u,v)=>lampPoint(angle(u),v,5),face);
        // Source, opal guide and convex outer lens use separate depths.
        // Row v=0 is the bottom of each guide, v=1 the top.
        surface('led',n,4,(u,v)=>lampPoint(angle(u,.012),mix(.36,.66,v),8),face);
        surface('white',n,16,(u,v)=>{
          const shoulder=sin(2*PI*v)**2;
          return lampPoint(angle(u,.006),mix(.177,.855,v),12.5+1.3*sin(PI*v)+.68*shoulder);
        },face);
        surface('glass',n,28,lens,face);
        if(side){
          // The center bevel emerges within the lens toward its outer
          // end. Keep the opal carrier intact behind this prism.
          const rib=(u,v,d)=>{
            const w=.07+.93*smooth(u/.72);
            return lampPoint(angle(.25+.748*u,.008),.535-.055*u+.044*(v-.5)*w,d);
          };
          surface('steel',56,4,(u,v)=>rib(u,v,14.4+.72*sin(PI*v)),face);
          surface('glass',56,6,(u,v)=>rib(u,v,15.7+1.36*(1-abs(2*v-1))),face);
        }
        for(const j of [0,1]){
          const up=[0,j?1:-1,0],end=side&&j?[1,0,0]:[0,0,(j?1:-1)*(side||1)];
          // A flared optical channel blocks grazing views of the recessed
          // strip from across the nose while leaving the guide unobscured.
          surface('black',n,4,(u,v)=>lampPoint(angle(u,.008),j?mix(.71,.806,v):mix(.31,.227,v),mix(5,12.2,v)),up);
          // Closed perimeter walls and raised dark compression seals.
          surface('black',n,3,(u,v)=>lampPoint(angle(u),j,mix(5,15,v)),up);
          if(!side||j)surface('black',5,10,(u,v)=>lampPoint(angle(j),v,mix(5,16,u)),end);
          surface('black',n,3,(u,v)=>lampPoint(angle(u),mix(j,j?.90:.12,v),15+.6*sin(PI*v)),face);
          surface('black',4,10,(u,v)=>lampPoint(angle(j,.005*u),v,16.1+sin(PI*u)),face);
          const edge=(u,v,d)=>lampPoint(angle(u,.006),j?.879-.046*v:.145+.048*v,d);
          surface('chrome',n,4,(u,v)=>edge(u,v,14.1+.9*sin(PI*v)),face);
          surface('glass',n,6,(u,v)=>edge(u,v,15.8+1.4*(1-abs(2*v-1))),face);
          surface('glass',n,3,(u,v)=>lampPoint(angle(u,.0025),j,mix(15,17,v)),up);
          surface('glass',3,28,(u,v)=>lampPoint(angle(j,.0025),v,lensDepth(v)-2*(1-u)),end);
        }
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
        sweep('black',2.2,seq(14,v=>cap(1,s*mix(.849,.86*roofEdge(tail)/rim(tail),v),1,2)));
      }
      for(const s of [1,-1]){
        // Reflector surrounds. The lower surface rolls up into a single
        // center step with short, radiused returns on either side (22/08).
        surface('satin',22,5,(u,v)=>cap(1,mix(.507,.782,u)*s,mix(.294,.344,v),5),[1,0,s*.5]);
      }
      const step=t=>.031+.081*smooth((.593-abs(t))/.184);
      const chin=(t,v)=>cap(1,t,mix(.004,step(t),v),4+6*sin(PI*.71*v));
      surface('satin',116,9,(u,v)=>chin(.9*(2*u-1),v),[1,-.6,0]);
      // Turn the lip into the surround instead of leaving free-standing ribs.
      surface('black',116,8,(u,v)=>{
        const t=.9*(2*u-1);
        return cap(1,t,step(t)+.014*v,mix(4+6*sin(PI*.71),2,v)+5*sin(PI*v));
      },[1,.5,0]);
      for(const s of [-1,1]){
        surface('satin',35,8,(u,v)=>{
          const t=mix(.52,.899,u),h=.303-.267*smooth((u-.602)/.438);
          return cap(1,s*(t+.055*v),h+.023*v,5+8*sin(PI*v));
        },[1,0,s*.4]);
        surface('red',28,4,(u,v)=>cap(1,s*mix(.567,.836,u),.294+.026*v-.025*u**3,11),[1,0,s*.3]);
      }
      // A crisp return below the liftgate lip separates it from the rear lamp.
      sweep('black',2.4,seq(112,t=>cap(1,mix(-.849,.849,t),.953,3)));
      part('plate','Rear number plate carrier','The number plate is recessed into the dark lower valance.',[879,-272,0]);
      box('black',[2441,428,0],[18,178,347],8);
      box('satin',[2452,428,0],[8,153,305],4);
      for(const s of [1,-1])oval('chrome',[2453,488,s*96],[3,6,6]);
      // CA-37 and 22/14 put the lens in the upper trim, above the letters.
      camera('rearCam','Reversing camera','The rear camera above the plate covers the area immediately behind the car.',cap(1,0,.934,22),[1,-.42,0],[1130,45,0]);
      part('rearBar','Indirect rear light bar','The cross-car lamp directs light onto a rear panel below the dark trim. Its broad reflected glow helps other drivers see the car.',[910,309,0]);
      // 23/27-36, 02/08,11 and 22/08,14. The carrier ends at the
      // liftgate joints. Keep the fixed corner lamps separate from the
      // receiver. Tesla's five-foot description does not specify endpoints.
      // Project the exposed face between the folded side returns and
      // the carrier between its hatch joints (02/08,11 and 22/08,14).
      // Widen only the two rolled ends, keeping the badge pitch and
      // camera cutout fixed. The separate side reflectors wrap at .985.
      const strip=(t,v,d)=>{
        const lateral=t*(.935+.049*smooth((abs(t)-.48)/.52));
        return cap(1,lateral,mix(.811-.012*t**4,.951,v),d);
      };
      // Curl the central flange into the liftgate. The sides keep their
      // deeper land to support the separate smoked return blades.
      const center=t=>1-smooth((abs(t)-.60)/.11);
      const receiver=(t,v,d=0)=>{
        const roll=7.4*center(t)*(1-smooth((v-.032)/.13));
        return strip(t,v,9+6*(1-v)**2-roll+d);
      };
      // One continuous satin receiver, from lower return (v=0) up to
      // the overhang (v=1). Flux shades this surface in optical UVs:
      // maximum below the lip, fading toward v=0 and at |2*u-1| near 1.
      surface('red',192,32,(u,v)=>{
        const t=.983*(2*u-1);
        const notch=1-smooth((abs(t)-.04)/.028);
        return receiver(t,mix(.065-.033*center(t),.74,v)-.056*notch*smooth((v-.83)/.17));
      },[1,0,0]);
      // The LEDs look down and slightly into the receiver. The rolled
      // mask sits aft of the slot and drops below the actual emitters.
      const emitter=(t,v)=>strip(t,.685-.009*v,mix(12.7,17.2,v));
      surface('tail',160,4,(u,v)=>emitter(.967*(2*u-1),v),[0,-1,0]);
      surface('black',168,4,(u,v)=>strip(.978*(2*u-1),.70,mix(9.6,21,v)),[0,-1,0]);
      surface('black',168,6,(u,v)=>{
        const t=.978*(2*u-1),sill=.712-.006*smooth((.031-abs(t))/.02);
        return strip(t,mix(.618,sill,v),20+1.5*sin(PI*v));
      },[1,0,0]);
      surface('black',168,5,(u,v)=>{
        // Widen the internal ledge around the turn, where an oblique
        // sightline can otherwise pass between the mask and the guide.
        const t=.978*(2*u-1),turn=smooth((abs(t)-.72)/.14);
        return strip(t,.618,mix(20,18.5-6.3*turn,v));
      },[0,-1,0]);
      for(const s of [1,-1]){
        surface('black',72,12,(u,v)=>strip(s*u,mix(.019*center(u),1,v),5),[1,0,s*.4]);
        surface('black',3,8,(u,v)=>strip(s*.974,mix(.614,.712,v),mix(9.6,21,u)),[0,0,s]);
        // Leave a clear aperture and rolled reveals on the center boss.
        const brow=u=>s*mix(.032,1,u);
        const browDepth=v=>20-4*v+2.3*sin(PI*v);
        surface('black',72,8,(u,v)=>strip(brow(u),mix(.712,.987,v),browDepth(v)),[1,0,s*.4]);
        surface('roof',72,8,(u,v)=>strip(brow(u),mix(.708,.981,v),browDepth(v)+1.2),[1,0,s*.4]);
        surface('black',72,4,(u,v)=>strip(brow(u),.987,mix(16,5,v)),[0,1,0]);
        surface('black',8,4,(u,v)=>strip(brow(0),mix(.712,.987,u),mix(browDepth(u),5,v)),[0,0,-s]);
        surface('black',72,4,(u,v)=>{
          const taper=center(u);
          return strip(s*u,mix(.012+.007*taper,.071-.035*taper,v),mix(10+6*v,5+2.7*v,taper));
        },[1,0,s*.4]);
        // A molded elbow rolls below the satin receiver. The narrow
        // metal lands and clear facets continue around the lower corner.
        const elbow=(u,v,d)=>strip(s*mix(.968-.034*v**5,1,u),mix(-.008,.712,v),d+4*v**7);
        surface('black',10,24,(u,v)=>elbow(u,v,16+3*sin(PI*u)),[1,0,s*.6]);
        surface('chrome',6,24,(u,v)=>elbow(.10+.69*u,v,19.3+.8*sin(PI*u)),[1,0,s*.6]);
        surface('glass',10,24,(u,v)=>elbow(u,v,18.6+2.7*sin(PI*u)),[1,0,s*.6]);
        const blade=(u,v,d)=>{
          const t=.648+.352*u;
          const bend=smooth((u-.848)/.152);
          const rise=(1-smooth(u/.245))*.116+.116*bend;
          return strip(s*t,mix(-.119+rise,.047,v),d+4.6*bend);
        };
        surface('black',42,6,(u,v)=>blade(u,v,7.5+5.6*sin(PI*v)),[1,0,s*.4]);
        surface('chrome',42,5,(u,v)=>blade(u,mix(.11,.84,v),13.9+1.1*sin(PI*v)),[1,0,s*.4]);
        surface('glass',42,8,(u,v)=>blade(u,v,12.1+4.3*sin(PI*v)),[1,0,s*.4]);
        sweep('satin',2,seq(72,u=>strip(brow(.994*u),.965,15)));
      }
      // A beveled clear exit edge lies below the opaque mask. The red
      // emitter remains recessed, facing down into the reflecting face.
      const prism=(u,v,d)=>strip(.962*(2*u-1),.582+.045*v,d);
      surface('glass',192,10,(u,v)=>prism(u,v,19+2.9*(1-abs(2*v-1))),[1,-.25,0]);
      surface('glass',192,4,(u,v)=>prism(u,0,mix(14,19,v)),[0,-1,0]);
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
          const [[a,b],[c,d]]=stroke.slice(j-1,j+1);
          // Each stroke follows its local surface tangent, with its root
          // seated in the curved panel and the face just over 3 mm proud.
          sweep('satin',1.8,seq(5,u=>receiver((2-i)*.165-mix(a,c,u)*.018,.281+.069*mix(b,d,u),1.42)),10);
        }
      });
      // 22/02,13 and 31/03. The triangular left return is a separate
      // charge-port flap. Keep the red side reflector inside the dark
      // surround, ending before the smoked vertical lens on each side.
      const sideLens=s=>{
        const flap=(u,v,d=6)=>{
          const x=mix(tail-3,tail-18-183*(1-(1-v)**1.82)-6*v,u);
          const y=mix(floorY(tail),belt(tail),mix(.799,.951,v))+u*(3+13*v);
          return [x,y,s*(outer(x,y)+d)];
        };
        surface('black',30,24,(u,v)=>flap(u,v),[0,0,s]);
        surface('roof',30,24,(u,v)=>flap(.018+.963*u,.022+.956*v,8),[0,0,s]);
        surface('red',20,6,(u,v)=>flap(mix(.161,.735,u),mix(.419,.676,v)-.093*u,9),[0,0,s]);
        sweep('satin',1.8,seq(32,v=>flap(.994,v,6.5)));
        sweep('black',1.8,seq(12,v=>flap(0,v,7)));
      };
      for(const s of [1,-1]){
        part('rearLight'+(s>0?'L':'R'),(s>0?'Left':'Right')+' tail lamp',
          'The lamp wraps around the rear corner, combining signal and brake lighting.',[720,240,s*397]);
        const lamp=(u,v,d=4)=>{
          const t=mix(.985,1,sin(u*PI/2)), h=mix(.799,.951,v);
          const p=cap(1,t*s,h,d*(1-u)+13*(1-smooth(u)));
          p[2]+=s*d*smooth(u);
          return p;
        };
        surface('black',80,16,(u,v)=>lamp(u,v),[1,0,s]);
        surface('satin',21,14,(u,v)=>lamp(mix(.045,.393,u)+.13*(1-v)**2,mix(.096,.92,v),8+2*sin(PI*u)),[1,0,s]);
        surface('roof',42,16,(u,v)=>lamp(mix(.042,.979,u),mix(.04,.967,v),11),[1,0,s]);
        sweep('satin',2.5,seq(36,u=>lamp(mix(.08,.895,u),.04,8)));
        // Independent low reflectors nest within the bumper aperture.
        surface('tail',32,6,(u,v)=>cap(1,s*mix(.575,.795,u),.299+.017*v-.018*u**3,15+1.3*sin(PI*v)),[1,0,s*.38]);
        if(s<0)sideLens(s);
      }
      part('chargeDoor','Charge port door','This flap keeps road spray out of the charging inlet at the driver-side rear corner.',[502,216,775]);
      sideLens(1);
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
  // The aft carpet previously intersected the forward wall of both rear
  // wheel tubs. Return its outboard corners around those housings instead.
  cabinPanel('fabric',10,44,(u,v,w)=>{
    const z=1495*(w-.5),relief=62*smooth((abs(z)-495)/100);
    return [mix(552,1066-relief,u),436+19*(2*v-1),z];
  });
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
    // CA-01 to CA-09. Taper the insert into the side rolls. The shallow
    // transverse troughs follow trim retention, not the service markup.
    const cushion=(u,w,depth=0)=>{
      const t=2*w-1,x=mix(-219,164,u)+16*t*t*(1-u);
      const rise=8+3*cos(u*PI)-3.5*exp(-(((u-.34)/.035)**2))-2.8*exp(-(((u-.75)/.04)**2));
      return [x,521.5-.073*(x-2)+rise*(1-t**4)-depth,z+t*(157-25*u+6*sin(PI*u))];
    };
    surface('fabric',40,20,(u,w)=>cushion(u,w),[0,1,0]);
    for(const end of [0,1]){
      surface('fabric',20,4,(w,v)=>cushion(end,w,21*v),[2*end-1,0,0]);
      surface('fabric',40,2,(u,v)=>cushion(u,end,8*v),[0,0,2*end-1]);
    }
    const seatProfile=(u,v,w)=>{
      const t=2*w-1,width=219-78*smooth((v-.53)/.47)+12*sin(PI*v);
      const x=194+135*v+mix(-62,62,u)+17*t*t-10*sin(PI*u);
      return [x,457+580*v-(12+31*v**4)*t*t,z+t*width];
    };
    for(const end of [0,1]){
      surface('leather',18,18,(v,w)=>seatProfile(end,v,w),[2*end-1,0,0]);
      surface('leather',5,18,(u,w)=>seatProfile(u,end,w),[0,2*end-1,0]);
      surface('leather',5,18,(u,v)=>seatProfile(u,v,end),[0,0,2*end-1]);
    }
    const insert=(v,w,depth=0)=>{
      const t=2*w-1, h=.105+.77*v-.027*t*t*v;
      const p=seatProfile(0,h,.5+t*(.315+.05*v));
      p[0]+=depth+1-(10+6*sin(2*PI*v))*(1-t**6)*(1-(2*v-1)**8);
      return p;
    };
    surface('fabric',32,24,(v,w)=>insert(v,w),[-1,0,0]);
    // CA-10 to CA-12. The pocket grows out of the same curved shell.
    const back=(v,w,d=0)=>{
      const t=2*w-1,y=531+471*v-(8+30*v**4)*t*t;
      return [256+.233*(y-457)+30-14*t*t+d,y,z+t*(171-49*smooth((v-.56)/.44))];
    };
    surface('black',28,20,(v,w)=>back(v,w),[1,0,0]);
    for(const end of [0,1]){
      surface('black',28,3,(v,u)=>back(v,end,-22*u),[0,0,2*end-1]);
      surface('black',20,3,(w,u)=>back(end,w,-33*u),[0,2*end-1,0]);
    }
    const pocket=(v,w)=>back(.04+.49*v,.07+.86*w,18*v*(1-(2*w-1)**6));
    surface('leather',16,24,pocket,[1,0,0]);
    sweep('fabric',2.5,seq(24,t=>pocket(1,t)));
    box('leather',[321,1153,z],[162,210,270],70,-.13);
    if(s>0){
      // Only the LH study shows these internal layers. Keep the sensor
      // lead, heater pads and attachment hardware on the seat slider.
      surface('fabric',22,12,(u,w)=>cushion(.08+.85*u,.07+.86*w,20),[0,1,0]);
      surface('fabric',22,12,(v,w)=>insert(.06+.86*v,.07+.86*w,21),[-1,0,0]);
      sweep('rubber',2.7,[[14,501,z],[14,474,z],[37,430,z],[100,391,z+41],[109,365,z+49]]);
      box('black',[109,364,z+49],[26,15,21],3);
      for(const q of [-1,1]){
        box('steel',[161,418,z+q*103],[24,14,11],2);
        for(const v of [.16,.46,.78])box('black',back(v,.5+.33*q,-11),[22,21,13],3,-.23);
        box('satin',back(.03,.5+.2*q,-12),[23,18,9],2,-.23);
        for(const v of [.1,.32,.55,.77])sweep('black',1.7,seq(6,t=>back(v,.5+q*(.16+.31*t),-4)));
      }
      // Circular blower and twist-lock rim. No blade count inferred.
      const pivot=back(.64,.5,-17);
      output(new T.CylinderGeometry(46,43,20,36).rotateZ(PI/2-.23).translate(...pivot),'satin');
      output(new T.TorusGeometry(39,3,8,36).rotateY(PI/2).rotateZ(-.23).translate(...back(.64,.5,-6)),'rubber');
    }
    box('black',[14,408,z+226*s],[301,64,26],12,-.07);
    box('satin',[-68,406,z+241*s],[79,18,11],5,-.07);
    box('satin',[11,410,z+241*s],[17,44,12],5,-.28);
    if(s>0)output(new T.CylinderGeometry(19,19,12,24).rotateX(PI/2).translate(77,405,z+242*s),'satin');
    for(const q of [-1,1]){
      oval('leather',[194,738,z+q*179],[84,267,59],-.24);
      oval('leather',[2,482,z+q*177],[229,72,54],-.11);
      output(new T.CylinderGeometry(7,7,121,20).rotateZ(-.15).translate(321,1044,z+q*70),'satin');
      output(new T.CylinderGeometry(13,14,11,24).rotateZ(-.15).translate(318,1026,z+q*70),'black');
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
  interior('rearview','Interior mirror','The mirror gives a rearward view through the cabin. The windshield bracket also carries the antenna and a separate camera cooling fan.',[66,477,0]);
  sweep('black',13,[[-356,1242,0],[-282,1216,0],[-217,1196,0]]);
  box('black',[-218,1180,0],[48,83,258],23,.04,-.125);
  box('chrome',[-195,1181,0],[9,67,232],4,.04,-.125);
  // CA-15 to CA-26. The photographs constrain attachment topology. The
  // following housing profiles and assembly clearances are visual fits.
  // Keep the fan on the mirror bracket when the shroud separates.
  const bracketAngle=.405;
  const bracket=(x,y,z)=>[-327+x*cos(bracketAngle)-y*sin(bracketAngle),
    1265+x*sin(bracketAngle)+y*cos(bracketAngle),z];
  const boss=(m,pt,r,h,a)=>output(new T.CylinderGeometry(r,r,h,24).rotateZ(a).translate(...pt),m);
  box('black',bracket(0,0,0),[78,7,134],3,bracketAngle);
  box('satin',bracket(-29,-8,0),[23,19,34],5,bracketAngle);
  boss('satin',bracket(0,7,31),22,8,bracketAngle);
  boss('black',bracket(0,11,31),16,2,bracketAngle);
  boss('satin',bracket(0,12,31),6,2,bracketAngle);
  for(let j=0;j<3;j++){
    const a=2*PI*j/3;
    boss('steel',bracket(19*cos(a),11.5,31+19*sin(a)),1.7,1.8,bracketAngle);
  }
  box('black',bracket(0,5,-31),[46,4,43],2,bracketAngle);
  boss('satin',bracket(0,8,-31),19,3,bracketAngle);
  sweep('rubber',1.6,[bracket(17,8,-31),bracket(23,8,-19),bracket(22,7,3),bracket(10,7,11)]);
  // The profile revision changes stand-off. Register the two flanges
  // to the *inner* glass, without moving either optical reference.
  const glassMount=(x,z,depth,dy)=>{
    const p=glassPoint(x,z/roofEdge(x),'screenFront',glassThickness+depth);
    p[1]-=dy;return p;
  };
  for(const s of [-1,1]){
    const flange=(u,w,depth)=>{
      const [x,,z]=bracket(mix(-34,32,u),0,s*mix(57,68,w));
      return glassMount(x,z,depth,133);
    };
    surface('rubber',12,2,(u,v)=>flange(u,v,.3),[0,1,0]);
    surface('satin',12,2,(u,v)=>flange(u,v,3),[0,-1,0]);
    for(const end of [0,1]){
      surface('satin',12,2,(u,v)=>{
        const a=bracket(mix(-34,32,u),0,s*(61+3*end)),b=flange(u,(4+3*end)/11,3);
        return a.map((p,k)=>mix(p,b[k],v));
      },[0,0,s*(2*end-1)]);
      surface('rubber',12,1,(u,v)=>flange(u,end,mix(.3,3,v)),[0,0,s*(2*end-1)]);
    }
    sweep('black',4,[[-382,1248,s*76],[-367,1252,s*66],bracket(-28,0,s*60)]);
  }

  // Coordinates in the cabin optic frame. The cover's local origin is
  // 9 mm lower than the optic origin before part() adds its height offset.
  const cabinOrigin=[-222,1297,0],cabinAxis=[1,-.31,0],pitch=Math.atan2(cabinAxis[1],cabinAxis[0]);
  const lensFrame=(d,h,z,dy=0)=>[cabinOrigin[0]+d*cos(pitch)-h*sin(pitch),
    cabinOrigin[1]+dy+d*sin(pitch)+h*cos(pitch),z];
  const trim=(d,h,z)=>lensFrame(d,h,z,9);
  part('windCamCover','Windscreen camera housing','The vented lower trim fits around the mirror stem. The smaller recessed port leaves a clear path for the cabin camera above the mirror.',[-330,682,0],'sensors');
  // A ruled shell flares towards the windshield. Each station has four
  // straight lands joined by quarter circles. No solid fills the housing.
  function trimEdge(i,u,h,w){
    const r=9,q=(i>>1)*PI/2;
    if(i%2){
      const a=q+u*PI/2;
      return [(i===1||i===7?r-h:h-r)-r*cos(a),(i<4?w-r:r-w)+r*sin(a)];
    }
    return [[-h,mix(r-w,w-r,u)],[mix(r-h,h-r,u),w],
      [h,mix(w-r,r-w,u)],[mix(h-r,r-h,u),-w]][i>>1];
  }
  const shellPoint=(i,u,t)=>{
    const [h,z]=trimEdge(i,u,26,96);
    const a=[-408,1251+h,z], b=trim(14.6,...trimEdge(i,u,31,66));
    return a.map((p,k)=>mix(p,b[k],t));
  };
  for(let i=0;i<8;i++){
    const n=i%2?6:32;
    const radial=u=>trimEdge(i,u,31,66);
    const port=(u,d,r)=>{
      const [h,z]=radial(u),scale=r/Math.hypot(h,z);
      return trim(d,h*scale,z*scale);
    };
    const [h,z]=radial(.5);
    // Annular face, rolled lip and a recessed, flared bore behind it.
    surface('black',n,4,(u,v)=>{
      const a=port(u,14.6,13),b=shellPoint(i,u,1);
      return a.map((p,k)=>mix(p,b[k],v));
    },cabinAxis);
    surface('satin',n,4,(u,v)=>port(u,14.6-1.2*(1-cos(v*PI/2)),13-1.2*sin(v*PI/2)),cabinAxis);
    surface('black',n,2,(u,v)=>port(u,mix(13.4,7.6,v),mix(11.8,9.6,v)),[sin(pitch)*h,-cos(pitch)*h,-z]);
    if(i!==0&&i!==4)surface('black',n,6,(u,v)=>shellPoint(i,u,v),[0,h,z]);
  }
  // Four edges return to the windshield. Leave the center open around
  // the bracket and its mounts, with no sheet through the fan.
  for(const end of [0,1])for(const across of [true,false]){
    const lip=u=>across?shellPoint(4,u,end):shellPoint(4,end,u);
    const normal=across?[2*end-1,0,0]:[0,0,1-2*end];
    surface('black',24,4,(u,v)=>{
      const a=lip(u),b=glassMount(a[0],a[2],2.2,124);
      return a.map((p,k)=>mix(p,b[k],v));
    },normal);
  }
  // Keep the much larger stalk opening separate from the optical bore.
  // The lower cover's four through-slots are cut between individual lands.
  const underside=(x,z,dy=0)=>{
    const last=trim(14.6,-31,0);
    const t=(x+408)/(last[0]+408);
    return [x,mix(1225,last[1],t)+dy,z];
  };
  const strip=(a,b,lo,hi)=>surface('black',2,2,(u,v)=>{
    const x=mix(a,b,u),edge=shellPoint(0,1,(x+408)/(trim(14.6,-31,0)[0]+408))[2];
    return underside(x,mix(lo??-edge,hi??edge,v));
  },[0,-1,0]);
  strip(-408,-393);strip(-364,-360);
  strip(-289,trim(14.6,-31,0)[0]);
  for(const s of [-1,1]){
    strip(-393,-364,s<0?null:15,s<0?-15:null);
    strip(-393,-364,6*s,10*s);
    strip(-360,-289,s<0?null:23,s<0?-23:null);
    sweep('rubber',1.5,[underside(-360,s*23),underside(-320,s*23),underside(-289,s*23)]);
    for(const x of [-357,-284])box('black',underside(x,31*s,4),[7,10,3],1,.24);
    for(const x of [-392,-252]){
      const t=(x+408)/(trim(14.6,-31,0)[0]+408);
      const p=shellPoint(2,.7,t);
      box('satin',[x,p[1],s*(p[2]-1.5)],[11,8,4],1,.34);
    }
  }
  strip(-393,-364,-2,2);
  sweep('rubber',1.7,[underside(-357,31,7),underside(-341,39,16),
    underside(-324,57,13),underside(-321,73,26)]);

  // The hood is a part of the trim, not the optical barrel. Account
  // for the trim's different origin when seating the two light shields.
  for(const s of [-1,1]){
    // Shallow flare and turned-up edges below both optical paths.
    const shade=(u,v,h)=>[-402-48*u,1238-7*u+h,s*v*(82+14*u)];
    surface('black',8,4,(u,v)=>shade(u,v,0),[0,1,0]);
    surface('black',8,2,(u,v)=>shade(u,1,9*v),[0,0,-s]);
    sweep('satin',1,seq(8,u=>shade(u,1,9)));
  }
  // CA-15 to CA-19. Two selectable optics lift as one assembly. Split
  // the common crosspiece at Z=0 so each feed retains its own pivot.
  const pairLift=[-565,575,0];
  for(const s of [1,-1]){
    camera('windCam'+(s>0?'L':'R'),(s>0?'Left':'Right')+' forward camera','Two optical heads share one carrier behind the windshield. Their viewing directions are illustrative.',[-404,1251,s*45],[-1,.22,0],pairLift);
    const rake=-Math.atan(.22);
    const head=(x,y,z)=>[-404+x*cos(rake)-y*sin(rake),1251+x*sin(rake)+y*cos(rake),s*z];
    box('black',head(15,0,41),[9,31,82],3,rake);
    boss('steel',head(23,0,76),2,9,rake-PI/2);
    for(const z of [13,74])boss('steel',head(10,-8,z),3,3,rake-PI/2);
    box('satin',head(24,7,19),[10,11,12],2,rake);
    box('rubber',head(29,7,19),[3,7,8],1,rake);

  }
  camera('cabinCam','Cabin camera','The interior camera above the mirror supports driver attention monitoring. The optical direction shown is illustrative.',cabinOrigin,cabinAxis,[80,748,0]);
  box('black',lensFrame(-14,0,0),[7,30,83],3,pitch);
  for(const s of [-1,1])boss('steel',lensFrame(-9.5,0,s*32),3.3,3,pitch-PI/2);
  for(const [h,z] of [[0,-34],[8,16],[-7,16]]){
    box('satin',lensFrame(-22,h,z),[10,9,12],2,pitch);
    box('rubber',lensFrame(-27,h,z),[3,6,8],1,pitch);
  }
}
