import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const context={window:{},console};vm.createContext(context);
for(const file of ['src/data.js','src/scoring.js'])vm.runInContext(await readFile(file,'utf8'),context,{filename:file});
const {QUESTIONS,PERSONALITIES}=context.window.BUNNY_DATA,{calculateScores,buildResult,matchPersonalities}=context.window.BUNNY_SCORING;
const plain=value=>JSON.parse(JSON.stringify(value));
assert.equal(QUESTIONS.length,24,'必须有 24 道题');
assert.equal(new Set(QUESTIONS.map(q=>q.id)).size,24,'题目 ID 必须唯一');
assert.deepEqual([...new Set(QUESTIONS.map(q=>q.options.length))],[4],'每题必须有 4 个选项');
assert.deepEqual([...new Set(QUESTIONS.slice(0,8).flatMap(q=>q.options.map(o=>o.score)))].sort((a,b)=>a-b),[0,33,67,100]);
assert.deepEqual(Array.from(QUESTIONS[8].options,o=>o.score),[0,33,67,100],'敏感度必须反向映射');

const answerFor=(regular,sensitive)=>QUESTIONS.map(q=>q.dim==='SEN'?sensitive:regular);
assert.deepEqual(plain(calculateScores(answerFor('A','D'))),{SOC:100,CUR:100,SEN:100,IND:100,ACT:100,TRU:100});
assert.deepEqual(plain(calculateScores(answerFor('D','A'))),{SOC:0,CUR:0,SEN:0,IND:0,ACT:0,TRU:0});

const caseA=QUESTIONS.map(q=>q.dim==='SOC'||q.dim==='TRU'?'A':q.dim==='SEN'?'B':'B');
const resultA=buildResult(caseA,{name:'亲亲'});assert.equal(resultA.scores.SOC,100);assert.equal(resultA.scores.TRU,100);assert.equal(resultA.main,'social-star');
const caseB=QUESTIONS.map(q=>q.dim==='SEN'||q.dim==='TRU'?'D':'B');
const resultB=buildResult(caseB,{name:'慢慢'});assert.equal(resultB.scores.SEN,100);assert.equal(resultB.scores.TRU,0);assert.ok(resultB.recommendations.some(x=>x.id==='calm-trust'));
const balanced=answerFor('B','C');const resultC=buildResult(balanced,{name:'团团'});assert.deepEqual(plain(resultC.scores),{SOC:67,CUR:67,SEN:67,IND:67,ACT:67,TRU:67});assert.equal(resultC.main,'balanced-spirit');
for(const personality of PERSONALITIES){
  const synthetic={SOC:50,CUR:50,SEN:50,IND:50,ACT:50,TRU:50,...plain(personality.signature)};
  const matched=matchPersonalities(synthetic).main.id;
  assert.equal(matched,personality.id,`${personality.name}的配置应当可匹配`);
}
console.log('评分测试通过：24 题、选项映射、敏感度反向计分、12 种人格可达，A/B/C 三种结果均符合预期。');
