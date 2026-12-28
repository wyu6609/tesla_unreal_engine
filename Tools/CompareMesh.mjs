// Deterministic orthographic inspection of the exported Juniper triangle mesh.
// Usage: node Tools/CompareMesh.mjs INPUT_DIR OUTPUT_DIR
// Render both revisions with this same script. Neither camera scale nor lighting
// is derived from the individual mesh, so displaced geometry stays displaced.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { endianness } from 'node:os';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const [input, output] = process.argv.slice(2);
assert(input && output && resolve(input) !== resolve(output),
  'Usage: node Tools/CompareMesh.mjs <Car.bin and Car.json folder> <separate output folder>');
assert.equal(endianness(), 'LE', 'The exported mesh is little endian');
const raw = readFileSync(join(input, 'Car.bin'));
const json = readFileSync(join(input, 'Car.json'));
const {vertices, indices, sections} = JSON.parse(json);
assert(Number.isSafeInteger(vertices) && vertices > 0 && Number.isSafeInteger(indices) && indices % 3 === 0);
assert.equal(raw.length, vertices*24 + indices*4, 'Unexpected mesh byte length');
const points = new Float32Array(raw.buffer, raw.byteOffset, vertices*6);
const faces = new Uint32Array(raw.buffer, raw.byteOffset + vertices*24, indices);
assert(points.every(Number.isFinite) && faces.every(i=>i<vertices), 'Invalid positions, normals or indices');
assert(sections.length && sections.length < 65535);
const sectionId = new Uint16Array(vertices);
let end = 0;
for (const [i, s] of sections.entries()) {
  assert(s.start===end && s.count>0 && s.count%3===0 && s.start+s.count<=indices);
  assert(s.offset.length===3 && s.offset.every(Number.isFinite));
  end += s.count;
  // Export.mjs indexes each material section independently.
  for (let j=s.start;j<end;j++) {
    const v=faces[j];
    if (sectionId[v] && sectionId[v]!==i+1) throw Error('Unexpected cross-section vertex '+v);
    sectionId[v]=i+1;
  }
}
assert.equal(end,indices);
mkdirSync(output,{recursive:true});

// Minimal truecolor PNG encoder, using a horizontal difference filter.
const crcTable = Uint32Array.from({length:256},(_,i)=>{
  for(let b=0;b<8;b++)i=i&1 ? 0xedb88320^(i>>>1) : i>>>1;
  return i;
});
function chunk(name, data) {
  const out=Buffer.alloc(data.length+12);
  out.writeUInt32BE(data.length,0); out.write(name,4); data.copy(out,8);
  let crc=0xffffffff;
  for(let i=4;i<out.length-4;i++)crc=crcTable[(crc^out[i])&255]^(crc>>>8);
  out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);
  return out;
}
function savePNG(name, rgb, width, height) {
  const header=Buffer.alloc(13);
  header.writeUInt32BE(width,0); header.writeUInt32BE(height,4);
  header[8]=8; header[9]=2;
  const pitch=width*3, rows=Buffer.alloc((pitch+1)*height);
  for(let y=0;y<height;y++){
    const j=y*pitch, base=j+y;
    rows[base]=1;
    for(let x=0;x<pitch;x++) rows[base+x+1]=rgb[j+x]-(x<3?0:rgb[j+x-3]);
  }
  writeFileSync(join(output,name),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(rows,{level:5})),chunk('IEND',Buffer.alloc(0))
  ]));
}

