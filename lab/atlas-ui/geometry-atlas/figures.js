import {additionalFigures} from './figure-library.js';

const TAU = 2 * Math.PI;
const input = (key, label, value, min, max) => ({key, label, value, min, max, step: 0.01});
const grid = (nu, nv, sample, periodicV) => {
 const points = [], edges = [];
 for (let i=0;i<=nu;i++) for (let j=0;j<=nv;j++) {
  const k=points.length;
  points.push(sample(TAU*i/nu, j/nv));
  if(i && !(periodicV && j===nv)) edges.push([k-nv-1,k]);
  if(j && i<nu) edges.push([k-1,k]);
 }
 return {points,edges};
};
const fmt=n=>Number(n.toFixed(4));
const defaults=figure=>Object.fromEntries(figure.parameters.map(p=>[p.key,p.value]));
function normalize(figure, values, changed){
 const params=Object.fromEntries(figure.parameters.map(p=>{
  const v=Number(values[p.key]);
  const candidate=Number.isFinite(v)?v:p.value;
  const stepped=p.min+Math.round((candidate-p.min)/p.step)*p.step;
  return [p.key,fmt(Math.min(p.max,Math.max(p.min,stepped)))];
 }));
 if(figure.id==='torus'&&params.r>params.R-.05){
  if(changed==='r')params.R=fmt(Math.min(3,params.r+.05));
  else params.r=fmt(params.R-.05);
 }
 if(figure.id==='mobius'&&params.w>params.R-.05){
  if(changed==='w')params.R=fmt(Math.min(3,params.w+.05));
  else params.w=fmt(params.R-.05);
 }
 figure.adjust?.(params,changed);
 return params;
}
const bipyramidFaces=[[0,1,4],[1,2,4],[2,3,4],[3,0,4],[1,0,5],[2,1,5],[3,2,5],[0,3,5]];
const bipyramidEdges=[[0,1],[1,2],[2,3],[3,0],...[4,5].flatMap(t=>[0,1,2,3].map(i=>[i,t]))];
const torusSample=({R,r},u,v)=>[(R+r*Math.cos(v))*Math.cos(u),(R+r*Math.cos(v))*Math.sin(u),r*Math.sin(v)];
const mobiusSample=({R},u,t)=>[(R+t*Math.cos(u/2))*Math.cos(u),(R+t*Math.cos(u/2))*Math.sin(u),t*Math.sin(u/2)];
const rows=(...pairs)=>pairs;
const figures=[
 {
  id:'bipyramid',number:'01',name:'Bipyramid',category:'Polyhedron',
  definition:'A square bipyramid joins two congruent pyramids along their square bases. The common square lies inside the solid, leaving eight triangular faces on the boundary. Varying the apex height stretches the solid along its symmetry axis while keeping its equatorial edges fixed. At the regular-octahedron ratio, its triangular faces become equilateral.',
  parameters:[input('a','Base edge a',2,.5,3),input('h','Half-height h',1.25,.25,2.5)],
  domain:'a, h > 0. Coordinates use a right-handed frame, with Z as the height axis. Lengths are in model units.',
  formulas:[['vertices','6'],['height','2h'],['V','2a²h / 3'],['A','4a√(h² + a² / 4)']],
  generateGeometry:({a,h})=>({points:[[-a/2,-a/2,0],[a/2,-a/2,0],[a/2,a/2,0],[-a/2,a/2,0],[0,0,h],[0,0,-h]],edges:bipyramidEdges,faces:bipyramidFaces}),
  calculateProperties:({a,h})=>rows(['Vertices',6],['Edges',12],['Faces',8],['Total height',fmt(2*h)+' u'],['Surface area',fmt(4*a*Math.hypot(h,a/2))+' u²'],['Volume',fmt(2*a*a*h/3)+' u³'])
 },
 {
  id:'torus',number:'05',name:'Torus',category:'Parametric surface',
  definition:'A ring torus is the surface traced by revolving a circle about an axis in its plane that does not intersect the circle. The major radius locates the center of the generating circle, while the minor radius sets the tube thickness. Both angular directions are periodic, and the closed, orientable surface has genus one.',
  parameters:[input('R','Major radius R',1.65,.45,3),input('r','Minor radius r',.62,.15,1.5)],
  domain:'u and v ∈ [0, 2π), in radians. R > r > 0. Radii are in model units.',
  formulas:[['x','(R + r cos v) cos u'],['y','(R + r cos v) sin u'],['z','r sin v'],['A','4π²Rr'],['V','2π²Rr²']],
  generateGeometry:(p,lod)=>grid(lod?64:32,lod?28:14,(u,t)=>torusSample(p,u,TAU*t),true),
  calculateProperties:({R,r})=>rows(['Major radius',fmt(R)+' u'],['Minor radius',fmt(r)+' u'],['Genus',1],['Orientable','Yes'],['Surface area',fmt(4*Math.PI**2*R*r)+' u²'],['Volume',fmt(2*Math.PI**2*R*r*r)+' u³'])
 },
 {
  id:'mobius',number:'07',name:'Möbius Strip',category:'Non-orientable surface',
  definition:'A Möbius strip joins the ends of a band after a half twist. Following a surface normal through one circuit reverses its direction, so a single global orientation is impossible. The two long edges of the original band form one continuous boundary. Here a circular centerline and a constant half-width define a smooth model of that construction.',
  parameters:[input('R','Centerline radius R',1.65,.45,3),input('w','Half-width w',.55,.15,1.35)],
  domain:'u ∈ [0, 2π], in radians. t ∈ [−w, w]. The seam identifies (0, t) with (2π, −t). R > w > 0.',
  formulas:[['x','(R + t cos(u/2)) cos u'],['y','(R + t cos(u/2)) sin u'],['z','t sin(u/2)'],['dA','√((R + t cos(u/2))² + t²/4) du dt']],
  generateGeometry:(p,lod)=>grid(lod?80:44,lod?16:8,(u,t)=>mobiusSample(p,u,p.w*(2*t-1)),false),
  calculateProperties:({R,w})=>{
   let area=0;
   for(let i=0;i<96;i++){
    const c=Math.cos(Math.PI*(i+.5)/96);
    for(let j=0;j<32;j++){const t=w*(2*(j+.5)/32-1);area+=Math.hypot(R+t*c,t/2);}
   }
   return rows(['Width',fmt(2*w)+' u'],['Centerline length',fmt(TAU*R)+' u'],['Boundary components',1],['Orientable','No'],['Surface area (numerical)',fmt(area*TAU/96*2*w/32)+' u²']);
  }
 }
];
function generateCode(id, lang, params){
 const {a,h,R,r,w}=params;
 if(id==='bipyramid'){
  const points='[(-a/2,-a/2,0), (a/2,-a/2,0), (a/2,a/2,0), (-a/2,a/2,0), (0,0,h), (0,0,-h)]';
  if(lang==='python')return `a, h = ${a}, ${h}
points = ${points}
faces = ${JSON.stringify(bipyramidFaces)}
print(points, faces)`;
  if(lang==='vex')return `// Detail Wrangle (once), empty input. Z is height.
float a = ${a}, h = ${h};
vector pos[] = array(set(-a/2,-a/2,0),set(a/2,-a/2,0),
  set(a/2,a/2,0),set(-a/2,a/2,0),set(0,0,h),set(0,0,-h));
int pts[];
foreach (vector p; pos) append(pts,addpoint(0,p));
int ids[] = {${bipyramidFaces.flat().join(', ')}};
for (int i=0; i<len(ids); i+=3)
  addprim(0,"poly",pts[ids[i]],pts[ids[i+1]],pts[ids[i+2]]);`;
  return `// UE Custom Expression. Input: VertexIndex (float, 0–5).
// Output: Float3. Returns one position, not a mesh.
float a = ${a}, h = ${h};
uint i = (uint)clamp(VertexIndex, 0.0, 5.0);
if (i > 3) return float3(0, 0, i == 4 ? h : -h);
return float3((i == 1 || i == 2) ? a/2 : -a/2, i >= 2 ? a/2 : -a/2, 0);`;
 }
 const torus=id==='torus', param=torus?'v':'t', radial=torus?'R + r * cos(v)':'R + t * cos(u/2)', z=torus?'r * sin(v)':'t * sin(u/2)';
 if(lang==='python')return `from math import sin, cos, tau
R, ${torus?'r':'w'} = ${R}, ${torus?r:w}

def sample(u, ${param}):
    rho = ${radial}
    return rho * cos(u), rho * sin(u), ${z}

nu, nv = 64, 24
points = [sample(tau*i/nu, ${torus?'tau*j/nv':'w*(2*j/nv-1)'})
          for i in range(nu+1) for j in range(nv+1)]
faces = [(i*(nv+1)+j, (i+1)*(nv+1)+j,
          (i+1)*(nv+1)+j+1, i*(nv+1)+j+1)
         for i in range(nu) for j in range(nv)]
# Seams coincide geometrically; this sample leaves seam vertices unwelded.
print(len(points), len(faces))`;
 if(lang==='vex')return `// Point Wrangle on a grid with UV stored as a point attribute.
// UV.x runs around the centerline. UV.y runs across the surface.
float R = ${R}, ${torus?'r':'w'} = ${torus?r:w};
float u = 6.28318530718*v@uv.x;
float ${param} = ${torus?'6.28318530718*v@uv.y':'w*(2*v@uv.y-1)'};
float rho = ${radial};
@P = set(rho*cos(u),rho*sin(u),${z});`;
 return `// UE Custom Expression. Input: UV (float2), Output: Float3.
// UV is in [0,1]². Returns a sampled position, not a mesh.
float R = ${R}, ${torus?'r':'w'} = ${torus?r:w};
float u = 6.28318530718 * UV.x;
float ${param} = ${torus?'6.28318530718 * UV.y':'w * (2 * UV.y - 1)'};
float rho = ${radial};
return float3(rho * cos(u), rho * sin(u), ${z});`;
}
for(const figure of figures)figure.generateCode=(lang,params)=>generateCode(figure.id,lang,params);
figures.push(...additionalFigures);
figures.sort((a,b)=>Number(a.number)-Number(b.number));
export {figures,defaults,normalize,TAU};
