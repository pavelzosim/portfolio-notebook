const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('./sprite-sheet-core.js');
const frames=(count,width,height)=>Array.from({length:count},()=>({width,height}));
test('desktop reference: 35 frames reserve a 6 by 6 grid',()=>{
 const p=core.recommendations(frames(35,64,64),'rescale')[0];
 assert.equal(p.columns,6);assert.equal(p.rows,6);assert.equal(p.emptySlots,1);
 assert.equal(p.rawWidth,384);assert.equal(p.width,512);
 assert.equal(core.layout(frames(35,64,64),6).rows,6);
 // 5 frames distinguish reserved square rows from manual automatic rows.
 const square=core.recommendations(frames(5,4,6))[0];
 assert.equal(square.rows,3);assert.equal(core.layout(frames(5,4,6),3).rows,2);
});
test('mixed dimensions define shared cells independently',()=>{
 const p=core.layout([{width:10,height:4},{width:2,height:9},{width:4,height:4}],2);
 assert.deepEqual([p.cellWidth,p.cellHeight,p.rawWidth,p.rawHeight,p.emptySlots],[10,9,20,18,1]);
});
test('desktop reference: POT rescale computes each axis independently',()=>{
 const p=core.layout(frames(3,3,5),2,'rescale',2);
 assert.deepEqual([p.rawWidth,p.rawHeight,p.width,p.height],[6,10,8,16]);
 assert.notEqual(p.scaleX,p.scaleY);
 const rectangular=core.layout(frames(6,3,5),3,'rescale');
 assert.deepEqual([rectangular.width,rectangular.height],[16,16]);
});
test('invalid settings and oversized canvases are refused',()=>{
 for(const value of [0,-1,1.5,NaN,513])assert.throws(()=>core.layout(frames(3,1,1),value));
 assert.throws(()=>core.layout([],1));assert.throws(()=>core.layout(frames(3,1,1),2,'unknown'));
 assert.throws(()=>core.layout(frames(3,1,1),2,'exact',1));
 assert.equal(core.safeSize(8193,1),false);assert.equal(core.safeSize(8192,8192),false);
 assert.equal(core.safeSize(4096,4096),true);
});
test('export names match desktop convention',()=>{
 const p=core.layout(frames(24,100,60),6,'rescale');
 assert.equal(core.filename(24,p,'rescale'),'sprite_sheet_024f_6x4_1024x256_potfit.png');
});

test('fourteen frames propose square before a distinct tight fit', () => {
 const options = core.recommendations(frames(14, 128, 128));
 const [square, tight] = options;
 assert.deepEqual([square.label, square.columns, square.rows, square.emptySlots], ['Square', 4, 4, 2]);
 assert.deepEqual([tight.label, tight.columns, tight.rows, tight.emptySlots], ['Tight', 7, 2, 0]);
 const layouts = options.map(p => p.columns + 'x' + p.rows);
 assert.equal(new Set(layouts).size, layouts.length);
 assert.deepEqual(core.recommendations(frames(4, 32, 32)).map(p => p.label), ['Square', 'Wide']);
});
test('manual columns retain unused tail cells and POT reports unequal scales', () => {
 const plan = core.layout(frames(13, 128, 128), 5, 'rescale');
 assert.deepEqual([plan.rawWidth, plan.rawHeight, plan.width, plan.height], [640, 384, 1024, 512]);
 assert.equal(plan.scaleX, 1.6);
 assert.equal(plan.scaleY, 512 / 384);
 assert.equal(core.layout(frames(1, 128, 128), 5).emptySlots, 4);
 assert.match(core.layoutError(core.layout(frames(2, 128, 128), 512)), /Raw atlas width/);
});
test('render preserves sequence order and centers smaller frames at integer coordinates', () => {
 const source = [{image: 'first', width: 128, height: 128},
   {image: 'second', width: 70, height: 50}, {image: 'blank', width: 128, height: 128}];
 const calls = [];
 const raw = {getContext: () => ({drawImage: (...args) => calls.push(args)})};
 const out = {getContext: () => ({drawImage: () => {}})};
 const plan = core.layout(source, 2);
 core.render(source, plan, out, () => raw);
 assert.deepEqual(calls, [['first', 0, 0], ['second', 157, 39], ['blank', 0, 128]]);
 calls.length = 0;
 core.render([source[2], ...source.slice(0, 2)], plan, out, () => raw);
 assert.deepEqual(calls, [['blank', 0, 0], ['first', 128, 0], ['second', 29, 167]]);
});
