(function(){
  'use strict';
  const {DIMS,QUESTIONS,PERSONALITIES}=window.BUNNY_DATA;

  function calculateScores(answers){
    if(!Array.isArray(answers)||answers.length!==QUESTIONS.length) throw new Error('需要提交完整的 24 道答案');
    const buckets=Object.fromEntries(Object.keys(DIMS).map(k=>[k,[]]));
    QUESTIONS.forEach((q,i)=>{
      const option=q.options.find(o=>o.id===answers[i]);
      if(!option) throw new Error(`第 ${i+1} 题答案无效`);
      buckets[q.dim].push(option.score);
    });
    const scores={};
    Object.entries(buckets).forEach(([key,values])=>{
      if(values.length!==4) throw new Error(`${DIMS[key].name}题目数量不正确`);
      scores[key]=Math.round(values.reduce((sum,n)=>sum+n,0)/values.length);
    });
    return scores;
  }

  function levelOf(score){
    if(score<=24) return {label:'较低',text:'该维度表现较弱'};
    if(score<=49) return {label:'偏低',text:'该维度表现不突出'};
    if(score<=74) return {label:'偏高',text:'该维度表现比较明显'};
    return {label:'较高',text:'该维度表现非常突出'};
  }

  function distanceToSignature(scores,signature){
    const entries=Object.entries(signature);
    return entries.reduce((sum,[key,target])=>sum+Math.abs(scores[key]-target),0)/entries.length;
  }

  function matchPersonalities(scores){
    const ranked=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);
    const values=Object.values(scores),spread=Math.max(...values)-Math.min(...values);
    const balanced=PERSONALITIES.find(p=>p.id==='balanced-spirit');
    if(spread<=16){
      const alternatives=PERSONALITIES.filter(p=>p!==balanced).map(p=>({p,d:distanceToSignature(scores,p.signature)})).sort((a,b)=>a.d-b.d);
      return {main:balanced,sub:alternatives[0].p,ranked,reason:`六维最高分与最低分仅相差 ${spread} 分，整体表现较均衡。`};
    }
    const topTwo=new Set(ranked.slice(0,2));
    const candidates=PERSONALITIES.filter(p=>p!==balanced).map(p=>{
      const signatureKeys=Object.keys(p.signature);
      let score=100-distanceToSignature(scores,p.signature);
      signatureKeys.forEach(key=>{if(topTwo.has(key)&&p.signature[key]>=70) score+=8;});
      if(p.id==='social-star'&&scores.SOC>=scores.TRU) score+=5;
      if(p.id==='gentle-clinger'&&scores.TRU>scores.SOC) score+=5;
      if(p.id==='curious-explorer'&&scores.CUR>=scores.ACT) score+=4;
      if(p.id==='active-athlete'&&scores.ACT>scores.CUR) score+=4;
      return {p,score};
    }).sort((a,b)=>b.score-a.score);
    const main=candidates[0].p;
    let sub=candidates.find(x=>x.p.id!==main.id).p;
    const topGap=scores[ranked[0]]-scores[ranked[1]];
    const single=topGap>=25;
    const reason=single
      ? `${DIMS[ranked[0]].name}以 ${scores[ranked[0]]} 分形成单一优势；次高的${DIMS[ranked[1]].name}用于补充画像。`
      : `得分最高的两个维度是${DIMS[ranked[0]].name}（${scores[ranked[0]]}）与${DIMS[ranked[1]].name}（${scores[ranked[1]]}），据此匹配主、副倾向。`;
    return {main,sub,ranked,reason};
  }

  function dynamicRecommendations(scores,profile={}){
    const tips=[];
    const add=(id,title,text)=>{if(!tips.some(t=>t.id===id))tips.push({id,title,text});};
    if(scores.CUR>=75&&scores.ACT>=75)add('explore','给足安全探索','增加防滑活动空间，提供隧道、纸箱、草编玩具和分散觅食点，并先收好电线与有毒植物。');
    if(scores.SEN>=75&&scores.TRU<50)add('calm-trust','先稳定，再建立信任','减少突然噪声与频繁改动，不强行抱起；保留可自由进出的躲藏处，用地面互动和小份合适奖励慢慢建立安全感。');
    if(scores.IND>=75&&scores.SOC<50)add('autonomy','尊重自主选择','不要频繁打扰休息或追着互动。把设施准备好，让兔兔自己决定何时靠近、玩耍和离开。');
    if(scores.ACT<50)add('low-activity','理解低活跃','低活跃不等于懒惰，请结合年龄、体重和昼夜作息观察；若是近期突然少动，或伴随食欲、排便减少，应尽快咨询兔科兽医。');
    if(scores.SEN>=75)add('sensitive','降低环境压力','固定喂食与清洁节奏，靠近前先出声，避免持续巨响；跺脚常与警觉或不安有关，不要简单当作“发脾气”。');
    if(scores.TRU<50)add('trust','用可退出的互动累积信任','把手放低让它先闻，在地面轻柔互动并允许随时离开。不喜欢被抱很常见，不能单独据此判断不信任。');
    if(scores.ACT>=75)add('activity','安排规律运动','在兔兔自然活跃的早晚提供足够放风时间、挖掘和觅食机会，地面要防滑，路线避免尖角。');
    if(scores.CUR<50)add('gentle-novelty','缓慢引入新事物','把新设施放在熟悉区域边缘，保留旧物和退路，不要推着兔兔探索。');
    if(scores.SOC>=75)add('social','回应它的社交邀请','可以安排短而频繁的地面互动；当它转身、走开或躲藏时及时暂停。');
    if(scores.IND>=75)add('enrichment','丰富独立活动','准备能独自使用的隧道、挖掘箱、纸袋与安全啃咬物，并定期小幅轮换。');
    if(profile.age&&(/岁/.test(profile.age)||/^\d/.test(profile.age)))add('age','结合年龄看变化',`记录${profile.name||'兔兔'}平时的食欲、排便和活动基线；不同年龄阶段节奏会变化，突然偏离日常比单次分数更值得关注。`);
    add('health','把健康变化放在性格之前','突然躲藏、食欲下降、排便减少、明显少动，或出现异常用力磨牙时，不要归因于性格，应优先联系有兔科经验的兽医。');
    return tips;
  }

  function buildResult(answers,profile={}){
    const scores=calculateScores(answers);
    const match=matchPersonalities(scores);
    return {version:1,createdAt:new Date().toISOString(),answers:[...answers],profile:{...profile},scores,levels:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,levelOf(v)])),main:match.main.id,sub:match.sub.id,reason:match.reason,recommendations:dynamicRecommendations(scores,profile)};
  }

  window.BUNNY_SCORING={calculateScores,levelOf,matchPersonalities,dynamicRecommendations,buildResult};
})();
