// Model Y Juniper Premium AWD, 5 seats. Millimetres in vehicle coordinates, X aft, Y up, Z left.
// See Docs/Energy.md for the evidence and assumptions behind this teaching model.
// The same anchors feed the in-engine overlay and the harness meshes.
export const paths = {
  front: [[-998,247,-190],[-1044,259,-190],[-1090,333,-190],[-1200,440,-190],[-1315,471.7,-190],[-1432.5,471.7,-190]],
  rear: [[1010,388,-190],[1115,388,-190],[1210,435,-190],[1310,471.7,-190],[1432.5,471.7,-190]],
  charge: [[2155,971,918],[2155,971,838],[2155,892,818],[2110,845,769],[1798,845,672],[1515,858,704],
    [1300,855,705],[1200,731,602],[1154,533,482],[1135,422,438],[1050,391,441],[954,391,426]]
};

export function energy(T, add) {
  const V = (...p) => new T.Vector3(...p);
  const both = [-1,1];
  const circle = (count, f) => { for(let k=0;k<count;k++) f(k*2*Math.PI/count,k); };
  const {sin, cos} = Math;
  let tag;
  const bucket = new Map();
  // Batch repeating parts such as cell caps and cooling fins by selection and finish.
  function flush() {
    for (const [material, geometries] of bucket) {
      const count = geometries.reduce((n,g)=>n+g.attributes.position.count,0);
      const pos = new Float32Array(3*count), norm = new Float32Array(3*count), indices = [];
      let base=0;
      for(const g of geometries) {
        pos.set(g.attributes.position.array,base*3);
        norm.set(g.attributes.normal.array,base*3);
        const idx=g.index?.array;
        for(let j=0;j<(idx?.length ?? g.attributes.position.count);j++) indices.push(base+(idx ? idx[j] : j));
        base+=g.attributes.position.count;
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.BufferAttribute(norm,3));
      geo.setIndex(indices);
      add(...tag.slice(0,4),geo,material,tag[4]);
    }
    bucket.clear();
  }
  function part(...args) { flush(); tag=args; }
  function put(m,g,p=[0,0,0]) {
    if(!bucket.has(m)) bucket.set(m,[]);
    const y = tag[0]==='pack' ? p[1]+27 : p[1]; // illustrative pack datum, not measured factory mounting height
    bucket.get(m).push(g.translate(p[0],y,p[2]));
  }
  function box(m,p,size,r=0) {
    if(!r) return put(m,new T.BoxGeometry(...size),p);
    // Separate the flat face from a rounded, normal-continuous rim.
    const g = new T.BoxGeometry(2,2,2,3,3,3);
    const {position,normal}=g.attributes;
    const n=V(), a=V();
    r=Math.min(r,Math.min(...size)*.48);
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i);
      n.set(...a.toArray().map(x=>Math.abs(x)>.7 ? Math.sign(x):0)).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
      position.setXYZ(i,...a.toArray().map((x,j)=>Math.sign(x)*(size[j]/2-r)+r*n.getComponent(j)));
    }
    put(m,g,p);
  }
  function cyl(m,p,r,length,axis='y',n=24,r2=r) {
    const g=new T.CylinderGeometry(r2,r,length,n);
    if(axis==='x') g.rotateZ(-Math.PI/2);
    if(axis==='z') g.rotateX(Math.PI/2);
    put(m,g,p);
  }
  function hose(m,points,r,sides=12) {
    const spline=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    put(m,new T.TubeGeometry(spline,points.length*5,r,sides,false));
  }
  function bolt(x,y,z,r=6) {
    cyl('satin',[x,y+1,z],r*1.35,2,'y',12);
    cyl('chrome',[x,y+4,z],r,5,'y',6);
  }
  function flange(x,y,z,dx,dz,r) {
    for(const a of both) for(const b of both) bolt(x+a*dx,y,z+b*dz,r);
  }
  function shell(m,y,h,r){
    // Chamfer the four corners where the diagonal rails wrap in to meet the sills.
    const x=998-r,z=732-r;
    const outline=[[-x,-650],[-930,-z],[930,-z],[x,-650],[x,650],[930,z],[-930,z],[-x,650]];
    const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
    const g=new T.ExtrudeGeometry(shape,{depth:h-2*r,steps:1,bevelSize:r,bevelThickness:r,bevelSegments:3});
    put(m,g.translate(0,0,r-h/2).rotateX(-Math.PI/2),[0,y,0]);
  }

  // The seal and lid lift independently. The tray descends to uncover the module undersides.
  part('pack','packTray','Battery enclosure','The liquid-cooled lithium-ion pack supplies a nominal 345 V DC. Its low, sealed tray protects the cells from road debris and lowers the center of mass.',[0,-670,0]);
  shell('cast',155,14,4);
  // Local underbody protection reaches the published 167 mm clearance;
  // the main battery floor is higher. Service ride-height pads differ.
  for(const s of both){
    box('steel',[0,148,s*624],[1740,16,36],4);
    for(const [x,y] of [[-825,161],[825,159]]){
      box('cast',[x,y,s*650],[58,8,48],4);
    }
  }
  // Phase 2 source 19/02: one center ski cover runs along the broad
  // underside with four highlighted center fasteners. The cover width and
  // spacing are illustrative; do not infer them from the photograph pixels.
  box('steel',[0,147.5,0],[1952,7,108],3);
  for(const x of [-675,-225,225,675]){
    cyl('satin',[x,143,0],13,6,'y',24);
    cyl('chrome',[x,142,0],8,4,'y',6);
  }
  for(const s of both) {
    box('steel',[s*985,204,0],[26,106,1308],7);
    box('cast',[0,204,s*705],[1866,106,36],7);
    box('steel',[0,249,s*725],[1864,16,20],4);
    for(const t of both) put('steel',new T.BoxGeometry(109,106,23).rotateY(.88*t*s),[956*s,204,683*t]);
    for(let k=-8;k<=8;k++) box('steel',[110*k,192,721*s],[12,78,10],3);
    // Vehicle-side mounting flange and eight independently visible bolt heads.
    // These positions are illustrative; do not equate them to collision datums.
    for(let i=0;i<8;i++){
      const x=-875+i*250;
      box('cast',[x,199,s*750],[76,10,78],5);
      cyl('steel',[x,191,s*775],17,5,'y',24);
      cyl('chrome',[x,186,s*775],9,8,'y',6);
    }
  }
  for(let k=-5;k<=5;k++) box('steel',[k*172,159,0],[45,4,1240]);
  part('pack','packSeal','Perimeter seal','A continuous gasket separates the cell compartment from moisture and dirt at the lid joint.',[0,-530,0]);
  for(const s of both) {
    box('rubber',[s*985,259,0],[17,4,1300]);
    box('rubber',[0,259,s*712],[1850,4,17]);
    for(const t of both) put('rubber',new T.BoxGeometry(94,4,17).rotateY(.80*t*s),[955*s,259,681*t]);
  }
  part('pack','packLid','High-voltage battery lid','The lid closes the floor battery. Remove it in the cutaway to see an illustrative arrangement of modules and individual cells.',[0,26,0]);
  shell('satin',266,10,3);
  for(const s of both) {
    for(let i=-8;i<=8;i++) bolt(115*i,271,712*s);
    for(let i=-5;i<=5;i++) bolt(984*s,271,123*i);
    for(const z of [52,354,659]) box('cast',[-225,273,z*s],[1450,4,17],1.5);
    for(let i=-5;i<=2;i++) for(const z of [192,505]) box('steel',[i*174,273,z*s],[27,4,236],1.5);
  }
  // Illustrative four-bay layout. A window in the left outboard module exposes a cell sample.
  part('pack','packCooling','Module heat spreaders','These plates illustrate the thermal path between cell groups and coolant. Keeping temperatures even helps the battery sustain charging and discharge power.',[0,-480,0]);
  for(const z of [-507,-177,177,507]) {
    box('steel',[0,163,z],[1906,12,318],4);
    for(const side of both) box('blue',[0,169,z+side*155],[1892,8,6]);
  }
  for(const s of both) {
    box('cast',[s*962,169,0],[18,18,1318],5);
    for(const z of [-507,-177,177,507]) cyl('blue',[s*950,170,z],7,22,'x',12);
  }
  for(const [i,z] of [-507,-177,177,507].entries()){
    const dir=Math.sign(z), outer=Math.abs(z)>300, exposed=i===3;
    const dz=dir*(outer ? 475:140);
    part('pack','module'+(i+1),(dir>0?'Left ':'Right ')+(outer?'outer':'inner')+' module',
      'Groups of cells supply the voltage and current needed by both drive units. The four long modules shown here illustrate one possible pack layout.',[0,-310,dz]);
    for(const s of both) {
      box('steel',[0,209,z+s*156],[1900,80,8],3);
      box('cast',[s*946,209,z],[12,80,308],3);
      for(let j=-3;j<=3;j++) box('satin',[j*230,216,z+s*153],[15,74,10]);
    }
    const x0=exposed ? -428 : -940;
    box('satin',[(940+x0)/2,205,z],[940-x0,72,302],5);
    for(let k=exposed?3:0;k<11;k++) {
      const x=-854+171*k;
      box('cast',[x,243,z],[166,5,295],2);
      for(const s of both) {
        box('steel',[x,246,z+s*72],[157,3,120],1);
        for(let j=-3;j<=3;j++) box('satin',[x+j*19,248,z+s*72],[5,2,98]);
        box('copper',[x,249,z+s*135],[162,3,11]);
        cyl('chrome',[x+75,252,z+s*135],5,3,'y',8);
      }
      box('rubber',[x,246,z],[162,8,12],3);
    }
    for(const s of both) {
      box('orange',[s*937,249,z],[24,10,78],4);
      bolt(s*937,254,z);
    }
  }
  part('pack','cells','Cylindrical cell sample','Chemical reactions store and release electrical energy. The open section shows a sample of cylindrical cells, with a seal around each terminal.',[0,-175,475]);
  for(let i=0;i<22;i++) for(let j=-6;j<=6;j++) {
    const x=-926+23*i, z=507+j*23;
    cyl('steel',[x,204,z],10.5,70,'y',24);
    cyl('blue',[x,238.8,z],10.7,2,'y',24);
    cyl('chrome',[x,240.8,z],7,2,'y',20);
    put('white',new T.TorusGeometry(8.5,.76,5,20).rotateX(Math.PI/2),[x,240,z]);
  }
  part('pack','cellLinks','Cell interconnects','Conductive strips collect current from cell terminals. Parallel groups share the load and groups in series raise the pack voltage.',[0,-77,475]);
  for(let j=-6;j<=6;j++) {
    const z=507+j*23;
    box('copper',[-684.5,242.6,z],[491,1.6,5]);
    for(let i=0;i<22;i++) cyl('chrome',[-926+23*i,243.6,z],2.5,1,'y',8);
  }
  part('pack','moduleBus','Module busbars','Wide conductors join module terminals with little resistance. Their covers help insulate nearby metal from the live connections.',[0,-126,0]);
  // Pair the outer and inner sections at the nose. The center modules return to the
  // disconnect and shunt through the rear bay. Buried paths are omitted.
  for(const s of both) {
    box('copper',[-937,255,s*342],[18,3,330]);
    box('orange',[-937,256,s*342],[21,6,243],2);
    box('copper',[937,255,s*237],[18,3,120]);
    box('orange',[937,256,s*263],[21,6,87],2);
    box('copper',[937,255,s*448],[18,3,118]);
    box('orange',[937,256,s*429],[21,6,87],2);
  }
  for(const s of both) {
    box('orange',[0,209,s*12],[1910,23,17],6);
    box('black',[0,227,s*12],[1910,11,18],4);
    for(let k=-3;k<=3;k++) box('steel',[k*292,219,s*12],[10,37,22]);
  }

  // Rear ancillary bay above the pack. Heights leave clearance under the rear seat.
  part('pack','ancillaryBay','Battery ancillary bay','The raised rear section groups charging hardware, control electronics and high-current switches close to the battery.',[25,55,0]);
  box('cast',[798,283,0],[430,13,864],5);
  for(const s of both) {
    box('cast',[798+s*210,342,0],[10,108,855],3);
    box('cast',[798,342,s*427],[410,108,10],3);
    box('rubber',[798,398,s*427],[425,4,10]);
    for(let i=-3;i<=3;i++) box('steel',[798+s*217,341,i*109],[8,99,13]);
  }
  part('pack','bayCover','Ancillary bay cover','This insulated enclosure separates occupants and cargo from the power electronics beneath the back seat.',[56,212,4]);
  box('satin',[798,405,0],[442,14,881],6);
  for(const s of both){
    for(let i=-3;i<=3;i++) bolt(798+s*210,412,i*114);
    for(let i=-1;i<=1;i++) bolt(798+130*i,412,s*427);
    box('steel',[798,414,s*295],[323,5,23],2);
  }
  box('amber',[798,413,0],[102,2,164]);
  box('black',[798,414.5,0],[94,1,156]);
  box('amber',[798,415.5,0],[87,1,149]);
  // Raised lightning symbol.
  const sign = new T.Shape([[0,-55],[-18,7],[-1,4],[-4,54],[19,-10],[2,-8]].map(p=>new T.Vector2(...p)));
  put('black',new T.ExtrudeGeometry(sign,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2),[798,416,0]);
  // Offset the electronics laterally so each is visible when the cover is lifted.
  part('pack','pcs','Power conversion system','The onboard charger converts incoming AC into DC for the pack. A DC converter supplies low-voltage systems and replenishes their smaller battery.',[79,194,-100]);
  box('cast',[798,327,-267],[368,74,282],12);
  box('steel',[798,368,-267],[372,9,289],4);
  for(let j=-12;j<=12;j++) box('cast',[798,380,-267+j*9],[297,15,4],1.8);
  flange(798,373,-267,171,131,5);
  for(let j=-1;j<=1;j++){
    box('black',[720+j*62,336,-120],[45,38,19],4);
    box(j===-1?'orange':'satin',[720+j*62,336,-107],[30,27,12],3);
  }
  for(const s of both){
    const z=-267+s*65;
    cyl('steel',[616,329,z],9,16,'x');
    hose('rubber',[[612,329,z],[604,326,z],[600,315,z],[600,289,z]],5);
    cyl('blue',[600,299,z],7,6);
  }
  part('pack','mainContactors','Main contactors','Electrically controlled switches connect the pack to the high-voltage bus for driving. Opening them isolates the drive circuit while cells still store energy.',[110,193,44]);
  for(const s of both) {
    cyl('satin',[825,321,s*53],45,58,'y',36);
    cyl('cast',[825,349,s*53],46,12,'y',36);
    cyl('white',[825,358,s*53],40,10,'y',36);
    for(const a of both) {
      cyl('copper',[825+a*23,370,s*53],10,15);
      bolt(825+a*23,378,s*53,7);
    }
    box('copper',[905,375,s*53],[127,5,21],2);
    box('orange',[905,376,s*53],[77,10,26],4);
    cyl('copper',[962,334,s*53],12,83);
    bolt(962,378,s*53,7);
    box('steel',[962,301,s*53],[40,19,38],4);
    box('black',[825,320,s*94],[36,29,14],4);
  }
  part('pack','fastContactor','Fast-charge contactor','During DC charging, a controlled switch connects the external charger to the battery circuit. The station supplies DC directly, bypassing the AC conversion stage.',[160,194,178]);
  box('black',[898,330,284],[164,78,238],12);
  box('steel',[898,372,284],[156,8,235],4);
  for (const s of both) {
    box('copper',[898+s*39,376,268],[30,8,174],3);
    box('orange',[898+s*39,381,268],[35,12,86],3);
    for(const end of both) bolt(898+s*39,380,268+end*78,7);
  }
  part('pack','packHVC','High-voltage controller','Battery electronics track voltage, current and temperature. Those measurements set limits on acceleration, fast charging and energy recovery.',[-8,190,252]);
  box('cast',[706,300,276],[185,19,267],6);
  box('blue',[706,314,276],[171,6,255],2);
  for(let k=-2;k<=2;k++) for(let j=-1;j<=1;j++){
    box('chrome',[709+j*48,319,275+k*43],[37,4,34]);
    box('satin',[709+j*48,323,275+k*43],[32,6,29],1);
  }
  for(let j=-1;j<=1;j++) {
    box('black',[706+j*52,330,390],[47,32,24],3);
    for(let k=-2;k<=2;k++) box('copper',[706+j*52+k*7,347,390],[3,7,3]);
  }
  flange(706,318,276,78,120,4);
  part('pack','pyroDisconnect','Pyrotechnic disconnect','When triggered by the safety system, this device physically interrupts a high-current path. The cells themselves remain energized.',[-8,198,48]);
  cyl('white',[686,329,46],34,106,'x',32);
  for(const s of both) {
    const x=686+s*62;
    cyl('copper',[x,329,46],35,20,'x',32);
    cyl('orange',[686+s*49,329,46],35,8,'x',32);
    cyl('copper',[x,365,46],9,13);
    bolt(x,371,46,6);
  }
  box('black',[686,363,46],[35,17,24],4);
  part('pack','currentShunt','Battery current shunt','The controller reads a tiny voltage difference across this conductor to measure battery current. It connects in series with the pyrotechnic disconnect.',[-8,198,-38]);
  box('cast',[686,311,-47],[157,42,74],5);
  box('copper',[686,337,-47],[150,12,59],3);
  box('steel',[686,344,-47],[53,8,60]);
  box('copper',[748,368,0],[18,5,93],2);
  box('orange',[748,369,0],[23,10,45],4);
  for(const s of both) {
    const x=686+s*62;
    cyl('copper',[x,356,-47],11,29);
    bolt(x,371,-47,7);
  }

  for(const [key,s] of [['front',-1],['rear',1]]) {
    const path=paths[key];
    const name=s<0?'Front':'Rear';
    part('hv',key+'HV',name+' inverter supply',
      'This insulated cable pair carries DC between the battery and the '+key+' inverter. During regeneration, recovered energy can flow back to the pack.',
      s<0?[-91,230,-168]:[270,166,-239]);
    for(const [x,y,z] of [path[0],path.at(-1)]) {
      box('black',[x-s*3,y,z],[25,63,101],8);
      box('orange',[x,y,z],[31,54,92],8);
      for(const a of both){
        cyl('satin',[x,y,z+a*17],17,47,'x');
        cyl('orange',[x,y,z+a*17],14,74,'x');
      }
    }
    for(const a of both) {
      hose('orange',path.map(([x,y,z])=>[x,y,z+a*17]),12);
      const [x,y,z] = path.at(-1);
      for(let j=0;j<3;j++) cyl('satin',[x-s*(40+j*8),y,z+a*17],13,4,'x');
    }
  }
  part('charging','chargeHarness','Charge port busbars','The charging inlet shares a pair of power contacts for AC and DC. The battery electronics select the appropriate path for the connected charger.',[199,228,264]);
  for(const s of both) {
    hose('orange',paths.charge.map(([x,y,z])=>[x,y+s*16,z]),11);
    cyl('black',[2155,971+s*16,834],14,54,'z');
    for(let i=0;i<4;i++) cyl('orange',[2155,971+s*16,817+i*9],15,4,'z');
  }
  for(const [x,y,z] of paths.charge.slice(4,7)) box('black',[x,y,z],[22,63,35],7);
  box('orange',[954,391,432],[74,59,32],8);
  box('satin',[954,391,451],[61,53,16],7);
  part('charging','inlet','North American charge port','The inlet sits by the left rear light. Signal contacts establish a connection with the charger before the larger contacts carry power.',[445,157,735]);
  box('satin',[2155,971,874],[115,126,46],19);
  cyl('black',[2155,971,898],54,38,'z',48);
  cyl('steel',[2155,971,916],51,4,'z',48);
  cyl('satin',[2155,971,919],49,5,'z',48);
  for(const [dx,dy,r] of [[-17,18,13],[17,18,13],[0,-16,12],[-26,-13,6],[26,-13,6]]){
    cyl('black',[2155+dx,971+dy,922],r,4,'z');
    cyl('chrome',[2155+dx,971+dy,924],.62*r,4,'z');
    cyl('black',[2155+dx,971+dy,926],.42*r,2,'z');
  }
  box('led',[2155,1023,898],[36,4,6],1);
  part('hv','lowVoltage','Low-voltage battery','The 15.5 V lithium-ion battery powers controls and wakes the high-voltage system. The converter keeps this separate supply charged.',[-315,546,-303]);
  box('satin',[-1150,678,-231],[197,127,198],10);
  box('black',[-1150,743,-231],[212,16,216],6);
  for(const s of both){
    box('steel',[-1150+s*73,688,-231],[19,142,215],3);
    cyl('steel',[-1150,756,-231+s*70],13,21);
    box(s===1?'red':'black',[-1150,773,-231+s*70],[39,22,41],6);
  }
  box('white',[-1150,752,-231],[105,2,65]);
  for(let j=-2;j<=2;j++) box('black',[-1150,754,-232+j*9],[80-j*6,2,2]);

  // Car computer under the passenger-side instrument panel. Package details are schematic.
  part('hv','aiComputer','AI4 car computer','Camera images feed the driver assistance computer. It interprets the surroundings to support supervised steering and speed control while the driver remains responsible.',[-30,135,-803]);
  box('cast',[-894,696,-390],[170,18,332],8);
  for(const s of both) box('steel',[-894,721,-390+s*161],[172,50,10],4);
  box('blue',[-894,709,-390],[157,7,304],2);
  for(const z of [-458,-322]){
    box('satin',[-894,719,z],[65,11,65],4);
    box('steel',[-894,726,z],[51,4,51],2);
    for(const s of both) for(let j=-1;j<=1;j++){
      box('black',[-894+j*24,717,z+s*46],[19,9,15],2);
      box('chrome',[-894+j*24,719,z+s*58],[9,7,4]);
    }
    for(let j=-2;j<=2;j++) {
      box('satin',[-938,718,z+21*j],[13,8,13],1);
      cyl('steel',[-959,722,z+21*j],6,16,'y',12);
      box('copper',[-852,716,z+21*j],[11,7,12],1);
    }
  }
  for(const s of both) for(let k=0;k<6;k++) {
    const x=-954+24*k;
    box('black',[x,721,-390+s*174],[22,29,21],3);
    cyl(k%3===0?'amber':'blue',[x,721,-390+s*186],8,8,'z',16);
    cyl('satin',[x,721,-390+s*190],5,4,'z',16);
    cyl('copper',[x,721,-390+s*192],2,3,'z',8);
  }
  for(const k of [-1,0,1]){
    const z=-390+63*k;
    box('black',[-978,719,z],[27,24,46],4);
    box('satin',[-993,719,z],[8,16,35],2);
    for(let j=-3;j<=3;j++) box('copper',[-997,719,z+4*j],[4,10,2]);
  }
  part('hv','aiCover','Computer housing','The metal enclosure protects the electronics and helps move processor heat into the cooling system.',[-30,377,-803]);
  box('cast',[-894,748,-390],[178,13,335],6);
  box('satin',[-894,739,-390],[176,6,330],3);
  for(let j=-10;j<=10;j++) box('steel',[-894,760,-390+j*13],[145,13,4],1.5);
  flange(-894,754,-390,75,151,5);
  for(const s of both) cyl('cast',[-988,748,-390+s*108],10,43,'x');
  part('thermal','computerCooling','Computer coolant lines','These lines carry heat away from the car computer so its processors can operate within their thermal limits.',[-106,48,-632]);
  for(const s of both) {
    const z=-390+s*108;
    hose('rubber',[[-1006,748,z],[-1030,748,z],[-1027,698,z+36],[-1015,566,z+102],[-1037,545,-99+s*26],[-1084,607,65+s*20]],8);
    cyl('steel',[-1012,748,z],10,8,'x');
  }

  // Front heat-pump assembly and coolant circuits. Blue traces identify liquid coolant.
  part('thermal','heatPump','Heat pump supermanifold','Heat exchangers connect the refrigerant circuit and coolant loops without mixing their fluids. The heat pump can reuse drive or battery heat for the cabin.',[-348,358,222]);
  box('cast',[-1140,649,164],[172,190,278],17);
  box('satin',[-1140,742,164],[180,14,290],5);
  box('cast',[-1140,754,164],[179,12,289],5);
  for(let j=-6;j<=6;j++) box('steel',[-1055,653+j*10,156],[10,5,210],2);
  flange(-1140,760,164,76,129,6);
  for(let j=-2;j<=2;j++) {
    const z=164+j*46;
    cyl('steel',[-1228,682,z],20,28,'x');
    cyl('black',[-1247,682,z],18,30,'x');
    cyl('chrome',[-1266,682,z],9,11,'x',8);
  }
  part('thermal','octovalve','Octovalve','The rotary valve changes how coolant circulates. Linking or separating the battery, radiator and drive circuits lets the car recover heat or reject it outdoors.',[-246,457,589]);
  cyl('satin',[-1140,665,335],69,82,'z',56);
  cyl('steel',[-1140,665,377],67,12,'z',56);
  cyl('black',[-1140,665,389],48,19,'z',48);
  cyl('cast',[-1140,665,401],25,12,'z',40);
  circle(8,a=>{
    const x=-1140+53*cos(a),y=665+53*sin(a);
    cyl('chrome',[x,y,385],5,7,'z',6);
    const g=new T.CylinderGeometry(11,12,31,18).rotateZ(a-Math.PI/2);
    put('rubber',g,[-1140+80*cos(a),665+80*sin(a),338]);
    put('steel',new T.CylinderGeometry(13,13,5,18).rotateZ(a-Math.PI/2),[-1140+90*cos(a),665+90*sin(a),338]);
  });
  part('thermal','reservoir','Coolant reservoir','The reservoir accommodates coolant expansion as it warms and helps separate trapped air from the liquid.',[-391,626,221]);
  box('white',[-1138,799,176],[162,77,260],24);
  box('cast',[-1138,796,176],[168,8,266],4);
  cyl('white',[-1138,841,240],34,21);
  cyl('black',[-1138,858,240],39,19,'y',48);
  circle(28,a=>box('satin',[-1138+39*cos(a),858,240+39*sin(a)],[4,16,4]));
  cyl('amber',[-1138,868,240],23,2,'y',3);
  for(const [z,id,label,domain] of [[205,'drivePump','Drive coolant pump','motors and inverters'],[86,'packPump','Battery coolant pump','battery']]){
    part('thermal',id,label,'This electric pump moves coolant through the '+domain+'. Pump speed can vary independently of vehicle speed.',id==='drivePump'?[-132,57,354]:[-210,84,-125]);
    cyl('black',[-1140,534,z],43,133,'x',36);
    cyl('cast',[-1076,534,z],53,31,'x',36);
    for(const x of [-1206,-1187,-1152,-1118]) cyl('steel',[x,534,z],45,7,'x');
    cyl('satin',[-1220,534,z],31,22,'x');
    box('satin',[-1141,569,z],[58,39,43],7);
    for(const s of both) cyl('cast',[-1140+s*67,497,z],16,38);
  }
  part('thermal','compressor','Electric refrigerant compressor','An electric compressor raises refrigerant pressure to move heat. It can heat or cool the cabin while the car is stationary.',[-328,238,-95]);
  cyl('cast',[-1365,665,98],79,200,'z',48);
  for(const z of [-2,19,152,179,197]) cyl('steel',[-1365,665,z],82,8,'z',48);
  circle(10,a=>cyl('satin',[-1365+69*cos(a),665+69*sin(a),203],7,12,'z',6));
  box('black',[-1365,746,95],[121,37,145],10);
  box('orange',[-1365,738,2],[72,42,47],6);
  for(const s of both) {
    const z=99+s*55;
    hose('chrome',[[-1365,676,z],[-1325,711,z],[-1301,776,z],[-1256,785,z+41],[-1211,739,z+56]],s>0?10:8);
  }
  part('hv','compressorHV','Compressor power feed','The traction battery also supplies the electric compressor. Cabin conditioning and battery temperature control draw energy even with both motors stopped.',[-182,289,-231]);
  hose('orange',[[-998,247,-66],[-1040,266,-66],[-1095,419,-66],[-1205,536,-66],[-1330,586,-66],[-1365,689,-66],[-1365,738,-39],[-1365,738,-2]],12);
  cyl('black',[-1002,247,-66],17,35,'x');
  cyl('orange',[-1017,247,-66],16,24,'x');

  part('thermal','packLoop','Battery coolant lines','The pack exchanges heat with the manifold through a supply and return line. Battery temperature affects both charge acceptance and regenerative braking.',[-43,-115,-316]);
  for(const [i,x] of [-1207,-1073].entries()){
    const z=54+i*63;
    hose('blue',[[x,496,86],[x,437,86],[-1075+i*39,353,z],[-1040+i*14,256,z],[-996,247,z]],10);
    cyl('steel',[-1009,247,z],14,28,'x');
  }
  part('thermal','frontLoop','Front motor coolant lines','Coolant removes heat from the front drive unit. This helps protect its power electronics under load.',[-215,58,141]);
  for(const s of both) {
    const z=205+s*20;
    hose('blue',[[-1467.5,441.7,z],[-1353,441.7,z],[-1290,470,z],[-1266,526,z],[-1211,530,205+s*17]],10);
    cyl('steel',[-1453,441.7,z],14,18,'x');
  }
  part('thermal','rearLoop','Rear motor coolant lines','The long supply and return lines link the rear drive unit to the front thermal assembly. This teaching view traces them along the battery edge.',[0,-464,745]);
  for(const s of both){
    const z=205+s*20,y=235+s*22;
    hose('blue',[[-1140+s*67,497,205],[-1084+s*36,449,221],[-1048+s*23,344,286],[-1040+s*16,316,463],
      [-1026,y,566],[-976,y,667],[-945,y,677],[-850,y,677],[0,y,677],[850,y,677],[945,y,677],
      [976,y,667],[1026,y,566],[1048+s*15,327,457],[1084+s*19,370,296],[1240,423,z],[1350,441.7,z],[1467.5,441.7,z]],8);
    cyl('steel',[1453,441.7,z],14,18,'x');
  }
  part('thermal','radiator','Front radiator','Air moving through the fins carries heat out of the coolant. When airflow is low, a fan helps the radiator shed heat.',[-531,280,0]);
  box('black',[-1965,501,0],[36,356,726],6);
  for(const s of both){
    box('satin',[-1965,501,s*374],[55,373,32],9);
    box('steel',[-1965,501+s*174,0],[49,19,742],7);
    for(let j=-8;j<=8;j++) box('cast',[-1965,501+j*20,s*374],[59,7,35],2);
  }
  for(let j=-55;j<=55;j++) box('cast',[-1984,501,j*6.5],[8,330,2.5]);
  for(let j=-10;j<=10;j++) box('steel',[-1965,501+j*16,0],[53,3,720]);
  part('thermal','radHoses','Radiator hoses','These hoses carry coolant between the manifold and the front heat exchanger. The valve can bypass this route when the car needs to retain heat.',[-449,145,92]);
  for(const s of both) {
    hose('rubber',[[-1965,634,s*376],[-1877,623,s*376],[-1780,581,s*316],[-1571,585,s*302],[-1336,570,s*313],
      [-1266,544,s*293],[-1185,579,44+s*249],[-1114,609,150+s*126]],13);
    cyl('steel',[-1921,634,s*376],16,14,'x');
    cyl('blue',[-1934,634,s*376],17,7,'x');
  }
  part('thermal','radiatorFan','Cooling fan and shroud','The electric fan pulls air through the radiator at low road speeds and can run while the parked car is fast charging.',[-435,160,0]);
  put('satin',new T.TorusGeometry(162,7,10,80).rotateY(Math.PI/2),[-1910,501,0]);
  cyl('black',[-1914,501,0],46,65,'x',48);
  cyl('steel',[-1880,501,0],34,9,'x',48);
  circle(5,a=>{
    put('satin',new T.BoxGeometry(10,126,13).rotateX(a),[-1888,501+100*cos(a),100*sin(a)]);
    cyl('chrome',[-1872,501+24*cos(a),24*sin(a)],5,8,'x',6);
  });
  // A swept, twisted blade profile separates the pressure and suction surfaces.
  circle(9,a=>{
    const g=new T.BoxGeometry(1,1,1,1,10,5),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getY(i)+.5,v=p.getZ(i);
      const r=36+u*118,theta=a+.41*u*u+v*(.58-.31*u),x=5*p.getX(i)+v*(29-17*u)+3*(1-4*v*v);
      p.setXYZ(i,x,r*cos(theta),r*sin(theta));
    }
    g.computeVertexNormals();
    put('satin',g,[-1918,501,0]);
  });
  flush();
}
