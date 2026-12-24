// Built-in Node test runner: node --test tests/anatomy-preview.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const manifest=fs.readFileSync(path.join(root,'anatomy-manifest.js'),'utf8');
function demoContext(){
 const ctx={window:{matchMedia:()=>({matches:false})},UI:{view:'anatomy'},S:{settings:{profile:{sex:'m'}}},EXERCISES:{pushup:{name:'Push-up'},face_pull:{name:'Cable face pull'}},MM:{},DEMO:{speed:1,paused:false},esc:s=>String(s),musclesText:()=>({p:['Chest'],s:['Triceps']}),demoSvg:()=>'<svg>Original motion</svg>',bodyMap:()=>'<g>Original map</g>'};
 vm.createContext(ctx);vm.runInContext(manifest,ctx);
 vm.runInContext(html.match(/function demoPanel\(id\) \{[\s\S]*?\n\}/)[0],ctx);
 return ctx;
}
test('all anatomy mappings are existing exercise IDs and contain rendered video for both models',()=>{
 const ctx=demoContext(), clips=ctx.window.GYM_ANATOMY_CLIPS, angles=ctx.window.GYM_ANATOMY_ALT;
 assert.equal(Object.keys(clips).length,22);
 assert.equal(Object.keys(angles).length,10);
 for(const [id,clip] of Object.entries(clips)){
  assert.ok(html.includes('  '+id+': {'),'missing app exercise '+id);
  for(const gender of ['male','female']){
   for(const name of [clip,...(angles[id]?[clip+'_alt']:[])]){
    const file=fs.readFileSync(path.join(root,'anatomy',gender,name+'.mp4'));
    assert.equal(file.toString('ascii',4,8),'ftyp');assert.ok(file.length>1000);
   }
  }
 }
});
test('anatomy panel selects model, angle and reduced-motion preference',()=>{
 const ctx=demoContext();
 assert.match(ctx.demoPanel('pushup'),/anatomy\/male\/Push_Up_alt.mp4/);
 assert.match(ctx.demoPanel('pushup'),/data-act="anatomy-angle"/);
 ctx.UI.anatomyModel='female';ctx.UI.anatomyAngles={pushup:'primary'};
 assert.match(ctx.demoPanel('pushup'),/anatomy\/female\/Push_Up.mp4/);
 ctx.window.matchMedia=()=>({matches:true});assert.ok(!ctx.demoPanel('pushup').includes('controls autoplay'));
});
test('unmapped exercises and existing motion and muscle maps remain available',()=>{
 const ctx=demoContext();
 assert.match(ctx.demoPanel('face_pull'),/Original motion/);assert.ok(!ctx.demoPanel('face_pull').includes('<video'));
 ctx.UI.view='motion';assert.match(ctx.demoPanel('pushup'),/Original motion/);
 ctx.UI.view='front';assert.match(ctx.demoPanel('pushup'),/Original map/);
});
