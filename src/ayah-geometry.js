// Geometry helpers. All coordinates are measured in the exact source image pixel grid.
export function clientToImagePoint(clientX,clientY,rect,width,height) {
  if(!rect||width<=0||height<=0||rect.width<=0||rect.height<=0) return null;
  if(clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom) return null;
  return {x:(clientX-rect.left)*width/rect.width,y:(clientY-rect.top)*height/rect.height};
}
export function pointInPolygon(x,y,points) {
  if(!Array.isArray(points)||points.length<3) return false;
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const a=points[i],b=points[j];
    const crosses=((a.y>y)!==(b.y>y)) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x;
    if(crosses) inside=!inside;
  }
  return inside;
}
export function findAyahAt(page,x,y) {
  if(!page?.ayahs) return null;
  const hits=page.ayahs.filter(a=>(a.segments||[]).some(poly=>pointInPolygon(x,y,poly.points)));
  hits.sort((a,b)=>(a.bbox?.width*a.bbox?.height||Infinity)-(b.bbox?.width*b.bbox?.height||Infinity));
  return hits[0]||null;
}
