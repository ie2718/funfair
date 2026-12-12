# 流水别墅 · Fallingwater

本片的 Three.js 场景、镜头、片头片尾、音乐和导出脚本。模型根据建筑外观与空间关系近似搭建。成片为 60 秒，30 fps，1920 × 1080，画面区 1920 × 864。

## 在 Windows x64 上重新渲染

使用 Node.js 22 或更高版本、Python 3、支持 WebGL 2 的 Chrome 及显卡驱动。默认使用 C:/Program Files/Google/Chrome/Application/chrome.exe，可用环境变量 CHROME_PATH 自定义 Chrome 路径。中文片头使用宋体。请在独立空目录中解压，从该目录运行以下命令。

    npm install
    python -m pip install numpy scipy
    npm run render

渲染分四批进行。脚本会覆盖本目录的同名文件，包括 take 下的中间帧、score.wav、Fallingwater-Film.mp4 和 Fallingwater-Preview.jpg。预留约 3 GB 磁盘空间。显卡、字体或浏览器的差异会影响画面。

## 调整与预览

* shots.js 的每段包含开始时间（秒）、镜头名、起中终三个关键帧。每帧依次为相机 xyz、目标 xyz、垂直视场角、焦距平面距离、虚化强度和横滚角。
* 使用 node shoot.cjs board 0 1 生成起中终分镜表，见 take/10000.jpg 和 take/10001.jpg。分镜表不含字幕。
* 使用 node shoot.cjs final 765 900 单独重拍露台进入客厅这一段。起始帧包含在内，结束帧不包含在内。已有全部帧和配乐时，npm run encode 重新合成。
* house.js、land.js、water.js、core.js 定义模型与环境。stage.js 控制照明和渲染，ao.js 负责后期，titles.js 绘制动态字幕。score.py 用 NumPy 和 SciPy 合成音乐与环境声。改动配乐后运行 python score.py，再重新合成。
* 可选检查需要 python -m pip install opencv-python，然后运行 python verify.py。