const unit = v=>{const len=Math.hypot(...v);return v.map(x=>x/len)};
const cross = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// X aft, Y up, Z vehicle left. Width in mm, fixed pixels per view. The
// assembled and exploded pair deliberately share an identical camera.
const center=[61,812,0], reveal=[55,935,0], angle=[-.68,.59,1];
const cameras=[
  ['front',[-1,0,0],2460,1120],
  ['rear',[1,0,0],2460,1120],
  ['left',[0,0,1],5210,600],
  ['right',[0,0,-1],5210,600],
  ['top',[0,1,0],5210,736,center,[0,0,-1]],
  ['underbody',[0,-1,0],5210,736,center,[0,0,1]],
  ['front-three-quarter',[-.87,.39,1],5480,930],
  ['rear-three-quarter',[.87,.39,1],5480,930],
  ['interior',[.52,1,.85],4900,1040,[128,806,0]],
  ['assembled',angle,8050,1136,reveal],
  ['exploded',angle,8050,1136,reveal]
];
// sRGB display approximations and highlight strength. No Unreal material,
// transparency, path tracing or post-processing is involved in this tool.
const materials = {
  paint:[208,215,224,.82], glass:[37,56,73,.87], roof:[30,41,56,.9],
  black:[36,41,48,.26], satin:[135,146,156,.5], chrome:[174,183,192,.96],
  steel:[128,140,150,.54], cast:[153,157,160,.28], rubber:[33,35,39,.08],
  leather:[61,66,73,.21], fabric:[98,104,109,.06], screen:[20,36,51,.58],
  white:[221,226,236,.42], red:[193,40,31,.48], amber:[234,133,21,.56],
  led:[230,243,253,.69], tail:[153,20,24,.63], blue:[32,149,213,.33],
  orange:[242,103,23,.24], copper:[192,103,55,.53]
};
const mats=sections.map(s=>materials[s.finish]??[125,135,145,.3]);
const width=1400, ss=2, W=width*ss, maxHeight=Math.max(...cameras.map(c=>c[3]));
const depth=new Float32Array(W*maxHeight*ss);
const hit=new Uint32Array(depth.length);
const px=new Float32Array(vertices), py=new Float32Array(vertices), pz=new Float32Array(vertices);
const report={width, supersampling:ss, meshSHA256:createHash('sha256').update(raw).digest('hex'),
  metadataSHA256:createHash('sha256').update(json).digest('hex'),views:[]};

