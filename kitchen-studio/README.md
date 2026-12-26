# Dough Days · 厨房空间 14.1

这是独立的 3D 美术预览，包含揉面、发酵、切片、摆盘四个阶段。正式游戏仍在原来的目录里。此分支不触发游戏的 Pages 部署。

**版本说明**　这是按会话里保留的画面、尺寸与造型信息重建的版本。部分几何、木纹、材质与勾线重新制作过。没有找回旧版原始工程和 13 版截图，因此图集只展示本版的实际渲染。

## 直接使用

1. 下载 [Dough-Days-kit.zip](https://github.com/Ayla711/Dough-Days/raw/refs/heads/backup/kitchen-studio-v14/kitchen-studio/Dough-Days-kit.zip)，解压到一个新目录。保留目录结构。
2. 双击 `Kitchen.html`。模型、字体、着色器和浏览器运行代码已内嵌，可断网使用。需要能运行 WebGL 2 的浏览器。拖动旋转，滚轮缩放，双击复位。点击物件后，点「近看」对焦。
3. 只看画面时打开 `ink.html`。左右方向键翻页，点击大图查看原尺寸。点击「在 3D 中查看」打开同一机位。
4. 修改模型时打开 `Dough-Days.blend`。始终显示 `fixed`，再从 `knead`、`rise`、`slice`、`serve` 中单独显示一个集合。文件默认显示发酵阶段。纹理已打包进 Blender 文件。

| 文件 | 用途 |
| --- | --- |
| `Dough-Days.glb`、`Dough-Days-Serve.glb` | 单独的发酵、摆盘场景 |
| `stages.glb` | 四个阶段合一，浏览器按组名控制可见性。直接用通用 GLB 查看器打开会看到重叠的模型 |
| `scene.json`、`parts.csv` | 机位、物件分组、各网格世界坐标及尺寸。JSON 使用米，CSV 使用厘米 |
| `views/` | 30 张 1200 × 800 机位图 |
| `source/` | 本次离线包对应的建模脚本、网页源码、检查脚本和锁定的依赖版本 |
| `SHA256SUMS` | 压缩包内各文件的校验值 |

三渲二效果由浏览器里的 `draw.js`、`occlusion.js` 和 `ink.js` 共同生成。Blender 以及通用 GLB 查看器只显示基础材质。判断线条、景深、花束接触阴影时以 `Kitchen.html` 为准。

## 本次重点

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

## 保存新版本

`studio/` 属于可重建目录，Git 默认忽略它。需要备份时，把新生成的 `studio/Dough-Days-kit.zip` 复制到 `kitchen-studio/` 根目录，连同对应源码一起提交到备份分支。核对远程提交号和压缩包的 SHA-256 后，再清理本机副本。通过云预览链接访问时服务必须在线，离线包不受预览服务状态影响。
