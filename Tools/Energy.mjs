// Model Y Juniper Premium AWD, 5 seats. Millimetres in vehicle coordinates, X aft, Y up, Z left.
// See Docs/Energy.md for the evidence and assumptions behind this teaching model.
// The same anchors feed the in-engine overlay and the harness meshes.
export const paths = {
  // 26/02-09: LH rear pack connector, center ski, front induction inverter.
  // The overlay and the orange mesh share this route in assembled space.
  front: [[998,247,177],[1039,247,177],[1054,224,132],[1044,190,65],[1011,185,39],
    [970,185,39],[780,185,39],[0,185,39],[-780,185,39],[-970,185,39],[-1010,185,39],
    [-1046,192,15],[-1066,209,-88],[-1064,259,-190],[-1090,333,-190],
    [-1200,440,-190],[-1315,471.7,-190],[-1432.5,471.7,-190]],
  rear: [[1010,388,-190],[1115,388,-190],[1210,435,-190],[1310,471.7,-190],[1432.5,471.7,-190]],
  charge: [[2155,971,918],[2155,971,838],[2155,892,818],[2110,845,769],[1798,845,672],[1515,858,704],
    [1300,855,705],[1200,731,602],[1154,533,482],[1135,422,438],[1050,391,441],[954,391,426]]
};

