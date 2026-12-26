# Dough Days · 厨房空间 14.3

这是独立的 3D 美术预览，包含揉面、发酵、切片、摆盘四个阶段。正式游戏仍在原来的目录里。此分支不触发游戏的 Pages 部署。

**版本说明**　这是按会话里保留的画面、尺寸与造型信息重建的版本。部分几何、木纹、材质与勾线重新制作过。第 13 版的原始工程未找回。14.3 对照提供的第 13 版截图重画了糖盐罐和台面线条。图集里供拖动对比的是重建后的 14.2 和 14.3 两版。

## 直接使用

1. 下载 [Dough-Days-kit.zip](https://github.com/Ayla711/Dough-Days/raw/refs/heads/backup/kitchen-studio-v14/kitchen-studio/Dough-Days-kit.zip)，解压到一个新目录。保留目录结构。
2. 双击 `Kitchen.html`。模型、字体、着色器和浏览器运行代码已内嵌，可断网使用。需要能运行 WebGL 2 的浏览器。拖动旋转，滚轮缩放，双击复位。点击物件后，点「近看」对焦。
3. 只看画面时打开 `ink.html`。左右方向键翻页，点击大图查看原尺寸。在「盐罐与糖罐」和「糖罐与软木塞」点击「对比 14.2」，拖动分隔线或用方向键调整。点击「在 3D 中查看」打开同一机位。
4. 修改模型时打开 `Dough-Days.blend`。始终显示 `fixed`，再从 `knead`、`rise`、`slice`、`serve` 中单独显示一个集合。文件默认显示发酵阶段。纹理已打包进 Blender 文件。

| 文件 | 用途 |
| --- | --- |
| `Dough-Days.glb`、`Dough-Days-Serve.glb` | 单独的发酵、摆盘场景 |
| `stages.glb` | 四个阶段合一，浏览器按组名控制可见性。直接用通用 GLB 查看器打开会看到重叠的模型 |
| `scene.json`、`parts.csv` | 机位、物件分组、各网格世界坐标及尺寸。JSON 使用米，CSV 使用厘米 |
| `views/` | 30 张 1200 × 800 机位图 |
| `source/` | 本次离线包对应的建模脚本、网页源码、检查脚本和锁定的依赖版本 |
| `SHA256SUMS` | 压缩包内各文件的校验值 |

三渲二效果由浏览器里的 `draw.js`、`pantry.js`、`occlusion.js` 和 `ink.js` 共同生成。Blender 以及通用 GLB 查看器只显示基础材质。判断线条、景深、花束接触阴影时以 `Kitchen.html` 为准。

## 本次重点

- 两个玻璃罐各有独立的轮廓遮罩。沿软木塞、玻璃卷边、厚底和纸签分别勾线，线宽随视距和朝向变化。透明部分仍然能看到背景。
- 用作对比的两张 14.2 原尺寸预览来自已验证的 `33b1700` 归档，保存在 `source/reference/`。本次未移动相机。

- 「盐罐旁」沿用第 13 版参考图的构图。两只玻璃罐恢复低装量、软木塞、纸签手写字与分段的窗光反射。台面用长短不一的墨线表现木纹，遇到木结时分叉、绕行。
- 「花束」下方的亚麻茶巾有两层错开的布边和一处翻角。织纹按布料的展开坐标绘制。导出前检查两层布和台面、花束之间是否穿插。

- B 斜俯视和「花束」近景可检查花头高低、叶尖落点、茎与花萼连接。用花束几何体的上下表面计算局部遮蔽。最低叶尖、花瓣和外层包装纸距木台分别约 0.17、0.47、0.36 毫米。
- 「黄油」近景按圆角上两面的等距位置勾出单条转折线，分开处理黄油块、小片和瓷碟。两块黄油底面与碟面高度都为 91.6 厘米。
- A 为正交俯视，B 为透视斜俯视。全景、平面、光路使用同一套物件坐标。窗光来自右后方，高度角 50°。
- 「餐盘与木板同框」可以检查剩余欧包、刀具与餐盘的位置。

## 从源代码重建

在本分支的 `kitchen-studio/` 或离线包解压后的 `source/` 中运行。验证环境为 Linux、Node.js 24、Blender 4.3.2 和 Python 3。确保命令行可找到 `blender`。首次安装依赖需要网络。

```sh
npm ci
npm run build
# 有系统 Chromium 时可通过 CHROME 指定路径，否则可用下方命令安装浏览器
npx playwright install chromium
npm run views
npm run verify
npm run kit
npm start
```

浏览器访问 `http://localhost:3000/kitchen-3d/`。构建写入 `studio/`，不会改动正式游戏。只调整网页代码时可单独执行 `node bundle.cjs`。若要生成与改动匹配的新图集和离线包，再运行 `npm run views`、`npm run verify` 和 `npm run kit`。

## 保存与恢复

厨房预览使用独立分支 `backup/kitchen-studio-v14`。在这个分支的 `kitchen-studio/` 内维护源码，预览进程和编辑器共用同一目录。所有提交都保留在 Git 历史中。可用 [80540ed](https://github.com/Ayla711/Dough-Days/tree/80540ed3f8641488e885725cff7d095d26c39fc1/kitchen-studio) 取回最早验证过的 14.1 重建包。

### 机器重置后

以下命令只需要 Git 和 Python 3。在一个新的父目录执行。恢复程序检查整个 ZIP 和包内的文件校验值，拒绝覆盖现有目录。离线打开 `studio/Kitchen.html` 即可直接查看模型。继续编辑前再安装依赖。

```sh
git clone --single-branch --branch backup/kitchen-studio-v14 https://github.com/Ayla711/Dough-Days.git dough-kitchen
cd dough-kitchen/kitchen-studio
python3 save.py restore studio
```

从中途保存的提交恢复时，分支里的源文件可能比离线包中的版本新。保留分支源文件。要继续渲染新版，按上面的说明重建。若要重现特定版本，在新目录中检出那一次完整备份的提交后再解包。

### 工作中

逐项审核改动，并用 `git add` 明确指定要保存的文件。只把获准备份的厨房文件放进这个分支。手工修改的模型和素材要先在生成目录外保存原件并纳入版本控制，打包时将新文件类型加入 `pack.py` 的源码清单。

- 每完成一个阶段，尤其是长时间渲染之前，执行 `npm run checkpoint -- "本次变更说明"`。命令会提交已暂存的源码，推送到 GitHub，并核对远程提交号。离线包仍保留最近一次完整备份。
- 要交付新预览时，先更新模型、网页和相应图集，再运行 `npm run backup -- "本次变更说明"`。命令先保存源码，再执行离线交互测试、打包与校验，随后提交完整包，从全新的 Git 目录回读远程文件，核对校验值和对应源码。
- 完整备份成功时，末行会显示 `Verified remote archive` 以及提交号。可以通过 `npm run verify-remote` 单独复核最近一次完整备份。
- 这两个保存命令会访问 GitHub。普通编辑、构建和预览不在后台推送。遇到断网、权限问题、远程领先或校验失败时，请保留本地改动，处理后重新核对。不要强行覆盖远端。
