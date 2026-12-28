import * as T from 'three';
import {body} from './Body.mjs';
import {structure} from './Structure.mjs';
import {axles} from './Axles.mjs';
import {energy,paths,thermalPaths} from './Energy.mjs';
import {writeFileSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const base = new URL('../Content/Flux/Data/',import.meta.url);
mkdirSync(base,{recursive:true});
const groups=new Map(), labels=new Map();
const finishes='paint glass roof black satin chrome steel cast rubber leather fabric screen white red amber led tail blue orange copper'.split(' ');
const systems='body cabin sensors structure suspension wheels front rear pack hv charging thermal'.split(' ');

function add(id,key,name,description,mesh,finish,offset,motion='',optic){
  assert(systems.includes(id)&&finishes.includes(finish),[id,finish,key].join('/'));
  assert(['','wheel','rotor','gear'].includes(motion),key+' '+motion);
  const meta={id,key,name,description,offset,motion,optic};
  if(labels.has(key))assert.deepEqual(meta,labels.get(key),key);
  labels.set(key,meta);
  const tag=key+'|'+finish;
  if(!groups.has(tag))groups.set(tag,{...meta,finish,meshes:[]});
  if(!mesh.attributes.normal)mesh.computeVertexNormals();
  groups.get(tag).meshes.push(mesh);
}
for (const build of [body,axles,structure,energy])build(T,add);
const sections=[], data=[], triangles=[];
for(const {meshes,...section} of groups.values()){
  const start=triangles.length;
  const lookup=new Map();
  // Pack optical coordinates separately so the six-float machining and
  // measurement data stays byte compatible. Use the source grid before welding.
  const rearFace=section.key==='rearBar'&&section.finish==='red';
  const frontFace=section.key==='frontLightbar'&&section.finish==='white';
  const light=rearFace||frontFace?[]:null;
  // Index each surface independently. The same position can have several
  // different normals along a machined edge or a stamped panel crease.
  for(const geometry of meshes){
    const {position:p,normal:n}=geometry.attributes;
    const mapped=new Uint32Array(p.count);
    const rows=rearFace?33:17, columns=p.count/rows;
    if(light)assert(Number.isInteger(columns)&&columns>1,'Expected a sampled light surface');
    for(let i=0;i<p.count;i++){
      const v=[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)];
      assert(v.every(Number.isFinite),section.key);
      const hash=v.map((x,k)=>Math.round(x*(k<3?1000:100000))).join(',');
      if(!lookup.has(hash)){
        lookup.set(hash,data.length/6);
        data.push(...v);
        if(light)light.push(Math.round(255*(i%columns)/(columns-1)),Math.round(255*Math.floor(i/columns)/(rows-1)));
      }
      mapped[i]=lookup.get(hash);
    }
    const idx=geometry.index?.array;
    for(let i=0;i<(idx?.length??p.count);i+=3){
      const a=mapped[idx?idx[i]:i],b=mapped[idx?idx[i+1]:i+1],c=mapped[idx?idx[i+2]:i+2];
      assert(a!==undefined&&b!==undefined&&c!==undefined,section.key);
      if(a!==b&&b!==c&&a!==c)triangles.push(a,b,c);
    }
  }
  if(light){
    assert.equal(light.length,lookup.size*2);
    section.light={first:data.length/6-lookup.size,uv:Buffer.from(light).toString('base64')};
  }
  sections.push({...section,start,count:triangles.length-start});
}
const vertices=data.length/6,indices=triangles.length;
const binary=Buffer.concat([Buffer.from(new Float32Array(data).buffer),Buffer.from(new Uint32Array(triangles).buffer)]);
assert(binary.length<100*1024*1024,'mesh exceeds GitHub blob limit');
writeFileSync(new URL('Car.bin',base),binary);
writeFileSync(new URL('Car.json',base),JSON.stringify({vertices,indices,sections,paths,thermalPaths},null,2)+'\n');
console.log({parts:labels.size,sections:sections.length,vertices,triangles:indices/3,bytes:binary.length});
