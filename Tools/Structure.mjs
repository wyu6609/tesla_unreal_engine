// Original 2025+ Model Y body-in-white teaching geometry. All lengths in mm.
// Uses the Premium envelope, not the Standard RWD layout. See Docs/Structure.md.
import {doorMount,lidMount,support} from './Closures.mjs';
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
  // CL 03-20. Keep the pillar leaf, pin, strap anchor and loom socket
  // on the fixed side. The mating knuckle and check cassette are on the door.
  function jamb(front,s){
    const {at,heights,anchor,boot}=doorMount(front,s);
    for(const h of heights){
      box(at(-23,h,-14),[10,68,30],'cast');
      for(const k of [-1,1]){
        const y=h+18*k;
        box(at(-12,y,-5),[28,10,22],'steel');
        rod(at(0,y-5),at(0,y+5),12,'cast');
        bolt(at(-18,h+k*24,-19),[1,0,0],5);
      }
      rod(at(0,h-26),at(0,h+26),6,'chrome');
    }
    box(anchor,[18,35,28],'cast');
    rod(at(-26,690,-11),at(-26,718,-11),7,'satin');
    box(boot,[29,52,29],'rubber');
  }
  function lidBase(front,s){
    const {body,pin,foot,head}=lidMount(front,s);
    const p=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+s*z];
    box(body,[front?105:66,10,48],'steel');
    for(const k of [-1,1])bolt(p(body,k*(front?37:21),5,0),[0,1,0],6);
    for(const k of [-1,1]){
      rail([p(body,0,3,k*13),p(pin,front?-26:-16,front?-36:-11,k*13),p(pin,0,0,k*13)],16,7);
    }
    rod(p(pin,0,0,-20),p(pin,0,0,20),6,'chrome');
    rail([front?[-1155,883,s*679]:[2076,918,s*735],foot],32,20);
    rod(p(foot,0,0,14),foot,6,'steel');
    const a=support(foot,head,front?244:335);
    rod(foot,a.exit,front?12:17,'black',24);
    for(const d of [13,front?226:315])rod(a.at(d),a.at(d+9),front?14:19,'satin');
    if(!front){
      box(p(foot,-18,2,-13),[29,20,22],'rubber');
      tube([a.at(34),p(foot,-30,-9,-24),p(foot,5,-42,8),p(foot,19,-46,21)],5,'rubber');
      box(p(foot,19,-46,21),[24,30,16],'black');
    }
  }
  // Body-side ring with distinct hinge pillars, center pillars, rear quarter
  // reinforcements and roof longitudinals. Door openings remain open.
  for(const s of [-1,1]){
    const id=s>0?'l':'r',label=s>0?'Left ':'Right ';
    const p=(x,y,z)=>[x,y,s*z];
    part('hinge_'+id,label+'A-pillar and hinge reinforcement','The reinforced hinge pillar carries front-door loads and continues into the cowl and windshield frame.',[-120,292,s*421]);
    jamb(true,s);lidBase(true,s);
    rail([p(-990,321,806),p(-951,617,823),p(-942,972,807),p(-822,1117,758),p(-514,1310,691),p(-145,1412,638)],94,60,'steel');
    for(const y of [565,934]){
      box(p(-936,y,813),[79,76,63],'cast');
      for(const k of [-1,1])bolt(p(-895,y+19*k,817),[1,0,0]);
    }
    rail([p(-1110,348,790),p(-980,449,817),p(-949,754,821)],46,45,'cast');
    // Inboard cowl-side flange tied directly to the hinge reinforcement.
    rail([p(cowlB[0],cowlB[1],cowlB[2]),p(cowlA[0],cowlA[1],cowlA[2])],62,76,'steel',[0,0,1]);
    for(const a of [cowlA,cowlB]){
      rail([p(a[0],a[1],a[2]),p(a[0]+6,a[1],808)],36,40,'steel',[0,1,0]);
      collar(p(a[0]+20,a[1],a[2]),[1,0,0],8,'steel');
    }
    part('center_'+id,label+'B-pillar reinforcement','The center pillar links the rocker to the roof rail, forms the rear edge of the front door opening and carries the seat-belt anchorage.',[0,312,s*479]);
    jamb(false,s);
    rail([p(232,316,811),p(245,598,833),p(260,1035,828),p(302,1280,755),p(325,1508,644)],138,57,'steel');
    rail([p(188,345,813),p(220,640,813),p(243,1040,807),p(302,1480,638)],47,31,'cast');
    for(const [y,z] of [[588,816],[974,809],[1205,767]]){box(p(253,y,z),[85,55,26],'cast');bolt(p(253,y,z-14),[0,0,-s],7);}
    part('rear_quarter_'+id,label+'rear door aperture and quarter reinforcement','The rear-side structure curves around the rear wheelhouse and joins the roof to the rear floor and sill.',[190,288,s*433]);
    lidBase(false,s);
    // Turn the top of the door aperture into the tapered roof rail behind
    // the quarter glass. Keep the lift support and its sockets fixed.
    rail([p(1037,323,805),p(1080,595,823),p(1118,940,839),p(1138,1168,782),p(1283,1320,588),p(1453,1344,559)],125,66,'steel');
    rail([p(1453,1344,559),p(1638,1250,701),p(1876,1220,706),p(2041,1077,723),p(2076,881,735),p(2083,668,729)],96,62,'steel');
    rail([p(1081,430,800),p(1190,720,790),p(1445,859,780),p(1710,724,780),p(2040,523,722),p(2145,548,689)],74,66,'cast');
    // BO-06..12. The pressed gusset lives inboard of the quarter inner,
    // tapering from the upper rail to the wheelhouse joining flange.
    const gusset=(u,v)=>p(mix(1341,1565,u)-56*v+36*u*v,
      mix(820+30*Math.sin(PI*u),1360-14*u,v),mix(766,575,v)+15*Math.sin(PI*u));
    layered(16,20,gusset,[0,0,s],'steel',4);
    for(const u of [.25,.72])tube([.08,.28,.59,.91].map(v=>gusset(u,v)),6,'steel');
    const dogleg=(u,v)=>p(1071+81*v+u*(76-27*v),349+277*v,801+11*u-7*v);
    layered(6,12,dogleg,[0,0,s],'steel',4);
    tube([0,.3,.7,1].map(v=>dogleg(.54,v)),6,'cast');
    part('roof_'+id,label+'roof longitudinal','The shaped roof rail follows the cabin roofline. It joins the hinge, center and rear quarter pillars, supporting the panoramic glass opening.',[40,510,s*211]);
    rail([p(-145,1412,638),p(152,1502,636),p(455,1530,626),p(755,1519,604),p(1062,1476,577),p(roofB[0],1396,564),p(1453,1344,559),p(1876,1220,555)],60,57,'steel');
    // Continuous thinner inner flange supports panoramic glazing.
    rail([p(-145,1415,600),p(152,1498,597),p(455,1520,592),p(755,1513,566),p(1062,1466,543),p(roofB[0],1396,529)],23,38,'steel');
    part('front_apron_'+id,label+'front apron and upper rail','The apron connects the forward rail, suspension tower and cowl. It provides a wide sheet-metal load path around the front storage compartment.',[-278,245,s*350]);
    rail([p(-2117,598,607),p(-1910,701,702),p(-1558,837,697),p(-1390,816,517),p(-1100,879,694),p(-970,949,797)],74,77,'cast');
    layered(38,12,(u,v)=>{
      const x=mix(-2058,-1000,u),z=mix(487,698+24*Math.sin(PI*u),v);
      const h=545+180*Math.sin(PI*u)+90*u+35*v;
      return p(x,h,z);
    },[0,1,0],'cast',7);
    for(const x of [-1940,-1720,-1470,-1240])bolt(p(x,733,683),[0,0,s]);
    for(const e of [-1,1]){
      const front=e<0,x0=e*1445;
      part((front?'front':'rear')+'_wheelhouse_'+id,label+(front?'front':'rear')+' inner wheelhouse','The formed wheelhouse wraps around the tire clearance envelope and ties the outer body into the suspension tower and adjacent structure.',[e*35,225,s*371]);
      // Figures 17/10,12,14: pressed wheel tub, crowned bands and
      // scalloped joining flange. Keep the static tire datum independent
      // from the 461/428 mm simulated-service-pose measurements.
      const arc=(u,r,z)=>{
        // Draw the wheelhouse ends inward behind the rolling skin and
        // cladding (22/01-03,10). Keep the clearance crown above each tire.
        const c=Math.cos(PI*u),tuck=(e*c<0?(front?69:52):32)*c**4;
        return p(x0-r*c,356.05+r*Math.sin(PI*u),z-tuck*Math.max(0,(z-660)/235));
      };
      const ribs=v=>[.21,.72].reduce((h,t)=>h+8*Math.exp(-(((v-t)/.05)**2)),0);
      // Seat the splash guard inside a crowned double-wall tub, with a
      // separate inboard return. Rise before peeling away from the sill.
      const tub=u=>428+18*Math.sin(PI*u)**2;
      const pocket=u=>{
        const d=Math.abs(427*Math.cos(PI*u)+(front?48:77));
        const t=Math.max(0,Math.min(1,((front?269:185)-d)/61));
        return t*t*(3-2*t);
      };
      const inside=u=>mix(front?557:620,front?685:689,pocket(u));
      const skin=(u,v)=>arc(u,tub(u)+24*Math.sin(PI*v)+ribs(v)*Math.sin(PI*u),mix(inside(u),895,v));
      layered(64,24,skin,[0,1,0],'cast',4);
      const edge=u=>479-13*Math.pow(Math.cos(PI*u*12),14);
      layered(96,9,(u,v)=>arc(u,mix(tub(u),edge(u),v),895-24*v),[0,0,s],'steel',3);
      tube(Array.from({length:97},(_,i)=>arc(i/96,edge(i/96),871)),3,'cast');
      layered(64,8,(u,v)=>arc(u,mix(tub(u),mix(front?385:330,438,pocket(u)),v),inside(u)-v*mix(35,8,pocket(u))),[0,0,s],'cast',4);
      for(const t of [.13,.25,.4,.6,.75,.87])bolt(arc(t,448,883),[0,0,s],5);
      if(front){
        // 30/02: protective grommet at the left forward wheelhouse.
        // The short tail meets the sill loom in the assembled pose.
        if(s>0){
          const a=skin(.934,.465);
          const normal=[Math.cos(PI*.066),Math.sin(PI*.066),0];
          const q=d=>V(a).addScaledVector(V(normal),d).toArray();
          rod(q(-6),q(5),22,'rubber',32);
          rod(q(4),q(9),16,'satin',24);
          tube([q(-18),a,q(10),[-991,446,767]],7,'black');
          box(q(-19),[17,21,21],'black');
        }
        // Front and rear faces of the stamped front tower supports, 16/09-12.
        for(const e of [-1,1]){
          const cheek=(u,v)=>p(-1390+e*mix(e<0?205-35*u:282-18*u,e<0?249:289,v),
            mix((e<0?495:574)+46*u,791-15*u,v),mix(443,580+60*(1-v),u));
          layered(10,12,cheek,[e,0,0],'cast',4);
          for(const u of [.08,.76])tube([0,.28,.56,.8,1].map(v=>cheek(u,v)),6,'steel');
        }
      }
    }
    // BO-01..05. Retain selectable regions but move them rigidly with
    // shell_rear_floor. The service cut does not establish a factory seam.
    part('rear_cast_web_'+id,label+'rear underbody casting reinforcement','The rear load path joins the sill, rear suspension attachments and rear rail. The web is part of the continuous rear casting.',[378,240,0]);
    // 17/02,03,12: raised side sail and formed shoulder below the
    // wheelhouse. The continuous U-shaped load path stays on rear_floor.
    const shoulder=(u,v)=>{
      const x=mix(1060,1900,u),rise=Math.sin(PI*u);
      return p(x,mix(411+119*u+83*rise,450+101*u+245*rise,v),mix(532-60*u,633,v));
    };
    layered(40,12,shoulder,[0,0,s],'cast',7);
    for(const t of [.03,.22,.44,.71,.93])tube([0,.33,.66,1].map(v=>shoulder(t,v)),7,'cast');
    tube(Array.from({length:33},(_,i)=>shoulder(i/32,1)),9,'cast');
    // The arch return shares its outboard edge with the inner tub,
    // terminating at the longitudinal rib on the cast side sail.
    const flange=(u,v)=>{
      const angle=PI*mix(.08,.92,u),x=1445-389*Math.cos(angle);
      const a=shoulder((x-1060)/840,1);
      return p(x,mix(a[1],356.05+389*Math.sin(angle),v),mix(633,660-35*29/88,v));
    };
    layered(44,5,flange,[0,1,0],'cast',5);
    for(let i=0;i<10;i++){
      const a=i/10,b=a+.05;
      tube([shoulder(a,1),shoulder(b,.18),shoulder(a+.1,1)],6,'cast');
    }
    // Upper rear spring seat remains on the fixed casting, separate
    // from the damper and detachable lower spring link.
    const spring=p(1549,454,502.9);
    rod(spring,p(1549,490,502.9),69,'cast',48);
    collar(spring,[0,-1,0],54);
    rail([p(1508,489,489),p(1549,502,555),p(1590,507,494)],37,34,'cast',[0,1,0]);
  }
  part('cowl','Dash panel and cowl crossmember','The cowl braces the front of the passenger cell. The lower dash panel separates the front bay from the footwell and leaves a passage around the steering shaft.',[-226,280,0]);
  // Narrow under the windshield corners and set the plenum below the
  // revised hood break. The paired cowl collars remain on the hinge flanges.
  rail([[-953,945,-794],[-1000,965,-410],[-1020,975,0],[-1000,965,410],[-953,945,794]],68,59,'steel',[0,1,0]);
  for(const s of [-1,1])rail([[-875,882,s*745],[-923,913,s*772],[-953,945,s*794]],44,42,'steel');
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
  rail([[-145,1412,-638],[-156,1449,-580],[-168,1464,-367],[-174,1474,0],[-168,1464,367],[-156,1449,580],[-145,1412,638]],64,38,'steel',[0,1,0]);
  for(const s of [-1,1])collar([roofA[0],roofA[1],s*roofA[2]],[0,-1,0],9,'steel');
  part('roof_mid','Roof center bow','A transverse roof reinforcement connects the left and right roof rails at the aft edge of the panoramic opening.',[20,460,0]);
  // No transverse bar passes through the panoramic opening. The bow is
  // moved to its aft boundary while the separate hatch header is retained.
  const rx=roofB[0];
  rail([[rx,1396,-564],[rx,1417,-401],[rx,1431,0],[rx,1417,401],[rx,1396,564]],68,38,'steel',[0,1,0]);
  for(const s of [-1,1])collar([rx,roofB[1],s*roofB[2]],[0,-1,0],9,'steel');
  part('roof_rear','Rear roof header','A crossmember joins the rear roof rails and supports the upper liftgate opening.',[206,453,0]);
  rail([[1876,1220,-555],[1849,1268,-396],[1841,1294,0],[1849,1268,396],[1876,1220,555]],65,40,'steel',[0,1,0]);
  part('rear_floor','Rear underbody and cargo floor','The raised rear underbody spans around the rear drive unit, supports the luggage well, and transfers loads to the rear body rails.',[378,240,0]);
  // 17/01,02,07,08: a single continuous carrier surrounds the front
  // opening and rises over the drive package. Rolled shoulders on the
  // motor cover leave room below the cargo shelf. These contours are
  // fitted to the model's hard points, not inferred factory coordinates.
  const ramp=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
  const deck=(u,v)=>{
    const x=mix(1110,1770,u),z=(2*v-1)*mix(640,430,u);
    const crown=ramp((x-1110)/233)*ramp((423-Math.abs(z))/76);
    const lower=450+80*u+11*Math.cos((2*v-1)*PI/2);
    const recess=Math.max(0,Math.cos(z*PI/117))**8*ramp((x-1360)/42)*ramp((1680-x)/45);
    return [x,mix(lower,574+7*Math.sin(PI*u)-8*recess,crown),z];
  };
  layered(66,58,deck,[0,1,0],'cast',8);
  rail([[652,328,-742],[652,328,742]],54,48,'cast',[0,1,0]);
  rail([[1110,448,-664],[1110,460,0],[1110,448,664]],58,35,'cast',[0,1,0]);
  rail([[1770,524,-435],[1770,563,-330],[1770,563,330],[1770,524,435]],54,36,'cast',[0,1,0]);
  for(const s of [-1,1]){
    const p=(x,y,z)=>[x,y,s*z];
    const edge=[p(652,326,739),p(779,338,727),p(971,381,697),p(1110,444,640),
      p(1342,478,561),p(1570,504,487),p(1770,521,430),p(1895,530,411),p(2070,527,421)];
    rail(edge,73,79,'cast');
    // Joining flanges and alternating triangular webs wrap both fork ends.
    for(let i=1;i<edge.length;i++){
      const a=V(edge[i-1]),b=V(edge[i]);
      const web=(u,v,h)=>a.clone().lerp(b,u).add(V([0,h,s*v])).toArray();
      layered(6,4,(u,v)=>web(u,mix(-70,60,v),22),[0,1,0],'cast',7);
      for(const d of [-1,1]){
        for(const u of [0,.5]){
          const left=u===0?31:61,right=u===0?61:31;
          rail([web(u,left*d,29),web(u+.5,right*d,29)],9,14,'cast',[0,1,0]);
        }
      }
    }
    // Open-ended fork tips and studded end plates, 17/17-18.
    for(const h of [-60,0,60])box(p(2072,527+h,421),[9,20,122]);
    for(const z of [372,470])box(p(2072,527,z),[9,124,24]);
    for(const y of [480,574])for(const z of [372,470])bolt(p(2076,y,z),[1,0,0]);
  }
  part('rear_closure','Rear end panel','The rear closure links the rear quarter structures and the cargo floor behind the luggage compartment.',[424,165,0]);
  // Turn in both rear closure corners below the reprofiled shoulder.
  // 17/19-20 show stepped side stampings, 22/02,05,08 constrain taper.
  rail([[2145,548,-689],[2200,587,-405],[2224,605,0],[2200,587,405],[2145,548,689]],74,55,'steel',[0,1,0]);
  layered(34,16,(u,v)=>{
    const t=2*u-1;
    return [2224-79*t*t-18*v-9*Math.sin(PI*v),mix(580,994,v),t*mix(689,661,v)];
  },[1,0,0],'steel',4);
  for(const s of [-1,1]){
    const upright=[[2145,548,s*689],[2120,658,s*700],[2111,832,s*690],[2127,994,s*661]];
    rail(upright,46,44,'cast');
    tube(upright.map(([x,y,z])=>[x-18,y,z-14*s]),6,'steel');
    for(const y of [660,862])bolt([2116,y,s*700],[1,0,0]);
  }
}
