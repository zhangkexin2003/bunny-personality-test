import {copyFile,mkdir,readFile,readdir,rm,stat} from 'node:fs/promises';
import {dirname,join} from 'node:path';

const root=process.cwd();
const output=join(root,'deploy');
const files=[
  'index.html',
  'LICENSE',
  'assets/styles.css',
  'assets/bunny-mark.svg',
  'src/data.js',
  'src/scoring.js',
  'src/app.js'
];

const resolvedOutput=join(root,'deploy');
if(output!==resolvedOutput||output===root)throw new Error('部署目录校验失败');
await mkdir(output,{recursive:true});
for(const entry of await readdir(output)){
  await rm(join(output,entry),{recursive:true,force:true});
}

for(const relative of files){
  const source=join(root,relative),target=join(output,relative);
  await mkdir(dirname(target),{recursive:true});
  await copyFile(source,target);
}

const html=await readFile(join(output,'index.html'),'utf8');
for(const required of ['assets/styles.css','assets/bunny-mark.svg','src/data.js','src/scoring.js','src/app.js']){
  if(!html.includes(required))throw new Error(`首页缺少资源引用：${required}`);
  await stat(join(output,required));
}
if(/(?:127\.0\.0\.1|localhost|googleapis|gstatic|cdnjs|api\.openai)/i.test(html)){
  throw new Error('生产首页包含本地或海外运行时地址');
}

console.log(`CloudBase 上传包已生成：${output}`);
console.log(files.map(file=>`- ${file}`).join('\n'));
