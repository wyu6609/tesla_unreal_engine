// Model Y Premium AWD (Juniper) chassis and powertrain. Millimetres, X aft, Y up, Z left.
// See Docs/Axles.md for the boundary between documented and illustrative geometry.
export function axles(T, add) {
  const H = 356.05, BASE = 2890, TRACK = 1636, TAU = Math.PI * 2;
  const V = (...p) => new T.Vector3(...p);
  const {cos, sin} = Math;
  const angle = (n, fn) => {for (let i = 0; i < n; i++) fn(TAU * i / n, i);};
  const radial = (p, r, a, z=0) => [p[0]+r*cos(a), p[1]+r*sin(a), p[2]+z];
  const lerp = (p,q,t) => p.map((x,i)=>x+(q[i]-x)*t);
  let info, meshes = new Map();
  // One indexed draw section per material and selectable component.
  function flush() {
    for (const [material, items] of meshes) {
      const n = items.reduce((v,g)=>v+g.attributes.position.count,0);
      const pos = new Float32Array(n*3), normal = new Float32Array(n*3);
      const indices = [];
      let offset = 0;
      for (const g of items) {
        const count = g.attributes.position.count;
        pos.set(g.attributes.position.array, offset*3);
        normal.set(g.attributes.normal.array, offset*3);
        const ix = g.index?.array;
        for (let i=0; i<(ix?.length ?? count); i++) indices.push((ix ? ix[i] : i)+offset);
        offset += count;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.BufferAttribute(normal,3));
      geo.setIndex(indices);
      add(...info.slice(0,4), geo, material, ...info.slice(4));
    }
    meshes.clear();
  }
  function part(group,key,label,desc,offset,motion='') {
    flush();
    info = [group,key,label,desc,offset,motion];
  }
  function put(m,g,p) {
    if (!meshes.has(m)) meshes.set(m,[]);
    meshes.get(m).push(g.translate(...p));
  }
  function slab(points,d,bevel=0) {
    const shape = new T.Shape(points.map(p=>new T.Vector2(...p)));
    return new T.ExtrudeGeometry(shape,{
      depth:d-2*bevel,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,
      bevelSegments:1,steps:1
    }).translate(0,0,bevel-d/2);
  }
  function block(m,p,[w,h,d],b=0,a=0) {
    const x=w/2-b,y=h/2-b;
    const g = b ? slab([[-x+b,-y],[x-b,-y],[x,-y+b],[x,y-b],[x-b,y],[-x+b,y],[-x,y-b],[-x,-y+b]],d,b)
                : new T.BoxGeometry(w,h,d);
    put(m,g.rotateZ(a),p);
  }
  function orient(g,p,q) {
    return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),V(...q).sub(V(...p)).normalize()));
  }
  function rod(m,p,q,r,n=16,r2=r) {
    put(m,orient(new T.CylinderGeometry(r2,r,V(...p).distanceTo(V(...q)),n),p,q),lerp(p,q,.5));
  }
  function arm(m,p,q,w,d) {
    put(m,orient(new T.BoxGeometry(w,V(...p).distanceTo(V(...q)),d),p,q),lerp(p,q,.5));
  }
  function pipe(m,points,r,segments=points.length*3,n=8) {
    const path = new T.CatmullRomCurve3(points.map(p=>V(...p)));
    put(m,new T.TubeGeometry(path,segments,r,n,false),[0,0,0]);
  }
  const disc = (m,p,r,d,n=48) => put(m,new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2),p);
  const ring = (m,p,r,t,n=64,k=6) => put(m,new T.TorusGeometry(r,t,k,n),p);
  function turned(m,p,profile,n=72) {
    put(m,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n).rotateX(Math.PI/2),p);
  }
  function sleeve(m,p,i,r,d,n=72,b=1) {
    const h=d/2;
    turned(m,p,[[i,-h],[r-b,-h],[r,-h+b],[r,h-b],[r-b,h],[i,h],[i,-h]],n);
  }
  function joint(p,r) {
    disc('cast',p,r,2*r,20);
    disc('rubber',p,r*.78,2*r+3,20);
    disc('chrome',p,r*.48,2*r+8,12);
    disc('steel',p,r*.39,2*r+18,6);
  }
  function spring(p,q,r,wire,turns) {
    const path=[], axis=V(...q).sub(V(...p)).normalize();
    const u=V(1,0,0).cross(axis).normalize(),v=u.clone().cross(axis);
    for (let i=0;i<=turns*14;i++) {
      const t = i/(turns*14), a=t*turns*TAU;
      const radius = r*(.79+.21*Math.min(1,t*8,(1-t)*8));
      path.push(V(...lerp(p,q,t)).addScaledVector(u,radius*cos(a)).addScaledVector(v,radius*sin(a)).toArray());
    }
    pipe('satin',path,wire,turns*30,10);
    for (const t of [0,1]) {
      rod('black',lerp(p,q,t-.023),lerp(p,q,t+.023),r+wire+5,32);
      rod('steel',lerp(p,q,t-.008),lerp(p,q,t+.008),r+wire+7,32);
    }
  }

  function wheel(end,s) {
    const front=end<0, x=end*BASE/2, z=s*TRACK/2, center=[x,H,z];
    const id=(front?'f':'r')+(s>0?'l':'r');
    const name=(front?'Front':'Rear')+(s>0?' left ':' right ');
    const point=(dz=0)=>[x,H,z+s*dz];
    const key=(slug,label,description,offset,motion='wheel')=>
      part('wheels',id+'_'+slug,name+label,description,offset,motion);
    key('tire','tire','The 255/45R19 tire turns axle torque into road force. Its contact patch must also transmit cornering and braking forces.',[0,0,s*850]);
    // Phase 3, 22/01,10,23-24 and 06/01-02. The section and unloaded
    // diameter follow 255/45R19. Shoulder siping and pitch are illustrative.
    // The crown is relieved between five staggered bands so the grooves
    // remain visible in a cutaway without blocks protruding through the tread.
    const side=[[235,-108],[241,-117],[250,-122],[258,-123.5],[269,-125],[285,-127],
      [299,-127.5],[312,-126.1],[322,-123.6],[333,-120],[342,-115],[347,-108]];
    const profile=[...side,[347.8,-87],[349,-64],[349,64],[347.8,87],
      ...side.slice().reverse().map(([r,d])=>[r,-d]),
      [235,104],[281,115],[311,113],[334,100],[340,76],[340,-76],[334,-100],[311,-113],[281,-115],[235,-104],[235,-108]];
    turned('rubber',center,profile,168);
    const positions=[],idx=[],pitch=TAU/84;
    const rows=[0,.06,.19,.5,.81,.94,1],columns=[0,.055,.11,.5,.89,.945,1];
    for(const [lo,hi,phase] of [[-108,-64,.37],[-56,-24,-.16],[-16,16,0],[24,56,.16],[64,108,-.37]]){
      for(let k=0;k<84;k++){
        const base=positions.length/3;
        for(const [j,v] of rows.entries()){
          const d=lo+(hi-lo)*v,shoulder=Math.max(0,(Math.abs(d)-56)/52);
          const height=H-8.1*shoulder**2;
          const root=346.1+2.2*(1-shoulder);
          for(const [i,u] of columns.entries()){
            const angle=pitch*(k+u-.5+phase+.38*(v-.5)*(hi<0?-1:1)+.11*shoulder);
            const depth=Math.min(1,u/.11,(1-u)/.11,v/.19,(1-v)/.19);
            const radius=root+(height-root)*(1-(1-depth)**3);
            positions.push(radius*cos(angle),radius*sin(angle),d);
            if(i&&j){const p=base+j*columns.length+i,q=p-columns.length;idx.push(q-1,q,p-1,p-1,q,p);}
          }
        }
      }
    }
    const tread=new T.BufferGeometry();
    tread.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    tread.setIndex(idx);tread.computeVertexNormals();put('rubber',tread,center);
    for(const k of [-1,1]){
      for(const [r,d,w] of [[257,123.4,1.1],[264,124.1,.85],[269,125,.65],[314,125.7,.9],[320,124,.65],[326,122.3,.7]])
        ring('rubber',point(k*d),r,w,120);
      // Molded serrations follow the shoulder instead of floating bars.
      angle(84,(a,i)=>{
        if(i%4===0)return;
        const t=a+pitch*.3;
        rod('rubber',radial(center,327,t,k*122.1),radial(center,339,t+.011,k*116.4),.85,6);
      });
    }
    key('rim','wheel','The 19 x 9.5J wheel uses a 45 mm offset. The illustrated aero face smooths airflow around the rotating spokes.',[0,0,s*565]);
    turned('satin',center,[[233,-122],[238,-126],[248,-126],[251,-123],[251,-119],[243,-117],
      [241.3,-90],[241.3,90],[243,117],[251,119],[251,123],[248,126],[238,126],[233,122],[233,-122]],120);
    for(const d of [-123,123]) ring('satin',point(d),244,2.6,120);
    disc('satin',point(75),81,60,72);
    disc('black',point(107),70,18,72);
    disc('satin',point(119),43,14,64);
    ring('steel',point(125),38,1.5);
    // Crossflow reference, five cast spokes under the five-piece visual sweep.
    // Circular seats and the retention ring preserve a centred animation pivot.
    const blade=(m,a,pts,d,h,b=1)=>
      put(m,slab(pts.map(([u,v])=>[u,v*s]),h,b).rotateZ(a),point(d));
    angle(5,t=>{
      const a=t+s*TAU/10;
      // Bare wheel 06/01 has narrow, straight five-spoke webs, broadening
      // at the bead. Keep the swept 06/02 aero blades entirely detachable.
      blade('satin',a,[[49,-21],[92,-17],[190,-19],[222,-33],[234,-39],[234,39],
        [222,33],[190,19],[92,17],[49,21]],88,44,3);
      blade('black',a,[[72,-15],[192,-18],[217,-29],[222,-25],[197,-13],[72,-10]],111,3,.7);
      blade('satin',a,[[71,-10],[190,-11],[222,-17],[230,-13],[230,13],[222,17],[190,11],[71,10]],111,4,.8);
    });
    angle(5,a=>{
      disc('rubber',radial(point(115),57.15,a),12,8,24);
      disc('steel',radial(point(119),57.15,a),8.7,11,6);
    });
    disc('rubber',radial(point(106),214,.61*s),6,24,16);
    disc('steel',radial(point(117),214,.61*s),4.5,7,12);
    key('cover','aero cover','A detachable Crossflow cover smooths airflow across the five-spoke alloy wheel. Removing it reveals the fasteners, brake disc and caliper.',[0,0,s*1055]);
    ring('black',point(125),245,2.6,120);
    disc('satin',point(131),40,11,64);
    ring('black',point(136),36,1.1);
    angle(5,t=>{
      const a=t+s*TAU/10;
      // Curved outer perimeter follows the rim, with a firm ridge on one side
      // and a broad convex face that falls away towards the outer edge.
      const perimeter=[[33,-18],[113,-36],[167,-47],[190,-47],[202,-44],
        [238,-35],[241,-28],[243,-14],[243,1],[242,22],[239,46],[234,67],
        [226,89],[215,112],[201,135],[192,147],[180,151],[157,133],[144,103],
        [143,76],[130,59],[64,24],[36,16]];
      blade('black',a,perimeter,123,7,2);
      const faces=[], top=([u,v,h])=>[u,v*s,h*s];
      const ridge=top([140,30,136]);
      const lip=perimeter.map(([u,v])=>top([u,v,Math.hypot(u,v)>218?126:129]));
      for(let k=0;k<lip.length;k++){
        const A=lip[k], B=lip[(k+1)%lip.length];
        faces.push(...ridge,...A,...B);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(faces,3));
      g.computeVertexNormals();
      put('satin',g.rotateZ(a),center);
      blade('black',a,[[50,23],[149,58],[189,74],[211,113],[186,128],[153,79],[140,64]],131,5);
      blade('satin',a,[[58,23],[157,61],[190,74],[194,80],[158,67]],134,2,.5);
    });
    // Relief on the centre cap.
    blade('black',0,[[-14,8],[-5,8],[0,4],[5,8],[14,8],[11,4],[5,5],[0,-17],[-5,5],[-11,4]],137,1.1,.2);
    blade('black',0,[[-15,11],[0,13],[15,11],[14,9],[0,11],[-14,9]],137,1.1,.2);
    key('rotor','brake disc',front?'The 355 x 25 mm ventilated front disc sheds heat when the pads clamp it. Friction braking supplements regenerative braking.':
      'The 335 x 20 mm rear disc dissipates energy as heat during friction braking. Internal vanes help cool its faces.',[0,0,s*368]);
    const r=front?177.5:167.5, t=front?25:20;
    for (const k of [-1,1]) sleeve('steel',point(-16+k*(t/2-3.5)),94,r,7,96);
    angle(44,a=>block('cast',radial(point(-16),r-31,a),[53,4,t-13],0,a+.21));
    sleeve('cast',point(-11),67,99,36,72,3);
    sleeve('satin',point(22),37,85,46,72,3);
    for(const radius of [103,r-6]) ring('cast',point(-16+t/2),radius,.7,96,4);
    key('caliper','brake caliper',front?'Hydraulic pressure pushes pads into the spinning disc. The caliper stays attached to the knuckle.':
      'This caliper combines the hydraulic service brake and an electric parking brake actuator.',[-end*291,126,s*368],'');
    const c=x-end*(r-21);
    for(const k of [-1,1]) {
      block('satin',[c,H,z+s*(-16+k*(t/2+6))],[48,111,12],2);
      block('cast',[c,H,z+s*(-16+k*(t/2+19))],[65,126,22],5);
      disc('steel',[c,H+k*31,z+s*17],20,11,24);
      disc('satin',[c,H+k*31,z+s*23],15,3,24);
      block('cast',[c-end*36,H+k*44,z-s*16],[27,31,82],5);
    }
    if(!front) {
      disc('black',[c,H,z-s*82],27,62,32);
      block('satin',[c,H-31,z-s*99],[42,44,31],5);
    }
    key('hub','hub bearing','A splined hub transfers torque from the constant velocity joint and carries wheel loads into the upright.',[0,0,s*241]);
    disc('steel',point(-54),41.5,95);
    disc('steel',point(-5),66,8);
    disc('satin',point(11),34,65);
    disc('chrome',point(34),23,21,12);
    disc('steel',point(46),15,12,12);
    angle(5,a=>disc('steel',radial(point(4),57.15,a),6,84,12));
  }

  // Phase 4 BO-26/30. The photographs establish which member carries each
  // stud. These fitted positions are illustrative, in generator coordinates.
  // A single seat plane is shared by the detachable stud and its bored ear.
  function stabilizer(end,s) {
    const f=end<0;
    const p=(x,y,z)=>[end*BASE/2+x,y,s*z];
    const lower=z=>f?p(-59,291,z):p(134,286,z);
    const upper=z=>f?p(-4,430,z):p(130,407,z);
    const barZ=f?535:590,seatZ=f?542:644,ballZ=f?512:614;
    return {lower,upper,barZ,seatZ,ballZ};
  }
  function suspension(end,s) {
    const f=end<0, x=BASE/2*end, id=(f?'f':'r')+(s>0?'l':'r');
    const name=(f?'Front':'Rear')+(s>0?' left ':' right ');
    const P=(dx,y,z)=>[x+dx,y+21.7, (z+Math.max(0,Math.min(26,(z-350)*.1)))*s];
    const cv=(length)=>[x,H,s*length];
    const key=(slug,label,desc,dx,dy,dz)=>part('suspension',id+'_'+slug,name+label,desc,[end*dx,dy,s*dz]);
    const axle=f?'front':'rear';
    part(axle,id+'_cv',name+'halfshaft','Constant velocity joints carry torque from the differential to the hub while accommodating suspension travel'+(f?' and steering.':'.'),[0,0,s*181],'wheel');
    disc('steel',cv(411),16,586,32);
    for(const [a,k] of [[137,1],[697,-1]]) {
      disc('cast',cv(a),39,k>0?63:73,36);
      const shape=[[40,0],[43,4],[43,10]];
      for(let i=0;i<6;i++) shape.push([34-2.8*i,11+i*10],[42-3*i,16+i*10],[41-3*i,19+i*10]);
      shape.push([20,74],[20,87],[15,87],[15,0],[40,0]);
      const folds=shape.map(([r,z])=>[r,k*s*z]);
      turned('rubber',cv(a+k*27),k*s>0?folds:folds.reverse(),36);
      for (const [dr,r] of [[34,44],[108,21]]) disc('steel',cv(a+k*dr),r,5,32);
    }
    const {upper,seatZ}=stabilizer(end,s);
    const ear=(material,from)=>{
      const [x,y,z]=upper(seatZ+7);
      rod(material,from,[x+Math.sign(from[0]-x)*16,y,z],18,18,10);
      sleeve(material,[x,y,z],6.5,15,14,32);
    };
    key('knuckle','upright','The upright carries the wheel bearing and caliper. Its link attachments constrain the hub as the suspension moves.',0,0,181);
    sleeve('cast',P(0,334.35,692),42,71,55,52,3);
    // 18/14: three carrier lugs on the fixed upright, distinct from
    // the five rotating wheel studs.
    if(f)angle(3,a=>{
      const at=(r,d)=>radial(P(0,334.35,692),r,a+Math.PI/2,s*d);
      rod('cast',at(53,0),at(80,0),20,16,14);
      sleeve('cast',at(80,0),6.5,15,31,24);
      disc('steel',at(80,-18),10,9,6);
    });
    for(const k of [-1,1]) {
      rod('cast',P(k*59,331,688),P(k*55,222,662),17,16,16);
      rod('cast',P(k*59,356,687),P(k*55,453,664),18,16,17);
    }
    rod('cast',P(-55,222,662),P(55,222,662),19);
    rod('cast',P(-55,453,664),P(55,453,664),19);
    if(f) {
      // BO-23,24. The outboard tie-rod taper seats on the upright.
      const tie=[-1329,331.7,s*695];
      rod('steel',tie,[-1329,350,s*695],8,16);
      rod('steel',[-1329,350,s*695],[-1329,359,s*695],10,6);
      rod('cast',P(55,449,661),P(39,700,625),20,20,15);
      rod('cast',P(-55,449,661),P(39,642,625),14);
      rod('cast',P(40,700,625),P(39,711,706),17);
      rod('cast',P(60,326,675),P(116,310,669),17,16,13);
      key('upper','upper wishbone','A pair of inboard pivots and one outboard ball joint control the top of the steering knuckle.',72,253,213);
      for(const k of [-1,1]){
        // 18/07: wishbone sweeps around the coil rather than through it.
        const p=P(37+135*k,715,481),q=P(39,711,706);
        const sweep=[p,P(39+124*k,710,577),P(39+98*k,705,657),P(39+58*k,706,689),q];
        pipe('cast',sweep,16,20,12);
        pipe('steel',sweep.map(([x,y,z])=>[x,y+14,z]),3.5,20,8);
        joint(p,20);
      }
      joint(P(39,711,706),19);
      // BO-25. Two clips on the upper arm, with a curved service loop
      // behind the upright and above the rotating outboard CV boot.
      const cable=[P(-106,716,454),P(-108,697,481),P(-85,692,577),P(-59,687,657),
        P(-10,683,689),P(-41,626,665),P(-79,557,661),P(-72,462,673),P(-56,389,684)];
      pipe('black',cable,3.1,47,8);
      for(const i of [2,3]){
        const [x,y,z]=cable[i];
        rod('rubber',[x,y,z-6],[x,y,z+6],7,14);
        rod('satin',[x,y,z],[x,y+18,z],4,10);
      }
      key('lower','lower links','The lateral and compliance links locate the wheel while allowing controlled movement under braking and bumps.',88,-125,251);
      for(const k of [-1,1]){
        const p=P(k<0?-211:65,225,356),q=P(k*55,222,662);
        // 18/04,06: short lateral link and distinctly bowed compliance link.
        if(k<0){
          const path=[p,P(-135,223,410),P(-85,225,501),P(-85,226,578),q];
          pipe('cast',path,18,25,14);
          pipe('steel',path.map(([x,y,z])=>[x,y+15,z]),4,25,8);
        }else{
          arm('cast',p,q,47,24);
          for(const d of [-1,1])rod('cast',P(65+19*d,236,362),P(55+14*d,231,646),6,12);
        }
        joint(p,28);joint(q,17);
      }
    } else {
      // BO-29..31. Toe arm and stabilizer boss are part of the carrier.
      // The sensor exits over the shaft, through a grommet in the carrier.
      rod('cast',P(-105,318,668),P(-56,320,682),15);
      ear('cast',P(55,401,675));
      rod('cast',P(55,453,664),upper(seatZ+7).map((v,i)=>v+[-17,5,0][i]),11,14,7);
      const cable=[P(-47,390,685),P(-64,423,648),P(-91,465,613),P(-121,503,545),P(-143,489,449),P(-169,478,381)];
      pipe('black',cable,3.2,32,8);
      disc('rubber',cable[1],11,14,18);
      rod('cast',P(-55,424,668),cable[1],8,14);
      key('links','multi-link set','Upper fore and aft links, lower fore and aft links and a toe link guide the rear hub. The wide aft link supports the coil spring.',0,-33,181);
      // 18/17,21,26: open forks on the lower fore, upper fore and toe
      // links. Preserve the illustrated pickup centers and shock clearance.
      const fork=(m,p,q,width)=>{
        const shoulder=lerp(p,q,.78);
        const lateral=V(...q).sub(V(...p)).cross(V(0,1,0)).normalize();
        for(const d of [-1,1]){
          const cheek=(t,w)=>V(...lerp(p,q,t)).addScaledVector(lateral,d*w).toArray();
          const mid=cheek(.88,width),end=cheek(1,width);
          rod(m,shoulder,mid,10,10,8);
          rod(m,mid,end,8,10);
          rod(m,end,cheek(1,width-7),14,16);
        }
      };
      for(const k of [-1,1]){
        const p=P(k*169,460,381),q=P(k*55,453,664);
        if(k<0){
          const mid=lerp(p,q,.78);
          arm('cast',p,mid,45,18);
          rod('cast',p,mid,14,12);
          fork('cast',p,q,20);
        }else{
          rod('satin',p,lerp(p,q,.77),13,16,10);
          arm('satin',lerp(p,q,.68),q,36,16);
        }
        joint(p,21);joint(q,16);
        const u=P(k>0?115:-259,221,361),v=P(k*55,222,662);
        if(k>0){
          // 18/19: stamped spring arm with a real aperture and turned lip,
          // rather than a solid disc covering a rectangular box section.
          const seat=P(97,246,493);
          const outline=[[-21,-147],[-37,-88],[-64,-43],[-76,-12],[-72,21],[-51,65],[-31,160],[-15,183],
                         [15,183],[29,160],[52,68],[74,21],[77,-12],[66,-43],[36,-87],[21,-147]];
          const press=new T.Shape(outline.map(([w,z])=>new T.Vector2(w-z*.18,z)));
          const hole=new T.Path();hole.absarc(0,0,34,0,TAU,true);press.holes.push(hole);
          const pan=new T.ExtrudeGeometry(press,{depth:6,bevelEnabled:false,curveSegments:24});
          put('satin',pan.rotateX(s*Math.PI/2),[seat[0],seat[1]-19+3*s,seat[2]]);
          for(const d of [-1,1]){
            const lip=[u,P(110+d*38,232,412),P(97+d*72,242,493),P(82+d*47,239,560),P(60+d*28,232,638),v];
            pipe('satin',lip,8,25,10);
            pipe('satin',lip.map(([x,y,z])=>[x,y-10,z]),7,25,10);
          }
          const bowl=[[34,-21],[34,-13],[42,0],[54,3],[66,-2],[72,-17],[69,-21],[62,-6],[54,-3],[46,-6],[38,-21],[34,-21]];
          put('satin',new T.LatheGeometry(bowl.map(q=>new T.Vector2(...q)),48),seat);
          put('rubber',new T.TorusGeometry(54,7,10,48).rotateX(Math.PI/2),[seat[0],seat[1]+7,seat[2]]);
        }else{
          rod('satin',u,lerp(u,v,.78),13,16,11);
          fork('satin',u,v,21);
        }
        joint(u,25);joint(v,18);
      }
      const t=P(-136,317,355),u=P(-105,318,668);
      rod('satin',t,lerp(t,u,.78),12,16,10);fork('satin',t,u,20);
      joint(t,17);joint(u,17);
      key('spring','rear spring','The rear coil is seated on the lower aft link. It supports vehicle weight separately from the damper.',60,105,265);
      spring(P(97,254,493),P(104,424,489),55,8.5,5);
      // BO-32/33. Molded upper isolator, indexed to the fixed seat.
      put('rubber',new T.TorusGeometry(47,6,10,36).rotateX(Math.PI/2),[1549,449,s*502.9]);
    }
    key('damper',f?'coilover':'damper',f?'A coil spring carries static load. The hydraulic damper dissipates oscillation energy as the suspension compresses and rebounds.':
      'The shock absorber controls rebound and compression of the rear suspension, keeping the wheel in contact with the road.',f?-145:182,239,301);
    const a=f?P(61,227,545):P(63,238,611), b=f?P(55,790,502):P(78,845,563);
    const at=t=>lerp(a,b,t);
    joint(a,19);
    if(f){
      // 18/10-11: bifurcated lower clevis on the dual-motor coilover.
      for(const d of [-1,1]){
        const leg=t=>{const [x,y,z]=at(t);return [x,y,z+s*d*26];};
        pipe('satin',[leg(0),leg(.18),leg(.24),at(.31)],10,16,10);
        disc('satin',leg(0),17,10,20);
      }
      rod('satin',at(.29),at(.62),23,24);
      ear('satin',at((430-a[1])/(b[1]-a[1])));
    }else rod('satin',a,at(.62),23,24);
    rod('chrome',at(.58),b,10,20);
    rod('rubber',at(.67),at(.93),22,24);
    for(let i=0;i<10;i++) rod('black',at(.68+i*.025),at(.694+i*.025),25,20);
    if(f) spring(at(.43),at(.925),62,7.2,6);
    rod('rubber',at(.92),b,39,28);
    rod('cast',at(.968),b,f?78:49,36);
    // BO-28/35. Three front fasteners, a pair at each rear damper.
    angle(f?3:2,a=>rod('steel',[b[0]+34*cos(a),b[1]-8,b[2]+34*sin(a)],[b[0]+34*cos(a),b[1]+10,b[2]+34*sin(a)],7,6));
  }

  // Illustrated helical gears. Matching pitch radii set the shaft separation.
  function cog(p,teeth,module,d,hub,phase,hand) {
    const pitch=teeth*module/2, base=pitch-1.16*module, tip=pitch+module;
    const segment=TAU/teeth, twist=hand*.18*d/pitch;
    // Standard 20 degree involute approximation with a little visual backlash.
    // The base circle determines the curve. Tooth pitch and count are didactic.
    const pa=20*Math.PI/180, circle=pitch*cos(pa);
    const flank=[];
    for (let j=0;j<=5;j++) {
      const radius=base-.35+(tip-base+.35)*j/5;
      const alpha=Math.acos(Math.min(1,circle/radius));
      const span=.24+(Math.tan(pa)-pa-Math.tan(alpha)+alpha)/segment;
      flank.push([span,radius]);
    }
    const face=flank.map(([a,r])=>[-a,r]).concat(flank.reverse());
    const verts=[];
    function tri(a,b,c){verts.push(...a,...b,...c);}
    angle(teeth,a=>{
      const row=k=>face.map(([t,r])=>radial([0,0,0],r,a+phase+segment*t+k*twist/2,k*d/2));
      const lo=row(-1),hi=row(1);
      for(let i=1;i<lo.length;i++){
        tri(lo[i-1],lo[i],hi[i]);tri(lo[i-1],hi[i],hi[i-1]);
        if(i>1) {tri(lo[0],lo[i],lo[i-1]);tri(hi[0],hi[i-1],hi[i]);}
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.computeVertexNormals();
    put('steel',g,p);
    sleeve('steel',p,hub,base,d,Math.max(64,teeth*2),.7);
    for (const k of [-1,1]) ring('chrome',radial(p,0,0,k*d/2),base-3,.7,64,4);
  }
  function drive(end) {
    const isFront=end<0, group=isFront?'front':'rear', name=isFront?'Front ':'Rear ';
    const X=BASE/2;
    const p=(u,v,z)=>[(X+u)*end,H+v,z];
    const final=z=>p(0,0,z), counter=z=>p(132,0,z), motor=z=>p(243,0,z);
    const key=(slug,title,description,dx,dy,dz,motion='')=>
      part(group,group+'_'+slug,name+title,description,[end*dx,dy,dz],motion);
    // The motor and countershaft lie parallel to the axle. The two gear planes
    // occupy separate longitudinal slices of each shaft (Z = -44 and +25).
    key('case','drive unit casing','The casting supports the shaft bearings and houses the oil pump cartridge. The ribbed pump cap sits beside a separate oil filter.',552,628,220);
    const barrel=isFront?117:126;
    const z0=isFront?174:192, len=isFront?206:242;
    sleeve('cast',motor(z0),barrel-9,barrel,len,88,3);
    for(const z of [z0-len/2,z0+len/2]) {
      sleeve('cast',motor(z),19,barrel+4,13,72);
      sleeve('steel',motor(z),barrel-3,barrel+5,3);
      angle(12,a=>{
        disc('cast',radial(motor(z),barrel+3,a),11,16,18);
        disc('steel',radial(motor(z),barrel+3,a),6,27,6);
      });
    }
    // 07/11-12: tapered diagonal front casing webs run from a pair of
    // central stiffening bands to the perimeter bosses. Keep the rotating
    // volume untouched. The rear uses the 19/15-17 3DU example alone.
    if(isFront){
      for(const z of [z0-13,z0+13])sleeve('cast',motor(z),barrel-2,barrel+5,7,72,1);
      angle(12,a=>{
        for(const s of [-1,1]){
          const base=radial(motor(z0+s*13),barrel+1,a);
          const tip=radial(motor(z0+s*(len/2-5)),barrel+3,a);
          rod('cast',base,tip,5,8,3.5);
          const mid=radial(motor(z0+s*13),barrel+2,a+TAU/24);
          rod('cast',mid,tip,4,8,3);
          rod('cast',mid,radial(motor(z0+s*(len/2-5)),barrel+3,a+TAU/12),4,8,3);
        }
      });
    }else{
      angle(12,a=>block('cast',radial(motor(z0),barrel+1,a),[9,7,len-10],1,a));
      for(const z of [z0-68,z0,z0+68])sleeve('cast',motor(z),barrel-2,barrel+3,5,72,1);
    }
    const face=z0+len/2;
    for (const [r,d] of [[barrel*.81,15],[52,23],[36,29],[22,34]]) disc('cast',motor(face+d*.45),r,d);
    ring('steel',motor(face+25),34,2);
    angle(12,a=>block('cast',radial(motor(face+11),73,a),[70,6,11],1,a));
    // Tangent-envelope gearbox shell. The perimeter is calculated from the
    // three shaft centres, leaving an open volume for the moving gears.
    const envelope=(r)=>{
      const pts=[];
      for(const [u,R,a,b,n] of [[0,115,82,278,38],[132,103,278,290,4],
                                  [243,68,290,430,28],[132,103,70,82,4]]) {
        for(let i=0;i<=n;i++) {
          const t=(a+(b-a)*i/n)*Math.PI/180;
          pts.push(new T.Vector2((u+(R+r)*cos(t))*end,(R+r)*sin(t)));
        }
      }
      return pts;
    };
    const shell=(r,z,d,open)=>{
      const outline=new T.Shape(envelope(r));
      if(open) outline.holes.push(new T.Path(envelope(-8).reverse()));
      else {
        for(const [u,R] of [[0,31],[132,19],[243,19]]) {
          const hole=new T.Path();
          hole.absarc(u*end,0,R,0,TAU,false);
          outline.holes.push(hole);
        }
      }
      const g=new T.ExtrudeGeometry(outline,{depth:d-2,bevelSize:1,bevelThickness:1,bevelSegments:1,curveSegments:16});
      put('cast',g,final(z+1-d/2));
    };
    shell(0,-5,130,true);
    for(const z of [-76,65]){
      shell(6,z,12,false);
      const k=Math.sign(z);
      for (const [axis,r] of [[final,46],[counter,34],[motor,32]]) {
        sleeve('cast',axis(z),axis===final?27:18,r,26,48,2);
        ring('steel',axis(z+14*k),r-4,1.8);
      }
      for(const pt of envelope(1).filter((_,i)=>i%4===0)){
        const center=[X*end+pt.x,H+pt.y,z];
        disc('cast',center,9.5,20,18);
        disc('steel',center,6,29,6);
      }
      for(const [u,h,v,w] of [[-87,65,-25,20],[-91,-58,-31,-17],[14,35,52,99],[20,12,98,77],
          [31,-20,91,-89],[31,0,99,0],[97,-6,140,-88],[121,32,148,93],[147,21,219,58],
          [159,-3,219,-13],[160,-15,204,-79],[264,24,280,51],[269,-20,282,-51]]) {
        rod('cast',p(u,h,z+k*5),p(v,w,z+k*5),4,8);
      }
    }
    if(!isFront){
      // 3DU output seal bosses and fan-shaped ribs around the CV axis.
      for(const [z,k] of [[-76,-1],[65,1]]){
        sleeve('cast',final(z+8*k),45,55,9,60,1);
        angle(14,a=>{
          const base=radial(final(z+9*k),52,a),tip=radial(final(z+6*k),113,a+.045);
          rod('cast',base,tip,4.5,8,2.8);
        });
      }
    }
    for (const z of [-94,88]) sleeve('rubber',final(z),29,47,18,40,2);
    for(const k of [-1,1]) {
      const mount=p(315,6,352*k);
      rod('cast',p(313,3,k>0?face: -313),mount,29,20,27);
      joint(mount,34);
    }
    joint(p(-112,90,0),33);
    // Stacked-plate heat exchanger, carrier and two short hose barbs.
    const cooler=p(84,34,205);
    block('cast',cooler,[58,103,93],7);
    for(let i=0;i<15;i++) block('steel',p(84,-12+i*6.5,205),[62,3,102],1);
    for(const z of [185,225]) {
      rod('cast',p(39.5,85.65,z),p(88,85.65,z),14,20);
      rod('steel',p(22.5,85.65,z),p(51.5,85.65,z),10,20);
      rod('satin',p(27.5,85.65,z),p(32.5,85.65,z),12,20);
      rod('cast',p(110,30,z),p(243-barrel+4,30,z),12,20);
    }
    for(const u of [85,200]) {
      block('cast',p(u,0,-99),[40,76,41],6);
      for(const k of [-1,1]) disc('steel',p(u,k*27,-104),7,28,6);
    }
    for(const u of [55,174]) {
      ring('cast',p(u,119,0),13,5,26);
      block('cast',p(u,103,0),[38,20,18],4);
    }
    // DR09-11 (front) and DR12-15 (selected rear 3DU). The cartridge
    // enters a bore in the stationary casting. Only its ribbed cap and
    // connector project past the sleeve. The adjacent can is the oil
    // filter. Positions and sizes are packaging estimates, not 4DU data.
    const oilPump=(z)=>p(108,-90,z),oilFilter=(z)=>p(46,-101,z);
    sleeve('cast',oilPump(108),20,27,78,36,2);
    disc('steel',oilPump(108),19.8,74,32);
    sleeve('rubber',oilPump(146),19,25,3,32);
    disc('black',oilPump(151),26,8,36);
    for(const v of [-16,-11,-6,6,11,16]){
      const span=2*Math.sqrt(25*25-v*v);
      block('satin',p(108,-90+v,156),[span,2,3],.6);
    }
    for(const s of [-1,1]){
      const lug=z=>p(108+20*s,-90-18*s,z);
      disc('cast',lug(141),8,13,16);
      disc('black',lug(151),8,8,16);
      disc('steel',lug(157),5,4,6);
    }
    block('black',p(94,-90,157),[23,10,7],2);
    block('satin',p(90,-90,161),[12,6,2],.7);
    disc('cast',oilFilter(77),29,16,36);
    disc('steel',oilFilter(85),25,4,36);
    turned('black',oilFilter(87),[[0,-1],[26,-1],[27,3],[26,6],
      [26,49],[25,53],[22,55],[17,56],[0,56]],36);
    ring('satin',oilFilter(92),26,.9,36);

    key('stator','laminated stator','The stationary steel core guides magnetic flux through the rotor. Insulated laminations reduce circulating currents and heat loss.',380,72,702);
    const active=len-62, R=barrel-10, bore=R*.59;
    sleeve('cast',motor(z0),R-16,R,active,96,1);
    for(let i=0;i<21;i++) ring('steel',motor(z0+active*(i/20-.5)),R,.56,80,4);
    angle(36,a=>{
      block('steel',radial(motor(z0),(R-15+bore)/2+1,a),[R-15-bore,5.4,active],.7,a);
      block('cast',radial(motor(z0),bore+2,a),[4,9.5,active],.7,a);
    });
    key('windings','stator windings','The inverter sequences current through three phases of copper windings. Their rotating magnetic field drives the rotor.',380,72,404);
    angle(36,(a,i)=>{
      const gap=TAU/36, r=bore+8.2;
      // End turns rise beyond the laminated stack before returning to a slot.
      for(let j=0;j<2;j++){
        const top=z0+active/2,bot=z0-active/2;
        const wire=(da,z,dr=0)=>radial(motor(z),r+j*10.5+dr,a+da*gap);
        const path=[wire(.5,bot),wire(.5,top),wire(.5,top+5),wire(2,top+17,2.4),wire(3.5,top+5,5.2),
          wire(3.5,top,5.2),wire(3.5,bot,5.2),wire(3.5,bot-5,5.2),wire(2,bot-17,2.4),wire(.5,bot-5),wire(.5,bot)];
        pipe('copper',path,2.45,39,8);
      }
    });
    for (const z of [z0-active/2-7,z0+active/2+7]) ring('satin',motor(z),R-13,2.2,76);
    key('rotor',isFront?'induction rotor':'permanent magnet rotor',isFront?
      'A moving magnetic field induces current in the cage bars. A small difference between field speed and shaft speed lets the rotor produce torque.':
      'Embedded magnets follow the rotating stator field at synchronous speed. The shaft feeds a fixed reduction gear and reverses power flow during regeneration.',380,72,101,'rotor');
    const rr=bore-2.35;
    disc('steel',motor((face-86)/2),16.4,face+70,48);
    disc('satin',motor(z0),rr,active,84);
    for(const k of [-1,1]) {
      const endFace=z0+k*active/2;
      disc('steel',motor(endFace),rr-1,5,64);
      sleeve('cast',motor(endFace+k*9),16,27,13,48);
      ring('chrome',motor(endFace+k*16),21,2,40);
      if (isFront) ring('copper',motor(endFace+k*3),rr-4,4,72);
      else angle(8,(a,i)=>{
        for(const j of [-1,1]) block(i%2?'blue':'red',radial(motor(endFace+k*3),rr*.72,a+j*.21),[6,19,3],.5,a+j*.48);
      });
    }
    if(isFront) angle(34,a=>rod('copper',radial(motor(z0-active/2),rr-1.9,a),radial(motor(z0+active/2),rr-1.9,a+.08),2.5,8));
    else angle(8,a=>block('steel',radial(motor(z0),rr-.2,a),[1.1,6,active],0,a));
    cog(motor(-44),25,2.22,33,15,0,1);
    key('counter','intermediate shaft','A large gear drives a smaller pinion on the same shaft. Together the two meshes reduce motor speed by 9 to 1 and multiply axle torque.',197,128,-121,'gear');
    disc('steel',counter(-12),16,137,36);
    cog(counter(-44),75,2.22,33,38,0,-1);
    sleeve('cast',counter(-44),15,44,23,64,2);
    cog(counter(25),22,3,39,15,0,1);
    angle(6,a=>disc('satin',radial(counter(-44),29,a),6,24,18));
    key('diff','final drive and differential','The final drive turns a differential between the halfshafts. This lets the two wheels travel at different speeds while cornering.',0,53,-32,'wheel');
    cog(final(25),66,3,39,69,Math.PI/66,-1);
    sleeve('cast',final(25),36,75,29,72,3);
    // A windowed carrier exposes the pinions. Straight-line motion rotates
    // the complete carrier as a unit, with no left/right speed difference.
    for (const z of [-48,15]) {
      sleeve('cast',final(z),26,43,14,52,2);
      sleeve('steel',final(z),14,28,18,40,1);
    }
    angle(4,a=>{
      block('cast',radial(final(-18),39,a+Math.PI/4),[10,18,66],2.7,a+Math.PI/4);
      disc('steel',radial(final(-54),37,a+Math.PI/4),5,10,6);
    });
    rod('steel',p(-43,0,-18),p(43,0,-18),6,16);
    for (const k of [-1,1]) {
      disc('steel',final(k<0?-73:57),23,k<0?66:98,36);
      rod('cast',final(-18+13*k),final(-18+25*k),15,32,28);
      rod('steel',p(15*k,0,-18),p(32*k,0,-18),9,28,17);
      angle(14,a=>{
        rod('steel',radial(final(-18+14*k),15,a),radial(final(-18+24*k),27,a),2.7,6,4);
        rod('cast',p(16*k,9*cos(a),-18+9*sin(a)),p(30*k,16*cos(a),-18+16*sin(a)),2,6,2.5);
      });
    }
    for(const z of [-56,47]) sleeve('steel',final(z),22,26,12,40);
    angle(10,a=>disc('steel',radial(final(25),58,a),6,39,6));
    // Inverter power stage, laminated DC conductors and the matching HV / coolant ports.
    key('inverter','traction inverter','Semiconductor switches convert DC battery power into three-phase motor current. During regeneration the inverter routes generated power back to the DC bus.',305,86,-437);
    block('cast',p(221,24,-213),[316,180,192],10);
    // 27/11-14, 23-26. Independent inverter necks for the selected 3DU
    // circuit land on the hose ends at +/-1499 mm in Energy.mjs.
    for(const z of [-264,-162]){
      rod('cast',p(54,395-H,z),p(71,395-H,z),15,20);
      rod('steel',p(54,395-H,z),p(60,395-H,z),isFront?10:8,20);
    }
    block('cast',p(221,126,-304),[311,32,10],2);
    // Leave a real opening in the motor-side wall for the phase straps.
    for(const [u,w] of [[103,75],[355,43]])block('cast',p(u,126,-122),[w,32,10],2);
    block('cast',p(237,117,-108),[194,18,50],4);
    for(const u of [161,236,313])rod('cast',p(u,74,-123),p(u,114,-91),7,8,10);
    for(const u of [68,374]) block('cast',p(u,126,-213),[10,32,174],2);
    for (let i=0;i<13;i++) block('cast',p(82+i*23,21,-313),[7,157,11],1.5);
    block('satin',p(221,116,-213),[295,6,175],2);
    // Front 26/10-12 and rear 3DU DR03-06 independently show the same
    // three-seal access plate. The rear 4DU board and resolver are excluded.
    // The motor-side shelf, pitch and terminal depths here are estimates.
    const phases=[196,236,276],retainers=[216,256];
    const access=(u,v)=>p(u,v,-97);
    for(let j=0;j<3;j++){
      const u=158+80*j;
      block('black',p(u,125,-179),[67,14,82],3);
      block('steel',p(u,133,-185),[54,4,60],1.3);
      for (const k of [-1,1]) {
        block('satin',p(u+k*13,138,-187),[20,7,47],1);
        block('copper',p(u+k*13,135,-229),[11,5,38],1);
      }
      const lug=phases[j];
      const strap=new T.Shape([[u-9,151],[u+9,151],[u+9,135],[lug+9,108],
        [lug+9,90],[lug-9,90],[lug-9,108],[u-9,135]].map(([x,z])=>new T.Vector2(end*x,z)));
      put('copper',new T.ExtrudeGeometry(strap,{depth:6,bevelEnabled:false})
        .rotateX(-Math.PI/2),p(0,127,0));
      rod('copper',access(lug,126),access(lug,133.2),12,24);
      rod('steel',access(lug,133.2),access(lug,138),7,6);
      for(const s of [-1,1])block('cast',access(lug+14*s,130),[4,10,11],1);
      put('cast',new T.LatheGeometry([[13,133],[16,133],[16,158],[15,159],
        [13,159],[13,133]].map(q=>new T.Vector2(...q)),32),access(lug,0));
      for(const v of [u-21,u+21]) rod('steel',p(v,130,-151),p(v,138,-151),4,6);
    }
    for(const u of retainers)rod('cast',access(u,126),access(u,159),6,20);
    for(const z of [-253,-284]) block('copper',p(212,128,z),[249,6,16],1.5);
    block('orange',p(49.5,115.65,-190),[88,48,77],6);
    block('satin',p(10.5,115.65,-190),[18,51,82],3);
    for(const z of [-207,-173]) rod('orange',p(-12.5,115.65,z),p(8.5,115.65,z),15,24);
    // 07/07, 07/15 and 07/20: opposed fixing ears retain the insulated
    // header. These remain on the inverter when the HV feed separates.
    for(const k of [-1,1]){
      const y=115.65+15*k,z=-190+43*k;
      rod('orange',p(5,y,z),p(34,y,z),11,16);
      rod('steel',p(1,y,z),p(9,y,z),7,16);
      rod('chrome',p(-2,y,z),p(3,y,z),5,6);
    }
    key('inverter_lid','inverter cover','In this 3DU example, two bolts secure the orange plate. Its three plugs seal the openings above the motor phase terminals. The battery supplies DC through a separate connector.',323,584,-394);
    if(isFront){
      // DR07-08: offset board shoulder, curved clearance and perimeter
      // mounts on the inside face. No inferred component map or rating.
      const board=new T.Shape();
      board.moveTo(90,-276);board.lineTo(112,-291);board.lineTo(249,-291);
      board.lineTo(267,-275);board.lineTo(334,-275);board.lineTo(356,-244);
      board.lineTo(356,-150);board.lineTo(336,-144);
      board.quadraticCurveTo(294,-180,252,-144);board.lineTo(129,-144);
      board.lineTo(90,-179);board.closePath();
      put('blue',new T.ExtrudeGeometry(board,{depth:3,bevelEnabled:false})
        .rotateX(-Math.PI/2).rotateY(Math.PI),p(0,142,0));
      for(const [u,z] of [[102,-271],[244,-280],[330,-263],[346,-155],[232,-155],[106,-180]])
        rod('steel',p(u,140,z),p(u,145,z),4.5,12);
      block('cast',p(221,152.5,-213),[317,15,196],4);
    }else block('cast',p(221,151,-213),[317,18,196],5);
    block('steel',p(221,162,-213),[273,9,154],3);
    // DR04-06: two retainers, three hollow orange projections with
    // double sealing rings. The longer middle nose stays clear of its
    // phase lug. The existing lid selection lifts the plate out of the
    // bores, leaving all three electrical contacts with the inverter.
    block('cast',p(236,160,-115),[105,3,14],1);
    block('orange',access(236,161.5),[108,5,25],1.5);
    for(const u of phases){
      const tip=u===236?141:145;
      rod('orange',access(u,159),access(u,166),14,28);
      put('orange',new T.LatheGeometry([[7,tip],[9,tip],[10,tip+1],[10,159],
        [7,159],[7,tip]].map(q=>new T.Vector2(...q)),24),access(u,0));
      for(const v of [150,156])put('rubber',new T.TorusGeometry(10,1,6,24)
        .rotateX(Math.PI/2),access(u,v));
    }
    for(const u of retainers){
      rod('orange',access(u,163),access(u,167),9,24);
      rod('steel',access(u,167),access(u,170),5.5,6);
    }
    for(const z of [-299,-127]) for(let i=0;i<7;i++) rod('steel',p(81+47*i,160,z),p(81+47*i,169,z),5,6);
    for(let i=0;i<8;i++) block('cast',p(120+26*i,168,-213),[6,5,126],1);
    block('amber',p(343,167,-213),[20,2,55]);
  }

  function structure(end) {
    const f=end<0, name=f?'Front ':'Rear ', id=f?'front':'rear', X=BASE/2;
    const P=(u,v,z)=>[end*(X+u),v+27,z];
    const key=(slug,title,desc,dx,dy,dz=0)=>part('structure',id+'_'+slug,name+title,desc,[dx*end,dy,dz]);
    const length=f?692:812, height=f?433:498;
    key('beam','bumper beam','The transverse bumper reinforcement distributes an impact into both longitudinal rails through short crush members.',491,115);
    for(const k of [-1,1]) {
      const z=k*475;
      const m=P(length-39,height,z);
      arm('cast',m,P(length-177,height,z),97,97);
      block('steel',P(length-89,height,z),[118,85,84],7);
      for(const d of [51,79,107,135,163]) block('cast',P(length-d,height,z),[11,98,95],3);
      block('steel',P(length-181,height,z),[12,144,153],3);
      for(const j of [-1,1]) for(const h of [-1,1]) rod('chrome',P(length-191,height+j*56,z+h*63),P(length-168,height+j*56,z+h*63),7,6);
      const a=P(length-7,height,0), b=P(length-21,height,387*k), c=P(length-93,height,705*k);
      for(const [p,q] of [[a,b],[b,c]]){
        arm('cast',p,q,57,103);
        for(const h of [-33,0,33]) {
          const lip=([x,y,z])=>[x+end*29,y+h,z];
          rod('steel',lip(p),lip(q),4,8);
        }
      }
    }
    const braceSeats=[[-44,469],[44,469],[16,576]];
    for(const k of [-1,1]) {
      const z=475*k, side=k>0?'left':'right', suffix=k>0?'l':'r';
      key('rail_'+suffix,side+' side rail',f?
        'The inner stamping cradles a longitudinal reinforcement. Removing the outer sheet reveals its folded flanges and tapered rear transition.':
        'This rail and tower are shown with the rear underbody casting. The open channel and ribs illustrate the load path into the sill.',
        f?261:378,f?213:240,f?244*k:0);
      const rail=[P(length-184,height,z),P(326,height,z),P(37,f?437:499,f?436*k:z),P(-178,409,z),P(-341,300,558*k),P(-447,242,801*k)];
      // BO-05/13..16. Sweep actual open profiles around the kick-up. Keep
      // the stepped returns and nested insert visible through the open end.
      const station=(t,dy,dz)=>{
        const i=Math.min(rail.length-2,Math.floor(t)),p=lerp(rail[i],rail[i+1],t-i);
        const taper=1-.38*Math.max(0,t-3)/2;
        return [p[0],p[1]+dy*taper,p[2]+k*dz*taper];
      };
      const channel=(mat,profile)=>{
        const outline=new T.Shape(profile.map(([z,y])=>new T.Vector2((f?-1:1)*k*z,y)));
        const g=new T.ExtrudeGeometry(outline,{depth:5,steps:5,bevelEnabled:false}).rotateY(f?Math.PI/2:-Math.PI/2);
        const p=g.attributes.position;
        for(let i=0;i<p.count;i++)p.setXYZ(i,...station(Math.abs(p.getX(i)),p.getY(i),p.getZ(i)));
        g.computeVertexNormals();
        put(mat,g,[0,0,0]);
      };
      channel(f?'steel':'cast',[[26,-66],[26,-50],[-30,-50],[-42,-38],[-42,38],[-30,50],[26,50],[26,66],[23,66],[23,53],
        [-32,53],[-45,40],[-45,-40],[-32,-53],[23,-53],[23,-66]]);
      if(f){
        channel('satin',[[17,-47],[-19,-47],[-32,-34],[-32,34],[-19,47],[17,47],[17,43],[-17,43],[-28,32],[-28,-32],[-17,-43],[17,-43]]);
        for(const h of [-23,23])pipe('steel',[.2,1,2,3,3.7].map(t=>station(t,h,-28)),4,16,8);
      }else{
        for(const u of [90,142,194,246,298,350]){
          const t=(length-184-u)/(length-184-326);
          block('cast',station(t,0,-5),[7,99,65],2);
        }
      }
      const top=f?[-1390,811.7,k*517.2]:[1523,866.7,k*584.3];
      for(const sign of [-1,1]){
        const base=P(sign*157,f?436:511,z);
        const cap=[top[0]+sign*85,top[1]-21,top[2]-38*k];
        rod('cast',base,cap,47,8,28);
        rod('steel',[base[0],base[1],base[2]-47*k],[cap[0],cap[1],cap[2]-28*k],6,8);
        if(f) {
          const mount=[-1408+135*sign,736.7,k*494.1];
          rod('cast',mount,cap,26,14);
          rod('steel',mount,[base[0],base[1]+119,base[2]],13,12);
        }
      }
      // The pressed tower cheeks close the gap to the load floor and
      // storage tub. Keep these inboard of the moving suspension, with
      // separate outer splash liners mounted to the fender and quarter.
      const cheek=new T.PlaneGeometry(1,1,32,16),pos=cheek.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=.5+k*pos.getX(i),v=.5+pos.getY(i),a=2*u-1;
        const x=f?-1568+(232-32*v**3)*a:1426+(234-24*v**3)*a;
        const b=f?480+28*a*a:496+48*Math.exp(-(((x-1297)/59)**2));
        const y=b+v*((f?759:674)-b-28*a*a);
        const roll=sin(Math.PI*v)*(8+2*cos(6*Math.PI*u));
        const edge=1-sin(Math.PI*u)*sin(Math.PI*v);
        const depth=f?403+roll+21*edge**4:529+roll-16*edge**3-23*(1-u)**6;
        pos.setXYZ(i,x,y,k*depth);
      }
      cheek.computeVertexNormals();
      put('rubber',cheek,[0,0,0]);
      if(!f){
        // Leave an open slot around the knuckle speed sensor loom.
        const tab=new T.PlaneGeometry(1,1,14,12),fp=tab.attributes.position;
        for(let i=0;i<fp.count;i++){
          const u=.5+k*fp.getX(i),v=.5-fp.getY(i);
          const j=16*33+Math.round((k>0?14*u:32-14*u));
          const x=pos.getX(j),z=k*pos.getZ(j);
          const fall=v**4*(28+24*sin(Math.PI*u));
          fp.setXYZ(i,x-112*v*(1-u)**2,pos.getY(j)-fall,k*(z-(z-295)*v));
        }
        tab.computeVertexNormals();
        put('rubber',tab,[0,0,0]);
      }
      const A=([x,y,z],d)=>[x,y+d,z];
      rod('cast',A(top,-7),A(top,6),f?89:75,48);
      rod('satin',A(top,5),A(top,10),f?51:37,40);
      // Ribbed front upper arm mount (18/08-09) around the coilover.
      if(f)angle(8,a=>{
        const rib=(r,h)=>[top[0]+r*cos(a),top[1]+h,top[2]+r*sin(a)];
        rod('cast',rib(49,8),rib(86,6),4,8,2.5);
      });
      angle(f?3:2,a=>rod('steel',[top[0]+34*cos(a),top[1]+4,top[2]+34*sin(a)],[top[0]+34*cos(a),top[1]+16,top[2]+34*sin(a)],7,6));
      if(f){
        for(const [dx,z] of braceSeats)rod('cast',[-1390+dx,817.7,k*z],[-1390+dx,854,k*z],16,24,13);
        key('rail_outer_'+suffix,side+' outer rail stamping','This stepped outer sheet closes the folded front side member over its inner reinforcement and overlaps the flange along both edges.',261,213,434*k);
        channel('steel',[[26,-66],[26,-43],[39,-33],[39,33],[26,43],[26,66],[29,66],[29,45],[42,35],[42,-35],[29,-45],[29,-66]]);
        for(const h of [-21,21])pipe('satin',[.16,1,2,3,3.65].map(t=>station(t,h,42)),4,16,8);
      }
    }
    if(f){
      // BO-17..19. Separate transverse brace. Four inner and two outer
      // seats match the tower bosses above. Locations are model estimates.
      key('tower_brace','tower brace','A removable brace spans the two front suspension towers. Four inner and two outer attachment points transfer load across the front compartment.',190,495);
      block('satin',[-1390,862,0],[63,16,938],3);
      for(const dx of [-27,27])block('black',[-1390+dx,871,0],[8,8,878],2);
      for(const k of [-1,1]){
        const plate=[[-70,450],[-54,434],[-23,434],[-16,462],[18,462],[30,434],[58,434],
          [74,450],[74,489],[45,584],[34,598],[1,598],[-70,490]];
        put('satin',slab(plate,12,2).rotateX(k*Math.PI/2),[-1390,860,0]);
        for(const [dx,z] of braceSeats){
          const pos=y=>[-1390+dx,y,k*z];
          rod('steel',pos(854),pos(870),13,24);
          rod('chrome',pos(870),pos(877),9,6);
        }
      }
    }
    key('cradle','suspension subframe','A detachable cradle supports the drive unit and lower suspension pivots. Bushings isolate the body from driveline vibration.',129,-177);
    for(const k of [-1,1]) {
      const z=381*k;
      const corners=[P(-339,248,z),P(-204,208,352*k),P(58,204,355*k),P(341,230,z),P(410,274,396*k)];
      for(let i=1;i<corners.length;i++) {
        rod('satin',corners[i-1],corners[i],34,8);
        const top=([x,y,z])=>[x,y+31,z];
        rod('steel',top(corners[i-1]),top(corners[i]),5,10);
      }
      for (const i of [0,corners.length-1]) {
        const [x,y,z]=corners[i];
        rod('cast',[x,y,z],[x,i===0?327:height-19,k*465],33,12,26);
        rod('rubber',[x,y-23,z],[x,y+35,z],38,24);
        rod('steel',[x,y-31,z],[x,y+47,z],22,16);
        rod('cast',[x,y-41,z],[x,y+54,z],14,6);
      }
      rod('satin',P(315,220,z),P(315,H-21,352*k),24,12);
      if(!f) for(const u of [-169,169]) rod('satin',P(u,218,z),P(u,460,z),20,12);
    }
    for(const [u,y,z] of [[-339,248,381],[410,274,396]]) {
      rod('satin',P(u,y,-z),P(u,y,z),30,8);
      rod('steel',P(u+23,y+18,-z),P(u+23,y+18,z),5,8);
    }
    for (const k of [-1,1]) rod('satin',P(-338,245,301*k),P(-112,H+63,0),19,12);
    // BO-26/30. The D bushes support the straight torsion span. Keep the
    // drop links on the bar, with the opposing seats on their own parts.
    part('suspension',id+'_antiroll',name+'anti-roll bar',
      'The end links connect the torsion bar to the '+(f?'front damper brackets':'rear uprights')+
      '. Equal wheel travel rotates the bar in its bushes. Unequal travel twists it and resists body roll.',[end*385,-63,0]);
    const radius=f?13:11;
    rod('satin',P(310,174,-424),P(310,174,424),radius,16);
    for(const k of [-1,1]) {
      const {lower,upper,seatZ,barZ,ballZ}=stabilizer(end,k);
      const pivot=P(310,174,376*k);
      sleeve('rubber',pivot,radius,20,40,28);
      sleeve('steel',pivot,20,23,30,28);
      for(const d of [-1,1]){
        const lug=P(310+d*24,183,376*k);
        block('steel',lug,[15,7,30],1);
        rod('steel',lug,P(310+d*24,202,376*k),5,10);
      }
      const [x,y,z]=lower(barZ);
      pipe('satin',[P(310,174,424*k),P(309,174,449*k),P(287,201,(barZ-44)*k),
        [x+end*73,y-23,z-7*k],[x+end*15,y,z]],radius,26,16);
      sleeve('satin',lower(barZ),6.5,16,14,32);
      rod('steel',lower(ballZ),upper(ballZ),6.5,16);
      for(const [point,face,dir] of [[lower,barZ+7*end,-end],[upper,seatZ,1]]){
        const at=d=>point(face+dir*d);
        disc('satin',point(ballZ),13,15,24);
        rod('rubber',point(ballZ+dir*6),at(-3),10,24,13);
        sleeve('steel',at(-1.5),6.5,14,3,32,.5);
        rod('chrome',point(ballZ),at(25),6.3,20);
        sleeve('steel',at(15.5),6.5,13,3,24,.5);
        disc('steel',at(21),9,8,6);
      }
    }
  }

  function steering(){
    const x=-1249, y=334.7;
    part('suspension','steering_rack','Electric steering rack','A pinion converts steering-column rotation into side-to-side rack movement. An electric motor adds speed-dependent steering assistance.',[55,134,0]);
    disc('cast',[x,y,0],30,688);
    disc('satin',[x,y,-121],38,247);
    disc('cast',[x,y,-121],42,221);
    disc('satin',[x,y+61,-129],37,202);
    for(const z of [-233,-25]) disc('cast',[x,y+61,z],42,15,32);
    for(let i=0;i<7;i++) disc('steel',[x,y,-218+32*i],44,4,32);
    for(const s of [-1,1]){
      disc('cast',[x,y,s*311],42,43,32);
      rod('steel',[x,y-4,s*312],[x,y-83,s*351],12,14);
      const bellows=[[22,0]];
      for(let i=0;i<11;i++) bellows.push([32-i,4+i*10],[32-i,7+i*10],[22-i,10+i*10]);
      bellows.push([12,114],[10,114],[10,0],[22,0]);
      const shape=bellows.map(([r,z])=>[r,z*s]);
      turned('rubber',[x,y,s*331],s>0?shape:shape.reverse(),28);
      rod('steel',[x,y,s*425],[-1329,331.7,s*695],11,16);
      joint([-1329,331.7,s*695],16);
    }
    part('suspension','steering_column','Steering column','Universal joints route driver torque past the dashboard to the pinion. The modeled electrical adjustment motor, mounting bracket and telescoping shaft locate the wheel at the dash beam. Steering assistance is supplied at the rack.',[73,200,122]);
    const points=[[x,y,292],[-1172,466,302],[-950,619,402],[-685,840,405]];
    // Electrical tilt/telescope adjustment, not a second power-assist motor.
    rod('cast',[-861,694,402],[-710,819,405],35,32);
    rod('satin',[-849,704,402],[-807,738,403],39,32);
    rod('chrome',[-773,766,406],[-700,827,406],22,28);
    for(const s of [-1,1]){
      block('cast',[-753,785,405+66*s],[108,33,32],4,.45);
      rod('steel',[-752,780,405+66*s],[-752,806,405+66*s],12,20);
      rod('chrome',[-752,803,405+66*s],[-752,814,405+66*s],8,6);
    }
    rod('satin',[-825,741,460],[-739,815,461],24,24);
    rod('cast',[-830,735,460],[-811,751,460],27,24);
    rod('chrome',[-740,814,461],[-725,827,461],23,24);
    block('satin',[-868,731,470],[68,76,49],8,.45);
    block('cast',[-872,736,497],[62,68,5],2,.45);
    block('black',[-886,700,469],[29,22,36],3);
    const a=points[1],b=points[2],g=lerp(a,b,.75);
    const grommet=new T.TorusGeometry(29,7,8,32).rotateX(Math.PI/2);
    put('rubber',orient(grommet,a,b),g);
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i];
      rod('steel',a,b,11,24);
      rod(i===1?'cast':'satin',lerp(a,b,.04),lerp(a,b,.62),i===1?28:17,24);
      joint(b,17);
    }
  }

  for(const s of [-1,1]) {
    part('structure','rocker_'+(s>0?'l':'r'),(s>0?'Left':'Right')+' rocker','The reinforced sill runs beside the battery. It links front and rear structure and helps manage intrusion in a side impact.',[0,69,394*s]);
    // 22/23 identifies a September 2025 specimen. Use 15/24,26
    // (2199514-00-A) to illustrate that build. Only the outboard wall
    // measurement is specified; other web and chamber sizes are schematic.
    const profile=rows=>rows.map(([z,y])=>new T.Vector2(z,y));
    const sill=new T.Shape(profile([[752,256],[756,252],[825,252],[863,258],[866,261],
      [866,301],[863,304],[825,310],[756,310],[752,306]]));
    for(const [lo,hi] of [[757,789],[793,822]]){
      sill.holes.push(new T.Path(profile([[lo,257],[lo,305],[hi,305],[hi,257]])));
    }
    const outerWall=4.5;
    sill.holes.push(new T.Path(profile([[826,257],[826,305],[866-outerWall,299],[866-outerWall,263]])));
    const extrusion=new T.ExtrudeGeometry(sill,{depth:2114,bevelEnabled:false});
    put('cast',extrusion.translate(0,0,-1057).rotateY(-s*Math.PI/2),[6,0,0]);
    for(const h of [261,300])block('steel',[6,h,s*866],[2040,6,6],1);
    for(let i=-9;i<=9;i++)disc('satin',[i*104,279,s*866],5,6,12);
    // LH body loom along the cabin sill (30/01-04). Physical routing only:
    // taps and clips suggest the installed topology, not a wiring pinout.
    if(s>0){
      const run=[[-991,446,767],[-948,360,782],[-803,331,789],[-246,330,793],
        [184,330,793],[430,331,793],[755,341,785],[924,367,782],[998,414,773]];
      pipe('black',run,9,60,10);
      for(const [x,y,z] of [[-781,331,789],[-549,330,792],[-237,330,793],[22,330,793],
          [162,330,793],[411,331,793],[714,339,787],[892,361,782]]){
        block('steel',[x,y-14,z],[12,16,29],2);
        rod('satin',[x-6,y,z],[x+6,y,z],11,12);
      }
      pipe('black',[[202,330,793],[228,361,793],[241,424,798],[244,488,807]],6,15,10);
      block('satin',[244,488,807],[22,27,21],3);
      block('black',[998,414,773],[32,26,26],3);
      block('satin',[-991,446,767],[30,24,22],3);
    }
    // Eight illustrative pack mounting bosses on the inner side of each sill.
    for(let i=0;i<8;i++){
      const x=-875+i*250;
      block('cast',[x,253,s*775],[68,43,48],6);
      disc('steel',[x,231,s*775],15,8,24);
    }
    for(const k of [-1,1]) {
      block('steel',[980*k,262,s*809],[80,125,114],7);
      disc('rubber',[980*k,257,s*868],18,8,24);
    }
  }
  for(const [u,label] of [[-175,'Front'],[245,'Rear']]) {
    part('structure','seatbeam_'+label.toLowerCase(),label+' seat crossmember','This crossmember connects the rockers above the battery pack and distributes seat and body loads.',[(label==='Front'?-591:325)*.15,142,0]);
    block('cast',[u,329,0],[102,42,1594],6);
    for(const s of [-1,1]) block('steel',[u+45*s,330,0],[8,45,1544],2);
  }
  steering();
  for(const end of [-1,1]){
    structure(end);
    drive(end);
    for(const s of [-1,1]) { wheel(end,s); suspension(end,s); }
  }
  flush();
}
