(function(){
  'use strict';
  const DATA=window.BUNNY_DATA,SCORE=window.BUNNY_SCORING;
  const APP_KEY='bunny-personality.session.v1',RESULT_KEY='bunny-personality.result.v1';
  const app=document.getElementById('app');
  const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
  const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  const escapeHTML=value=>String(value??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const profileBy=id=>DATA.PERSONALITIES.find(p=>p.id===id);
  let session=load(APP_KEY,{profile:{name:'',age:'',sex:'',neutered:''},answers:Array(24).fill(null),current:0});
  if(!Array.isArray(session.answers)||session.answers.length!==24)session.answers=Array(24).fill(null);
  const persist=()=>save(APP_KEY,session);
  const go=route=>{location.hash=route};
  const focusMain=()=>{window.scrollTo(0,0);setTimeout(()=>app.focus({preventScroll:true}),0)};

  function home(){
    app.innerHTML=`<section class="page hero">
      <div><p class="eyebrow">从日常观察，读懂小小的它</p><h1>兔兔<span>性格测试</span></h1>
      <p class="hero-lead">主人根据兔兔平时的真实表现回答 24 道题，我们会从亲和、好奇、敏感、独立、活跃与信任六个维度，生成一份专属行为画像和实用相处建议。</p>
      <div class="actions"><button class="btn btn-primary" data-start>开始测试</button><a class="btn btn-secondary" href="#about">测试说明</a></div>
      <div class="facts"><span><strong>24</strong> 道场景题</span><span><strong>3–5</strong> 分钟</span><span><strong>0</strong> 数据上传</span></div></div>
      <div class="hero-art" aria-hidden="true"><div class="bunny-orbit"><img src="assets/bunny-mark.svg" alt=""><span class="orbit-pill p1">六维真实计分</span><span class="orbit-pill p2">12 种性格倾向</span><span class="orbit-pill p3">动态饲养建议</span></div></div>
    </section>`;
    app.querySelector('[data-start]').onclick=()=>go('info');
  }

  function about(){
    app.innerHTML=`<section class="page"><article class="section-card"><p class="eyebrow">测试说明</p><h1>这是一份行为观察，不是诊断</h1>
      <p class="intro">六个维度彼此独立，高分或低分都不代表“好”或“坏”。敏感可能意味着需要更稳定的环境；独立可能意味着更重视选择权。请按最近一段时间里最常见的表现作答。</p>
      <div class="trait-grid">${Object.values(DATA.DIMS).map(d=>`<div class="trait"><strong>${d.name}</strong><span>${d.hint}</span></div>`).join('')}</div>
      <p class="health-note">兔兔突然躲藏、食欲下降、排便减少、活动明显改变，或出现异常用力磨牙时，请优先咨询有兔科经验的兽医，不要把健康问题解释成性格。</p>
      <div class="actions"><button class="btn btn-primary" data-continue>填写兔兔信息</button><a class="btn btn-ghost" href="#home">返回首页</a></div></article></section>`;
    app.querySelector('[data-continue]').onclick=()=>go('info');
  }

  function info(){
    const p=session.profile||{};
    app.innerHTML=`<section class="page"><form class="section-card" data-form><p class="eyebrow">开始之前</p><h1>认识一下你的兔兔</h1><p class="intro">信息均为选填，不参与分数计算，只用于让报告更自然。内容仅保存在当前浏览器中。</p>
      <div class="form-grid">
        <div class="field"><label for="name">兔兔名字</label><input id="name" name="name" maxlength="20" autocomplete="off" placeholder="例如：糯米" value="${escapeHTML(p.name)}"></div>
        <div class="field"><label for="age">年龄</label><input id="age" name="age" maxlength="20" autocomplete="off" placeholder="例如：2 岁" value="${escapeHTML(p.age)}"></div>
        <div class="field"><label for="sex">性别</label><select id="sex" name="sex"><option value="">暂不填写</option><option value="公兔" ${p.sex==='公兔'?'selected':''}>公兔</option><option value="母兔" ${p.sex==='母兔'?'selected':''}>母兔</option><option value="不确定" ${p.sex==='不确定'?'selected':''}>不确定</option></select></div>
        <div class="field"><label for="neutered">是否绝育</label><select id="neutered" name="neutered"><option value="">暂不填写</option><option value="已绝育" ${p.neutered==='已绝育'?'selected':''}>已绝育</option><option value="未绝育" ${p.neutered==='未绝育'?'selected':''}>未绝育</option><option value="不确定" ${p.neutered==='不确定'?'selected':''}>不确定</option></select></div>
      </div><p class="privacy-note">🔒 不需要登录，不会上传姓名、答案或测试结果。刷新页面后可以继续当前进度。</p>
      <div class="actions"><button class="btn btn-primary" type="submit">进入 24 道题</button><a class="btn btn-ghost" href="#home">返回</a></div></form></section>`;
    app.querySelector('[data-form]').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);session.profile=Object.fromEntries(['name','age','sex','neutered'].map(k=>[k,String(fd.get(k)||'').trim()]));persist();go('quiz')};
  }

  function quiz(){
    session.current=Math.max(0,Math.min(23,Number(session.current)||0));persist();
    const q=DATA.QUESTIONS[session.current],answer=session.answers[session.current],dim=DATA.DIMS[q.dim];
    app.innerHTML=`<section class="page quiz-shell"><article class="section-card"><div class="quiz-top"><strong>${escapeHTML(session.profile.name)||'你的兔兔'}的观察问卷</strong><span>${session.current+1} / 24</span></div>
      <div class="progress" aria-label="答题进度"><span style="width:${((session.current+1)/24)*100}%"></span></div>
      <div class="question-dim">${dim.name} · ${dim.en}</div><h1 class="question">${q.text}</h1>
      <div class="options" role="radiogroup" aria-label="请选择最符合的表现">${q.options.map((o,i)=>`<button class="option ${answer===o.id?'selected':''}" type="button" role="radio" aria-checked="${answer===o.id}" data-answer="${o.id}"><span class="option-letter">${'ABCD'[i]}</span><span>${o.text}</span></button>`).join('')}</div>
      <p class="quiz-error" role="alert" data-error></p><div class="quiz-actions"><button class="btn btn-ghost" type="button" data-prev ${session.current===0?'disabled':''}>上一题</button><button class="btn btn-primary" type="button" data-next>${session.current===23?'生成结果':'下一题'}</button></div></article></section>`;
    app.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>{session.answers[session.current]=btn.dataset.answer;persist();quiz()});
    app.querySelector('[data-prev]').onclick=()=>{if(session.current>0){session.current--;persist();quiz()}};
    app.querySelector('[data-next]').onclick=()=>{
      if(!session.answers[session.current]){app.querySelector('[data-error]').textContent='请先选择最符合的一项，再继续。';return}
      if(session.current<23){session.current++;persist();quiz();return}
      if(session.answers.some(x=>!x)){const first=session.answers.findIndex(x=>!x);session.current=first;persist();quiz();return}
      const result=SCORE.buildResult(session.answers,session.profile);save(RESULT_KEY,result);go('result');
    };
  }

  function radarSVG(scores){
    const keys=Object.keys(DATA.DIMS),size=360,c=180,r=123,point=(i,scale)=>{const a=Math.PI*2*i/keys.length-Math.PI/2;return [c+Math.cos(a)*r*scale,c+Math.sin(a)*r*scale]};
    const polygon=scale=>keys.map((_,i)=>point(i,scale).join(',')).join(' ');
    const area=keys.map((k,i)=>point(i,scores[k]/100).join(',')).join(' ');
    const axes=keys.map((_,i)=>{const [x,y]=point(i,1);return `<line class="axis" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`}).join('');
    const labels=keys.map((k,i)=>{const [x,y]=point(i,1.22),anchor=x<c-12?'end':x>c+12?'start':'middle';return `<text x="${x}" y="${y}" text-anchor="${anchor}">${DATA.DIMS[k].name}</text><text class="score" x="${x}" y="${y+16}" text-anchor="${anchor}">${scores[k]}</text>`}).join('');
    const dots=keys.map((k,i)=>{const [x,y]=point(i,scores[k]/100);return `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`}).join('');
    return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="六维性格雷达图">${[.25,.5,.75,1].map(s=>`<polygon class="grid" points="${polygon(s)}"/>`).join('')}${axes}<polygon class="area" points="${area}"/>${dots}${labels}</svg>`;
  }

  function result(){
    const r=load(RESULT_KEY,null);if(!r){go('home');return}
    const main=profileBy(r.main),sub=profileBy(r.sub),name=escapeHTML(r.profile.name)||'兔兔';
    const traits=[['日常表现',main.behaviors],['喜欢什么',main.likes],['不喜欢什么',main.dislikes],['相处方式',main.interaction],['环境布置',main.environment],['需要注意',main.caution]];
    app.innerHTML=`<section class="page"><div class="section-card result-hero"><div><p class="result-kicker">${name}的性格报告</p><h1 class="personality-name">${main.name}</h1><p class="result-summary">${main.summary}</p><span class="subtype">副性格倾向：${sub.name}</span><p class="match-basis">匹配依据：${r.reason}</p></div><div class="radar-panel">${radarSVG(r.scores)}</div></div>
      <div class="result-grid"><aside class="score-list"><h2>六维得分</h2>${Object.entries(r.scores).map(([k,v])=>`<div class="score-row"><span>${DATA.DIMS[k].name}</span><span class="score-bar"><i style="width:${v}%"></i></span><b>${v}</b><small class="score-level">${r.levels[k].label} · ${r.levels[k].text}</small></div>`).join('')}</aside>
      <div class="content-stack"><article class="content-card"><h2>性格分析</h2><p>${main.analysis}</p><div class="trait-grid">${traits.map(([title,text])=>`<div class="trait"><strong>${title}</strong><span>${text}</span></div>`).join('')}</div></article>
      <article class="content-card"><h2>给${name}的个性化建议</h2><ul>${r.recommendations.map(t=>`<li><strong>${t.title}：</strong>${t.text}</li>`).join('')}</ul></article></div></div>
      <p class="disclaimer">本测试是娱乐化行为观察工具，不用于疾病诊断。兔兔不喜欢被抱很常见；舔人、侧躺、跺脚、磨牙等行为都需要结合完整情境理解。</p>
      <div class="actions"><button class="btn btn-primary" data-share>分享结果</button><button class="btn btn-secondary" data-restart>重新测试</button><button class="btn btn-ghost" data-edit>修改答案</button></div></section>`;
    app.querySelector('[data-share]').onclick=()=>shareResult(r,main,sub);
    app.querySelector('[data-restart]').onclick=()=>{localStorage.removeItem(APP_KEY);localStorage.removeItem(RESULT_KEY);session={profile:{name:'',age:'',sex:'',neutered:''},answers:Array(24).fill(null),current:0};go('home')};
    app.querySelector('[data-edit]').onclick=()=>{session.current=23;persist();go('quiz')};
  }

  async function shareResult(r,main,sub){
    const name=r.profile.name||'我家兔兔';
    const top=Object.keys(r.scores).sort((a,b)=>r.scores[b]-r.scores[a]).slice(0,2).map(k=>`${DATA.DIMS[k].name}${r.scores[k]}分`).join('、');
    const text=`${name}的兔兔性格是「${main.name}」，副倾向「${sub.name}」！${main.summary} 最高维度：${top}。`;
    try{
      if(navigator.share){await navigator.share({title:'兔兔性格测试结果',text,url:location.href});toast('已打开系统分享')}
      else{await copyText(text+'\n'+location.href);toast('结果文案已复制，可以粘贴分享')}
    }catch(err){if(err&&err.name!=='AbortError'){await copyText(text);toast('结果文案已复制')}}
  }
  async function copyText(text){
    if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);
    const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();
  }
  function toast(text){const old=document.querySelector('.toast');if(old)old.remove();const el=document.createElement('div');el.className='toast';el.textContent=text;document.body.appendChild(el);setTimeout(()=>el.remove(),2200)}

  function route(){const name=(location.hash.slice(1)||'home').split('?')[0];({home,about,info,quiz,result}[name]||home)();focusMain()}
  window.addEventListener('hashchange',route);route();
  window.BUNNY_APP={getSession:()=>session,route};
})();
