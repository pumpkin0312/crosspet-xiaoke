# 小克的衣柜

给 [CrossPet](https://github.com/lokicorvus/crosspet) 桌宠里的 Claude 娘做的六套衣服，外加一个小插件：到点自动换衣服，动作更轻柔。支持 Mac 和 Windows。

![预览](preview.png)

## 有什么

**衣服**

- **小克 长裙半身**：主力款，脸看得清楚。会伸懒腰、敲电脑、写字、趴桌上睡，还会偷吃蓝莓
- **小克 长裙**：全身版
- **小克 短裙**：另一套画风，动作最多
- **小克 睡衣**：抱着枕头打瞌睡
- **小克 跨年**：斗篷、围巾和仙女棒
- **小克 春节**：红色新衣，递红包

**插件 xiaoke-main**（只在本机运行，不联网）

- **自动换装**：默认夜里 11 点到早上 8 点穿睡衣，跨年和春节换上节日的衣服。你手动换了衣服就听你的，到下个时段才会再换
- **动作轻一点**：把蹦跳和晃动收小放慢，坐在桌前时桌子不动。幅度可以自己调

## 怎么装

1. 装好 [CrossPet](https://github.com/lokicorvus/crosspet/releases/latest)，打开一次。
2. 在本页点绿色的 **Code → Download ZIP**，下载后解压。会用 git 的话直接克隆，以后更新更方便。
3. **Windows** 双击 `sync-windows.cmd`；**Mac** 双击 `sync-mac.command`，如果系统拦住，到「系统设置 → 隐私与安全性」里允许打开。Mac 需要有 python3。
4. 退出 CrossPet 再打开，右键她 → 换角色 → Claude，选一套「小克」。
5. 想要自动换装，到 设置 → 通用 → 本地插件，看过代码后给「xiaoke-main」点「信任并启用」。

安装脚本只会放进名字以 `claude-xiaoke-` 和 `xiaoke-` 开头的文件，你的设置和别的角色都不动。

**更新**：用 git 克隆的，双击同一个文件就行；下载 ZIP 的，重新下载再双击一次。

## 署名与协议

非商业同人作品，与 Anthropic 和 CrossPet 作者无关。

- **角色设计**：[ZipZipPipe（胖次狐）](https://space.bilibili.com/4168597)，原始角色形象和立绘的权利归原作者，要求署名、不可商用
- **立绘和素材来源**：[opsCar/claude-daxiaojie-assets](https://github.com/opsCar/claude-daxiaojie-assets)、[yqydy/dsh-whale-galgame](https://github.com/yqydy/dsh-whale-galgame)、[sus66618/ai-girls-gallery](https://github.com/sus66618/ai-girls-gallery)、[lmy414/ai-chan-sheets](https://github.com/lmy414/ai-chan-sheets)、[XYTong/AI_shoujo](https://github.com/XYTong/AI_shoujo)
- **新增的动作和衣服**：参照上述立绘，用 AI 生图工具生成，再抠图、裁切、缩放
- **图片**（`characters/` 和预览图）：我们有权许可的部分按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 分享，可以转载和修改，但要署名、不能商用、改编后用同样的协议。原作部分以原作者的要求为准
- **代码**（插件和脚本）：MIT，见 `LICENSE`

如果您是原作者，觉得哪里不妥，请提 Issue，我们会马上处理或删除。
