const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),manifest=fs.readFileSync(path.join(root,'anatomy-manifest.js'),'utf8');
const inline=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')).replace(/\nrender\(\);\nrequestAnimationFrame\(animate\);[\s\S]*$/,'');
function boot(){
 const events={},saved=new Map(),els={};
 const document={querySelector:sel=>els[sel]||null,querySelectorAll:()=>[],getElementById:id=>els['#'+id]||null,addEventListener:(n,fn)=>events[n]=fn,body:{classList:{toggle(){}}},hidden:false,createElement:()=>({})};
 const localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
 const window={matchMedia:()=>({matches:false}),scrollTo(){},addEventListener(){},localStorage,location:{href:'http://localhost/'},navigator:{}};
 const ctx={console,window,document,localStorage,navigator:{},location:window.location,performance:{now:()=>0},setTimeout:()=>0,clearTimeout(){},setInterval(){},requestAnimationFrame(){},fetch:async()=>({ok:false}),crypto:require('node:crypto').webcrypto,Date,Intl,Map,Set,Math,URL,URLSearchParams,TextEncoder,TextDecoder,alert(){},confirm(){return true;}};
 vm.createContext(ctx); vm.runInContext(manifest,ctx); vm.runInContext(inline,ctx,{timeout:5000});
 vm.runInContext('const realRender=render; render=()=>{}; toast=()=>{}; keepAwake=()=>{}; buzz=()=>{}; beep=()=>{}; unlockAudio=()=>{}; checkPR=()=>{};',ctx);
 return {ctx,els,events,saved,run:code=>vm.runInContext(code,ctx,{timeout:5000}),click:(act,data={})=>events.click({target:{closest:()=>({dataset:{act,...data}})}})};
}
test('Today starts the existing split; planning controls collapsed, then accessible',()=>{
 const b=boot();const h=b.run('viewHome()');
 assert.match(h,/Today/);assert.match(h,/Start workout/);assert.match(h,/Manage plan/);
 assert.ok(h.indexOf('data-act="start"') < h.indexOf('data-act="plan-tools"'));
 assert.doesNotMatch(h,/data-act="len-min"/);
 b.click('plan-tools');assert.match(b.run('viewHome()'),/data-act="len-min"/);
 b.click('set-cycle',{i:'1'});assert.equal(b.run('S.settings.cycle'),1);
});
test('choice toggles per person without mutating split/exercises; session captures mode',()=>{
 const b=boot();let split=b.run('JSON.stringify(S.settings.splits)');
 b.click('training-mode',{mode:'progressive'});assert.equal(b.run('trainingMode()'),'progressive');
 assert.equal(b.run('JSON.stringify(S.settings.splits)'),split);
 assert.match(b.run('viewHome()'),/Start progressive workout/);
 b.click('start',{i:'0'});assert.equal(b.run('S.active.mode'),'progressive');
 assert.equal(b.run('JSON.stringify(S.settings.splits)'),split);
 const a=b.run('S.active.id');b.click('start',{i:'1'});assert.equal(b.run('S.active.id'),a);
 assert.match(b.run('viewWorkout()'),/Suggested for this set|Progressive baseline/);
 assert.ok(b.run('viewWorkout()').indexOf('id="in-r"')<b.run('viewWorkout()').indexOf('history-block'));
 assert.match(b.run('viewWorkout()'),/View form/);
});
test('progress only after all planned sets reach upper rep target at the same weight',()=>{
 const {run}=boot();
 const calc=(last,kind='weighted',mode='progressive',inc=5,t={sets:3,lo:8,hi:12})=>JSON.parse(run('JSON.stringify(progressionPlan('+JSON.stringify({inc})+','+JSON.stringify(kind)+','+JSON.stringify(t)+','+JSON.stringify(last)+','+JSON.stringify(mode)+'))'));
 const sets=(weights,reps)=>({sets:reps.map((r,i)=>({w:weights[i],r}))});
 assert.equal(calc(sets([100,100,100],[12,12,12])).w,105);
 assert.equal(calc(sets([100,100],[12,12])).w,100);
 assert.equal(calc(sets([100,105,105],[12,12,12])).w,100);
 assert.equal(calc(sets([100,100,100],[11,11,11])).rep,12);
 assert.equal(calc(sets([100,100,100],[6,6,6])).rep,6);
 assert.equal(calc(sets([20,20,20],[12,12,12])).w,20);
 assert.equal(calc(sets([100,100,100],[12,12,12]),'weighted','standard').w,100);
 assert.equal(calc(null).kind,'baseline');
 assert.equal(calc(sets([0,0,0],[12,12,12]),'bodyweight').w,0);
 let plank=calc(sets([0,0,0],[25,25,25]),'timed','progressive',5,{sets:3,lo:20,hi:40});assert.equal(plank.w,0);assert.equal(plank.rep,30);
 assert.equal(calc(sets([0,0,0],[40,40,40]),'timed','progressive',5,{sets:3,lo:20,hi:40}).rep,40);
});
test('anatomy filters find every purchased exercise and preserve regular library',()=>{
 const b=boot(),run=b.run;assert.equal(run('Object.keys(EXERCISES).length'),82);assert.equal(run('libMatches().length'),82);
 b.click('lib-anatomy');assert.equal(run('libMatches().length'),43);
 b.click('lib-filters');assert.match(run('viewLibrary()'),/Show results/);
 run('UI.lib.q="smith squat"');assert.equal(run('libMatches().length'),1);
 assert.match(run('libList()'),/Smith machine squat/);
 b.click('lib-clear');assert.equal(run('libMatches().length'),82);
 assert.match(run('viewLibrary()'),/Anatomy only/);
});
test('exercise action prioritizes quick workouts and hides private mutations behind PIN',()=>{
 const b=boot(),run=b.run;
 assert.match(run('addToSection("smith_squat")'),/Start quick workout/);
 run('GROUP.on=true;GROUP.pins.add(curPid())');
 assert.match(run('addToSection("smith_squat")'),/Unlock to train/);
 assert.doesNotMatch(run('addToSection("smith_squat")'),/data-act="add-quick"|data-act="add-day"/);
 b.click('add-quick',{id:'smith_squat'});assert.equal(run('S.active'),null);
 assert.equal(run('UI.sheet'),'pin');
});
test('set logging, time units and completion after navigating to a different final exercise',()=>{
 const b=boot(),run=b.run;
 run('S.settings.trainingMode="progressive";startWorkout(null,{key:"custom",name:"Fixture",ex:[{id:"bw_plank",sets:1,lo:20,hi:40,rest:60},{id:"pushup",sets:1,lo:8,hi:12,rest:60}]});S.active.i=1;');
 b.els['#in-w']={value:'0'};b.els['#in-r']={value:'12'};b.click('log');
 assert.equal(run('S.active.i'),0);assert.equal(run('S.active.ex[1].sets[0].r'),12);
 b.click('rest-skip');b.els['#in-r']={value:'28'};delete b.els['#in-w'];b.click('log');
 assert.equal(run('S.active.ex[0].sets[0].r'),28);assert.equal(run('S.active.ex[0].sets[0].w'),0);
 assert.equal(run('UI.sheet'),'finish');b.click('finish');assert.equal(run('S.active'),null);
 assert.equal(run('Object.values(S.sessions)[0].mode'),'progressive');assert.equal(run('Object.values(S.sessions)[0].ex.length'),2);
});
test('nutrition action moves food journaling above water and goal settings',()=>{
 const b=boot();b.click('today-food');assert.equal(b.run('UI.tab'),'macros');
 const h=b.run('viewMacros()');assert.ok(h.indexOf('id="nutrition-food"')<h.indexOf('watercard'));assert.match(h,/Nutrition/);
});

test('re-render preserves typed set values only for the same profile, workout, exercise and set',()=>{
 const b=boot(),run=b.run;
 run('startWorkout(0);tick=()=>{};');
 const key=run('viewWorkout()').match(/data-log-key="([^"]+)"/)[1];
 let currentKey=key,inputs=[{id:'in-w',value:'115'},{id:'in-r',value:'9'}];
 const log={get dataset(){return {logKey:currentKey}},querySelectorAll:()=>inputs,querySelector:s=>inputs.find(e=>'#'+e.id===s)};
 b.els['#main']={querySelector:()=>log,set innerHTML(v){currentKey=v.match(/data-log-key="([^"]+)"/)?.[1];inputs=[{id:'in-w',value:''},{id:'in-r',value:''}]}};
 b.els['#sheet']={querySelectorAll:()=>[],querySelector:()=>null,classList:{toggle(){}},innerHTML:''};
 run('realRender()');assert.equal(inputs[0].value,'115');assert.equal(inputs[1].value,'9');
 run('S.active.ex[S.active.i].sets.push({w:115,r:9});realRender()');
 assert.notEqual(currentKey,key);assert.equal(inputs[1].value,'');
});
