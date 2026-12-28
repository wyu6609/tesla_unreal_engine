import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../Content/Flux/Data/'+name,import.meta.url));
const {vertices,indices,sections,paths}=JSON.parse(read('Car.json'));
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
  assert.equal(ui.length,166);assert.equal(new Set(ui.map(r=>r[0])).size,ui.length);
  assert(ui.every(r=>r.length===5&&r.every(s=>typeof s==='string'&&s.trim())));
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
