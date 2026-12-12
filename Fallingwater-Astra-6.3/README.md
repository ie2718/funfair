# 流水别墅 · GPT 6.3 Astra

这是一个用 Three.js 编写的流水别墅主楼与溪谷模型。网页包含程序生成的几何、纹理和水流着色器，在支持 WebGL 2 的浏览器中打开 `index.html` 即可查看。

[在线浏览 3D](https://ie2718.github.io/funfair/Fallingwater-Astra-6.3/) · [观看建筑漫游影片](https://ie2718.github.io/funfair/Fallingwater-Astra-6.3/film/) · [影片渲染源码](./film/source/)

## 浏览模型

- 拖动旋转，滚轮缩放，按住右键拖动平移。触控设备上可用双指缩放和平移。
- 底部按钮可切换溪谷、正立面、露台、鸟瞰、东桥和客厅。东桥方向可查看玻璃罩下方的悬梯和沿溪浅水池。客厅可近看壁炉与餐区。
- 右上角按钮依次控制单独查看主楼、自动环绕、保存无界面 PNG、全屏显示。
- H 键隐藏或恢复界面。Home 键回到溪谷视角。

## 构建

本目录包含可直接浏览的静态网页。修改源码时，在本目录使用 Node.js 和 npm 重新打包。

```sh
npm ci
npm run build
```

构建输出为 `viewer.js`。使用 Three.js 0.180.0。

- src/house.js 按测绘图平面坐标定义建筑，标高和场景尺寸以米为单位。
- src/core.js 包含几何合并、材质和纹理生成函数。
- src/land.js 生成地形、岩石和植被。src/water.js 负责水流和飞溅颗粒。
- src/main.js 包含镜头、灯光和交互。src/ao.js 负责环境光遮蔽和色彩处理。
- index.html 包含界面和样式。
- film/source/ 包含 60 秒宣传片的场景、镜头、字卡、配乐和导出脚本。

## 本次修订

参照 HABS PA-5346 第 3 至 6 张图检查基础与三层轮廓，第 7 至 10 张图检查门窗分格、露台、屋面标高与悬梯。主楼设计为近似建模，楼层标高约为 0、2.845 和 5.277 米。

- 调整临水端的收分混凝土墩、溪面悬梯和吊杆，补上东侧浅水池。玻璃滑盖收回客厅内，半圆花槽位于窗外。
- 修订西侧通高钢窗、二层露台与格栅天窗、东端挑檐及支撑石墙。楼板预留客厅和上层楼梯开口。
- 重做不规则铺地和分层砂岩，加入壁炉、红色吊壶、餐桌椅与书柜。
- 加入转折岩台、分股落水、局部水沫和近岸植物。景观未按场地实测等高线建模。

## 模型范围与参考

以美国国会图书馆的 HABS PA-5346 主楼总平面、各层平面、立面和剖面图为比例参考。图纸像素经近似换算，部分结构、房间和楼梯做过简化。模型用于建筑可视化，不能用于施工或精确量测。景观、水量、家具和光照为示意，未建山坡上的独立客房楼。

- [美国国会图书馆测绘图集](https://www.loc.gov/resource/hhh.pa1690.sheet?st=gallery)
- [历史照片说明与拍摄方向](https://tile.loc.gov/storage-services/master/pnp/habshaer/pa/pa1600/pa1690/data/pa1690cap.pdf)
- [流水别墅官方建筑资料](https://fallingwater.org/history/the-kaufmanns-fallingwater/designing-fallingwater/)
- [官方建筑保护与材料说明](https://fallingwater.org/learn/preservation-and-collections/preservation-history/)
