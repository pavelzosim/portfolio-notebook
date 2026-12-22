const TAU=2*Math.PI;
const {sin,cos,sinh,cosh,asinh,sqrt,hypot}=Math;
const p=(key,label,value,min,max,step=.05)=>({key,label,value,min,max,step});
const fmt=(n,unit='')=>Number(n.toFixed(4))+unit;
const length=n=>fmt(n,' u');
const area=n=>fmt(n,' u²');
const volume=n=>fmt(n,' u³');
const gcd=(a,b)=>b?gcd(b,a%b):a;
const scale=(v,s)=>v.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>scale(a,1/hypot(...a));

function hull(points){
 const faces=new Map();
 for(let i=0;i<points.length-2;i++)for(let j=i+1;j<points.length-1;j++)for(let k=j+1;k<points.length;k++){
  const normal=cross(sub(points[j],points[i]),sub(points[k],points[i]));
  if(hypot(...normal)<1e-9)continue;
  const distances=points.map(point=>dot(normal,sub(point,points[i])));
  if(distances.some(d=>d>1e-8)&&distances.some(d=>d< -1e-8))continue;
  const ids=distances.flatMap((d,id)=>Math.abs(d)<1e-8?[id]:[]);
  const key=ids.join(',');
  if(faces.has(key))continue;
  const center=ids.reduce((sum,id)=>sum.map((v,n)=>v+points[id][n]/ids.length),[0,0,0]);
  const outward=unit(scale(normal,dot(normal,center)<0?-1:1));
  const u=unit(sub(points[ids[0]],center)),v=cross(outward,u);
  ids.sort((a,b)=>angle(a)-angle(b));
  function angle(id){const d=sub(points[id],center);return Math.atan2(dot(d,v),dot(d,u));}
  faces.set(key,ids);
 }
 const edges=new Map();
 for(const face of faces.values())for(let i=0;i<face.length;i++){
  const a=face[i],b=face[(i+1)%face.length],pair=[Math.min(a,b),Math.max(a,b)];
  edges.set(pair.join(','),pair);
 }
 const pairs=[...edges.values()], [a,b]=pairs[0], side=hypot(...sub(points[a],points[b]));
 return {points:points.map(v=>scale(v,1/side)),faces:[...faces.values()],edges:pairs};
}
const phi=(1+sqrt(5))/2;
const tetra=hull([[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]);
const ico=hull([-1,1].flatMap(a=>[-1,1].flatMap(b=>[[0,a,b*phi],[b*phi,0,a],[a,b*phi,0]])));
const dodeca=hull([...[-1,1].flatMap(a=>[-1,1].flatMap(b=>[-1,1].map(c=>[a,b,c]))),...[-1,1].flatMap(a=>[-1,1].flatMap(b=>[[0,a/phi,b*phi],[b*phi,0,a/phi],[a/phi,b*phi,0]]))]);
function polyCode(mesh,a,lang){
 const points=mesh.points.map(v=>v.map(x=>Number(x.toFixed(8))));
 if(lang==='python')return `a = ${a}
unit_vertices = ${JSON.stringify(points)}
faces = ${JSON.stringify(mesh.faces)}
vertices = [tuple(a * c for c in v) for v in unit_vertices]
print(vertices, faces)`;
 if(lang==='vex')return `// Detail Wrangle, run once on empty geometry. Z up.
float a = ${a};
vector unit_vertices[] = array(${points.map(v=>'set('+v.join(', ')+')').join(', ')});
int points[];
foreach (vector v; unit_vertices) append(points, addpoint(0, a*v));
int ids[] = {${mesh.faces.flat().join(', ')}};
int sides = ${mesh.faces[0].length};
for (int i=0; i<len(ids); i+=sides) {
  int face = addprim(0, "poly");
  for (int j=0; j<sides; j++) addvertex(0, face, points[ids[i+j]]);
}`;
 return `// UE Custom Expression. Input: VertexIndex (float). Output: Float3.
// Index into unit-edge vertices. This returns a position, not face topology.
float a = ${a};
float3 vertices[${points.length}] = {${points.map(v=>'float3('+v.join(', ')+')').join(', ')}};
return a * vertices[(int)clamp(VertexIndex, 0.0, ${points.length-1}.0)];`;
}
function solid(id,number,name,definition,mesh,formulas,calc){
 return {id,number,name,category:'Platonic solid',definition,parameters:[p('a','Edge length a',2,.5,3)],
  domain:'a > 0. Lengths are in model units. The model is centered at the origin with a right-handed, Z-up frame.',
  formulas,generateGeometry:({a})=>({...mesh,points:mesh.points.map(v=>scale(v,a))}),
  calculateProperties:({a})=>[['Vertices',mesh.points.length],['Edges',mesh.edges.length],['Faces',mesh.faces.length],...calc(a)],
  generateCode:(lang,{a})=>polyCode(mesh,a,lang)};
}
function samples(sample,nu,nv){
 const points=[],edges=[];
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const k=points.length;
  points.push(sample(i/nu,nv?j/nv:0));
  if(i)edges.push([k-nv-1,k]);
  if(j)edges.push([k-1,k]);
 }
 return {points,edges};
}
function surfaceCode(lang,params,variables,xyz,isCurve,gridSize){
 const [nu,nv]=gridSize;
 const bindings={...params,pi:Math.PI};
 const entries=Object.entries(bindings);
 if(lang==='python')return `from math import sin, cos, sinh, cosh, asinh
${entries.map(([name,value])=>name+' = '+value).join('\n')}

def sample(s, t):
${variables.map(([name,value])=>'    '+name+' = '+value).join('\n')}
    return ${xyz.join(', ')}

n, m = ${nu}, ${isCurve?1:nv}
vertices = [sample(i/n, j/m) for i in range(n+1) for j in ${isCurve?'range(1)':'range(m+1)'}]
${isCurve?'edges = [(i, i+1) for i in range(n)]\nprint(len(vertices), len(edges))':'faces = [(i*(m+1)+j, (i+1)*(m+1)+j, (i+1)*(m+1)+j+1, i*(m+1)+j+1)\n         for i in range(n) for j in range(m)]\nprint(len(vertices), len(faces))'}`;
 const setup=entries.map(([name,value])=>'float '+name+' = '+value+';').join('\n');
 const portable=expression=>expression.replace(/\b(cosh|sinh)\((\w+)\)/g,(_,fn,x)=>'(exp('+x+') '+(fn==='cosh'?'+':'-')+' exp(-'+x+'))*0.5');
 const prepare=variables.map(([name,value])=>'float '+name+' = '+portable(value)+';').join('\n');
 const position=xyz.map(portable).join(', ');
 if(lang==='vex')return `// Point Wrangle. Input: ${isCurve?'polyline with point UV.x from 0 to 1':'grid with point UV covering the unit square'}.
// Suggested input sampling: ${nu} segments${isCurve?'':' × '+nv}.
// Sampled positions are Z-up. Input topology is retained; seams are unwelded.
${setup}
float s = v@uv.x, t = v@uv.y;
${prepare}
@P = set(${position});`;
 return `// UE Custom Expression. Input: UV (float2). Output: Float3.
// UV in [0,1]². This returns a position; the host supplies topology.
${setup}
float s = UV.x, t = UV.y;
${prepare}
return float3(${position});`;
}
function parametric(spec){
 const {sample,vars,xyz,curve=false,counts,bindings}=spec;
 return {...spec,
  generateGeometry:(params,detail)=>{
   const [nu,nv]=counts(detail,params);
   return {...samples((s,t)=>sample(params,s,t),nu,nv),curve};
  },
  generateCode:(lang,params)=>surfaceCode(lang,bindings?bindings(params):params,vars,xyz,curve,counts(1,params)),
 };
}
export const additionalFigures=[
 solid('tetrahedron','02','Tetrahedron',
  'The regular tetrahedron is the simplest Platonic solid. Four equilateral triangles enclose a volume, and every pair of its vertices forms an edge. Three faces meet at each vertex. Its four threefold axes pass through a vertex and the center of the opposite face, making the solid a compact example of rotational symmetry.',
  tetra,[['A','√(3) a²'],['V','√(2) a³ / 12']],a=>[['Surface area',area(sqrt(3)*a*a)],['Volume',volume(sqrt(2)*a**3/12)]]),
 solid('icosahedron','03','Icosahedron',
  'The regular icosahedron is bounded by twenty equilateral triangles, with five triangles meeting at each vertex. Its vertices admit coordinates built from the golden ratio, and its face centers form the vertices of a dual dodecahedron. Scaling the edge length preserves all angles and increases surface area quadratically and enclosed volume cubically.',
  ico,[['A','5√(3) a²'],['V','5(3 + √(5))a³ / 12']],a=>[['Surface area',area(5*sqrt(3)*a*a)],['Volume',volume(5*(3+sqrt(5))*a**3/12)]]),
 solid('dodecahedron','04','Dodecahedron',
  'The regular dodecahedron consists of twelve regular pentagons. Three faces meet at each vertex. The golden ratio appears in the proportions of each pentagon and in a convenient Cartesian construction. Because an icosahedron is its dual, replacing every dodecahedral face with a vertex and every vertex with a face exchanges their counts.',
  dodeca,[['A','3√(25 + 10√(5)) a²'],['V','(15 + 7√(5)) a³ / 4']],a=>[['Surface area',area(3*sqrt(25+10*sqrt(5))*a*a)],['Volume',volume((15+7*sqrt(5))*a**3/4)]]),
 parametric({
  id:'torus-knot',number:'06',name:'Torus Knot',category:'Parametric curve',
  definition:'A torus knot is a closed curve drawn on a ring torus. Its two winding integers specify how often it travels around the central axis and how often it turns around the tube. Coprime integers produce a single component; this viewer keeps the pair coprime and renders the curve without displaying the supporting torus.',
  parameters:[p('p','Major winds p',2,2,7,1),p('q','Minor winds q',3,2,7,1),p('R','Major radius R',1.6,.8,3)],
  adjust:(x,key)=>{if(gcd(x.p,x.q)>1){const variable=key==='p'?'q':'p',fixed=variable==='p'?x.q:x.p;x[variable]=[2,3,4,5,6,7].filter(v=>gcd(v,fixed)===1).sort((a,b)=>Math.abs(a-x[variable])-Math.abs(b-x[variable]))[0];}},
  domain:'u ∈ [0, 2π]. p and q are coprime positive integers. The tube radius is R/3.',
  formulas:[['x','(R + r cos(q u)) cos(p u)'],['y','(R + r cos(q u)) sin(p u)'],['z','r sin(q u)'],['r','R / 3']],
  sample:({p,q,R},s)=>{const u=TAU*s,r=R/3,rho=R+r*cos(q*u);return [rho*cos(p*u),rho*sin(p*u),r*sin(q*u)];},
  bindings:({p,q,R})=>({p,q,R,r:R/3}),vars:[['u','2*pi*s'],['rho','R+r*cos(q*u)']],xyz:['rho*cos(p*u)','rho*sin(p*u)','r*sin(q*u)'],
  curve:true,counts:(lod,p)=>[Math.max(lod?180:96,(p.p+p.q)*(lod?18:10)),0],
  calculateProperties:({p,q,R})=>[['Windings',p+' / '+q],['Components',1],['Tube radius',length(R/3)],['Closed','Yes']]
 }),
 parametric({
  id:'helicoid',number:'08',name:'Helicoid',category:'Minimal surface',
  definition:'A helicoid is formed by rotating a straight ruling about an axis while translating it along that axis. The ruling traces a surface that locally has zero mean curvature. This finite model truncates the ruling and the number of turns; its open edges mark the parameter range rather than boundaries intrinsic to the infinite helicoid.',
  parameters:[p('R','Radius R',1.5,.4,2.5),p('P','Pitch P',1.1,.3,2.5),p('N','Turns N',1.5,.5,2.5,.25)],
  domain:'u ∈ [−πN, πN], v ∈ [−R, R]. P is axial travel per full turn. The patch is open.',
  formulas:[['x','v cos u'],['y','v sin u'],['z','Pu / 2π'],['H','PN']],
  sample:({R,P,N},s,t)=>{const u=Math.PI*N*(2*s-1),v=R*(2*t-1);return [v*cos(u),v*sin(u),P*u/TAU];},
  bindings:({R,P,N})=>({R,pitch:P,N}),vars:[['u','pi*N*(2*s-1)'],['v','R*(2*t-1)']],xyz:['v*cos(u)','v*sin(u)','pitch*u/(2*pi)'],counts:lod=>[lod?76:38,lod?18:9],
  calculateProperties:({R,P,N})=>[['Radius',length(R)],['Axial height',length(P*N)],['Turns',fmt(N)],['Mean curvature','0']]
 }),
 parametric({
  id:'catenoid',number:'09',name:'Catenoid',category:'Minimal surface',
  definition:'A catenoid comes from revolving a catenary around its axis of symmetry. Its narrowest circle, the neck, sits halfway between the two ends of the symmetric patch shown here. The surface has zero mean curvature and models the ideal shape of a stable soap film between sufficiently close coaxial rings.',
  parameters:[p('a','Neck radius a',.9,.3,2),p('H','Height H',2.1,.5,3)],
  domain:'u ∈ [0, 2π], v ∈ [−T, T], T = H/(2a). Both circular boundaries are open.',
  formulas:[['x','a cosh v cos u'],['y','a cosh v sin u'],['z','av'],['A','2πa²(T + sinh(2T)/2)']],
  sample:({a,H},s,t)=>{const u=TAU*s,z=H*(t-.5),rho=a*cosh(z/a);return [rho*cos(u),rho*sin(u),z];},
  vars:[['u','2*pi*s'],['z','H*(t-0.5)'],['rho','a*cosh(z/a)']],xyz:['rho*cos(u)','rho*sin(u)','z'],counts:lod=>[lod?64:32,lod?24:12],
  calculateProperties:({a,H})=>{const T=H/(2*a);return [['Neck radius',length(a)],['End radius',length(a*cosh(T))],['Surface area',area(TAU*a*a*(T+sinh(2*T)/2))],['Mean curvature','0']];}
 }),
 parametric({
  id:'hyperboloid',number:'10',name:'Hyperboloid',category:'Quadric surface',
  definition:'A one-sheet hyperboloid is a connected quadric with elliptical cross sections perpendicular to its main axis. The smallest ellipse lies at the waist. Away from that plane, the sections grow continuously. The full surface is doubly ruled, while this viewer displays a finite open patch centered on its waist.',
  parameters:[p('A','X radius A',1.05,.35,2),p('B','Y radius B',.8,.35,2),p('C','Axial scale C',.9,.3,2),p('H','Height H',2.8,.5,4)],
  domain:'u ∈ [0, 2π], v ∈ [−T,T], T = asinh(H/(2C)). A, B and C are positive.',
  formulas:[['x','A cosh v cos u'],['y','B cosh v sin u'],['z','C sinh v'],['1','x²/A² + y²/B² − z²/C²']],
  sample:({A,B,C,H},s,t)=>{const u=TAU*s,v=asinh(H/(2*C))*(2*t-1);return [A*cosh(v)*cos(u),B*cosh(v)*sin(u),C*sinh(v)];},
  bindings:({A,B,C,H})=>({A,B,C,T:asinh(H/(2*C))}),vars:[['u','2*pi*s'],['v','T*(2*t-1)']],xyz:['A*cosh(v)*cos(u)','B*cosh(v)*sin(u)','C*sinh(v)'],counts:lod=>[lod?64:32,lod?24:12],
  calculateProperties:({A,B,C,H})=>[['Waist semiaxes',length(A)+' × '+length(B)],['Height',length(H)],['Axial domain T',fmt(asinh(H/(2*C)))],['Boundary components',2]]
 }),
 parametric({
  id:'klein-bottle',number:'11',name:'Klein Bottle',category:'Non-orientable surface',
  definition:'A Klein bottle is a closed non-orientable surface. One pair of opposite sides in its rectangular parameter domain is joined with a reversal, so no continuous choice of normal exists. The figure-eight construction shown here is a three-dimensional immersion with self-intersection. The abstract surface has no boundary and does not bound a three-dimensional solid.',
  parameters:[p('scale','Scale S',.65,.25,1.5),p('resolution','Resolution',24,12,48,1)],
  domain:'u, v ∈ [0, 2π]. The seam identifies (0,v) with (2π,−v). Resolution samples the immersion.',
  formulas:[['ρ','3 + cos(u/2) sin v − sin(u/2) sin(2v)'],['x','Sρ cos u'],['y','Sρ sin u'],['z','S(sin(u/2) sin v + cos(u/2) sin(2v))']],
  sample:({scale},s,t)=>{const u=TAU*s,v=TAU*t,rho=3+cos(u/2)*sin(v)-sin(u/2)*sin(2*v);return [scale*rho*cos(u),scale*rho*sin(u),scale*(sin(u/2)*sin(v)+cos(u/2)*sin(2*v))];},
  bindings:({scale})=>({S:scale}),vars:[['u','2*pi*s'],['v','2*pi*t'],['rho','3+cos(u/2)*sin(v)-sin(u/2)*sin(2*v)']],
  xyz:['S*rho*cos(u)','S*rho*sin(u)','S*(sin(u/2)*sin(v)+cos(u/2)*sin(2*v))'],counts:(lod,{resolution:n})=>lod?[2*n,n]:[n,Math.ceil(n/2)],
  calculateProperties:({scale,resolution})=>[['Scale',fmt(scale)],['Expanded grid',2*resolution+' × '+resolution],['Boundary components',0],['Euler characteristic',0],['Orientable','No']]
 }),
 parametric({
  id:'lissajous',number:'12',name:'Lissajous Curve',category:'Parametric curve',
  definition:'A spatial Lissajous curve combines three sinusoidal oscillations along perpendicular axes. Each integer frequency counts oscillations over the same parameter interval; the phase offset changes how the motions line up. Integer frequencies make the displayed curve close. Some settings cause crossings or repeated tracing, with the precise shape depending on frequency ratios and phase.',
  parameters:[p('X','X frequency',3,1,7,1),p('Y','Y frequency',2,1,7,1),p('Z','Z frequency',5,1,7,1),p('D','X phase (rad)',.7,0,6.28,.01)],
  domain:'u ∈ [0, 2π] in radians. X, Y and Z are positive integer frequencies. D is a phase angle.',
  formulas:[['x','sin(Xu + D)'],['y','sin(Yu)'],['z','sin(Zu)']],
  sample:({X,Y,Z,D},s)=>{const u=TAU*s;return [sin(X*u+D),sin(Y*u),sin(Z*u)];},
  vars:[['u','2*pi*s']],xyz:['sin(X*u+D)','sin(Y*u)','sin(Z*u)'],curve:true,counts:lod=>[lod?300:144,0],
  calculateProperties:({X,Y,Z,D})=>[['Frequency ratio',X+':'+Y+':'+Z],['Phase',fmt(D,' rad')],['Fundamental period',fmt(TAU/gcd(gcd(X,Y),Z),' rad')],['Closed','Yes']]
 }),
];
