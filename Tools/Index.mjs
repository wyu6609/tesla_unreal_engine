import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const json=name=>JSON.parse(readFileSync(new URL('../Content/Flux/Data/'+name,import.meta.url),'utf8'));
const {sections}=json('Car.json');
const catalog=new Map();
for(const part of sections){
  const {id,key,name,description}=part;
  if(catalog.has(key))assert.deepEqual(catalog.get(key),{id,key,name,description},key);
  catalog.set(key,{id,key,name,description});
}
const groups=[
  ['structure','Structure','Chassis & brakes','Axles'],
  ['suspension','Suspension and steering','Chassis & brakes','Axles'],
  ['wheels','Wheels and brakes','Cutaway','Axles'],
  ['pack','Battery pack','Battery pack','Energy'],
  ['charging','Charging','Charging','Energy'],
  ['hv','Power and control electronics','Cutaway','Energy'],
  ['thermal','Thermal management','Thermal system','Energy'],
  ['front','Front drive unit','Front motor','Axles'],
  ['rear','Rear drive unit','Rear motor','Axles'],
  ['sensors','Cameras and sensing','Cameras & AI','Vision'],
  ['cabin','Interior','Interior','Body'],
  ['body','Body and glazing','Overview','Body']
];
const lines=['# Model Y component guide','',
  'Use the links below to find a system, or search this page for a component name. The descriptions match the viewer. Each row represents a selectable assembly and can include several materials.','',
  'Start with the suggested view. Use **Overview** and **Explode** to reach covers and outer surfaces hidden in a cutaway. Click a part, then press **F** to inspect it.','',
  'These are descriptive names for the educational model. They do not identify replacement parts or prescribe service procedures.','',
  '| System | Start in | Assemblies |','| --- | --- | ---: |'];
const details=[];
const cell=s=>s.replaceAll('|','&#124;').replaceAll('\n',' ');
let count=0;
for(const [id,title,view,doc] of groups){
  const entries=Array.from(catalog.values()).filter(p=>p.id===id).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  assert(entries.length,id);
  count+=entries.length;
  lines.push('| ['+title+'](#'+title.toLowerCase().replaceAll(' ','-')+') | '+view+' | '+entries.length+' |');
  details.push('','## '+title,'','[Reference notes and limits]('+doc+'.md) · [All systems](#model-y-component-guide)','',
    '| Assembly | Function |','| --- | --- |');
  for(const {name,description} of entries)details.push('| '+cell(name)+' | '+cell(description)+' |');
}
assert.equal(count,catalog.size);
const md=[...lines,'| **Total** | | **'+count+'** |',...details,''].join('\n');
const dest=new URL('../Docs/Components.md',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(dest,'utf8').replaceAll('\r\n','\n'),md,'Run node Tools/Index.mjs after exporting.');
else writeFileSync(dest,md);
console.log(count+' assemblies in '+groups.length+' groups');
