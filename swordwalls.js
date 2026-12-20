// Spell rays need only the nearest distance. Group adjacent triangles in
// local space once, without changing the render index or touching other rays.
const swordWalls=(()=>{
 const trees=new WeakMap(),v=V(),a=V(),b=V(),c=V(),hit=V(),end=V();
 const inverse=new G.Matrix4(),local=new G.Ray(),segment=new G.Box3(),sphere=new G.Sphere(),fallback=[];
 function build(m){
  const g=m.geometry;
  if(!g||trees.has(g)||Array.isArray(m.material)||m.isInstancedMesh||m.isSkinnedMesh||
     m.raycast!==G.Mesh.prototype.raycast||g.morphAttributes.position||g.drawRange.start!==0||
     g.drawRange.count!==Infinity)return;
  const pos=g.attributes.position,idx=g.index?.array,n=idx?idx.length:pos.count;
  if(n<3*96)return;
  // Model exporters keep nearby faces together. Bound small runs, then
  // collect neighbouring boxes in eight-way branches with no per-ray sorting.
  let nodes=[];
  for(let start=0;start<n;start+=72){
   const stop=min(n,start+72),box=new G.Box3();
   for(let i=start;i<stop;i++)box.expandByPoint(v.fromBufferAttribute(pos,idx?idx[i]:i));
   nodes.push({box,start,stop})
  }
  while(nodes.length>1){
   const parent=[];
   for(let i=0;i<nodes.length;i+=8){
    const children=nodes.slice(i,i+8),box=new G.Box3();
    for(const node of children)box.union(node.box);
    parent.push({box,children})
   }
   nodes=parent
  }
  trees.set(g,nodes[0])
 }
 function visit(node,pos,idx,side,best){
  if(!node.box.intersectsBox(segment)||!local.intersectsBox(node.box))return best;
  if(node.children){
   for(const child of node.children)best=visit(child,pos,idx,side,best);
   return best
  }
  for(let i=node.start;i<node.stop;i+=3){
   a.fromBufferAttribute(pos,idx?idx[i]:i);
   b.fromBufferAttribute(pos,idx?idx[i+1]:i+1);
   c.fromBufferAttribute(pos,idx?idx[i+2]:i+2);
   const pt=side===G.BackSide?local.intersectTriangle(c,b,a,true,hit):
    local.intersectTriangle(a,b,c,side!==G.DoubleSide,hit);
   if(pt){
    const d=local.origin.distanceToSquared(pt);
    if(d>=nearSq&&d<best)best=d
   }
  }
  return best
 }
 let nearSq=0;
 function nearest(ray,meshes){
  const world=ray.ray;
  let closest=Infinity;
  for(const m of meshes){
   if(!m.layers.test(ray.layers))continue;
   const g=m.geometry,tree=trees.get(g),limit=min(closest,ray.far);
   if(!g.boundingSphere)g.computeBoundingSphere();
   sphere.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
   const r=sphere.radius+limit;
   if(sphere.center.distanceToSquared(world.origin)>r*r||!world.intersectsSphere(sphere))continue;
   if(!tree){
    fallback.length=0;m.raycast(ray,fallback);
    for(const h of fallback)closest=min(closest,h.distance);
    continue
   }
   inverse.copy(m.matrixWorld).invert();
   local.copy(world).applyMatrix4(inverse);
   world.at(limit,end).applyMatrix4(inverse);
   segment.makeEmpty().expandByPoint(local.origin).expandByPoint(end).expandByScalar(1e-6);
   const factor=local.origin.distanceTo(end)/limit;
   nearSq=(ray.near*factor)**2;
   const best=visit(tree,g.attributes.position,g.index?.array,m.material.side,Infinity);
   if(best<Infinity){
    const d=sqrt(best)/factor;
    if(d<=limit)closest=d
   }
  }
  return closest
 }
 return {build,nearest}
})();
