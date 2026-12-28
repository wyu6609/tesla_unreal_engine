// Original 2025+ Model Y body-in-white teaching geometry. All lengths in mm.
// Uses the Premium envelope, not the Standard RWD layout. See Docs/Structure.md.
export function structure(T,add){
  const V=p=>new T.Vector3(...p),mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI;
  let key,name,detail,offset;
  function part(k,n,d,o){key='shell_'+k;name=n;detail=d;offset=o;}
  function put(g,m='cast'){add('structure',key,name,detail,g,m,offset);}
  function box(p,d,m='cast'){put(new T.BoxGeometry(...d).translate(...p),m);}
  function rod(a,b,r,m='steel',n=16){
    const axis=V(b).sub(V(a)),g=new T.CylinderGeometry(r,r,axis.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    put(g.translate(...a.map((v,i)=>mix(v,b[i],.5))),m);
  }
  function tube(path,r,m='steel'){
    const c=new T.CatmullRomCurve3(path.map(V));
    put(new T.TubeGeometry(c,Math.max(12,path.length*7),r,8,false),m);
  }
  // Four-sided, chamfered constant-section box members following their actual
  // three-dimensional centerlines. The broad faces are modeled, not cylinders.
  function rail(points,depth,width,m='steel',up=[0,0,1]){
    const verts=[],idx=[],shape=[[-.5,-.32],[-.32,-.5],[.32,-.5],[.5,-.32],[.5,.32],[.32,.5],[-.32,.5],[-.5,.32]];
    const frames=[];
    for(let i=0;i<points.length;i++){
      const a=V(points[Math.max(0,i-1)]),b=V(points[Math.min(points.length-1,i+1)]);
      const t=b.sub(a).normalize(),u=V(up).cross(t).normalize(),v=t.clone().cross(u);
      frames.push([u,v]);
      for(const [x,y] of shape) verts.push(...V(points[i]).addScaledVector(u,x*depth).addScaledVector(v,y*width).toArray());
      if(i)for(let j=0;j<8;j++){const a=8*(i-1)+j,b=8*(i-1)+(j+1)%8,c=a+8,d=b+8;idx.push(a,b,c,b,d,c);}
    }
    for(let q=1;q<7;q++){idx.push(0,q+1,q);const b=8*(points.length-1);idx.push(b,b+q,b+q+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();put(g,m);
    // Folded flange runs along the outboard edge and is visible in cutaways.
    const flange=points.map((p,i)=>V(p).addScaledVector(frames[i][1],width*.48).addScaledVector(frames[i][0],depth*.22).toArray());
    tube(flange,3,'cast');
  }
  function patch(n,k,f,expected,m='steel'){
    const a=[],idx=[];
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      a.push(...f(i/n,j/k));
      if(i<n&&j<k){let p=j*(n+1)+i,q=p+n+1;idx.push(p,p+1,q,q,p+1,q+1);}
    }
    const o=V(f(.5,.5)),u=V(f(.501,.5)).sub(o),v=V(f(.5,.501)).sub(o);
    if(u.cross(v).dot(V(expected))<0)idx.reverse();
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();put(g,m);
  }
  function layered(n,k,f,normal,m='steel',thick=3){
    patch(n,k,f,normal,m);
    const back=(u,v)=>f(u,v).map((p,i)=>p-thick*normal[i]);
    patch(n,k,back,normal.map(x=>-x),m);
    for(const u of [0,1])patch(k,1,(v,t)=>f(u,v).map((p,i)=>mix(p,back(u,v)[i],t)),[u?1:-1,0,0],m);
    for(const v of [0,1])patch(n,1,(u,t)=>f(u,v).map((p,i)=>mix(p,back(u,v)[i],t)),[0,0,v?1:-1],m);
  }
  function bolt(p,axis=[0,1,0],r=6){
    const b=p.map((v,i)=>v+axis[i]*5);
    rod(p,b,r*1.45,'steel',20);rod(b,b.map((v,i)=>v+axis[i]*5),r,'chrome',6);
  }
  // Schematic machined datum collars on actual support flanges. A collar is
  // an explicit local landmark, not a factory hole diameter or through-stamping.
  function collar(p,axis=[0,1,0],r=9,m='cast'){
    const g=new T.LatheGeometry([[r,-3],[r+5,-3],[r+7,0],[r+5,3],[r,3],[r,-3]].map(q=>new T.Vector2(...q)),32);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),V(axis)));
    put(g.translate(...p),m);
  }
  // The 3D roof and cowl relationships use the published span/diagonal
  // constraints; installed positions and collar sizes remain schematic.
  const roofA=[-156,1460,580],roofB=[-156+Math.sqrt(1838**2-981**2-41**2),1419,401];
  const cowlA=[-933,1000,722.5],cowlB=[-985,1000-Math.sqrt(1472**2-1447**2-52**2),724.5];
  // Central underbody is above, not inside, the removable battery enclosure.
  part('floor','Center underbody panel','The stamped center floor bridges the two sills above the removable battery. Formed ribs stiffen the panel without routing a mechanical drive shaft through the pack.',[0,228,0]);
  layered(56,38,(u,v)=>{
    const x=mix(-1034,652,u),z=(2*v-1)*(755+22*Math.cos((u-.5)*PI));
    const rib=7*Math.pow(Math.max(0,Math.cos(z*PI/100)),8)*Math.sin(PI*u);
    return [x,322+rib,z];
  },[0,1,0],'steel',5);
  for(const z of [-722,-380,380,722])rail([[-995,331,z],[-150,331,z],[635,331,z]],14,38,'cast',[0,1,0]);
  for(const s of [-1,1]){
    rail([[625,332,s*727],[825,336,s*735],[1020,367,s*756]],46,48,'cast',[0,1,0]);
    for(const x of [-930,-645,-325,0,325,620])bolt([x,328,s*752]);
    // Transverse fixture constraints D07 and D09 occur on the inner sill.
    for(const x of [-960,-960+Math.sqrt(2102**2-1440**2)])collar([x,314,s*720],[0,-1,0]);
  }
  // Body-side ring with distinct hinge pillars, center pillars, rear quarter
  // reinforcements and roof longitudinals. Door openings remain open.
  for(const s of [-1,1]){
    const id=s>0?'l':'r',label=s>0?'Left ':'Right ';
    const p=(x,y,z)=>[x,y,s*z];
    part('hinge_'+id,label+'A-pillar and hinge reinforcement','The reinforced hinge pillar carries front-door loads and continues into the cowl and windshield frame.',[-120,292,s*421]);
    rail([p(-990,321,816),p(-951,617,842),p(-924,1007,853),p(-771,1114,829),p(-491,1308,751),p(-145,1481,699)],119,68,'steel');
    for(const y of [565,934]){
      box(p(-936,y,842),[79,76,69],'cast');
      for(const k of [-1,1])bolt(p(-895,y+19*k,844),[1,0,0]);
    }
    rail([p(-1110,348,790),p(-980,449,817),p(-949,754,846)],46,45,'cast');
    // Inboard cowl-side flange tied directly to the hinge reinforcement.
    rail([p(cowlB[0],cowlB[1],cowlB[2]),p(cowlA[0],cowlA[1],cowlA[2])],62,76,'steel',[0,0,1]);
    for(const a of [cowlA,cowlB]){
      rail([p(a[0],a[1],a[2]),p(a[0]+6,a[1],842)],36,40,'steel',[0,1,0]);
      collar(p(a[0]+20,a[1],a[2]),[1,0,0],8,'steel');
    }
    part('center_'+id,label+'B-pillar reinforcement','The center pillar links the rocker to the roof rail, forms the rear edge of the front door opening and carries the seat-belt anchorage.',[0,312,s*479]);
    rail([p(232,316,815),p(245,598,847),p(260,1035,865),p(302,1280,792),p(325,1508,697)],138,57,'steel');
    rail([p(188,345,813),p(220,640,818),p(243,1040,836),p(302,1480,681)],47,31,'cast');
    for(const y of [588,974,1205]){box(p(253,y,829),[85,55,26],'cast');bolt(p(253,y,815),[0,0,-s],7);}
    part('rear_quarter_'+id,label+'rear door aperture and quarter reinforcement','The rear-side structure curves around the rear wheelhouse and joins the roof to the rear floor and sill.',[190,288,s*433]);
    rail([p(1037,323,812),p(1080,595,839),p(1118,940,861),p(1138,1168,850),p(1283,1370,765),p(1453,1412,693)],125,66,'steel');
    rail([p(1453,1412,693),p(1638,1348,720),p(1876,1246,770),p(2058,1077,832),p(2083,668,794)],96,62,'steel');
    rail([p(1081,430,800),p(1190,720,790),p(1445,859,780),p(1710,724,788),p(2040,523,785)],74,66,'cast');
    part('roof_'+id,label+'roof longitudinal','The shaped roof rail follows the cabin roofline. It joins the hinge, center and rear quarter pillars, supporting the panoramic glass opening.',[40,510,s*211]);
    rail([p(-145,1481,699),p(152,1542,690),p(455,1566,677),p(755,1556,685),p(1062,1510,705),p(roofB[0],1425,715),p(1453,1412,693),p(1876,1246,770)],60,57,'steel');
    // Continuous thinner inner flange supports panoramic glazing.
    rail([p(-145,1475,650),p(152,1540,648),p(455,1550,640),p(755,1540,646),p(1062,1500,662),p(roofB[0],1415,665)],23,38,'steel');
    part('front_apron_'+id,label+'front apron and upper rail','The apron connects the forward rail, suspension tower and cowl. It provides a wide sheet-metal load path around the front storage compartment.',[-278,245,s*350]);
    rail([p(-2160,598,669),p(-1910,701,736),p(-1558,851,712),p(-1390,816,517),p(-1100,887,712),p(-970,1010,829)],74,77,'cast');
    layered(38,12,(u,v)=>{
      const x=mix(-2058,-1000,u),z=mix(487,698+24*Math.sin(PI*u),v);
      const h=545+180*Math.sin(PI*u)+90*u+35*v;
      return p(x,h,z);
    },[0,1,0],'cast',7);
    for(const x of [-1940,-1720,-1470,-1240])bolt(p(x,733,683),[0,0,s]);
    for(const e of [-1,1]){
      const front=e<0,x0=e*1445;
      part((front?'front':'rear')+'_wheelhouse_'+id,label+(front?'front':'rear')+' inner wheelhouse','The formed wheelhouse wraps around the tire clearance envelope and ties the outer body into the suspension tower and adjacent structure.',[e*140,225,s*371]);
      // Tire radius 356.05 mm; keep the outer arch beyond 409 mm.
      const arc=(u,r,z)=>p(x0-r*Math.cos(PI*u),356.05+r*Math.sin(PI*u),z);
      layered(64,10,(u,v)=>arc(u,418+31*Math.sin(PI*v),mix(660,895,v)),[0,1,0],'cast',4);
      layered(64,9,(u,v)=>arc(u,mix(418,482,v),895-24*v),[0,0,s],'steel',3);
      tube(Array.from({length:33},(_,i)=>arc(i/32,479,871)),5,'cast');
      // Inner flange on the inboard side links the arch to the tower.
      layered(48,8,(u,v)=>arc(u,mix(418,330,v),mix(660,625,v)),[0,0,s],'cast',4);
      for(const t of [.13,.25,.4,.6,.75,.87]){const a=arc(t,450,887);bolt(a,[0,0,s],5);}
    }
    part('rear_cast_web_'+id,label+'rear underbody casting reinforcement','The rear load path joins the sill, rear suspension attachments and rear rail. Ribs and gussets illustrate the cast structural web, not a VIN-specific casting seam.',[228,182,s*292]);
    // Fixed one-piece casting: side webs, central tray, open forward
    // aperture and open rear U-shaped bay. The detachable cradle stays separate.
    rail([p(652,325,738),p(880,347,744),p(1100,405,710),p(1320,456,591),p(1520,496,532),p(1780,518,435),p(2140,527,374)],92,87,'cast');
    layered(35,12,(u,v)=>{
      const x=mix(652,2150,u),inboard=mix(688,374,u)+65*Math.sin(PI*u);
      return p(x,330+190*u+18*v,mix(inboard,inboard+102,v));
    },[0,1,0],'cast',8);
    for(let i=0;i<8;i++){
      const x=730+i*180,u=(x-652)/1498;
      const z=mix(688,374,u)+65*Math.sin(PI*u),y=330+190*u;
      rail([p(x,y-14,z+14),p(x+55,y+5,z+82)],23,21,'cast',[0,1,0]);
      rail([p(x,y-14,z+82),p(x+55,y+8,z+14)],17,17,'cast',[0,1,0]);
    }
    // Upper rear spring seat remains on the fixed casting, separate
    // from the damper and detachable lower spring link.
    const spring=p(1549,454,489);
    rod(spring,p(1549,490,489),69,'cast',48);
    collar(p(1549,454,489),[0,-1,0],54);
    rail([p(1508,489,489),p(1549,502,555),p(1590,507,494)],37,34,'cast',[0,1,0]);
  }
  part('cowl','Dash panel and cowl crossmember','The cowl braces the front of the passenger cell. The lower dash panel separates the front bay from the footwell and leaves a passage around the steering shaft.',[-226,280,0]);
  rail([[-960,1010,-829],[-1000,1020,-410],[-1020,1025,0],[-1000,1020,410],[-960,1010,829]],78,76,'steel',[0,1,0]);
  // Split panel around the steering passage, rather than cover the shaft.
  for(const [a,b,low,high] of [[-785,325,320,886],[480,785,320,886],[325,480,320,545],[325,480,713,886]]){
    layered(24,18,(u,v)=>{const y=mix(low,high,v);return [-1030+(y-320)*.27+10*Math.sin(PI*u),y,mix(a,b,u)];},[-1,0,0],'steel',5);
  }
  for(const s of [-1,1])rail([[-1020,350,s*702],[-960,612,s*723],[-875,882,s*745]],34,36,'cast');
  part('dash_beam','Instrument-panel cross-car beam','The transverse instrument-panel support mounts the electric steering column and supports the dashboard. Its brackets transfer loads to the side structures.',[-55,326,0]);
  rail([[-780,824,-796],[-765,831,-436],[-756,831,436],[-780,824,796]],57,64,'steel',[0,1,0]);
  for(const s of [-1,1]){box([-780,825,s*797],[112,97,26],'cast');for(const k of [-1,1])bolt([-780+k*31,825,s*814],[0,0,s]);}
  for(const z of [361,452]){rail([[-756,819,z],[-746,790,z],[-712,785,z]],35,28,'cast');bolt([-713,785,z],[0,-1,0]);}
  part('roof_front','Windshield header','The front roof crossmember ties both windshield pillars together and supports the edge of the glass.',[-150,410,0]);
  rail([[-145,1481,-699],[-156,1489,-580],[-168,1509,-367],[-174,1518,0],[-168,1509,367],[-156,1489,580],[-145,1481,699]],82,58,'steel',[0,1,0]);
  for(const s of [-1,1])collar([roofA[0],roofA[1],s*roofA[2]],[0,-1,0],9,'steel');
  part('roof_mid','Roof center bow','A transverse roof reinforcement connects the left and right roof rails at the aft edge of the panoramic opening.',[20,460,0]);
  // No transverse bar passes through the panoramic opening. The bow is
  // moved to its aft boundary while the separate hatch header is retained.
  const rx=roofB[0];
  rail([[rx,1425,-715],[rx,1440,-401],[rx,1457,0],[rx,1440,401],[rx,1425,715]],68,42,'steel',[0,1,0]);
  for(const s of [-1,1])collar([rx,roofB[1],s*roofB[2]],[0,-1,0],9,'steel');
  part('roof_rear','Rear roof header','A crossmember joins the rear roof rails and supports the upper liftgate opening.',[206,453,0]);
  rail([[1876,1246,-770],[1849,1315,-396],[1841,1340,0],[1849,1315,396],[1876,1246,770]],82,52,'steel',[0,1,0]);
  part('rear_floor','Rear underbody and cargo floor','The raised rear underbody spans around the rear drive unit, supports the luggage well, and transfers loads to the rear body rails.',[378,240,0]);
  // Raised cast central panel. Leave the forward ancillary opening and
  // the aft luggage-well opening exposed in the bare structural view.
  layered(36,30,(u,v)=>{
    const x=mix(1110,1770,u),z=(2*v-1)*mix(674,436,u);
    const y=442+75*u+29*Math.cos((2*v-1)*PI/2)+9*Math.pow(Math.max(0,Math.cos(z*PI/108)),6);
    return [x,y,z];
  },[0,1,0],'cast',9);
  rail([[652,328,-742],[652,328,742]],54,48,'cast',[0,1,0]);
  rail([[1110,428,-710],[1110,470,0],[1110,428,710]],74,63,'cast',[0,1,0]);
  rail([[1770,515,-435],[1770,531,0],[1770,515,435]],69,57,'cast',[0,1,0]);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=1140+i*132,z=mix(650,450,i/4),y=449+69*i/4;
      rail([[x,y-9,s*z],[x+45,y+9,s*(z-100)],[x+93,y-9,s*z]],26,23,'cast',[0,1,0]);
    }
  }
  part('rear_closure','Rear end panel','The rear closure links the rear quarter structures and the cargo floor behind the luggage compartment.',[424,165,0]);
  rail([[2160,548,-752],[2220,587,-405],[2224,605,0],[2220,587,405],[2160,548,752]],88,60,'steel',[0,1,0]);
  layered(30,13,(u,v)=>[2180+36*Math.sin(PI*u)-18*v,mix(580,1013,v),(2*u-1)*mix(745,806,v)],[1,0,0],'steel',4);
}