// Interpolate only visible pixels in the shading pass. The z-buffer stores
// depth in mm along the view direction and the winning triangle index plus 1.
function rasterize(H, cabinOnly) {
  depth.fill(-Infinity,0,W*H);hit.fill(0,0,W*H);
  for(const s of sections){
    if(cabinOnly && s.id!=='cabin')continue;
    for(let j=s.start,limit=s.start+s.count;j<limit;j+=3){
      const a=faces[j],b=faces[j+1],c=faces[j+2];
      const ax=px[a],ay=py[a],bx=px[b],by=py[b],cx=px[c],cy=py[c];
      const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay, det=abx*acy-aby*acx;
      if(Math.abs(det)<1e-8)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
      if(x0>x1||y0>y1)continue;
      const inv=1/det,ux=acy*inv,uy=-acx*inv,vx=-aby*inv,vy=abx*inv;
      const z=pz[a],dzb=pz[b]-z,dzc=pz[c]-z;
      for(let y=y0;y<=y1;y++){
        let u=(x0-ax)*ux+(y-ay)*uy, v=(x0-ax)*vx+(y-ay)*vy;
        let k=y*W+x0;
        for(let x=x0;x<=x1;x++,k++,u+=ux,v+=vx){
          if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue;
          const d=z+u*dzb+v*dzc;
          if(d>depth[k]){depth[k]=d; hit[k]=j+1;}
        }
      }
    }
  }
}
function softBand(t,r) {
  const u=Math.max(0,1-Math.abs(t)/r);
  return u*u*(3-2*u);
}
function render([name,direction,span,height,focus=center,up=[0,1,0]]) {
  const eye=unit(direction),right=unit(cross(up,eye)),vertical=cross(eye,right);
  const H=height*ss, scale=W/span, explode=name==='exploded'?1:0,cabinOnly=name==='interior';
  for(let i=0;i<vertices;i++){
    if(!sectionId[i])continue;
    const off=sections[sectionId[i]-1].offset;
    const x=points[6*i]-focus[0]+off[0]*explode;
    const y=points[6*i+1]-focus[1]+off[1]*explode;
    const z=points[6*i+2]-focus[2]+off[2]*explode;
    px[i]=(x*right[0]+y*right[1]+z*right[2])*scale+(W-1)/2;
    py[i]=-(x*vertical[0]+y*vertical[1]+z*vertical[2])*scale+(H-1)/2;
    pz[i]=x*eye[0]+y*eye[1]+z*eye[2];
  }
  rasterize(H,cabinOnly);
  const clay=Buffer.alloc(width*height*3),studio=Buffer.alloc(clay.length);
  // Two rings of depth samples darken close intersections. Reject disjoint
  // surfaces and subtract local tangent tilt to avoid painting a flat slope.
  const taps=[];
  for(const mm of [15,48])for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const r=Math.max(1,Math.round(mm*scale));
    taps.push([dx*r+dy*r*W,dx*r/scale,-dy*r/scale]);
  }
  const border=Math.max(1,Math.round(48*scale));
  let left=W,top=H,rgt=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const t=y/height,s=x/width-.5;
    const paper=246-13*t-10*s*s, wall=58-29*t-18*s*s;
    let cr=0,cg=0,cb=0,sr=0,sg=0,sb=0;
    for(let iy=0;iy<ss;iy++)for(let ix=0;ix<ss;ix++){
      const X=x*ss+ix,Y=y*ss+iy,k=Y*W+X;
      const index=hit[k]-1;
      if(index<0){
        cr+=paper;cg+=paper+2;cb+=paper+5;
        sr+=wall;sg+=wall+7;sb+=wall+16;
        continue;
      }
      left=Math.min(left,X);rgt=Math.max(rgt,X);top=Math.min(top,Y);bottom=Math.max(bottom,Y);
      const a=faces[index],b=faces[index+1],c=faces[index+2];
      const abx=px[b]-px[a],aby=py[b]-py[a],acx=px[c]-px[a],acy=py[c]-py[a];
      const inv=1/(abx*acy-aby*acx);
      const u=((X-px[a])*acy-(Y-py[a])*acx)*inv;
      const v=((Y-py[a])*abx-(X-px[a])*aby)*inv,w=1-u-v;
      const nx=w*points[6*a+3]+u*points[6*b+3]+v*points[6*c+3];
      const ny=w*points[6*a+4]+u*points[6*b+4]+v*points[6*c+4];
      const nz=w*points[6*a+5]+u*points[6*b+5]+v*points[6*c+5];
      const view=nx*eye[0]+ny*eye[1]+nz*eye[2];
      const norm=(view<0?-1:1)/Math.max(1e-6,Math.sqrt(nx*nx+ny*ny+nz*nz));
      const N=(nx*right[0]+ny*right[1]+nz*right[2])*norm;
      const V=(nx*vertical[0]+ny*vertical[1]+nz*vertical[2])*norm;
      const F=view*norm;
      let occlusion=0;
      if(X>=border&&Y>=border&&X<W-border&&Y<H-border){
        for(let m=0;m<taps.length;m++){
          const tap=taps[m],dz=depth[k+tap[0]]-depth[k];
          if(dz<=0||dz>185)continue;
          const d=dz*F+tap[1]*N+tap[2]*V;
          if(d>2)occlusion+=Math.min(1,(d-2)/(m<4?13:37))*(1-dz/185);
        }
      }
      const ao=1-.07*occlusion;
      const key=Math.max(0,-.48*N+.72*V+.50*F), fill=Math.max(0,.88*N+.4*V+.24*F);
      const diffuse=(.435+.47*key+.155*fill+.065*V)*ao;
      const gray=206*diffuse+11*(1-F);
      cr+=gray;cg+=gray+2;cb+=gray+5;
      const mat=mats[sectionId[a]-1],gloss=mat[3];
      const rx=2*F*N,ry=2*F*V,rz=2*F*F-1;
      const h=ry+.17*rx+.095*rz;
      const strip=softBand(h-.61,.195)+.44*softBand(h-.34,.046)
        +.65*softBand(rx-.77+.12*ry,.115)+.51*softBand(rx+.81,.098);
      const rim=(1-F)**3;
      const shine=gloss*(strip*87+rim*70+10*ry)*ao;
      const albedo=diffuse*(1-gloss*.32*softBand(h-.07,.17));
      sr+=Math.min(255,Math.max(0,mat[0]*albedo+shine*.92));
      sg+=Math.min(255,Math.max(0,mat[1]*albedo+shine));
      sb+=Math.min(255,Math.max(0,mat[2]*albedo+shine*1.07));
    }
    const i=3*(y*width+x),q=1/(ss*ss);
    clay[i]=Math.round(cr*q);clay[i+1]=Math.round(cg*q);clay[i+2]=Math.round(cb*q);
    studio[i]=Math.round(sr*q);studio[i+1]=Math.round(sg*q);studio[i+2]=Math.round(sb*q);
  }
  assert(rgt>=left && bottom>=top,'No geometry visible: '+name);
  const bounds=[left,top,rgt,bottom].map(n=>Math.floor(n/ss));
  const touchesFrame=left<ss||top<ss||rgt>=W-ss||bottom>=H-ss;
  if(touchesFrame) console.warn('Review framing for',name,bounds);
  savePNG(name+'-clay.png',clay,width,height);
  savePNG(name+'-studio.png',studio,width,height);
  report.views.push({name,direction,up,focus,span_mm:span,height,explode,cabinOnly,bounds,touchesFrame});
  console.log(name,width+'x'+height,'projected box',bounds.join(','));
}
for(const camera of cameras)render(camera);
writeFileSync(join(output,'views.json'),JSON.stringify(report,null,2)+'\n');
