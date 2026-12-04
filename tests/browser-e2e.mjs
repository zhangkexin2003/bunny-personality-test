import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';

const endpoint=process.env.CDP_ENDPOINT||'http://127.0.0.1:9222';
const site=process.env.TEST_URL||'http://127.0.0.1:5500';
const target=await fetch(`${endpoint}/json/new?${encodeURIComponent(site)}`,{method:'PUT'}).then(r=>r.json());
const ws=new WebSocket(target.webSocketDebuggerUrl);let nextId=1;const pending=new Map(),events=[];
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
ws.onmessage=e=>{const msg=JSON.parse(e.data);if(msg.id&&pending.has(msg.id)){const {resolve,reject}=pending.get(msg.id);pending.delete(msg.id);msg.error?reject(new Error(msg.error.message)):resolve(msg.result)}else events.push(msg)};
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=nextId++;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
const evalJS=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(`${r.exceptionDetails.text}: ${r.exceptionDetails.exception?.description||expression}`);return r.result.value};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(expression,label)=>{for(let i=0;i<80;i++){if(await evalJS(`Boolean(${expression})`))return;await wait(50)}throw new Error(`等待超时：${label}`)};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Console.enable');
await waitFor(`document.readyState==='complete'`,'页面加载');
await evalJS("localStorage.clear();location.hash='#home'");await send('Page.reload',{ignoreCache:true});await waitFor("Boolean(document.querySelector('[data-start]'))",'全新首页');
assert.match(await evalJS('document.title'),/兔兔性格测试/);assert.ok(await evalJS("Boolean(document.querySelector('[data-start]'))"));
const initialExternal=await evalJS("performance.getEntriesByType('resource').filter(x=>!x.name.startsWith(location.origin)).map(x=>x.name)");assert.deepEqual(initialExternal,[],'不应加载海外资源');

await evalJS("document.querySelector('[data-start]').click()");await waitFor("location.hash==='#info'",'信息页');
await evalJS("document.querySelector('#name').value='糯米';document.querySelector('#age').value='2 岁';document.querySelector('[data-form]').requestSubmit()");await waitFor("location.hash==='#quiz'",'答题页');
await evalJS("document.querySelector('[data-next]').click()");assert.match(await evalJS("document.querySelector('[data-error]').textContent"),/请先选择/,'未选答案不可继续');

const answerCurrent=async letter=>{await evalJS(`(()=>{const b=document.querySelector('[data-answer="${letter}"]');if(!b)throw new Error('找不到选项 ${letter}，当前 '+location.hash);b.click()})()`);await evalJS("document.querySelector('[data-next]').click()");await wait(20)};
await answerCurrent('A');await evalJS("document.querySelector('[data-prev]').click()");await wait(20);await answerCurrent('B');
for(let i=1;i<24;i++){const dim=await evalJS("BUNNY_DATA.QUESTIONS[BUNNY_APP.getSession().current].dim");await answerCurrent(dim==='SOC'||dim==='TRU'?'A':dim==='SEN'?'B':'B')}
await waitFor("location.hash==='#result'",'A 结果页');assert.equal(await evalJS("JSON.parse(localStorage.getItem('bunny-personality.result.v1')).scores.SOC"),92);assert.equal(await evalJS("JSON.parse(localStorage.getItem('bunny-personality.result.v1')).scores.TRU"),100);assert.equal(await evalJS("JSON.parse(localStorage.getItem('bunny-personality.result.v1')).main"),'gentle-clinger');
assert.ok(await evalJS("Boolean(document.querySelector('.radar .area'))"),'雷达图应显示');
await send('Page.reload',{ignoreCache:true});await waitFor("Boolean(document.querySelector('.personality-name'))",'刷新后结果');

async function runCase(name,regular,sensitive,trust){
  await evalJS(`localStorage.setItem('bunny-personality.session.v1',JSON.stringify({profile:{name:'${name}',age:'',sex:'',neutered:''},answers:Array(24).fill(null),current:0}))`);await send('Page.navigate',{url:site+'/?case='+Date.now()+'#quiz'});await wait(150);await waitFor("document.readyState==='complete'&&Boolean(document.querySelector('[data-next]'))",name+' 开始');
  for(let i=0;i<24;i++){const current=await evalJS("BUNNY_APP.getSession().current");assert.equal(current,i,`${name} 第 ${i+1} 题索引应正确`);const dim=await evalJS("BUNNY_DATA.QUESTIONS[BUNNY_APP.getSession().current].dim");await answerCurrent(dim==='SEN'?sensitive:dim==='TRU'?trust:regular)}
  await waitFor("location.hash==='#result'",name+' 结果');return evalJS("JSON.parse(localStorage.getItem('bunny-personality.result.v1'))");
}
const b=await runCase('慢慢','B','D','D');assert.equal(b.scores.SEN,100);assert.equal(b.scores.TRU,0);assert.ok(b.recommendations.some(x=>x.id==='calm-trust'));
const c=await runCase('团团','B','C','B');assert.deepEqual(c.scores,{SOC:67,CUR:67,SEN:67,IND:67,ACT:67,TRU:67});assert.equal(c.main,'balanced-spirit');

await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});await send('Page.reload',{ignoreCache:true});await waitFor("Boolean(document.querySelector('.personality-name'))",'手机视口结果');
assert.equal(await evalJS('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),true,'手机端不应横向溢出');
await mkdir('docs/screenshots',{recursive:true});
let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('docs/screenshots/bunny-result-mobile.png',Buffer.from(shot.data,'base64'));
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await send('Page.reload',{ignoreCache:true});await waitFor("Boolean(document.querySelector('.personality-name'))",'桌面视口结果');shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('docs/screenshots/bunny-result-desktop.png',Buffer.from(shot.data,'base64'));
await evalJS("Object.defineProperty(navigator,'share',{value:()=>Promise.resolve(),configurable:true});document.querySelector('[data-share]').click()");await wait(80);assert.equal(await evalJS("Boolean(document.querySelector('.toast'))"),true,'分享操作应有反馈');
const external=await evalJS("performance.getEntriesByType('resource').filter(x=>!x.name.startsWith(location.origin)).map(x=>x.name)");assert.deepEqual(external,[],'全流程不应加载海外资源');
const consoleErrors=events.filter(e=>e.method==='Runtime.consoleAPICalled'&&e.params.type==='error');const exceptions=events.filter(e=>e.method==='Runtime.exceptionThrown');assert.equal(consoleErrors.length,0,'控制台不应报错');assert.equal(exceptions.length,0,'页面不应出现未捕获异常');
console.log('浏览器测试通过：首页、信息、24 题、返回修改、拦截漏答、三套评分、雷达图、刷新、分享、桌面/手机视口和零外部资源。');
ws.close();
