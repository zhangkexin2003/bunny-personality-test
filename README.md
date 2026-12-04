# 兔兔性格测试

**[在线试用｜兔兔性格测试](https://rabbit-mbit-d8gi16rdo3b0206d6-1537144508.tcloudbaseapp.com/)** · 约 3–5 分钟，无需登录

> CloudBase 默认域名当前提示访问量已达上限，在线试用可能暂时无法打开。

一款面向中国大陆普通养兔用户的纯前端性格测评网页。主人回答 24 道日常场景题后，系统会在浏览器本地计算六维分数、匹配主/副性格，并生成动态饲养与互动建议。

本项目基于 [PetTI](https://github.com/daizhetang-create/petti) 改造，保留 MIT 许可信息。正式版仅保留兔兔测试，不包含猫狗题目或人格内容。

## 功能

- 24 道正式题库，每个维度 4 题。
- 亲和度、好奇心、敏感度、独立性、活跃度、信任度六维计分。
- 每题明确使用 0 / 33 / 67 / 100 分；敏感度采用反向选项映射。
- 12 种可配置兔兔性格，结合最高两个维度与整体分布匹配。
- 六维真实 SVG 雷达图、主性格、副性格和匹配依据。
- 根据多个维度动态组合饲养建议与健康提醒。
- 可返回上一题修改；漏答不能继续；刷新后保留进度与结果。
- 支持系统分享；不支持时复制分享文案。
- 无登录、无后端、无数据库、无 AI API、无数据上传。
- 字体、图标、题库和脚本全部本地化，不依赖海外 CDN。

## 本地运行

最简单的方式是直接双击 `index.html`。推荐用本地静态服务器运行：

```powershell
node scripts/serve.mjs
```

然后打开：<http://127.0.0.1:5500>

也可以使用任意静态服务器，例如：

```powershell
python -m http.server 5500
```

## 测试

评分与数据测试：

```powershell
node tests/scoring.test.mjs
```

浏览器端测试需要先启动本地服务器，并用 Chrome 或 Edge 开启 DevTools 调试端口；测试脚本会完整回答三轮 24 道题：

```powershell
node tests/browser-e2e.mjs
```

测试结论与环境限制见 [国内浏览器测试报告](docs/TEST_REPORT_CN.md)。

## 文件结构

```text
index.html                 页面入口
assets/styles.css          响应式界面样式
assets/bunny-mark.svg      本地兔兔图标
src/data.js                六维、24 道题与 12 种人格配置
src/scoring.js             计分、人格匹配与动态建议
src/app.js                 页面、答题状态、结果与分享交互
scripts/serve.mjs          零依赖本地静态服务器
scripts/build-deploy.mjs   生成 CloudBase 上传包
tests/                     评分与浏览器自动化测试
deploy/                    可直接上传 CloudBase 的静态成品
DEPLOY.md                  CloudBase 控制台上传说明
docs/TEST_REPORT_CN.md     测试记录与待完成的真机项目
```

## 中国大陆部署

第一阶段使用腾讯云 CloudBase 静态网站托管及平台自动分配的默认域名，不购买域名或服务器。运行以下命令可重新生成上传包：

```powershell
node scripts/build-deploy.mjs
```

将 `deploy/` 内部内容上传到静态托管根目录。完整控制台步骤、默认域名限制和安全提示见 [CloudBase 部署说明](DEPLOY.md)。项目没有替用户开通收费服务，也没有虚构正式访问地址。

## 说明

本测试是娱乐和行为观察工具，不构成兽医诊断。兔兔突然躲藏、食欲下降、排便减少、活动明显改变，或出现异常用力磨牙时，应优先联系有兔科经验的兽医。

## 许可

[MIT License](LICENSE) © 2026 TANG DAIZHE (Jay)
