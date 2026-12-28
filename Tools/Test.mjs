import test from 'node:test';
import {doorMount,lidMount,support} from './Closures.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../Content/Flux/Data/'+name,import.meta.url));
const {vertices,indices,sections,paths,thermalPaths}=JSON.parse(read('Car.json'));
const bin=read('Car.bin'),words=new Uint32Array(bin.buffer,bin.byteOffset+vertices*24,indices);
const points=new Float32Array(bin.buffer,bin.byteOffset,vertices*6);
const boxes={};
for(const s of sections){
  let box=boxes[s.key]??={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(let j=s.start;j<s.start+s.count;j++){
    for(let k=0;k<3;k++){
      let x=points[6*words[j]+k];
      box.min[k]=Math.min(box.min[k],x);
      box.max[k]=Math.max(box.max[k],x);
    }
  }
}
const center=(key,i)=>(boxes[key].min[i]+boxes[key].max[i])/2;
test('Mesh stream, normals and partitioning',()=>{
  assert.equal(bin.length,vertices*24+4*indices);
  let next=0;
  for(const s of sections){
    assert(s.description.length>25&&s.name.length>2,s.key);
    assert.equal(s.start,next);assert(s.count>0&&s.count%3===0);
    next+=s.count;
    assert(s.offset.length===3&&s.offset.every(Number.isFinite));
  }
  assert.equal(next,indices);
  assert(words.every(i=>i<vertices));
  assert(points.every(Number.isFinite));
  for(let i=3;i<points.length;i+=6){
    const n=Math.hypot(points[i],points[i+1],points[i+2]);
    assert(n>0.96&&n<1.04,'normal '+n+' at '+i);
  }
});
test('Premium AWD five-seat body envelope in millimetres',()=>{
  const shell=sections.filter(s=>s.id==='body'&&!s.key.includes('mirror')).map(s=>boxes[s.key]);
  const bounds=(k)=>[Math.min(...shell.map(b=>b.min[k])),Math.max(...shell.map(b=>b.max[k]))];
  for(const [actual,target] of [[bounds(0)[0],-2334],[bounds(0)[1],2456],[bounds(1)[1],1624],[bounds(2)[0],-960],[bounds(2)[1],960],[boxes.packTray.min[1],167]]){
    assert(Math.abs(actual-target)<6,'measured '+actual+' vs target '+target);
  }
});
test('Phase 3 progressive quarter taper, door crown and extended windshield foot',()=>{
  // Regression checks on the fitted shape, not limits read from the rescue illustration.
  for(const side of ['L','R']){
    const skin=fitVertices('quarter'+side,'paint');
    const widths=[1445,1800,1900,2000,2100,2200].map(x=>{
      const samples=skin.filter(p=>Math.abs(p[0]-x)<10);
      assert(samples.length>0);
      return Math.max(...samples.map(p=>Math.abs(p[2])));
    });
    assert(widths.every((w,i)=>!i||w<widths[i-1]),'no late flare');
    assert(widths[2]-widths[3]<widths[4]-widths[5],'quarter turns progressively');
    const door=fitVertices('rearDoor'+side,'paint');
    const crown=[700,850,1000].map(y=>Math.abs(door.reduce((a,p)=>{
      const dist=v=>Math.hypot(v[0]-700,v[1]-y);
      return dist(p)<dist(a)?p:a;
    })[2]));
    assert(crown[2]-crown[0]>4,'upper door rolls outward');
    const pane=fitVertices('window'+side,'glass').filter(p=>Math.abs(p[0]+800)<15);
    assert(pane.length>2);
    const h=pane.map(p=>p[1]);
    assert(Math.max(...h)-Math.min(...h)>40,'daylight opening at cowl');
  }
});
test('Exported steering interfaces line up in chassis coordinates (mm)',()=>{
  // Use the actual vertices after the cabin height adjustment. These are
  // illustration landmarks, not Tesla engineering tolerances.
  function samples(key,xyz,radius){
    const result=new Set();
    for(const s of sections.filter(s=>s.key===key)){
      for(let j=s.start;j<s.start+s.count;j++){
        const i=6*words[j];
        if(Math.abs(Math.hypot(...xyz.map((v,k)=>points[i+k]-v))-radius)<.1) result.add(i);
      }
    }
    return [...result].map(i=>Array.from(points.slice(i,i+3)));
  }
  const at=(key,p)=>assert(samples(key,p,0).length,key+' at '+p);
  const seat=[-685,840,405];
  at('steering_column',seat);
  const rim=samples('steerWheel',seat,39);
  assert(rim.length>=8,'wheel sleeve ring');
  for(let k=0;k<3;k++){
    const mid=rim.reduce((sum,v)=>sum+v[k],0)/rim.length;
    assert(Math.abs(mid-seat[k])<.1,'wheel sleeve center '+k);
  }
  at('steering_column',[-1249,334.7,292]);
  at('steering_rack',[-1249,334.7,289.5]);
  for(const [side,z] of [['fl',695],['fr',-695]]){
    const end=[-1329,331.7,z];
    at('steering_rack',end);
    at(side+'_knuckle',end);
  }
});
test('Wheel and drive axes stay coaxial',()=>{
  for(const corner of ['fl','fr','rl','rr']){
    const key=corner+'_tire';
    assert(Math.abs(boxes[key].min[1])<1);
    assert(Math.abs(center(key,0)-(corner[0]==='f'?-1445:1445))<1);
    assert(Math.abs(center(key,2)-(corner[1]==='l'?818:-818))<1);
    for(const piece of ['tire','rim','rotor','hub','cover','cv']){
      const name=corner+'_'+piece;
      for(const k of [0,1]) assert(Math.abs(center(name,k)-center(key,k))<.1,name);
      assert(sections.filter(s=>s.key===name).every(s=>s.motion==='wheel'),name);
    }
  }
  for(const side of ['front','rear']){
    for(const [key,tag] of [['rotor','rotor'],['counter','gear'],['diff','wheel']])
      assert(sections.some(s=>s.key===side+'_'+key&&s.motion===tag),side+key);
  }
});
test('Assembled wheel diameter, brake diameter and width in millimetres',()=>{
  for(const corner of ['fl','fr','rl','rr']){
    const tire=boxes[corner+'_tire'], disc=boxes[corner+'_rotor'];
    const nominal=19*25.4+2*255*.45;
    for(const k of [0,1]){
      assert(Math.abs(tire.max[k]-tire.min[k]-nominal)<.2,corner+' tire diameter');
      assert(Math.abs(disc.max[k]-disc.min[k]-(corner[0]==='f'?355:335))<.2,corner+' brake diameter');
    }
    assert(Math.abs(tire.max[2]-tire.min[2]-255)<.2,corner+' tread envelope');
  }
});
test('Each cutaway brake has a rotating disc and a fixed caliper at the disc edge',()=>{
  for(const corner of ['fl','fr','rl','rr']){
    const disc=corner+'_rotor', clamp=corner+'_caliper';
    assert(boxes[disc]&&boxes[clamp],corner);
    assert(sections.filter(p=>p.key===disc).every(p=>p.motion==='wheel'),disc);
    assert(sections.filter(p=>p.key===clamp).every(p=>p.motion===''),clamp);
    const side=corner[0]==='f'?'max':'min';
    const edge=boxes[disc][side][0];
    assert(boxes[clamp].min[0]<edge&&boxes[clamp].max[0]>edge,clamp);
    for(const k of [1,2]){
      assert(boxes[clamp].min[k]<center(disc,k)&&boxes[clamp].max[k]>center(disc,k),clamp);
    }
  }
});
test('Motor and gear axes line up at the illustrative pitch distances',()=>{
  // The illustrative tooth counts are defined in Axles.mjs. Only the
  // combined 9:1 ratio is drawn from the published transmission specification.
  for(const axle of ['front_','rear_']){
    const shaft=axle+'rotor', intermediate=axle+'counter', output=axle+'diff';
    for(const k of [0,1]){
      assert(Math.abs(center(shaft,k)-center(axle+'stator',k))<.1,shaft);
      assert(Math.abs(center(output,k)-center(axle==='front_'?'fl_hub':'rl_hub',k))<.1,output);
    }
    const distance=(a,b)=>Math.hypot(center(a,0)-center(b,0),center(a,1)-center(b,1));
    assert(Math.abs(distance(shaft,intermediate)-(25+75)*2.22/2)<.1,intermediate);
    assert(Math.abs(distance(intermediate,output)-(22+66)*3/2)<.1,output);
  }
});
test('Thermal arrows terminate at each port, with heat confined to plate stacks',()=>{
  const ends={
    pcsFeed:[[-1073,497,205],[1014,356,-332]],
    rearInverter:[[1014,356,-202],[1499,395,-162]],
    rearCooler:[[1499,395,-264],[1467.5,441.7,185]],
    frontInverter:[[1467.5,441.7,225],[-1499,395,-264]],
    frontCooler:[[-1499,395,-162],[-1467.5,441.7,185]],
    manifoldReturn:[[-1467.5,441.7,225],[-1211,530,222]],
    batteryFeed:[[-1207,496,86],[-996,247,54]],
    batteryReturn:[[-996,247,117],[-1073,496,86]]
  };
  for(const [key,[a,b]] of Object.entries(ends)){
    const run=thermalPaths[key];
    assert(run.length>=20);
    for(const [p,q] of [[run[0],a],[run.at(-1),b]])assert(Math.hypot(...p.map((x,i)=>x-q[i]))<.01,key);
    for(let i=1;i<run.length;i++){
      const p=run[i-1],q=run[i];
      if(Math.hypot(...p.map((x,k)=>x-q[k]))<100)continue;
      assert.equal(Math.abs(p[0]-q[0]),1930,key);
      assert.equal(p[1],q[1]);assert.equal(p[2],-739);assert.equal(q[2],-739);
    }
  }
  for(const [name,part] of Object.entries({heatFront:'front_case',heatRear:'rear_case',heatChiller:'heatPump',heatCondenser:'heatPump'})){
    const box=boxes[part];
    for(const v of thermalPaths[name])assert(v.every((x,i)=>x>=box.min[i]&&x<=box.max[i]),name);
  }
  assert.equal(paths.charge.length,61);
});
test('Teaching paths start and end at their physical assemblies',()=>{
  for(const id of ['charge','front','rear']){
    const p=paths[id];assert(p.length>=4);
    const key=id==='charge'?'chargeHarness':id+'HV';
    for(const v of p){
      for(let k=0;k<3;k++)assert(v[k]>=boxes[key].min[k]-30&&v[k]<=boxes[key].max[k]+30,key);
    }
    assert.equal(Math.sign(p.at(-1)[0]),id==='front'?-1:1);
    if(id==='charge')assert(p[0][2]>800);
  }
  for(const k of ['noseCam','rearCam','pillarCamL','pillarCamR','fenderCamL','fenderCamR','windCamL','windCamR','cabinCam','aiComputer'])
    assert(boxes[k],k);
});
test('Each camera has its own front-facing lens and a consistent inspection axis',()=>{
  const cameras=sections.filter(s=>s.optic);
  const names=[...new Set(cameras.map(s=>s.key))];
  assert.equal(names.length,9);
  for(const key of names){
    const parts=cameras.filter(s=>s.key===key);
    const n=parts[0].optic;
    assert(Math.abs(Math.hypot(...n)-1)<1e-5,key);
    for(const p of parts)assert.deepEqual(p.optic,n,key);
    // Compare the glass and main housing along the actual 3D optical axis.
    function extent(finish){
      const piece=parts.find(p=>p.finish===finish);
      assert(piece,key+' '+finish);
      let min=Infinity,max=-Infinity;
      for(let j=piece.start;j<piece.start+piece.count;j++){
        let d=0;
        for(let a=0;a<3;a++)d+=points[6*words[j]+a]*n[a];
        min=Math.min(min,d);max=Math.max(max,d);
      }
      return [min,max];
    }
    const [,glass]=extent('glass'),[,barrel]=extent('black'),[back]=extent('satin');
    assert(glass>barrel&&barrel-back>15,key);
    if(key==='cabinCam'||key==='rearCam')assert(n[0]>.9,key);
    if(key==='noseCam'||key.startsWith('windCam'))assert(n[0]<-.9,key);
  }
});
test('Each HUD camera label points to a distinct optical assembly on the correct side',()=>{
  const hud=readFileSync(new URL('../Source/Flux/HUD.cpp',import.meta.url),'utf8');
  const pins=[...hud.matchAll(/AddPin\(\s*TEXT\("([^"]+)"\),\s*TEXT\("([^"]+)"\)/g)];
  const keys=new Set(sections.filter(s=>s.optic).map(s=>s.key));
  keys.add('aiComputer');
  assert.deepEqual(new Set(pins.map(p=>p[1])),keys);
  assert.equal(pins.length,keys.size);
  assert.equal(new Set(pins.map(p=>p[2])).size,pins.length);
  for(const [,key,label] of pins){
    if(!/[LR]$/.test(key))continue;
    const left=key.endsWith('L');
    assert(label.startsWith(left?'Left ':'Right '),label);
    assert((left?1:-1)*center(key,2)>0,key);
  }
});

test('Thermal hoses meet the modeled sockets on the drive units and car computer',()=>{
  // Millimetres, schematic positions only. Find a matching end ring on each
  // mesh independently, including the small overlap at the computer ports.
  function ring(key,x,y,z,radius){
    const samples=new Set();
    for(const part of sections.filter(s=>s.key===key)){
      for(let j=part.start;j<part.start+part.count;j++){
        const i=words[j]*6;
        const dy=points[i+1]-y,dz=points[i+2]-z;
        if(Math.abs(points[i]-x)<.6&&Math.abs(Math.hypot(dy,dz)-radius)<.3){
          samples.add(Math.round(100*Math.atan2(dy,dz)));
        }
      }
    }
    assert(samples.size>=8,key+' end ring at '+[x,y,z]+' found '+samples.size+' points');
  }
  for(const [end,side] of [[-1,'front'],[1,'rear']]){
    for(const z of [185,225]){
      ring(side+'_case',end*1467.5,441.7,z,10);
      ring(side+'Loop',end*1467.5,441.7,z,end<0?10:8);
    }
  }
  for(const z of [-498,-282]){
    ring('aiCover',-1009.5,748,z,10);
    ring('computerCooling',-1006,748,z,8);
  }
});

test('Documentary timing and audio format',()=>{
  const tour=JSON.parse(read('Tour.json'));
  assert.equal(tour.length,10);
  for (const cue of tour) assert(cue.length===4&&cue.every(t=>t.length>0));
  const wav=read('Tour.wav');
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.readUInt16LE(20),1);assert.equal(wav.readUInt16LE(22),2);
  assert.equal(wav.readUInt32LE(24),48000);assert.equal(wav.readUInt16LE(34),16);
  const start=wav.indexOf('data')+8;
  assert.equal(wav.length-start,180*48000*4);
  for(let i=0;i<10;i++){
    let peak=0;
    for(let j=start+i*18*192000;j<start+(i+1)*18*192000;j+=4)peak=Math.max(peak,Math.abs(wav.readInt16LE(j)));
    assert(peak>1000&&peak<32767);
  }
});

test('Every moving documentary label resolves to the exported geometry',()=>{
  const hud=readFileSync(new URL('../Source/Flux/HUD.cpp',import.meta.url),'utf8');
  const table=hud.split('const FPointerLabel Targets[]={')[1].split('};')[0];
  const targets=[...table.matchAll(/\{(?:TEXT\("([^"]+)"\),TEXT\("([^"]+)"\)|nullptr,nullptr)\}/g)];
  const tour=JSON.parse(read('Tour.json'));
  assert.equal(targets.length,(tour.length-1)*3);
  for(const [i,[,key,name]] of targets.entries()){
    const scene=Math.floor(i/3)+1;
    if(scene===8||i===26){assert.equal(key,undefined);continue;}
    assert(key && Object.hasOwn(boxes,key),tour[scene][0]+': '+key);
    assert(name?.trim().length>2,key);
  }
});

test('Model Y body ring, separate floor and wheelhouse envelopes',()=>{
  const structures=sections.filter(p=>p.key.startsWith('shell_'));
  assert.equal(new Set(structures.map(p=>p.key)).size,24);
  for(const p of structures){
    assert.equal(p.id,'structure');
    assert(p.offset.some(x=>Math.abs(x)>100));
    const b=boxes[p.key];
    assert(b.min[0]>=-2334&&b.max[0]<=2456,p.key);
    assert(b.min[2]>=-960&&b.max[2]<=960,p.key);
    assert(b.max[1]<=1624,p.key);
  }
  assert(boxes.shell_floor.min[1]>boxes.packLid.max[1], 'floor above battery lid: '+JSON.stringify([boxes.shell_floor,boxes.packLid]));
  for(const s of ['l','r']){
    const sign=s==='l'?1:-1;
    const pillar=boxes['shell_center_'+s],roof=boxes['shell_roof_'+s];
    assert(sign*center('shell_center_'+s,2)>0);
    assert(pillar.max[1]>roof.min[1]&&pillar.min[1]<boxes['rocker_'+s].max[1]);
    for(const a of ['front','rear']){
      const arch=boxes['shell_'+a+'_wheelhouse_'+s],wheel=boxes[(a==='front'?'f':'r')+s+'_tire'];
      assert(arch.min[0]<wheel.min[0]&&arch.max[0]>wheel.max[0]);
      assert(arch.max[1]>wheel.max[1]+35);
    }
  }
  assert(boxes.shell_dash_beam.max[1]>boxes.steering_column.max[1]-50);
});
test('Opening PCM contains energy in each of the three caption windows',()=>{
  const wav=read('Tour.wav'),start=wav.indexOf('data')+8;
  const energy=(a,b)=>{
    let sum=0,n=0;
    for(let i=start+Math.round(a*48000)*4;i<start+Math.round(b*48000)*4;i+=4){
      sum+=Math.pow(wav.readInt16LE(i)/32768,2);n++;
    }
    return Math.sqrt(sum/n);
  };
  // A regression guard for signal presence, not speech recognition.
  for(const [a,b] of [[.6,4.5],[6.0,10.3],[12,16.8]])assert(energy(a,b)>.035,'weak opening cue '+a);
});
test('Five-language catalog, stable component keys and localized PCM',()=>{
  const keys=new Set(sections.map(s=>s.key));
  const ui=JSON.parse(read('Interface.json')),parts=JSON.parse(read('PartText.json'));
  assert.equal(ui.length,173);assert.equal(new Set(ui.map(r=>r[0])).size,ui.length);
  assert(ui.every(r=>r.length===5&&r.every(s=>typeof s==='string'&&s.trim())));
  for(const key of ['Download MP4','Saving MP4','Saved to Downloads','Could not save MP4',
    'Check disk space and the included film','Show in folder','Retry'])
    assert(ui.some(r=>r[0]===key),key);
  assert.equal(parts.length,keys.size);
  assert.deepEqual(new Set(parts.map(r=>r[0])),keys);
  assert(parts.every(r=>r.length===9&&r.every(s=>typeof s==='string'&&s.trim())));
  for(const locale of ['zh','hi','bn-BD','cmn']){
    const captions=JSON.parse(read('Tour.'+locale+'.json'));
    assert.equal(captions.length,10);
    assert(captions.every(row=>row.length===4&&row.every(s=>typeof s==='string'&&s.trim())),locale);
    const wav=read('Tour.'+locale+'.wav');
    assert.equal(wav.toString('ascii',0,4),'RIFF');let at=12,fmt,data;
    while(at+8<=wav.length){const id=wav.toString('ascii',at,at+4),len=wav.readUInt32LE(at+4);
      if(id==='fmt ')fmt=wav.subarray(at+8,at+8+len);
      if(id==='data')data=wav.subarray(at+8,at+8+len);at+=8+len+(len%2);}
    assert(fmt&&data,locale);assert.equal(fmt.readUInt16LE(0),1);
    assert.equal(fmt.readUInt16LE(2),2);assert.equal(fmt.readUInt32LE(4),48000);
    assert.equal(fmt.readUInt16LE(14),16);assert.equal(data.length,180*48000*4);
    for(let i=0;i<30;i++){
      const a=Math.floor((Math.floor(i/3)*18+[0,5.8,11.7][i%3])*48000)*4;
      const b=Math.floor((Math.floor(i/3)*18+[5.8,11.7,18][i%3])*48000)*4;
      let sum=0,n=0;for(let j=a;j<b;j+=16){const s=data.readInt16LE(j)/32768;sum+=s*s;n++;}
      assert(Math.sqrt(sum/n)>.008,locale+' cue '+i);
    }
  }
});


// Measured from the exported upper surface vertices, not border/trim meshes.
function fitVertices(key,finish){
  const out=new Set();
  for(const s of sections.filter(s=>s.key===key&&s.finish===finish))for(let j=s.start;j<s.start+s.count;j++)out.add(words[j]);
  return [...out].map(i=>Array.from(points.subarray(i*6,i*6+3)));
}
const length=v=>Math.hypot(...v), sub=(a,b)=>a.map((x,k)=>x-b[k]), dot=(a,b)=>a.reduce((v,x,k)=>v+x*b[k],0), unit=v=>v.map(x=>x/length(v));
const projectFit=(a,b,tangent,normal)=>{const d=sub(b,a);return [dot(d,tangent),dot(d,normal)];};
for(const [id,first,mat1,second,mat2,gap,flush,lo,hi,minFlush,maxFlush] of [
  ['E014','screenFront','glass','sunroof','roof',3.30,-1,1.5,5,-2.5,.5],
  ['E328','sunroof','roof','screenRear','roof',6.30,0,4.3,8.3,-2.2,2.2]
])test(id+' exported centerline surface fit',()=>{
  const seam=(key,mat)=>fitVertices(key,mat).filter(p=>Math.abs(p[2])<.01).sort((a,b)=>a[0]-b[0]);
  const A=seam(first,mat1),B=seam(second,mat2),a=A.at(-1),b=B[0];
  assert(A.length>=90&&B.length>=90,'independent pane vertices');
  const dir=unit(sub(B[3],A.at(-4))),normal=[-dir[1],dir[0],0];
  const [measured,step]=projectFit(a,b,dir,normal);
  console.log(id,'gap',measured.toFixed(3),'flush',step.toFixed(3),'mm');
  assert(measured>=lo&&measured<=hi&&step>=minFlush&&step<=maxFlush);
  assert(Math.abs(measured-gap)<.2&&Math.abs(step-flush)<.25);
});
for(const [side,sign] of [['L',1],['R',-1]])test('E013 '+side+' roof edge to painted rail local section',()=>{
  const pane=fitVertices('sunroof','roof'),rail=fitVertices('rail'+side,'paint');
  // Mid-length station is sampled by both longitudinal grids.
  const row=pane.filter(p=>Math.abs(p[0]-630)<2).sort((a,b)=>sign*(b[2]-a[2]));
  const edge=row[0],inner=row.find(p=>sign*(edge[2]-p[2])>10);
  assert(edge&&inner,'roof edge and inner section');
  const nearest=rail.reduce((a,b)=>length(sub(b,edge))<length(sub(a,edge))?b:a);
  const lateral=unit([0,edge[1]-inner[1],edge[2]-inner[2]]),normal=[0,Math.abs(lateral[2]),-sign*lateral[1]];
  const [gap,flush]=projectFit(edge,nearest,lateral,normal);
  console.log('E013',side,'gap',gap.toFixed(3),'flush',flush.toFixed(3),'mm');
  assert(gap>=4.5&&gap<=8&&flush>=1.5&&flush<=5.25);
});
test('Phase 2 center ski has four scoped fasteners without lowering clearance',()=>{
  const heads=fitVertices('packTray','chrome');
  for(const x of [-675,-225,225,675])assert(heads.filter(p=>Math.abs(p[1]-167)<.01&&Math.hypot(p[0]-x,p[2])<8.01).length>=6,'ski fastener '+x);
  assert.equal(boxes.packTray.min[1],167);
});

for(const [side,sign] of [['L',1],['R',-1]])test('Phase 2 '+side+' raised rear side glass separation',()=>{
  const indices=new Set();
  for(const section of sections.filter(s=>s.key==='window'+side&&s.finish==='glass'))
    for(let j=section.start;j<section.start+section.count;j++)indices.add(words[j]);
  // Three independent row-major pane surfaces, retained in export order.
  const ids=[...indices].sort((a,b)=>a-b),stride=53,size=15*stride;
  assert.equal(ids.length,3*size);
  const vertex=i=>Array.from(points.subarray(ids[i]*6,ids[i]*6+3));
  const normal=i=>Array.from(points.subarray(ids[i]*6+3,ids[i]*6+6));
  const rear=size+7*stride,quarter=2*size+7*stride;
  const applique=fitVertices('window'+side,'black').filter(p=>Math.abs(p[0]-329.5)<.002)
    .sort((a,b)=>sign*(b[2]-a[2]))[0];
  assert(applique,'B-pillar applique rear edge mid-row');
  for(const [name,a,b,n] of [['B',applique,vertex(rear),normal(rear)],['quarter',vertex(rear+52),vertex(quarter),normal(rear+52)]]){
    const d=sub(b,a),flush=dot(d,n),gap=Math.sqrt(Math.max(0,dot(d,d)-flush*flush));
    console.log('Phase 2',side,name,'gap',gap.toFixed(3),'flush',flush.toFixed(3),'mm');
    assert(gap>=6.25&&gap<=9.75&&Math.abs(flush)<=2);
    assert(Math.abs(gap-8)<.3&&Math.abs(flush)<.9);
  }
});

for(const sign of [-1,1])test('Phase 2 '+(sign===1?'L':'R')+' rack visual indexes along roof glass edge',()=>{
  const pane=fitVertices('sunroof','roof'),marks=fitVertices('sunroof','satin').filter(p=>sign*p[2]>0);
  assert.equal(marks.length,24);
  const edge=Array.from({length:97},(_,i)=>{
    const x=-140+1540*i/96;
    return pane.filter(p=>Math.abs(p[0]-x)<5).sort((a,b)=>sign*(b[2]-a[2]))[0];
  });
  assert(edge.every(Boolean));
  const arc=[0];
  for(let i=1;i<edge.length;i++)arc.push(arc.at(-1)+length(sub(edge[i],edge[i-1])));
  for(const [front,target] of [[true,227],[false,412]]){
    const group=marks.filter(p=>front?p[0]<630:p[0]>630);
    assert.equal(group.length,12);
    const mark=group.reduce((a,b)=>a.map((x,k)=>x+b[k]/group.length),[0,0,0]);
    let best={error:Infinity,station:0};
    for(let i=1;i<edge.length;i++){
      const d=sub(edge[i],edge[i-1]),t=Math.max(0,Math.min(1,dot(sub(mark,edge[i-1]),d)/dot(d,d)));
      const error=length(sub(mark,edge[i-1].map((x,k)=>x+d[k]*t)));
      if(error<best.error)best={error,station:arc[i-1]+length(d)*t};
    }
    const measured=front?best.station:arc.at(-1)-best.station;
    console.log('Phase 2 rack',sign,front?'front':'rear',measured.toFixed(2),'mm');
    assert(Math.abs(measured-target)<2&&best.error<8);
  }
});

// Cast surfaces are checked directly in the exported mesh, independent of
// the guide's service poses and collision-plate fixture coordinates.
test('Rear casting carries the forward window, raised motor deck and both fork ends',()=>{
  const deck=fitVertices('shell_rear_floor','cast');
  assert(!deck.some(([x,y,z])=>x>728&&x<1010&&Math.abs(z)<510),'front opening');
  assert(!deck.some(([x,y,z])=>x>1830&&Math.abs(z)<280),'fork opening');
  const top=deck.filter(([x,y,z])=>x>1490&&x<1740&&Math.abs(z)<305);
  assert(top.length>100&&top.every(p=>p[1]>boxes.rear_inverter_lid.max[1]&&p[1]<boxes.cargo.min[1]),'deck between drive and cargo');
  for(const sign of [-1,1])assert(deck.some(([x,y,z])=>x>2075&&sign*z>460&&y>575),'rail end plate');
});
test('Each illustrated A sill has three hollow cells and 4.5 mm outer wall',()=>{
  for(const [side,sign] of [['l',1],['r',-1]]){
    const sill=fitVertices('rocker_'+side,'cast');
    for(const end of [-1051,1063]){
      const outline=sill.filter(p=>Math.abs(p[0]-end)<.01);
      const z=[...new Set(outline.map(p=>sign*p[2]))].sort((a,b)=>a-b);
      for(const d of [752,757,789,793,822,826,861.5,866])assert(z.includes(d),side+' wall at '+d);
      assert.equal(z.at(-1)-861.5,4.5);
    }
  }
});
test('Rear pressed spring bowls align with both coils and retain a center aperture',()=>{
  for(const [side,sign] of [['rl',1],['rr',-1]]){
    const seat=[1542,267.7,sign*507.3];
    const support=fitVertices(side+'_links','satin'),coil=fitVertices(side+'_spring','steel');
    const radius=p=>Math.hypot(p[0]-seat[0],p[2]-seat[2]);
    assert(support.filter(p=>Math.abs(radius(p)-34)<.05&&Math.abs(p[1]-seat[1]+13)<.05).length>=40);
    assert(!support.some(p=>radius(p)<33&&Math.abs(p[1]-seat[1])<35),'open spring pocket');
    assert(coil.some(p=>radius(p)<1&&Math.abs(p[1]-seat[1]-8)<2),'coil centered on seat');
  }
});

test('Phase 3 keeps symmetric track, wheelbase and staggered crown on all tires',()=>{
  for(const axle of ['f','r']){
    assert(Math.abs(center(axle+'l_tire',2)-center(axle+'r_tire',2)-1636)<.1);
    for(const side of ['l','r']){
      const key=axle+side+'_tire',mid=[center(key,0),center(key,1),center(key,2)];
      const tire=fitVertices(key,'rubber');
      const crown=tire.filter(p=>Math.abs(p[2]-mid[2])<.02);
      const radius=p=>Math.hypot(p[0]-mid[0],p[1]-mid[1]);
      assert(crown.filter(p=>Math.abs(radius(p)-356.05)<.02).length>=80,'full-height center blocks');
      assert(crown.filter(p=>radius(p)>348&&radius(p)<349).length>=80,'transverse grooves');
      assert(Math.abs(center('r'+side+'_tire',0)-center('f'+side+'_tire',0)-2890)<.1);
    }
  }
});
test('Phase 3 rear closure tucks into the shoulders and the left wheelhouse meets the sill loom',()=>{
  const closure=boxes.shell_rear_closure;
  assert(closure.min[2]>-750&&closure.max[2]<750);
  const loom=fitVertices('rocker_l','black'),pass=fitVertices('shell_front_wheelhouse_l','black');
  const near=p=>Math.hypot(p[0]+991,p[1]-446,p[2]-767)<12;
  assert(loom.some(near)&&pass.some(near),'wheelhouse to sill interface');
  assert(loom.some(p=>p[0]>900)&&loom.some(p=>p[1]>460),'rear branch and B-pillar tap');
});

test('Front support fasteners and rear shear plate shoulders match both subframe seats',()=>{
  const washers=fitVertices('packTray','chrome'),shoulders=fitVertices('packTray','cast');
  const onCircle=(pts,x,y,z,r)=>pts.filter(p=>Math.abs(p[1]-y)<.01&&Math.abs(Math.hypot(p[0]-x,p[2]-z)-r)<.01).length>=12;
  for(const s of [-1,1]){
    for(const [x,z] of [[966,341],[963,466],...([303,362,406,465].map(z=>[-964,z]))]){
      assert(onCircle(washers,x,169,z*s,13),'support fastener '+[x,z*s]);
    }
    for(const [id,x] of [['front_cradle',-1106],['rear_cradle',1106]]){
      assert(onCircle(washers,x,169,s*381,19),'shared washer '+id);
      assert(onCircle(shoulders,x,234,s*381,22),'subframe joint shoulder '+id);
      assert(fitVertices(id,'cast').some(p=>Math.abs(p[1]-234)<.01&&Math.hypot(p[0]-x,p[2]-s*381)<14.01),'shared mount '+id);
    }
  }
  assert.equal(boxes.packTray.min[1],167);
});

test('NACS carrier has three bosses and the eight coolant ports face the manifold',()=>{
  // The carrier can move and turn with the rear quarter. Count its three
  // chrome hex faces by mesh topology, independent of their final pose.
  const bossIds=new Set();
  for(const part of sections.filter(p=>p.key==='inlet'&&p.finish==='chrome')){
    const groups=new Map();
    for(let i=part.start;i<part.start+part.count;i+=3){
      const tri=[words[i],words[i+1],words[i+2]];
      for(const id of tri){
        if(!groups.has(id))groups.set(id,new Set());
        for(const v of tri)groups.get(id).add(v);
      }
    }
    const visited=new Set();
    for(const id of groups.keys())if(!visited.has(id)){
      const component=new Set([id]);
      for(const v of component){visited.add(v);for(const u of groups.get(v))component.add(u);}
      if(component.size===7)bossIds.add(id);
    }
  }
  assert.equal(bossIds.size,6,'three 6-sided fasteners, two faces per boss');
  const ports=fitVertices('octovalve','rubber');
  for(const dx of [-58,-20,18,56])for(const dy of [-26,26])
    assert(ports.some(p=>Math.abs(p[2]-308.5)<.01&&Math.abs(p[0]+1140-dx)<16&&Math.abs(p[1]-665-dy)<17),'port '+[dx,dy]);
  const frame=fitVertices('radiatorFan','black').filter(p=>Math.abs(p[0]+1918)<.01);
  assert(frame.filter(p=>Math.abs(Math.hypot(p[1]-501,p[2])-161)<.01).length>=90,'open fan throat');
});

test('Both long tubes drop clear of the RH sill and separate away from the battery',()=>{
  const delta=key=>sections.find(s=>s.key===key).offset;
  const [dx,dy,dz]=delta('rearLoop'),[,ry,rz]=delta('rocker_r');
  assert(dx===0 && dy<0 && dz<rz && rz<0);
  // Check the swept 16 mm tube envelopes against the inner lower corner
  // of the sill extrusion. The pack's RH wall starts at Z -723.
  for(let step=0;step<=100;step++){
    const t=step/100, e=t*t*(3-2*t), z=-739+e*dz;
    assert(z+8 < -723+e*delta('packTray')[2]);
    for(const y of [242,261]){
      const clearZ=Math.max(0,z-(-752+e*rz)),clearY=Math.max(0,252+e*ry-(y+e*dy));
      assert(Math.hypot(clearZ,clearY)>8,'tube at '+y+' and spread '+t);
    }
  }
});
test('The 3DU example routes both clipped long tubes on vehicle right through separate converter fittings',()=>{
  const lines=fitVertices('rearLoop','blue'),pcs=fitVertices('pcs','steel');
  for(const y of [242,261])for(const end of [-965,965]){
    assert(lines.filter(([x,h,z])=>Math.abs(x-end)<.01&&Math.abs(Math.hypot(h-y,z+739)-8)<.01).length>=12);
  }
  for(const z of [-332,-202]){
    assert(lines.filter(p=>Math.abs(length(sub(p,[1014,356,z]))-8)<.05).length>=10);
    assert(pcs.filter(p=>Math.abs(length(sub(p,[1014,356,z]))-13)<.05).length>=12);
  }
  for(const [side,s,r] of [['front',-1,10],['rear',1,8]]){
    const hose=fitVertices(side+'Loop','blue'),coupling=fitVertices(side+'_inverter','steel');
    for(const z of [-264,-162]){
      const P=[s*1499,395,z];
      assert(hose.filter(p=>Math.abs(length(sub(p,P))-r)<.05).length>=10,side+' hose '+z);
      assert(coupling.filter(p=>Math.abs(length(sub(p,P))-r)<.05).length>=12,side+' neck '+z);
    }
  }
});
test('Distinct center-ski HV branches leave opposite rear sockets and stay clear of the cover',()=>{
  assert(paths.front[0][0]>900&&paths.front[0][2]>0&&paths.front.at(-1)[0]<-1400);
  for(const [key,sign] of [['frontHV',1],['compressorHV',-1]]){
    const harness=fitVertices(key,'orange');
    assert(harness.some(([x,y,z])=>x>980&&y>225&&z*sign>100));
    const run=harness.filter(p=>Math.abs(p[0])<800);
    assert(run.length>200&&run.every(([x,y,z])=>y>174&&y<196&&z*sign>14&&z*sign<65),key+' center passage');
  }
});
test('Four depicted modules carry individual sensing boards and separate signal dashes',()=>{
  for(const [i,z] of [-507,-177,177,507].entries()){
    const board=fitVertices('module'+(i+1),'blue');
    assert(board.some(p=>Math.abs(p[0]-524)<48&&Math.abs(p[2]-z)<32&&p[1]>276));
    assert(fitVertices('moduleBus','amber').some(p=>Math.abs(p[0]-563)<15&&Math.abs(p[2]-z)<3));
  }
});

test('Phase 4 closed door and lid hardware, guide travel and neutral return',()=>{
  function on(key,finish,p,r,tol=.08){
    assert(fitVertices(key,finish).some(v=>Math.abs(length(sub(v,p))-r)<tol),key+' seat '+p);
  }
  const cycle=Array.from({length:41},(_,i)=>1-Math.abs(20-i)/20);
  for(const front of [true,false])for(const s of [1,-1]){
    const id=s===1?'l':'r',side=id.toUpperCase();
    const body='shell_'+(front?'hinge_':'center_')+id,door=(front?'frontDoor':'rearDoor')+side;
    const {at,heights,anchor,guide}=doorMount(front,s);
    for(const h of heights){
      on(body,'chrome',at(0,h+26),6);
      on(door,'cast',at(0,h+12),12);
    }
    // EX18-24: independent glass capture points. Front-specific tilt pad.
    const feet=fitVertices(door,'glass');
    for(const x of front?[-686,42]:[406,892]){
      const foot=feet.filter(p=>Math.abs(p[0]-x)<1);
      assert(foot.length>=5&&Math.max(...foot.map(v=>v[1]))-Math.min(...foot.map(v=>v[1]))>55);
    }
    if(front)on(door,'chrome',[-655,457,s*819],8);

    const {foot,head,pin}=lidMount(front,s),barrel=front?244:335;
    const parent=front?body:'shell_rear_quarter_'+id,lid=front?'hood':'deck';
    const closed=support(foot,head,barrel);
    on(parent,'black',closed.exit,front?12:17);
    on(lid,'chrome',closed.exit,front?6:10);
    on(parent,'chrome',[pin[0],pin[1],pin[2]+s*20],6);
    const blade=length(sub(at(136,704,-11),anchor));
    // Component-level fixture, not an assertion about production opening
    // angles or any multi-link lid. Exercise a door check at a trial 30
    // degrees and each strut through a separate 60 mm bench stroke.
    let last;
    for(const f of cycle){
      const q=f*Math.PI/6,dx=guide[0]-at(0,0)[0],dz=s*(guide[2]-at(0,0)[2]);
      const moved=at(dx*Math.cos(q)-dz*Math.sin(q),704,dx*Math.sin(q)+dz*Math.cos(q));
      const d=length(sub(moved,anchor)),remaining=blade-d;
      assert(remaining>20&&remaining<121);
      const slide=support(foot,[head[0],head[1]+60*f,head[2]],barrel);
      assert(Math.abs(length(sub(slide.exit,foot))-barrel)<.001);
      assert(slide.span>=closed.span&&slide.span<2*barrel);
      last=[slide.span,d];
    }
    assert.deepEqual(last,[closed.span,length(sub(guide,anchor))]);
  }
});

test('Phase 4 roof arc and painted panels have a continuous, single outer skin',()=>{
  const screen=fitVertices('screenFront','glass');
  for(const [x,y] of [[-1082,1135],[-681,1360],[-393,1478],[-152,1548]]){
    assert(screen.some(v=>Math.abs(v[0]-x)<6&&Math.abs(v[1]-y)<4&&Math.abs(v[2])<1));
  }
  for(const side of ['L','R'])for(const which of ['frontDoor','rearDoor']){
    const door=fitVertices(which+side,'paint');
    assert.equal(door.length,85*83);
    for(const p of door)assert(Math.abs(p[2])>830,'door skin clearance');
  }
});

test('Phase 4 cabin aperture, rear upholstery and paired windshield sight lines',()=>{
  // Two-sided intersections, independent of shading, visibility or LOD.
  // These are assembly checks on the illustrative axes, not a field of view.
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const point=i=>[points[6*words[i]],points[6*words[i]+1],points[6*words[i]+2]];
  function opticalFrame(key,expected,axis){
    const glass=fitVertices(key,'glass');
    const eye=[0,1,2].map(i=>{
      const p=glass.map(v=>v[i]);return (Math.min(...p)+Math.max(...p))/2;
    });
    const {optic:n,offset}=sections.find(s=>s.key===key);
    assert(length(sub(n,unit(axis)))<1e-5&&length(sub(eye,expected))<.05,key+' registered glass center and direction');
    const up=unit(cross(n,[0,0,1])),side=cross(n,up);
    function first(h=0,w=0){
      const src=eye.map((x,k)=>x+h*up[k]+w*side[k]);
      const dst=src.map((x,k)=>x+1500*n[k]);
      let mm=Infinity,hit;
      for(const s of sections){
        const box=boxes[s.key];
        if(s.key===key||src.some((v,k)=>box.min[k]>Math.max(v,dst[k])||box.max[k]<Math.min(v,dst[k])))continue;
        for(let i=s.start;i<s.start+s.count;i+=3){
          const a=point(i),ab=sub(point(i+1),a),ac=sub(point(i+2),a);
          const d=cross(n,ac),det=dot(ab,d);
          if(Math.abs(det)<1e-7)continue;
          const delta=sub(src,a),u=dot(delta,d)/det;
          if(u< -1e-7||u>1.0000001)continue;
          const e=cross(delta,ab),v=dot(n,e)/det;
          if(v< -1e-7||u+v>1.0000001)continue;
          const t=dot(ac,e)/det;
          if(t>1e-7&&t<mm&&t<=1500){mm=t;hit=s;}
        }
      }
      return {key:hit?.key,finish:hit?.finish,mm};
    }
    return {first,offset};
  }
  const cabin=opticalFrame('cabinCam',[-216.27,1428.22,0],[1,-.31,0]);
  for(const h of [-4,0,4])for(const w of [-4,0,4]){
    const hit=cabin.first(h,w);
    assert.equal(hit.key,'seatRear','cabin ray '+h+','+w+' blocked by '+hit.key);
    assert(hit.mm>1200&&hit.mm<1450);
  }
  // A missing shroud would also pass all nine rays. Check the return wall.
  for(const [h,w] of [[11,0],[-11,0],[0,11],[0,-11]]){
    const rim=cabin.first(h,w);
    assert.equal(rim.key,'windCamCover');
    assert(rim.mm>1.8&&rim.mm<10,'physical return around the lens');
  }
  const lifts=[1,-1].map(s=>{
    const cam=opticalFrame('windCam'+(s>0?'L':'R'),[-409.86,1385.29,45*s],[-1,.22,0]);
    const hit=cam.first();
    assert.equal(hit.key,'screenFront');
    assert.equal(hit.finish,'glass');
    return cam.offset;
  });
  assert.deepEqual(lifts[0],lifts[1],'the two optical heads travel together');
  const rear=opticalFrame('rearCam',[2413.39,1105.42,0],[1,-.42,0]);
  for(const h of [-4,0,4])for(const w of [-4,0,4])
    assert.equal(rear.first(h,w).key,undefined,'unobstructed liftgate lens');
});

// Project a two-sided triangle along axis k. Used for interior sightlines
// and the local depth of the curved lamp receiver. All coordinates in mm.
function outerDepth(rows,k,u,v,sign=1){
  const m=(k+1)%3,n=(k+2)%3;
  let depth=-Infinity;
  for(const s of rows)for(let j=s.start;j<s.start+s.count;j+=3){
    const a=6*words[j],b=6*words[j+1],c=6*words[j+2];
    const bx=points[b+m]-points[a+m],by=points[b+n]-points[a+n];
    const cx=points[c+m]-points[a+m],cy=points[c+n]-points[a+n];
    const det=bx*cy-by*cx;
    if(Math.abs(det)<1e-8)continue;
    const x=u-points[a+m],y=v-points[a+n];
    const l=(x*cy-y*cx)/det,r=(bx*y-by*x)/det;
    if(Math.min(l,r,1-l-r)<-1e-7)continue;
    depth=Math.max(depth,sign*((1-l-r)*points[a+k]+l*points[b+k]+r*points[c+k]));
  }
  return depth;
}

test('Phase 5 arch returns shield the cabin in assembled Vehicle',()=>{
  for(const [side,s] of [['L',1],['R',-1]]){
    for(const [panel,targets] of [
      ['fender',[[-1763,528],[-1557,714],[-1537,710],[-1305,706],[-1065,216]]],
      ['quarter',[[1085,368],[1445,740],[1085,372],[1060,212]]]
    ]){
      const rows=sections.filter(r=>r.key===panel+side&&['black','rubber'].includes(r.finish));
      for(const [x,y] of targets)assert(outerDepth(rows,2,x,y,s)>540,panel+side+' open at '+x+','+y);
    }
  }
});

test('Formed inner splash guards close the tower behind each upper spoke opening',()=>{
  for(const [side,s] of [['l',1],['r',-1]]){
    for(const [axle,targets,min,max] of [
      ['front',[[-1570,610],[-1485,630],[-1425,570]],390,440],
      ['rear',[[1290,591],[1445,582],[1500,560]],480,560]
    ]){
      const key=axle+'_rail_'+side;
      const rows=sections.filter(r=>r.key===key&&r.finish==='rubber');
      for(const [x,y] of targets){
        const depth=outerDepth(rows,2,x,y,s);
        assert(depth>min&&depth<max,key+' inner return at '+x+','+y);
      }
      const panel=fitVertices(key,'rubber').map(p=>s*p[2]);
      assert(Math.max(...panel)-Math.min(...panel)>12,key+' formed edges');
    }
  }
});

test('Phase 5 door cut follows the arch and shares one seam with each adjacent panel',()=>{
  for(const side of ['L','R']){
    const painted=k=>new Set(fitVertices(k+side,'paint').map(p=>p.join(',')));
    const front=painted('frontDoor'),quarter=painted('quarter'),door=fitVertices('rearDoor'+side,'paint');
    assert.equal(door.filter(p=>front.has(p.join(','))).length,83);
    assert.equal(door.filter(p=>quarter.has(p.join(','))).length,34);
    const aft=y=>Math.max(...door.filter(p=>Math.abs(p[1]-y)<8).map(p=>p[0]));
    assert(aft(350)<1040&&aft(650)>1140&&aft(750)>1280&&aft(1000)>1320&&aft(1159)<1300);
    const faces=k=>{
      const out=new Set();
      for(const r of sections.filter(r=>r.key===k+side&&r.finish==='black'))
        for(let j=r.start;j<r.start+r.count;j+=3)
          out.add([0,1,2].map(i=>points.subarray(6*words[j+i],6*words[j+i]+3).join(',')).sort().join('|'));
      return out;
    };
    const first=faces('frontDoor'),second=faces('rearDoor');
    assert(first.size&&second.size&&![...first].some(f=>second.has(f)),'duplicate black seam triangles');
  }
});

test('Raised letters sit on the illuminated receiver below the concealed emitter',()=>{
  const rows=sections.filter(r=>r.key==='rearBar'&&r.finish==='red');
  const light=Math.min(...fitVertices('rearBar','tail').map(p=>p[1]));
  const letters=fitVertices('rearBar','satin').filter(p=>p[1]<light);
  const centers=new Set();
  for(const [x,y,z] of letters){
    const relief=x-outerDepth(rows,0,y,z);
    assert(relief>-.95&&relief<4.1,'stroke must meet the local receiver face');
    centers.add(Math.round(z/112));
  }
  assert.deepEqual([...centers].sort((a,b)=>a-b),[-2,-1,0,1,2]);
  assert(letters.length>500&&Math.max(...letters.map(p=>p[1]))<light-10);
});

test('Rear lamp source faces into the reflector and sits behind the brow',()=>{
  const brow=sections.filter(s=>s.key==='rearBar'&&s.finish==='black');
  const led=sections.find(s=>s.key==='rearBar'&&s.finish==='tail');
  const ids=new Set(words.subarray(led.start,led.start+led.count));
  assert(ids.size>=600);
  // These are component projections, excluding the separate corner
  // modules. Do not treat the five-foot marketing figure as a datum.
  const width=finish=>{
    const z=fitVertices('rearBar',finish).map(p=>p[2]);
    return Math.max(...z)-Math.min(...z);
  };
  // Project the source, reflecting panel and independent liftgate
  // carrier separately. The curved wing housings are excluded here.
  assert(width('tail')>1381&&width('tail')<1386);
  assert(width('red')>1435&&width('red')<1440);
  assert(width('black')>1472&&width('black')<1477);
  assert(width('glass')>1471&&width('glass')<1476);
  const receiver=sections.filter(s=>s.key==='rearBar'&&s.finish==='red');
  for(const z of [-20,-10,0,10,20])for(let y=1075;y<1092;y++){
    const face=outerDepth(receiver,0,y,z);
    if(Number.isFinite(face))assert(outerDepth(brow,0,y,z)>face,'camera sill leak');
  }
  for(const id of ids){
    const [x,y,z,nx,ny]=points.subarray(6*id,6*id+5);
    assert(ny<-.83&&nx<0,'source emission axis');
    assert(outerDepth(brow,0,y,z)>x+1,'no exposed emitter at '+[y,z]);
  }
});

test('Liftgate optics meet the independent smoked returns on both sides',()=>{
  // Cut each triangulated surface at the same four world heights.
  const edge=(key,finish,y,side,outer=true)=>{
    let result;
    for(const r of sections.filter(s=>s.key===key&&s.finish===finish))
      for(let j=r.start;j<r.start+r.count;j+=3)for(let i=0;i<3;i++){
        const a=6*words[j+i],b=6*words[j+(i+1)%3];
        const t=(y-points[a+1])/(points[b+1]-points[a+1]);
        if(!(t>=0&&t<=1))continue;
        const x=points[a]+t*(points[b]-points[a]);
        const z=(points[a+2]+t*(points[b+2]-points[a+2]))*side;
        if(z>0&&(!result||(outer?z>result.z:z<result.z)))result={x,z};
      }
    assert(result,key+' '+finish+' missing at '+y);
    return result;
  };
  for(const [lamp,side] of [['rearLightL',1],['rearLightR',-1]]){
    for(const y of [992,1010,1055,1090]){
      const a=edge('rearBar','black',y,side),b=edge(lamp,'black',y,side,false);
      assert(b.z-a.z>.4&&b.z-a.z<3,'independent hatch seam at '+y);
      assert(Math.abs(b.x-a.x)<6,'longitudinal carrier/wing step at '+y);
      if(y<1060){
        const face=edge('rearBar','red',y,side);
        assert(a.z-face.z>10&&a.z-face.z<26,'curved end radius at '+y);
      }
    }
    const shelf=fitVertices('rearBar','chrome').filter(p=>side*p[2]>410&&p[1]<980);
    const z=shelf.map(p=>side*p[2]);
    assert(Math.max(...z)-Math.min(...z)>180,'continuous lower return');
  }
});

test('Three independent front guides light through a diffuser and an outer lens',()=>{
  const layers=['black','led','white','glass'].map(f=>sections.filter(s=>s.key==='frontLightbar'&&s.finish===f));
  const groove=fitVertices('frontLightbar','steel');
  assert(groove.length>500&&groove.every(p=>Math.abs(p[2])>600),
    'two tip prisms with an uninterrupted center');
  const ridge=fitVertices('frontLightbar','chrome');
  for(const sign of [-1,1]){
    const arm=ridge.filter(p=>sign*p[2]>590);
    assert(arm.length>500,'formed inner and outer lands');
    const tip=arm.filter(p=>p[0]>-2050);
    assert(tip.length>60,'swept end bevels');
    const height=tip.map(p=>p[1]);
    assert(Math.max(...height)-Math.min(...height)>20,'lens section depth');
  }
  const light=layers[1][0],edges=new Map();
  const root=i=>{while(edges.has(i)&&edges.get(i)!==i)i=edges.get(i);return i};
  for(let i=light.start;i<light.start+light.count;i+=3){
    const [a,b,c]=[0,1,2].map(k=>root(words[i+k]));
    edges.set(a,a);edges.set(b,a);edges.set(c,a);
  }
  const spans=new Map();
  for(const id of edges.keys()){
    const key=root(id),z=points[6*id+2],r=spans.get(key)??[Infinity,-Infinity];
    spans.set(key,[Math.min(r[0],z),Math.max(r[1],z)]);
  }
  const parts=[...spans.values()].sort(([a],[b])=>a-b);
  assert.equal(parts.length,3);
  assert(parts[1][0]<-490&&parts[1][1]>490&&parts[0][1]<parts[1][0]&&parts[2][0]>parts[1][1]);
  const full=parts[2][1]-parts[0][0],fraction=(parts[1][1]-parts[1][0])/full;
  assert(full>1660&&full<1700&&fraction>.58&&fraction<.62);
  assert(Math.abs(parts[2][0]+parts[0][1])<.05,'mirrored front joints');
  const led=fitVertices('frontLightbar','led');
  for(const z of [-720,-600,-480,-250,0,250,480,600,720]){
    const near=led.filter(p=>Math.abs(p[2]-z)<10).map(p=>p[1]);
    const y=(Math.max(...near)+Math.min(...near))/2;
    const [back,chip,guide,lens]=layers.map(r=>outerDepth(r,0,y,z,-1));
    assert(Number.isFinite(back)&&chip>back+1&&guide>chip+2&&lens>guide+1,'front lamp stack at '+z);
  }
});

test('Hood crown rolls smoothly into the nose with one recessed shut line per side',()=>{
  const paint=fitVertices('hood','paint'),trim=fitVertices('hood','black');
  const rows=Array.from(new Set(paint.map(p=>p[0]))).filter(x=>x< -1140);
  assert(rows.length>=50);
  for(const x of rows){
    const line=paint.filter(p=>p[0]===x);
    const center=line.find(p=>p[2]===0);
    assert(center&&Math.max(...line.map(p=>p[1]))-center[1]<4,'dished hood at '+x);
    for(const sign of [-1,1]){
      const edge=trim.filter(p=>p[0]===x&&sign*p[2]>500).sort((a,b)=>a[2]-b[2]);
      assert.equal(edge.length,5);
      const a=edge[0],b=edge[4];
      assert(Math.abs(b[2]-a[2]-2.8)<.02,'fine die gap at '+x);
      assert(edge[2][1]<(a[1]+b[1])/2-1,'raised seam at '+x);
      for(const end of [a,b])assert(line.some(p=>length(sub(p,end))<.02),'open seam at '+x);
    }
  }
  const cap=fitVertices('nose','paint').filter(([x,y,z])=>x< -2090&&y>750&&z===0);
  const hood=paint.filter(p=>p[2]===0).sort((a,b)=>a[0]-b[0]);
  const nose=cap.sort((a,b)=>b[0]-a[0])[0],join=hood[0],next=hood.find(p=>p[0]>join[0]);
  const slope=(a,b)=>(b[1]-a[1])/(b[0]-a[0]);
  assert(slope(nose,join)>.3&&Math.abs(slope(nose,join)-slope(join,next))<.03);
});

test('Backlight tapers independently and follows the bowed liftgate edge',()=>{
  const roof=fitVertices('screenRear','roof');
  const edges=x=>Math.max(...roof.filter(p=>Math.abs(p[0]-x)<8).map(p=>Math.abs(p[2])));
  const tip=z=>Math.max(...roof.filter(p=>Math.abs(p[2]-z)<13).map(p=>p[0]));
  assert(edges(1403)>edges(1850)&&edges(1850)>edges(2100));
  assert(tip(0)>2210&&tip(0)<2260);
  for(const z of [-480,480])assert(tip(z)>2090&&tip(z)<tip(0)-80);
});

test('Phase 5 panoramic pane narrows toward a supported backlight',()=>{
  // Overhead photos 22/05-06 constrain the direction of taper. Their
  // projected pixel widths are not calibrated transverse distances.
  const pane=fitVertices('sunroof','roof');
  const halfSpan=(x,s)=>Math.max(...pane.filter(p=>Math.abs(p[0]-x)<10).map(p=>s*p[2]));
  for(const [side,s] of [['l',1],['r',-1]]){
    const half=[0,530,800,1030,1240].map(x=>halfSpan(x,s));
    assert(half.every((w,i)=>Number.isFinite(w)&&(!i||w<half[i-1])),'roof taper '+side);
    assert(Math.abs(half.at(-1)-halfSpan(1240,-s))<.01,'matching left and right edges');
    const rail=fitVertices('shell_roof_'+side,'steel').filter(([x])=>x>1000&&x<1450);
    assert(rail.length&&rail.every(([x,,z])=>s*z<halfSpan(Math.min(x,1394),s)+35),'support behind rail '+side);
  }
});

test('3DU access: three fixed phases, two cover retainers and a clear extraction path',()=>{
  for(const [side,s] of [['front',-1],['rear',1]]){
    const base=side+'_inverter',lid=base+'_lid';
    const offset=key=>sections.find(q=>q.key===key).offset;
    const lift=offset(lid).map((v,i)=>v-offset(base)[i]);
    const ring=(key,finish,u,v,r,z=-97)=>fitVertices(key,finish).filter(([X,Y,Z])=>
      Math.abs(Y-356.05-v)<.01&&Math.abs(Math.hypot(X-s*(1445+u),Z-z)-r)<.01);
    assert.equal(fitVertices(lid,'copper').length,0,'cover carries seals only');
    assert(lift[1]>18);
    for(const u of [196,236,276]){
      const tip=u===236?141:145;
      assert(ring(base,'copper',u,133.2,12).length>=24,'landing '+side+u);
      assert(ring(base,'steel',u,138,7).length>=6,'recessed phase screw');
      assert(ring(base,'cast',u,159,13).length>=32,'open bore');
      assert(ring(lid,'orange',u,tip,9).length>=24,'hollow seal');
      for(const v of [150,156])assert(ring(lid,'rubber',u,v,11).length>=24,'paired sealing rings');
      // Relative offsets govern the lid-to-inverter motion, not the absolute
      // displacement of either assembly. Bound the entire insertion stroke.
      const drift=(159-tip)*Math.hypot(lift[0],lift[2])/lift[1];
      assert(tip>138&&11+drift<13,'plug clears lug and bore during withdrawal');
    }
    const heads=fitVertices(lid,'steel').filter(([x,y,z])=>z>-114&&Math.abs(y-526.05)<.01);
    assert(heads.length&&heads.every(([x])=>[216,256].some(u=>Math.abs(s*x-1445-u)<6)));
    for(const u of [216,256])assert(ring(lid,'steel',u,170,5.5).length>=6,'two retainers');
    for(const z of [-207,-173])assert(fitVertices(base,'orange').some(([x,y,t])=>
      Math.abs(s*x-1432.5)<.01&&Math.abs(Math.hypot(y-471.7,t-z)-15)<.01),'DC input pair');
  }
});

test('Stationary drive oil seats and wound stator clear the rotating shaft assembly',()=>{
  for(const [side,s,mid,half] of [['front',-1,174,72],['rear',1,192,90]]){
    const key=side+'_case',parts=sections.filter(q=>q.key.startsWith(side+'_'));
    assert(parts.filter(q=>['case','stator','windings','inverter','inverter_lid']
      .includes(q.key.slice(side.length+1))).every(q=>!q.motion));
    const ring=(finish,u,v,z,r)=>fitVertices(key,finish).filter(([X,Y,Z])=>
      Math.abs(Z-z)<.01&&Math.abs(Math.hypot(X-s*(1445+u),Y-356.05-v)-r)<.01);
    assert(ring('cast',108,-90,147,20).length>=32,'cartridge seat');
    assert(ring('steel',108,-90,145,19.8).length>=32,'cartridge inside bore');
    assert(ring('black',108,-90,155,26).length>=32,'pump cap');
    assert(ring('black',46,-101,136,26).length>=32,'separate oil filter');
    const radii=slug=>parts.filter(q=>q.key===side+'_'+slug).flatMap(q=>
      fitVertices(q.key,q.finish).filter(p=>Math.abs(p[2]-mid)<half+.01)
        .map(([x,y])=>Math.hypot(x-s*1688,y-356.05)));
    const rotor=radii('rotor'),stator=radii('stator'),coils=radii('windings');
    assert(rotor.length&&stator.length&&coils.length);
    assert(Math.min(...stator,...coils)-Math.max(...rotor)>1.3,'modeled swept air gap');
  }
});

test('Module telemetry reaches the controller through paired bay entries and seated signal plugs',()=>{
  const data=fitVertices('moduleBus','amber'),ports=fitVertices('packHVC','white');
  for(const [i,z] of [199,238,277,316].entries()){
    const y=336+i*5;
    assert(data.some(p=>Math.abs(p[0]-618)<.01&&Math.hypot(p[1]-y,p[2]-z)<1.71));
    assert(ports.some(p=>Math.abs(p[0]-618)<.01&&Math.abs(p[1]-y)<5.01&&Math.abs(p[2]-z)<8.51));
    const x=604+(i%2?4:-4),entry=(i<2?-258:258)+(i%2?3:-3);
    assert(data.some(p=>p[1]>307&&p[1]<320&&Math.hypot(p[0]-x,p[2]-entry)<1.71));
  }
  for(const s of [-1,1]){
    const seat=fitVertices('ancillaryBay','rubber').filter(([x,y,z])=>
      Math.abs(Math.hypot(x-604,z-s*258)-7.5)<.01&&Math.abs(y-319)<.01);
    assert(seat.length>=24,'RH/LH harness seats');
  }
  for(const [key,x,y,z] of [['pyroDisconnect',658,361,133],['currentShunt',721,361,133],['fastContactor',810,365,301]]){
    assert(fitVertices(key,'white').some(([X,Y,Z])=>Math.hypot(X-x,Y-y,Z-z)<14),key+' plug');
    assert(fitVertices(key,'rubber').some(([X,Y,Z])=>Math.hypot(X-x,Y-y,Z-z)<5),key+' signal wire');
  }
});

// Phase 4, BO-26/30. Sample actual indexed face interiors on the mating
// plane. A bounding-box overlap or coincident center alone cannot pass.
function phase4Seat(key,finish,center,axis,radius){
  const a=(axis+1)%3,b=(axis+2)%3;
  const samples=Array.from({length:12},(_,i)=>[radius*Math.cos((i+.3)*Math.PI/6),radius*Math.sin((i+.3)*Math.PI/6)]);
  const found=new Set();
  for(const s of sections.filter(s=>s.key===key&&s.finish===finish)){
    for(let i=s.start;i<s.start+s.count;i+=3){
      const t=Array.from({length:3},(_,j)=>words[i+j]*6);
      if(t.some(v=>Math.abs(points[v+axis]-center[axis])>.002))continue;
      const xy=t.map(v=>[points[v+a]-center[a],points[v+b]-center[b]]);
      const cross=([x,y],[u,v],[l,m])=>(u-x)*(m-y)-(v-y)*(l-x);
      if(Math.abs(cross(...xy))<1e-6)continue;
      samples.forEach((p,k)=>{
        const d=xy.map((v,j)=>cross(v,xy[(j+1)%3],p));
        if(d.every(x=>x>=-1e-4)||d.every(x=>x<=1e-4))found.add(k);
      });
    }
  }
  assert.equal(found.size,samples.length,key+' contact on '+center);
}
for(const front of [true,false])test('Phase 4 '+(front?'front damper':'rear upright')+' stabilizer studs and torsion response',()=>{
  const bar=front?'front_antiroll':'rear_antiroll',sign=front?-1:1;
  const steel=fitVertices(bar,'steel'),rubber=fitVertices(bar,'rubber');
  const offset=key=>sections.find(s=>s.key===key).offset;
  const responses=[];
  for(const k of [-1,1]){
    const id=(front?'f':'r')+(k>0?'l':'r'),carrier=id+(front?'_damper':'_knuckle');
    const base=front?[-1504,291,k*512]:[1579,286,k*614];
    const tip=front?[-1449,430,k*512]:[1575,407,k*614];
    const face=[...tip.slice(0,2),k*(front?542:644)],foot=[...base.slice(0,2),k*(front?528:597)];
    phase4Seat(carrier,front?'satin':'cast',face,2,10);
    phase4Seat(bar,'steel',face,2,10);
    phase4Seat(bar,'satin',foot,2,10);
    phase4Seat(bar,'steel',foot,2,10);
    const pivot=[sign*1755,201,k*376];
    assert(rubber.filter(p=>Math.abs(Math.hypot(p[0]-pivot[0],p[1]-pivot[1])-(front?13:11))<.002&&Math.abs(Math.abs(p[2]-pivot[2])-20)<.002).length>=48);
    assert(length(sub(offset(bar),offset(carrier)))>100,'link must separate from carrier');
    const [lower,upper]=[base,tip].map(q=>steel.find(p=>length(sub(p,q))<.002));
    assert(lower&&upper,'missing rod end at socket');
    // Illustration only. Translate the carrier vertically, solve the two
    // circles for the rigid arm and end link, and retain the neutral branch.
    // These displacements do not assert Tesla travel, compliance or rates.
    const arm=sub(lower,pivot),r=Math.hypot(arm[0],arm[1]),l=length(sub(upper,lower));
    const solve=dy=>{
      const [x,y]=sub(upper,pivot),d=Math.hypot(x,y+dy);
      const a=Math.atan2(y+dy,x)-Math.atan2(arm[1],arm[0]);
      const theta=a+sign*Math.acos((d*d+r*r-l*l)/(2*d*r));
      const [u,v]=[arm[0]*Math.cos(theta)-arm[1]*Math.sin(theta),arm[0]*Math.sin(theta)+arm[1]*Math.cos(theta)];
      assert(Math.abs(Math.hypot(x-u,y+dy-v)-l)<.001,'link length under displacement');
      return theta;
    };
    assert(Math.abs(solve(0))<.0001);
    responses.push([solve(15),solve(-15)]);
  }
  assert(Math.abs(responses[0][0]-responses[1][0])<.0001,'equal motion');
  assert(Math.abs(responses[0][0])>.01,'single wheel twists bar');
  assert(responses[0][0]*responses[1][1]<0,'opposed displacements');
});
test('Phase 4 six tower seats, nested front rails and one-piece rear casting',()=>{
  const offset=key=>sections.find(s=>s.key===key).offset;
  const casting=offset('shell_rear_floor');
  for(const [side,k] of [['l',1],['r',-1]]){
    const rail='front_rail_'+side;
    for(const [dx,z] of [[-44,469],[44,469],[16,576]]){
      const p=[-1390+dx,854,z*k];
      phase4Seat(rail,'cast',p,1,10);
      phase4Seat('front_tower_brace','steel',p,1,10);
    }
    assert.equal((offset('front_rail_outer_'+side)[2]-offset(rail)[2])*k,190);
    assert.deepEqual(offset('shell_rear_cast_web_'+side),casting);
    assert.deepEqual(offset('rear_rail_'+side),casting);
  }
  for(const key of ['rear_cradle','packTray'])assert.notDeepEqual(offset(key),casting);
});

test('Cabin: two contoured cargo boards, central liftgate notch and clear split',()=>{
  const top=fitVertices('cargo','fabric').filter(p=>Math.abs(p[1]-649)<.01&&Math.abs(p[2])<=455.01);
  const middle=top.filter(p=>Math.abs(p[2])<.01).map(p=>p[0]);
  assert(middle.some(x=>Math.abs(x-1580)<.01)&&middle.some(x=>Math.abs(x-1586)<.01),'two independent board edges');
  assert.equal(Math.max(...middle),2120);
  for(const sign of [-1,1]){
    assert(top.some(([x,,z])=>x>2135&&sign*z>65),'curved shoulders either side of the liftgate pull');
    assert(top.some(([x,,z])=>Math.abs(x-1367)<.1&&Math.abs(z*sign-434)<.1),'front panel neck at the wheelhouse');
  }
});

test('Cabin: screen separated from end module, ports below louvres, both seat controls',()=>{
  const ports=fitVertices('console','rubber').filter(([x,y])=>x>410&&y<470);
  // Beyond the console casting (410.5 mm), measure both banks of fins.
  const slats=fitVertices('console','satin').filter(([x,y])=>x>411&&y>485);
  assert(slats.length&&ports.length);
  assert(Math.max(...slats.map(p=>p[1]))<boxes.rearTouch.min[1]);
  for(const side of [-1,1]){
    for(const row of [494,506,518,530])
      assert(slats.some(([,y,z])=>Math.abs(row-y)<2.2&&side*z>96),'louvre row '+row);
    assert(ports.some(p=>p[2]*side>25),'paired rear ports');
    const switches=fitVertices('seatFront'+(side>0?'L':'R'),'satin');
    assert(switches.some(([x,y,z])=>x<0&&y>480&&y<520&&side*z>633),'outboard seat adjustment rocker');
    assert(fitVertices('instrumentPanel','rubber').some(([x,y,z])=>x<-890&&y<770&&side*z>200),'duct inlet ring');
  }
});