// Disconnected runs deliberately stop at the faces of the converters,
// pumps and exchangers. Heat cues are not additional fluid paths.
export const thermalPaths={};
// Phase 3A: yaw the inlet into the new left rear quarter. Keep the
// three carrier bosses and the power contacts on a rigid plane; blend
// back to the trunk wiring before the first harness clips.
function inletPose([x,y,z]){
  const angle=.421, sn=Math.sin(angle),cs=Math.cos(angle);
  const k=Math.min(1,Math.max(0,(x-1798)/240)),w=k*k*(3-2*k);
  const dx=x-2155,dz=z-918;
  return [x+w*((cs-1)*dx+sn*dz),y,z+w*((cs-1)*dz-sn*dx-109)];
}
const inletWaypoints=paths.charge.map(p=>p.slice());
paths.charge=paths.charge.map(inletPose);
export function energy(T, add) {
  const V = (...p) => new T.Vector3(...p);
  // The HUD joins points with straight segments. Sample the same rings
  // as both busbars before applying the quarter-panel bend.
  const chargeSpine = new T.CatmullRomCurve3(inletWaypoints.map(p=>V(...p)));
  paths.charge = chargeSpine.getSpacedPoints(inletWaypoints.length*5).map(p=>inletPose(p.toArray()));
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
      if(tag[1]==='inlet'||tag[1]==='chargeHarness'){
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i],k=Math.min(1,Math.max(0,(x-1798)/240));
          if(!k)continue;
          const [a,b,c]=inletPose([x,pos[i+1],pos[i+2]]);
          pos[i]=a;pos[i+1]=b;pos[i+2]=c;
          const angle=.421*k*k*(3-2*k),cs=Math.cos(angle),sn=Math.sin(angle);
          const nx=norm[i],nz=norm[i+2];norm[i]=cs*nx+sn*nz;norm[i+2]=cs*nz-sn*nx;
        }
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
    return spline;
  }
  function coolant(key,points,r,reverse=false){
    const curve=hose('blue',points,r);
    const rings=curve.getSpacedPoints(points.length*5).map(v=>v.toArray());
    // Use the exact mating datums at both couplings, avoiding a final
    // spline evaluation rounded a few ULPs away from the straight tube.
    rings[0]=points[0]; rings[rings.length-1]=points.at(-1);
    thermalPaths[key]=reverse?rings.reverse():rings;
  }
  function bolt(x,y,z,r=6) {
    cyl('satin',[x,y+1,z],r*1.35,2,'y',12);
    cyl('chrome',[x,y+4,z],r,5,'y',6);
  }
  function flange(x,y,z,dx,dz,r) {
    for(const a of both) for(const b of both) bolt(x+a*dx,y,z+b*dz,r);
  }
  // DR26-28: separate right and left harness entries. Share the holes
  // across both skins and keep the wire centers inside the rubber seats.
  const entryX=604,entryZ=258;
  function entries(shape,r){
    for(const s of both){
      const hole=new T.Path();
      hole.absarc(entryX,s*entryZ,r,0,2*Math.PI,false);
      shape.holes.push(hole);
    }
    return shape;
  }
  function shell(m,y,h,r){
    // Chamfer the four corners where the diagonal rails wrap in to meet the sills.
    const x=998-r,z=732-r;
    const outline=[[-x,-650],[-930,-z],[930,-z],[x,-650],[x,650],[930,z],[-930,z],[-x,650]];
    const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
    const g=new T.ExtrudeGeometry(entries(shape,10+r),{depth:h-2*r,steps:1,bevelSize:r,bevelThickness:r,bevelSegments:3});
    put(m,g.translate(0,0,r-h/2).rotateX(-Math.PI/2),[0,y,0]);
  }

  // The seal and lid lift independently. The tray descends to uncover the module undersides.
  part('pack','packTray','Battery enclosure','The liquid-cooled lithium-ion pack supplies DC power. Its low, sealed tray protects the cells from road debris and lowers the center of mass.',[0,-670,0]);
  // Two broad, chamfered floor panels leave a real passage under the
  // modules for the HV pairs. The removable ski closes it from below.
  for(const s of both){
    const floor=new T.Shape([[-995,71],[995,71],[995,650],[930,729],[-930,729],[-995,650]]
      .map(([x,z])=>new T.Vector2(x,-s*z)));
    put('cast',new T.ExtrudeGeometry(floor,{depth:8,bevelSize:3,bevelThickness:3,bevelSegments:2})
      .rotateX(-Math.PI/2),[0,151,0]);
    box('steel',[0,160,s*67],[1996,18,5],2);
  }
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
  box('steel',[0,145.5,0],[1952,3,148],1);
  for(const s of both)box('steel',[0,149,s*69],[1952,8,6],2);
  for(const x of [-675,-225,225,675]){
    cyl('satin',[x,143,0],13,6,'y',24);
    cyl('chrome',[x,142,0],8,4,'y',6);
  }
  // 19/03 (RH forward support), 19/07-09 (LH rear shear plate).
  // Stampings travel with the tray in the cutaway. The opposite hand is
  // mirrored. Mounting centers follow our existing modeled cradle bosses,
  // not inferred factory XYZ. The pack's local y datum is 27 mm above ground.
  for(const s of both){
    function stamping(outline,holes,opening){
      const plan=poly=>poly.map(([x,z])=>new T.Vector2(x,-s*z));
      const shape=new T.Shape(plan(outline));
      for(const [x,z,r] of holes){
        const ring=new T.Path();
        ring.absarc(x,-s*z,r,0,2*Math.PI,false);
        shape.holes.push(ring);
      }
      if(opening)shape.holes.push(new T.Path(plan(opening)));
      const die=new T.ExtrudeGeometry(shape,{depth:4,curveSegments:12,bevelEnabled:false});
      put('satin',die.rotateX(-Math.PI/2),[0,144,0]);
      for(const [x,z,r] of holes){
        const shared=r>10;
        // Raised machined shoulder against the subframe's lower hex face.
        if(shared){
          cyl('steel',[x,177.5,s*z],24,59,'y',24,19);
          cyl('cast',[x,203,s*z],22,8,'y',24);
        }
        cyl('chrome',[x,143,s*z],r+5,2,'y',24);
        cyl('steel',[x,141,s*z],r+1,2,'y',6);
        cyl('steel',[x,145,s*z],r-.4,6,'y',16);
      }
    }
    stamping([[944,327],[956,314],[1118,344],[1138,359],[1145,382],[1133,407],
      [978,490],[951,492],[940,481]],[[966,341,8],[963,466,8],[1106,381,14]],
      [[993,360],[1053,372],[1055,382],[995,421],[985,416],[986,367]]);
    // Folded lip and stiffening beads surround the triangular lightening window.
    for(const path of [[[961,321],[1096,346],[1120,355],[1137,380],[1126,402],[987,479]],
                       [[991,354],[1056,367],[1061,385],[997,428],[980,419],[981,365],[991,354]]])
      hose('steel',path.map(([x,z])=>[x,144,s*z]),2.1,8);
    const forward=[303,362,406,465].map(z=>[-964,z,8]);
    stamping([[-943,287],[-951,275],[-1004,281],[-1128,349],[-1141,376],
      [-1131,403],[-1049,472],[-1028,484],[-953,485],[-942,474]],
      [...forward,[-1106,381,14]]);
    for(const [x,z] of forward){
      const edge=381+(z-381)*.64;
      hose('satin',[[x-14,144,s*z],[-1010,144,s*z],[-1051,144,s*edge]],3.5,8);
    }
  }
  for(const s of both) {
    box('steel',[s*985,213,0],[26,88,1308],7);
    for(const hand of both)box('steel',[s*985,160,hand*361],[26,18,586],4);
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
  for(let k=-5;k<=5;k++)for(const s of both)box('steel',[k*172,159,344*s],[45,4,552]);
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
    const inner=Math.abs(z)<300,mid=inner?Math.sign(z)*202:z,width=inner?268:318;
    box('steel',[0,163,mid],[1906,12,width],4);
    for(const side of both)box('blue',[0,169,mid+side*(width/2-4)],[1892,8,6]);
  }
  for(const s of both) {
    for(const hand of both)box('cast',[s*962,169,hand*364],[18,18,590],5);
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
    // 24/01: one sensing symbol per illustrated module. Board packages
    // and the amber data dashes are a teaching convention, not a PCB scan.
    box('blue',[524,251.5,z],[94,4,63],1);
    box('black',[524,255,z],[25,4,26],1);
    for(const hand of both)for(let k=-2;k<=2;k++)
      box('chrome',[524+hand*29,255,z+10*k],[11,3,6]);
    box('white',[563,255,z],[14,5,19],2);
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
  part('pack','moduleBus','Module busbars','Wide copper bars carry current between modules. The amber dashes trace separate signal wires from each monitoring board to the battery controller.',[0,-126,0]);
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
    box('black',[0,227,s*12],[1910,11,18],4);
    for(let k=-3;k<=3;k++) box('steel',[k*292,219,s*12],[10,37,22]);
  }
  // Schematic LV telemetry follows each board to its own controller
  // socket. Close the ends of each dashed run against the plug faces.
  function signal(a,b){
    const dir=V(...b).sub(V(...a)),dist=dir.length(),count=Math.ceil(dist/23);
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());
    for(let i=0;i<count;i++){
      const lo=(i+(i===0?0:.165))/count,hi=(i+1-(i===count-1?0:.165))/count;
      const mid=V(...a).lerp(V(...b),(lo+hi)/2);
      put('amber',new T.CylinderGeometry(1.7,1.7,dist*(hi-lo),6).applyQuaternion(q),mid.toArray());
    }
  }
  const monitorPorts=[199,238,277,316];
  for(const [i,z] of [-507,-177,177,507].entries()){
    const x=entryX+(i%2?4:-4),entry=Math.sign(z)*entryZ+(i%2?3:-3);
    const port=monitorPorts[i],y=309+i*5;
    signal([563,255,z],[x,257,z]);
    signal([x,257,z],[x,257,entry]);
    signal([x,257,entry],[x,y,entry]);
    signal([x,y,entry],[x,y,port]);
    signal([x,y,port],[618,y,port]);
  }

  // Rear ancillary bay above the pack. Heights leave clearance under the rear seat.
  part('pack','ancillaryBay','Battery ancillary bay','The raised rear section groups charging hardware, control electronics and high-current switches close to the battery.',[25,55,0]);
  const floor=entries(new T.Shape([[583,-427],[588,-432],[1008,-432],[1013,-427],
    [1013,427],[1008,432],[588,432],[583,427]].map(q=>new T.Vector2(...q))),10);
  put('cast',new T.ExtrudeGeometry(floor,{depth:13,bevelEnabled:false})
    .rotateX(-Math.PI/2),[0,276.5,0]);
  for(const s of both){
    put('rubber',new T.LatheGeometry([[7.5,277],[9.8,277],[9.8,289.5],[11,289.5],
      [11,292],[7.5,292],[7.5,277]].map(q=>new T.Vector2(...q)),24),[entryX,0,s*entryZ]);
  }
  for(const z of [-207,-80,65,166]){
    box('satin',[602,302,z],[20,5,8],1);
    box('satin',[612,312,z],[4,24,8],1);
    box('satin',[602,322,z],[20,4,8],1);
  }
  for(const s of both) {
    box('cast',[798+s*210,342,0],[10,108,855],3);
    box('cast',[798,342,s*427],[410,108,10],3);
    box('rubber',[798,398,s*427],[425,4,10]);
    for(let i=-3;i<=3;i++) box('steel',[798+s*217,341,i*109],[8,99,13]);
  }
  part('pack','bayCover','Ancillary bay cover','This insulated enclosure separates occupants and cargo from the power electronics beneath the back seat.',[56,212,4]);
  box('satin',[798,405,0],[442,14,881],6);
  // 08/15: formed metal cover, with a stepped flange and paired drawn pockets.
  for(const s of both){
    box('cast',[798,414,s*209],[362,9,205],4);
    for(const x of [720,863]){
      cyl('cast',[x,421,s*199],39,6,'y',32,32);
      cyl('steel',[x,424,s*199],15,2,'y',24);
    }
    for(const x of [671,700,729])box('steel',[x,419,s*266],[11,5,52],2);
  }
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
  // 27/06-09: separate PCS inlet/outlet stubs at the rear face.
  for(const z of [-332,-202]){
    cyl('steel',[997,329,z],13,34,'x');
    cyl('rubber',[1011,329,z],15,8,'x');
  }
  // 25/11-15: different interfaces for AC input, DC output and LV supply.
  // Color and routing illustrate their functions, not a specific SOP pinout.
  box('orange',[906,337,-119],[56,32,22],4);
  box('satin',[906,337,-106],[44,25,9],3);
  for(const s of both){
    const x=906+s*10;
    hose('orange',[[x,337,-105],[x,337,-95],[x,353,-89],[x,375,-62]],4.5);
  }
  box('black',[685,347,-406],[42,23,21],4);
  for(const x of [677,693])hose('rubber',[[x,348,-413],[x,371,-414],[x,391,-418]],3);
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
    for(const end of both){
      const x=898+s*39,z=268+end*78;
      cyl('satin',[x,381,z],16,5,'y',24);
      cyl('copper',[x,384,z],12,4,'y',24);
      bolt(x,386,z,7);
    }
  }
  // DR34: the control connector leaves the side of the contactor.
  // Keep the low-voltage pigtail with its device during separation.
  box('black',[820,338,301],[15,23,26],3);
  box('white',[810,338,301],[14,16,19],2);
  hose('rubber',[[807,338,301],[803,345,301],[799,345,301],[795,338,301]],2.4);
  part('pack','packHVC','High-voltage controller','Battery electronics track voltage, current and temperature. Those measurements set limits on acceleration, fast charging and energy recovery.',[-8,190,252]);
  // DR23-25: separate the hinge tray, offset controller housing and
  // socket row. The four monitor links are schematic, not a pinout.
  box('steel',[706,296,276],[180,13,267],4);
  for(const z of [162,352]){
    box('cast',[704,305,z],[171,6,17],2);
    cyl('steel',[624,306,z],8,19,'z');
    cyl('chrome',[624,306,z],4,24,'z');
    bolt(777,308,z,5);
  }
  const outline=[[628,157],[637,148],[759,148],[770,158],[770,180],
    [790,201],[790,308],[760,338],[760,391],[750,401],[661,401],
    [653,388],[653,356],[628,332]];
  const hvc=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  put('cast',new T.ExtrudeGeometry(hvc,{depth:26,bevelThickness:2,bevelSize:2,
    bevelSegments:2}).rotateX(-Math.PI/2),[0,310,0]);
  for(const [x,z] of [[650,175],[650,326],[754,196],[742,370]]){
    cyl('cast',[x,343,z],8,12);
    cyl('satin',[x,349,z],4,1);
  }
  cyl('steel',[706,338,212],22,4,'y',32);
  put('black',new T.BoxGeometry(36,16,23).rotateY(.43),[698,345,365]);
  put('satin',new T.BoxGeometry(28,4,15).rotateY(.43),[698,352,365]);
  for(const [i,z] of monitorPorts.entries()){
    const y=309+i*5;
    box('black',[628,y,z],[13,15,25],2);
    box('white',[621,y,z],[6,10,17],1);
  }
  box('white',[793,338,301],[10,11,17],2);
  for(const x of [658,721])box('black',[x,334,145],[18,13,14],2);
  // 24/05-08: low-voltage control branches to the individual contactors.
  for(const s of both){
    box('white',[793,322,236+s*20],[14,10,16],2);
    hose('rubber',[[792,322,236+s*20],[802,329,210+s*16],
      [804,338,151],[788,337,115],[771,331,s*96],[808,320,s*94]],2.6);
  }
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
  // DR30: local disconnect command. DR29/32/33 X423, X422 and X421
  // are DC bus connectors, not motor phases. Their pack-specific route
  // and the optional mains AC filter are intentionally not inferred here.
  box('amber',[686,373,46],[14,9,13],2);
  hose('rubber',[[686,375,46],[681,380,67],[659,364,98],[658,334,132]],2.1);
  box('white',[658,334,133],[13,10,11],2);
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
  // DR31: a narrow sense connector above the broad shunt conductor.
  box('black',[686,351,-47],[31,8,17],2);
  box('white',[686,358,-47],[23,8,12],2);
  hose('rubber',[[686,361,-47],[703,377,-28],[719,380,32],
    [721,372,79],[721,334,132]],2.4);
  box('white',[721,334,133],[13,10,11],2);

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
      hose('orange',path.map(([x,y,z])=>[x,y,z+a*(key==='front'&&y<210?13:17)]),key==='front'?10:12);
      const [x,y,z] = path.at(-1);
      for(let j=0;j<3;j++) cyl('satin',[x-s*(40+j*8),y,z+a*17],13,4,'x');
    }
    if(key==='front')for(const x of [-822,-450,-90,280,620,900]){
      box('black',[x,185,39],[15,22,49],3);
      box('satin',[x,185,12],[17,22,7],2);
    }
  }
  part('charging','chargeHarness','Charge port busbars','The charging inlet shares a pair of power contacts for AC and DC. The battery electronics select the appropriate path for the connected charger.',[199,228,264]);
  for(const s of both) {
    hose('orange',inletWaypoints.map(([x,y,z])=>[x,y+s*16,z]),11);
    cyl('black',[2155,971+s*16,834],14,54,'z');
    for(let i=0;i<4;i++) cyl('orange',[2155,971+s*16,817+i*9],15,4,'z');
  }
  for(const [x,y,z] of inletWaypoints.slice(4,7)) box('black',[x,y,z],[22,63,35],7);
  box('orange',[954,391,432],[74,59,32],8);
  box('satin',[954,391,451],[61,53,16],7);
  part('charging','inlet','North American charge port','The inlet sits by the left rear light. Signal contacts establish a connection with the charger before the larger contacts carry power.',[445,157,735]);
  // 08/13-14: the inlet sits on a shaped carrier with three mounting
  // positions, stiffening ribs and an internal loom, behind the left lamp.
  const carrier=new T.Shape([[-93,-75],[-83,33],[-54,68],[3,93],[21,91],
    [82,48],[89,-49],[68,-71],[-66,-83]].map(p=>new T.Vector2(...p)));
  const ears=[[-72,-57],[4,72],[68,-38]];
  for(const [x,y] of ears){
    const hole=new T.Path();
    hole.absarc(x,y,6,0,2*Math.PI,false);
    carrier.holes.push(hole);
  }
  put('black',new T.ExtrudeGeometry(carrier,{depth:7,bevelEnabled:false}),[2155,971,848]);
  for(const [x,y] of ears){
    cyl('satin',[2155+x,971+y,850],11,16,'z');
    cyl('chrome',[2155+x,971+y,859],6,6,'z',6);
  }
  for(const y of [-30,0,30])box('satin',[2220,971+y,863],[31,4,20],1.5);
  hose('steel',[[2111,937,843],[2086,971,841],[2123,1023,840],
    [2181,1029,839],[2213,990,839],[2201,960,840],[2184,947,843]],3);
  box('black',[2184,947,842],[20,17,16],3);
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
  // 29/10-13: adjacent heat-transfer stacks with independent gasket
  // seats. The port spacing and casing envelopes are illustrative.
  for(const [key,z] of [['heatChiller',100],['heatCondenser',226]]){
    box('rubber',[-1053,653,z],[7,137,108],3);
    box('cast',[-1036,653,z],[28,134,104],6);
    for(let j=-6;j<=6;j++) box('steel',[-1033,653+j*10,z],[32,4,108],1.7);
    for(const dy of [-42,42]){
      cyl('satin',[-1019,653+dy,z],16,5,'x');
      cyl('steel',[-1015,653+dy,z],11,6,'x');
    }
    thermalPaths[key]=[[-1030,593,z],[-1030,713,z]];
  }
  // 29/08-09: paired flexible lines and swaged metal ends to the
  // bulkhead connection. Do not route coolant through these lines.
  box('cast',[-908,714,210],[18,51,108],8);
  for(const s of both){
    const z=210+24*s,r=s>0?9.5:7.5;
    hose('chrome',[[-1058,729,z],[-1022,729,z],[-1009,749,z]],r);
    hose('rubber',[[-1009,749,z],[-989,777,z],[-963,776,z],[-944,750,z]],r+2);
    hose('chrome',[[-944,750,z],[-938,735,z],[-929,714,z],[-908,714,z]],r);
    for(const [x,y] of [[-1009,749],[-944,750],[-920,714]])
      cyl('steel',[x,y,z],r+4,16,x===-920?'x':'y');
  }
  flange(-1140,760,164,76,129,6);
  for(let j=-2;j<=2;j++) {
    const z=164+j*46;
    cyl('steel',[-1228,682,z],20,28,'x');
    cyl('black',[-1247,682,z],18,30,'x');
    cyl('chrome',[-1266,682,z],9,11,'x',8);
  }
  part('thermal','octovalve','Octovalve','The rotary valve changes how coolant circulates. Linking or separating the battery, radiator and drive circuits lets the car recover heat or reject it outdoors.',[-246,457,589]);
  // 09/08-10: a rectangular two-row port face mates with the manifold.
  // The cylindrical actuator and its three lugs are on the opposite face.
  box('black',[-1140,665,322],[164,108,22],8);
  for(const dy of [-26,26])for(const dx of [-58,-20,18,56]){
    const x=-1140+dx,y=665+dy;
    box('rubber',[x,y,310],[31,32,3],1);
    for(const s of both){
      box('steel',[x+16*s,y,306],[3,37,10],1);
      box('steel',[x,y+17*s,306],[32,3,10],1);
    }
  }
  for(const [x,y] of [[-81,52],[81,46],[81,-46],[-66,-54]]){
    cyl('satin',[-1140+x,665+y,318],11,32,'z');
    cyl('chrome',[-1140+x,665+y,334],6,7,'z',6);
  }
  cyl('satin',[-1140,665,352],47,44,'z',48);
  cyl('black',[-1140,665,380],41,33,'z',48);
  circle(28,a=>cyl('satin',[-1140+41*cos(a),665+41*sin(a),377],2.3,34,'z',8));
  cyl('white',[-1140,665,397],36,4,'z',40);
  cyl('satin',[-1140,665,401],33,6,'z',40);
  circle(3,a=>{
    const x=-1140+51*cos(a+1.1),y=665+51*sin(a+1.1);
    cyl('black',[x,y,352],12,43,'z',20);
    cyl('chrome',[x,y,375],6,7,'z',6);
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
    // 19/25-26: tapered pump motor, two-piece volute, axial coupling
    // and seal lands. Its actual orientation is a packaging estimate.
    cyl('black',[-1157,534,z],39,103,'x',36,44);
    cyl('satin',[-1087,534,z],55,39,'x',36,50);
    for(const x of [-1105,-1098,-1072])cyl('black',[x,534,z],56,4,'x',36);
    cyl('satin',[-1057,534,z],18,26,'x');
    for(const x of [-1062,-1050])cyl('rubber',[x,534,z],20,4,'x');
    circle(3,a=>{
      const y=534+54*cos(a),lateral=z+54*sin(a);
      cyl('black',[-1100,y,lateral],7,20,'x',16);
      cyl('steel',[-1112,y,lateral],4,5,'x',6);
    });
    cyl('satin',[-1212,534,z],31,13,'x');
    box('satin',[-1222,534,z],[15,23,28],3);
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
    const r=s>0?10:8;
    cyl('cast',[-1325,730,z],r+7,26);
    cyl('chrome',[-1325,745,z],r+4,9);
    hose('chrome',[[-1325,736,z],[-1325,759,z],[-1301,786,z]],r);
    hose('rubber',[[-1301,786,z],[-1288,790,z+16],[-1261,786,z+41]],r+2);
    hose('chrome',[[-1261,786,z+41],[-1242,778,z+56],[-1233,741,z+56],[-1211,725,z+56]],r);
    for(const [x,y,u] of [[-1301,786,z],[-1261,786,z+41],[-1220,725,z+56]])
      cyl('steel',[x,y,u],r+4,16,'x');
  }
  part('hv','compressorHV','Compressor power feed','The traction battery also supplies the electric compressor. Cabin conditioning and battery temperature control draw energy even with both motors stopped.',[-182,289,-231]);
  // 26/06-09: narrower RH ancillary feed shares the ski without
  // intersecting the traction pair or the center attachment row.
  const ancillary=[[998,247,-128],[1030,247,-128],[1041,221,-92],[1022,186,-42],
    [982,185,-34],[800,185,-34],[0,185,-34],[-800,185,-34],[-986,185,-34],
    [-1012,191,-38],[-1019,244,-66],[-1040,287,-66],[-1095,419,-66],
    [-1205,536,-66],[-1330,586,-66],[-1365,689,-66],[-1365,738,-39],[-1365,738,-2]];
  for(const s of both)hose('orange',ancillary.map(([x,y,z])=>[x,y,z+s*9]),6.5);
  box('black',[1002,247,-128],[23,38,51],5);
  box('orange',[1018,247,-128],[19,31,42],5);
  for(const x of [-822,-450,-90,280,620,900])box('black',[x,185,-34],[14,21,38],3);

  part('thermal','packLoop','Battery coolant lines','The pack exchanges heat with the manifold through a supply and return line. Battery temperature affects both charge acceptance and regenerative braking.',[-43,-115,-316]);
  for(const [i,x] of [-1207,-1073].entries()){
    const z=54+i*63;
    // 19/27-30: offset return and branched chiller supply. Keep the two
    // pack stubs and pump seats, without using relaxed bends as coordinates.
    const route=i?[[x,496,86],[x,443,86],[-1048,419,104],[-1040,384,z],
      [-1040,352,z],[-1025,317,z],[-1026,256,z],[-1010,247,z],[-996,247,z]]:
      [[x,496,86],[x,454,86],[-1189,433,63],[-1132,422,z],[-1114,394,z],
       [-1110,352,z],[-1078,327,z],[-1040,287,z],[-1030,252,z],[-996,247,z]];
    // LH battery port is the return (28/09-11).
    coolant(i?'batteryReturn':'batteryFeed',route,10,!!i);
    cyl('satin',[x,469,86],13,18);
    cyl('steel',[x,459,86],13.5,4);
    cyl('steel',[-1009,247,z],14,28,'x');
    cyl('satin',[-1015,247,z],15,6,'x');
  }
  hose('blue',[[-1040,384,117],[-1037,408,153],[-1033,457,156],
    [-1032,507,150],[-1032,560,148],[-1058,581,148]],7);
  cyl('satin',[-1040,384,117],13,19);
  cyl('cast',[-1053,581,148],11,20,'x');
  // 27/01-28: selected V2 / 3DU example. The exposed faces in Axles
  // receive one hose each. Through-component flow stays internal, not
  // rendered as an external bridge. Couplings and bends are illustrative.
  function inverterToCooler(end,r){
    const P=(x,y,z)=>[x*end,y,z];
    const outlet=end<0?-162:-264;
    thermalPaths[end<0?'heatFront':'heatRear']=[[1529*end,344,205],[1529*end,435,205]];
    coolant(end<0?'frontCooler':'rearCooler',[[1499,395,outlet],[1458,395,outlet],[1371,447,outlet+11],
      [1310,480,-81],[1295,490,8],[1310,478,114],[1344,441.7,185],
      [1467.5,441.7,185]].map(q=>P(...q)),r);
    for(const z of [-264,-162])cyl('satin',P(1482,395,z),13,12,'x');
    for(const z of [185,225])cyl('steel',P(1453,441.7,z),14,18,'x');
  }
  part('thermal','frontLoop','Front motor coolant lines','Coolant removes heat from the front drive unit. This helps protect its power electronics under load.',[-215,58,141]);
  // RH return coupling -> front inverter -> front oil exchanger -> manifold.
  coolant('frontInverter',[[-965,261,-739],[-1033,277,-711],[-1095,339,-660],
    [-1198,412,-531],[-1286,422,-348],[-1390,395,-264],[-1499,395,-264]],10);
  inverterToCooler(-1,10);
  coolant('manifoldReturn',[[-1467.5,441.7,225],[-1353,441.7,225],[-1290,470,225],
    [-1266,526,225],[-1211,530,222]],10);
  // Drop clear of the sill and continue outboard on the vehicle right.
  part('thermal','rearLoop','Rear motor coolant lines','Both coolant lines follow the right edge of the pack. In this 3DU example, coolant passes through the power conversion system before the rear inverter.',[0,-464,-505]);
  // Both pipes are on vehicle right (negative generator Z). Fixed straight
  // spans prevent spline bow between the sill and the pack flange.
  for(const [y,clips] of [[242,[-829,-499,-93,374,781]],[261,[-816,-482,-76,389,797]]]){
    cyl('blue',[0,y,-739],8,1930,'x');
    for(const x of clips){
      cyl('satin',[x,y,-739],10,15,'x',16);
      box('steel',[x,y,-730],[12,10,17],2);
    }
    for(const end of both){
      cyl('steel',[965*end,y,-739],9.5,26,'x');
      cyl('white',[952*end,y,-739],9,6,'x');
    }
  }
  // Manifold supply -> RH pack rail -> RH rear coupling -> PCS.
  coolant('pcsFeed',[[-1073,497,205],[-1060,435,203],[-1045,402,94],
    [-1033,380,-80],[-1024,363,-322],[-1026,316,-566],[-1015,258,-689],
    [-987,242,-739],[-965,242,-739]],8);
  coolant('rearCoupling',[[965,242,-739],[993,242,-739],[1032,254,-684],[1051,304,-537],
    [1061,353,-389],[1046,356,-332],[1014,356,-332]],8);
  // PCS outlet -> LH rear coupling -> rear inverter. Retainer near the HV feed.
  // One straight interval along the actual extruded tube, no spline bow.
  thermalPaths.pcsFeed.push(...thermalPaths.rearCoupling);
  delete thermalPaths.rearCoupling;
  coolant('rearInverter',[[1014,356,-202],[1043,356,-202],[1058,324,-110],[1054,323,33],
    [1097,337,76],[1157,400,47],[1218,423,-106],[1260,419,-160],
    [1390,395,-162],[1499,395,-162]],8);
  cyl('satin',[1097,337,76],13,19,'x');
  box('satin',[1260,435,-176],[14,52,48],4);
  for(const z of [-332,-202])cyl('white',[1020,356,z],10,11,'x');
  inverterToCooler(1,8);
  // Rear exchanger -> RH shear-plate clip -> upper longitudinal return.
  coolant('rearReturn',[[1467.5,441.7,225],[1350,441.7,225],[1264,403,205],
    [1179,348,171],[1148,310,81],[1147,226,-16],[1132,205,-184],
    [1045,198,-302],[1030,198,-402],[1034,215,-563],[1020,251,-689],
    [992,261,-739],[965,261,-739]],8);
  thermalPaths.frontInverter.unshift(...thermalPaths.rearReturn);
  delete thermalPaths.rearReturn;
  cyl('satin',[1030,198,-402],12,16,'z');
  box('steel',[1030,183,-402],[14,19,14],2);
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
  // 09/01: one swept fan inside a broad molded shroud. A true circular
  // aperture leaves the vanes and radiator visible in the assembled stack.
  const shroud=new T.Shape([[-334,-175],[334,-175],[352,-151],[352,151],
    [336,175],[-336,175],[-352,151],[-352,-151]].map(p=>new T.Vector2(...p)));
  const throat=new T.Path();
  throat.absarc(0,0,161,0,2*Math.PI,false);
  shroud.holes.push(throat);
  put('black',new T.ExtrudeGeometry(shroud,{depth:10,bevelEnabled:false,curveSegments:48})
    .rotateY(Math.PI/2),[-1918,501,0]);
  for(const s of both){
    box('satin',[-1923,501,s*348],[48,306,13],4);
    for(const sign of both){
      box('satin',[-1923,501+sign*170,s*173],[48,12,333],3);
      cyl('satin',[-1906,501+sign*120,s*245],13,14,'x');
      cyl('steel',[-1898,501+sign*120,s*245],6,5,'x',6);
    }
    box('satin',[-1904,501,s*297],[10,328,7],3);
  }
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
