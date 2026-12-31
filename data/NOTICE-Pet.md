# 大肥鱼角色与小屋：来源、修改与许可

## 角色形象与模型

本网站的大肥鱼三维模型来自开源项目 [PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model](https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model)，原样保留模型文件 `assets/pet/dafeiyu.glb`，未另行建模。

上游项目声明：「溟月」原型来自上善无形，女仆鲸鱼娘／DeepSeek 版本由 ZipZipPipe 设计；该仓库中的大肥鱼是基于这些设计的三维演绎。共享角色形象、服装参考图、角色图集、衣柜镜像、动作参考数据和含角色的 GLB 时，请保留原署名、标注修改，并遵循 CC BY-NC-SA 4.0 的非商业与相同方式共享要求。

- 原型作者：<https://space.bilibili.com/4456176>
- 版本设计者：<https://space.bilibili.com/4168597>
- 设计说明：<https://www.bilibili.com/opus/1247156596114456581>
- 许可全文：`assets/pet/licenses/CC-BY-NC-SA-4.0.txt`
- 上游许可与第三方声明：`assets/pet/licenses/THIRD_PARTY_NOTICES.md`、`assets/pet/licenses/LICENSE`

## 小屋场景

`assets/pet/cottage.glb` 的小屋、院落与场景基于上游的 astrbot_plugin_private_companion 场景代码；上游场景源码与构建工具按 AGPL-3.0 使用。我们将其封装为本站独立网页中的 3D 场景并制作了首页动画帧，符合非商业使用与署名要求。

- 上游场景：<https://github.com/menglimi/astrbot_plugin_private_companion>
- 上游许可：`assets/pet/licenses/LICENSE`（AGPL-3.0）

本站对模型的改动：

1. 在 `tools/pet-scene.js` 中加载原始 GLB，在浏览器内播放模型自带动画并按心情切换。
2. 将首页五种心情（开心、饥饿、口渴、孤单、无聊）的动画渲染为 `assets/pet/home-*.webp`，每个约 32–41 KB，用作首页动态小像；这些图由原始 3D 模型帧转码，未另行建模。
3. 使用 Three.js（MIT 许可）与 esbuild（MIT 许可）在构建时生成 `assets/pet-scene.bundle.js`；Three.js 许可原文见 `assets/pet/licenses/`。

以上角色与场景仅用于本站的非商业学习与陪伴玩法，许可与同一方式共享要求继续适用。若你分发或改编本网站，请保留本说明与 `assets/pet/licenses/` 中的许可文件。
