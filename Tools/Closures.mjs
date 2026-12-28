// Local illustrative registration in mm, shared by the outer panels and BIW.
// CL 01-41 identify which pieces articulate, not production pivot coordinates.
export function doorMount(front,sign){
  const x=front?-877:252,z=front?856:865,at=(dx,y,dz=0)=>[x+dx,y,sign*(z+dz)];
  return {at,heights:front?[565,934]:[588,974],
    anchor:at(-26,704,-11),guide:at(50,704,-11),boot:at(-27,817,-13),socket:at(43,786,-10)};
}
export function lidMount(front,sign){
  const p=(x,y,z)=>[x,y,z*sign];
  return front ? {
    pin:p(-1115,1007,706),body:p(-1163,917,697),leaf:p(-1236,1015,693),
    foot:p(-1180,905,653),head:p(-1582,949,637)
  } : {
    pin:p(1435,1410,495),body:p(1393,1408,495),leaf:p(1508,1397,495),
    foot:p(2063,952,706),head:p(1636,1309,651)
  };
}
// Closed centerline of a telescopic support. Its two pieces overlap internally.
// Recompute the direction and rod exposure from the two sockets for every pose.
export function support(foot,head,length){
  const span=Math.hypot(...head.map((x,i)=>x-foot[i]));
  if(!(span>length)) throw RangeError('Support bottomed out');
  const at=d=>foot.map((x,i)=>x+(head[i]-x)*d/span);
  return {span,at,exit:at(length)};
}
