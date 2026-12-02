# 白宫 · The White House

**Made by ChatGPT / Codex** — 白宫官邸、历史东翼、西翼及相连庭园的 Three.js 外观模型，参考约 2010 年的格局，funfair 展位陆。双击 `index.html` 即可在支持 WebGL 2 的浏览器中离线查看，Three.js、字体、材质与备用渲染图均包含在 HTML 内。

## 查看模型

拖动旋转，滚轮或双指缩放，双击建筑表面可对准细部。底部按钮切换北立面、南立面、东翼、西翼和鸟瞰，另可切换日光与暮色光照。打开「模型手记」可近看柱头、南门廊或屋顶，也可下载含材质与贴图的 GLB 及源码。键盘聚焦画布后使用方向键旋转、加减键缩放，按 R 复位。GLB 使用标准 EXT_mesh_gpu_instancing 扩展保存重复构件。

## 走进建筑

选「步行漫游」后从北门廊出发。靠近门时按 E、点击门扇或点屏幕上的「开门」。W A S D 或上下方向键移动，拖动画面环顾，左右方向键转身。手机使用左侧摇杆移动，另一只手指滑动画面环顾。再点「关门」可把门合上。按 Esc 或选「退出漫游」可回到外观。

官邸主层有迎宾厅、蓝色音乐厅、赤绸会客厅、绿绸阅览室、金色宴会厅与风景画廊。在外观模式先选南立面、东翼或西翼，再进入漫游，即可从相应的门廊步入花园小厅、花艺展厅或工艺陈列厅。九间厅室使用原创展陈布局。每对门都在 GLB 中保留了左右铰链节点和独立的开门动画片段。

## 建模依据

长廊连接两翼，西侧为玫瑰园，东侧为杰奎琳·肯尼迪花园。门窗、柱头、台阶、玻璃格栅、砖面、半椭圆凸窗、花架和植栽均由 JavaScript 生成。场景采用近似米制单位，压缩了两翼间距与庭园范围。

外观参考：[北门廊](https://www.whitehousehistory.org/photos/white-house-furnishings-north-portico) · [历史东翼](https://www.whitehousehistory.org/press-room/press-backgrounders/east-wing-fact-sheet) · [西翼历史照片](https://obamawhitehouse.archives.gov/about/inside-white-house/west-wing-tour/) · [玫瑰园](https://www.nps.gov/whho/learn/historyculture/rose-garden.htm)。

## 开发

本地预览可运行 `python3 Start-LAN.py`，同一局域网的设备即可访问窗口中显示的地址（端口 43170）。修改源码需 Node.js 18 或更新版本：

```sh
npm ci
npm run build
```

| 文件 | 内容 |
| --- | --- |
| `src/architecture.js` | 官邸立面、南北门廊、柱头、屋顶和旗帜 |
| `src/wings.js`、`src/layout.js` | 东西两翼、两条柱廊与建筑定位 |
| `src/gardens.js` | 地形、车道、玫瑰园、东花园格架、树木和喷泉 |
| `src/scene.js`、`src/export-model.js` | 共用场景与 GLB 导出 |
| `src/exhibit-layout.js`、`src/interiors.js` | 原创展厅布局、护墙装饰、画框、顶棚与钢琴 |
| `src/furniture.js`、`src/interior-art.js` | 成套家具、灯具、窗帘、原创画作与地毯 |
| `src/doors.js`、`src/walk.js` | 铰链、动画、视线、触控及步行碰撞 |
| `src/materials.js` | 石材、玻璃、屋面与程序化纹理 |
| `src/geometry.js` | 几何工具、局部坐标和重复构件实例化 |
| `src/main.js`、`src/ambient.js` | 镜头、操作、光照与环境遮蔽 |
| `src/viewer.html`、`src/viewer.css` | 展示界面 |

`downloads/White-House.glb` 为含材质贴图的导出模型。Three.js 使用 MIT 许可证；Instrument Serif 使用 SIL Open Font License 1.1，许可证随字体附在 `src/fonts`。
