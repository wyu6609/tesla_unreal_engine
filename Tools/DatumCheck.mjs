
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// These schematic collar centers are modeled features on supporting members.
// The collision plate establishes distances, not actual 3D positions.
const base=new URL('../Content/Flux/Data/',import.meta.url);
const {sections,vertices,indices}=JSON.parse(readFileSync(new URL('Car.json',base)));
const bin=readFileSync(new URL('Car.bin',base)),pos=new Float32Array(bin.buffer,bin.byteOffset,vertices*6),idx=new Uint32Array(bin.buffer,bin.byteOffset+vertices*24,indices);
function ringCenter(key,p,axis,r){
  const sampled=new Set();
  for(const s of sections.filter(s=>s.key===key))for(let j=s.start;j<s.start+s.count;j++){
    const a=Array.from(pos.subarray(idx[j]*6,idx[j]*6+3)),d=a.map((v,k)=>v-p[k]);
    if(Math.abs(Math.abs(d[axis])-3)<.006&&Math.abs(Math.hypot(...d.filter((_,k)=>k!==axis))-r)<.006)sampled.add(a.map(x=>x.toFixed(3)).join(','));
  }
  assert(sampled.size>=32,key+' lacks sampled annular feature '+p);
  const rows=[...sampled].map(s=>s.split(',').map(Number));
  return p.map((_,i)=>(Math.min(...rows.map(r=>r[i]))+Math.max(...rows.map(r=>r[i])))/2);
}
const mirror=p=>[p[0],p[1],-p[2]];
const floorA=[-960,314,720],floorB=[-960+Math.sqrt(2102**2-1440**2),314,720];
const roofA=[-156,1460,580],roofB=[-156+Math.sqrt(1838**2-981**2-41**2),1419,401];
const cowlA=[-913,1000,722.5],cowlB=[-965,1000-Math.sqrt(1472**2-1447**2-52**2),724.5];
const pair=(key,p,axis,r)=>[ringCenter(key,p,axis,r),ringCenter(key,mirror(p),axis,r)];
const ac=()=>[ringCenter('shell_hinge_l',cowlA,0,8),ringCenter('shell_hinge_r',mirror(cowlA),0,8)];
const bc=()=>[ringCenter('shell_hinge_l',cowlB,0,8),ringCenter('shell_hinge_r',mirror(cowlB),0,8)];
const a=pair('shell_floor',floorA,1,9),b=pair('shell_floor',floorB,1,9);
const c=pair('shell_roof_front',roofA,1,9),d=pair('shell_roof_mid',roofB,1,9);
const e=ac(),f=bc();
const checks=[
 ['D07',a[0],a[1],1437,1443],['D08',a[0],b[1],2099,2105],['D09',b[0],b[1],1437,1443],
 ['D35',c[0],c[1],1157,1163],['D36',c[0],d[1],1835,1841],['D37',d[0],d[1],799,805],
 ['D38',e[0],e[1],1442,1448],['D39',f[0],e[1],1469,1475],['D40',f[0],f[1],1446,1452],
];
for(const [id,p,q,min,max] of checks)test(id+' schematic collar span from exported mesh',()=>{
  const span=Math.hypot(...p.map((v,i)=>v-q[i]));
  console.log(id,span.toFixed(3),'mm',JSON.stringify(p),JSON.stringify(q));
  assert(span>=min&&span<=max,id+' '+span);
});
