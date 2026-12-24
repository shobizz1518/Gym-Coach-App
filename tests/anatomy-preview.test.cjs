// node --test tests/anatomy-preview.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const manifest=fs.readFileSync(path.join(root,'anatomy-manifest.js'),'utf8');
function demoContext(){
 const ctx={window:{matchMedia:()=>({matches:false})},UI:{view:'anatomy'},S:{settings:{profile:{sex:'m'}}},EXERCISES:{pushup:{name:'Push-up'},face_pull:{name:'Cable face pull'}},MM:{},DEMO:{speed:1,paused:false},esc:s=>String(s),musclesText:()=>({p:['Chest'],s:['Triceps']}),bodyMap:()=>'<g>Original map</g>'};
 vm.createContext(ctx);vm.runInContext(manifest,ctx);
 Object.assign(ctx.EXERCISES,ctx.window.GYM_ANATOMY_EXERCISES);
 vm.runInContext(html.match(/const anatomySex = [^\n]+/)[0]+'\n'+html.match(/const anatomyDefaultAngle = [^\n]+/)[0],ctx);
 vm.runInContext(html.match(/function demoSvg\(id, cls = ''\) \{[\s\S]*?\n\}/)[0],ctx);
 vm.runInContext(html.match(/function demoPanel\(id\) \{[\s\S]*?\n\}/)[0],ctx);
 vm.runInContext(html.match(/const isTimed = [^\n]+/)[0]+'\n'+html.match(/const unitFor = [^\n]+/)[0]+'\n'+html.match(/const setText = [^\n]+/)[0],ctx);
 Object.assign(ctx,vm.runInContext('({unitFor,setText,isTimed})',ctx));
 return ctx;
}
test('all 43 purchased exercise clips are uniquely mapped, with both models and the complete rendered media and posters',()=>{
 const ctx=demoContext(), clips=ctx.window.GYM_ANATOMY_CLIPS, angles=ctx.window.GYM_ANATOMY_ALT, catalog=ctx.window.GYM_ANATOMY_EXERCISES;
 assert.equal(Object.keys(clips).length,43);assert.equal(new Set(Object.values(clips)).size,43);
 assert.equal(Object.keys(angles).length,31);assert.equal(Object.keys(catalog).length,21);
 for(const [id,clip] of Object.entries(clips)){
  assert.ok(html.includes('  '+id+': {') || catalog[id],'missing app exercise '+id);
  if(catalog[id]){const e=catalog[id];assert.equal(e.clip,clip);for(const k of ['name','equipment','setup']) assert.ok(e[k]);assert.ok(e.parts.length&&e.primary.length&&e.cues.length);assert.equal(e.anatomyOnly,true);}
  for(const gender of ['male','female']){
   for(const name of [clip,...(angles[id]?[clip+'_alt']:[])]){
    const data=fs.readFileSync(path.join(root,'anatomy',gender,name+'.mp4'));
    assert.equal(data.toString('ascii',4,8),'ftyp');assert.ok(data.length>1000);
   }
   const jpg=fs.readFileSync(path.join(root,'anatomy-posters',gender,clip+'.jpg'));
   assert.equal(jpg.readUInt16BE(0),0xffd8);
  }
 }
});
test('phone anatomy viewer selects models, angles, inline playback and poster; respects reduced motion',()=>{
 const ctx=demoContext();
 assert.match(ctx.demoPanel('pushup'),/anatomy\/male\/Push_Up_alt.mp4/);
 assert.match(ctx.demoPanel('pushup'),/data-act="anatomy-angle"/);
 assert.match(ctx.demoPanel('pushup'),/playsinline/);
 assert.match(ctx.demoPanel('pushup'),/poster="\.\/anatomy-posters\/male\/Push_Up.jpg"/);
 ctx.UI.anatomyModel='female';ctx.UI.anatomyAngles={pushup:'primary'};
 assert.match(ctx.demoPanel('pushup'),/anatomy\/female\/Push_Up.mp4/);
 assert.match(ctx.demoSvg('pushup'),/loading="lazy"/);
 ctx.window.matchMedia=()=>({matches:true});assert.ok(!ctx.demoPanel('pushup').includes('controls autoplay'));
});
test('new variants use anatomy and muscle maps without substituting inaccurate diagrams',()=>{
 const ctx=demoContext();ctx.UI.view='motion';
 assert.match(ctx.demoPanel('smith_squat'),/Smith_Machine_Squat.mp4/);
 assert.ok(!ctx.demoPanel('smith_squat').includes('data-v="motion"'));
 assert.match(ctx.demoPanel('smith_squat'),/Equipment is not shown/);
 ctx.UI.view='front';assert.match(ctx.demoPanel('smith_squat'),/Original map/);
 ctx.UI.view='anatomy';assert.match(ctx.demoPanel('face_pull'),/data-demo="face_pull"/);
 assert.ok(!ctx.demoPanel('face_pull').includes('<video'));
 ctx.UI.view='motion';assert.match(ctx.demoPanel('pushup'),/data-demo="pushup"/);
});
test('plank logs seconds and zero weight without altering repetition-based records',()=>{
 const ctx=demoContext();
 assert.equal(ctx.unitFor('bw_plank'),'sec');assert.equal(ctx.setText('bw_plank',{w:0,r:35}),'35 sec');
 assert.equal(ctx.unitFor('pushup'),'reps');assert.equal(ctx.setText('pushup',{w:0,r:12}),'0×12');
 ctx.r=(id,sets,lo,hi,rest)=>({id,sets,lo,hi,rest});ctx.COMPOUND=new Set(['pushup']);
 vm.runInContext(html.match(/function defaultsFor\(id\) \{[^\n]+\}/)[0],ctx);
 const target=ctx.defaultsFor('bw_plank');assert.equal(target.lo,20);assert.equal(target.hi,40);
 assert.equal(ctx.defaultsFor('pushup').lo,8);
 const exercise={id:'bw_plank',target:{sets:3,rest:60},sets:[]};
 ctx.S.active={ex:[exercise],i:0};ctx.curEx=()=>exercise;ctx.$=id=>{assert.equal(id,'#in-r');return {value:'25'};};ctx.num=Number;ctx.toast=()=>{};ctx.buzz=()=>{};ctx.checkPR=()=>{};ctx.touch=()=>{};ctx.render=()=>{};ctx.nextOpen=()=>null;
 vm.runInContext(html.match(/function logSet\(\) \{[\s\S]*?\n\}/)[0],ctx);ctx.logSet();
 assert.equal(exercise.sets[0].w,0);assert.equal(exercise.sets[0].r,25);
});
