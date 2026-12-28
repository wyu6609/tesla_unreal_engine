import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../Content/Flux/Data/'+file,import.meta.url));
test('Only formed light surfaces carry complete, normalized optical coordinates',()=>{
  const {sections,vertices,indices}=JSON.parse(read('Car.json'));
  const data=read('Car.bin');
  const index=new Uint32Array(data.buffer,data.byteOffset+24*vertices,indices);
  const faces=sections.filter(s=>s.light);
  assert.deepEqual(faces.map(s=>s.key+'/'+s.finish).sort(),['frontLightbar/white','rearBar/red']);
  for(const s of faces){
    const uv=Buffer.from(s.light.uv,'base64');
    assert.equal(uv.length%2,0);
    const used=new Set(), levels=new Set(), ends=new Set();
    for(let j=s.start;j<s.start+s.count;j++){
      const id=index[j]-s.light.first;
      assert(id>=0&&id<uv.length/2,s.key+' missing optical coordinates');
      used.add(id);
      ends.add(uv[id*2]);
      levels.add(uv[id*2+1]);
    }
    assert.equal(used.size,uv.length/2);
    assert(ends.has(0)&&ends.has(255)&&levels.has(0)&&levels.has(255));
    assert(levels.size>=(s.key==='rearBar'?33:17));
  }
});

test('Translated voice tracks retain the same synchronized stereo score throughout all ten chapters',()=>{
  // Each original spoken track is dual mono. Its left-minus-right signal
  // isolates the existing stereo bed without using words as a level proxy.
  const frames=48000*180;
  const reference=new Int32Array(frames);
  for(const [k,locale] of ['zh','hi','bn-BD','cmn'].entries()){
    const wav=read('Tour.'+locale+'.wav');
    let start=12;
    while(start+8<=wav.length&&wav.toString('ascii',start,start+4)!=='data'){
      const size=wav.readUInt32LE(start+4);
      start+=8+size+(size%2);
    }
    assert.equal(wav.length-start-8,frames*4);
    const samples=new Int16Array(wav.buffer,wav.byteOffset+start+8,frames*2);
    let peak=0,mismatch=0;
    for(let chapter=0;chapter<10;chapter++){
      let side=0;
      for(let j=chapter*frames/10;j<(chapter+1)*frames/10;j++){
        const a=samples[j*2],b=samples[j*2+1],difference=a-b;
        if(!k)reference[j]=difference;
        else if(reference[j]!==difference)mismatch++;
        peak=Math.max(peak,Math.abs(a),Math.abs(b));
        side+=difference*difference;
      }
      assert(Math.sqrt(side/(frames/10))>20,locale+' missing music in chapter '+(chapter+1));
    }
    assert.equal(mismatch,0,locale+' has a different music level or alignment');
    assert(peak<32767,locale+' clipped');
  }
});
