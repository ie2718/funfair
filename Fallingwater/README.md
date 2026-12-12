# 流水别墅 · Fallingwater

**Made by ChatGPT / Codex** — 使用 Three.js 重建赖特为考夫曼一家设计的流水别墅，funfair 展位伍。双击 `index.html` 即可在支持 WebGL 2 的浏览器中离线查看。可拖动环绕、滚轮缩放、右键平移，触屏支持双指操作。

## 建筑漫游影片

[在线观看](https://ie2718.github.io/funfair/Fallingwater/film/) · [下载 MP4](https://ie2718.github.io/funfair/Fallingwater/film/Fallingwater-Film.mp4) · [渲染源码](./film/source/)

60 秒、1080p、30 帧每秒。镜头沿熊溪、悬挑露台和客厅推进，最后从空中俯瞰场地。影片含原创器乐配乐和合成环境声。

## 查看和编辑

- 四个预设机位分别面向西南立面、悬挑露台、临水悬梯和整个场地。数字键 1 至 4 可切换机位。
- 树形按钮控制林木显示，播放按钮控制水流动画。右上角的资料面板包含测绘资料与模型下载入口。
- `Fallingwater-Architecture.glb` 包含主楼、溪面悬梯、入口桥、有盖步道和山侧客舍，按建筑层级和材料组织。
- `Fallingwater.glb` 另含熊溪、跌水、砂岩河岸和林地。两个 GLB 均以米为单位，内嵌网格、贴图和四个相机。流水动画在 Three.js 交互版中播放。

## 建模依据

主楼三层轮廓、露台错位、东侧格栅、砂岩核心、入口桥和客舍的位置关系参考美国历史建筑测绘 HABS PA-5346。山地高程、植物分布、家具、石材排布及局部尺寸为参照图像所作的近似重建。[美国国会图书馆测绘图](https://www.loc.gov/resource/hhh.pa1690.sheet/?st=gallery) · [赖特基金会建筑资料](https://franklloydwright.org/site/fallingwater/)

## 开发

本地预览可运行 `npm start`，然后访问 [本机预览](http://127.0.0.1:4173)。`viewer.js` 包含交互场景使用的资源。

```sh
npm ci
npm run build
npm start
```

建筑建模、地形水系和植被分别位于 `src/house.js`、`src/landscape.js`、`src/woodland.js` 和 `src/scans.js`。修改源码后运行构建命令即可更新离线入口。以下命令使用本机 Chromium 重新导出模型和实景截图，压缩 GLB 并检查结构。可通过 `CHROME_BIN` 指定浏览器路径。

```sh
node scripts/capture.mjs --check --export --views=classic,terrace,stair,site
npm run compress
node scripts/validate.mjs
```

仓库中的 GLB 使用 `KHR_draco_mesh_compression`（16 位量化）压缩，以保持在 GitHub 单文件大小限制内；支持 Draco 的 glTF 查看器可直接打开。重新导出未压缩的 GLB 后需再运行 `npm run compress`。

## 第三方自然素材

建筑、场地曲面、主要岩棚、溪流和树木骨架均在项目内生成。以下 Poly Haven 素材以 CC0 提供，已随项目保存在本地。[Poly Haven 许可](https://polyhaven.com/license)

- 岩石与地表使用 [Rock Face 03](https://polyhaven.com/a/rock_face_03)、[Mossy Rock](https://polyhaven.com/a/mossy_rock)、[Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) 和 [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01)。
- 树皮、反射与远景光照使用 [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) 和 [Mossy Forest](https://polyhaven.com/a/mossy_forest)。
- 溪岸点景采用 [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01)、[Fern 02](https://polyhaven.com/a/fern_02) 和 [Shrub 03](https://polyhaven.com/a/shrub_03)。
