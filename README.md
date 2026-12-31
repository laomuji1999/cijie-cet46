# 词阶 CET4·6

一个只围绕大学英语四、六级单词的静态学习网站：查词、背词、错题复习，以及带中英对照、逐段朗读和语境验收题的有声书。没有考试套题、写作模板或其他无关模块。

- 公网版：<https://laomuji1999.github.io/cijie-cet46/>
- 本机使用：双击 `index.html`（或 `直接打开网站.cmd`），不需要 Node.js，也不需要保持预览服务运行。
- 本机预览：`node server.mjs`，默认地址 <http://localhost:5173/>；只监听 `127.0.0.1`，局域网访问需显式设置 `HOST=0.0.0.0`。

## 内容与功能

- 5,278 个四六级词条（四级 4,025、六级 1,253），八种单词练习玩法、错题本、学习数据、备份导入导出。
- 有声书 11 本、589 段音频（约 2 小时 52 分钟）：7 篇契诃夫经典短篇全文，加 4 本原创四六级短剧。
- 每本有声书有 4 道语境验收题，全部答对才显示“词义验收通过”；背词统计与听书验收分开保存。
- 学习进度和设置只存当前浏览器 `localStorage`，不上传服务器。

## v1.4 改进

- 首页不再加载 162 KB 的完整有声书数据，只加载约 10 KB 的轻量索引 `data/audiobooks-index.js`。
- 进入有声书书架、直达某本书或导入旧备份时，才按需加载 `data/audiobooks.js` 和对应音频。
- 完整书目加载失败时显示可重试提示；背词、查词等首页功能照常可用。
- 保留原有存储键、备份 JSON 格式及离线直接打开能力；修复设置页切换学习范围后顶栏不同步的问题。
- 本地服务支持 gzip（仅影响本地预览，GitHub Pages 自带压缩），新增 Playwright 回归与 Lighthouse 预算。

运行时没有新增任何第三方依赖；新增的 Playwright、Lighthouse CI 和 Lighthouse 只在开发/测试时使用。

## 目录

```text
index.html                 页面外壳，仅引入词库、轻量索引和应用脚本
runtime.js                 file:// 访问时的本地数据引导
assets/app.js, styles.css  前端逻辑与样式
data/words.js              词库
data/audiobooks.js         完整书目（按需加载）
data/audiobooks-index.js   轻量目录（首页加载）
data/meta.json             词库与音频统计、内容版本
data/NOTICE-*.md, LICENSE-*  来源与许可说明
assets/audiobook/          589 段本地 MP3
tools/build_audiobook_index.mjs  生成并校验轻量索引
tools/run_lighthouse.mjs   运行移动端、桌面端 Lighthouse
tests/                     Playwright 回归测试
reports/lighthouse/        本地 Lighthouse HTML/JSON 报告（不发布）
```

## 开发与测试

要求 Node.js 20+、pnpm 11；Lighthouse 需要 Node.js 22.19+。

```bash
pnpm install
pnpm exec playwright install chromium
pnpm index:check
pnpm test
pnpm lighthouse
```

修改 `data/audiobooks.js` 后先执行 `pnpm index:build`，再执行 `pnpm index:check` 并同步提升版本号。Lighthouse 会启动独立的本地端口 4179，并把移动端和桌面端的 `report.html`、`report.json` 写入 `reports/lighthouse/`。

CI 配置在 `.github/workflows/ci.yml`：Push 或 Pull Request 时，Node 20 和 Node 22 分别运行全部 Playwright 回归；Node 22 另跑 Lighthouse 审计并上传报告 artifact。失败时保留 Playwright 与 Lighthouse 报告便于排查。发布前必须等待 CI 全部转绿；发布只包含运行时文件，不带开发依赖、测试、报告或校对资料。

直接双击 `index.html` 时没有 HTTP 服务，阅读器会自动退回本地目录索引和 `assets/` 音频，功能仍可用；本地预览或公网访问时按 HTTP 请求逐步加载。

## 数据与许可

- 词表来自 [exam-data/CETVocabulary](https://github.com/exam-data/CETVocabulary)，按 CC BY-NC-SA 4.0 使用；详见 `data/NOTICE-CETVocabulary.md` 与 `data/LICENSE-CETVocabulary.txt`。
- 7 篇契诃夫短篇英文原文取自 Project Gutenberg（[#55283](https://www.gutenberg.org/ebooks/55283)、[#13415](https://www.gutenberg.org/ebooks/13415)、[#1944](https://www.gutenberg.org/ebooks/1944)）；中文为机器翻译辅助的站内参考译文，未经人工逐句校订。
- 经典短篇配音由 VoiceStudio 0.6.3 使用 OmniVoice 英文预设声线合成；4 本原创短剧配音由 Edge TTS 合成。均为神经网络合成语音，不是真人录音。
- 详见 [使用说明](使用说明.md) 与 `data/NOTICE-Audiobooks.md`。
