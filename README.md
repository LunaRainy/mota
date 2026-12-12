# 潮钟塔　Tidebell

每当港口报潮，城里就有一户人从名册上消失。校音师弥迦沿着钟声登塔，在第五十层决定这座城市是否还要迎来下一次涨潮。

![干船坞实机画面](assets/game.png)

## 1.1 画风

默认使用「经典地牢」原创图集，包含灰砖、暗石地面、披风剑士、彩色史莱姆、骷髅、法师等，兼容 1.0 存档。标题页的「声音与设置」和游戏内的「设置」可以切换到「夜港」。图鉴和日志会随之变化，攻略和原始回放以夜港名称为准。

## 开始游戏

下载仓库并解压，双击 [dist/index.html](dist/index.html)。网页已包含图集、地图、声音和游戏代码，在 Edge 或 Chrome 中无需服务器即可离线游玩。GitHub 文件预览页只显示源码。

Windows 也可单独下载 [Tidebell.exe](dist/Tidebell.exe)。这个未签名的 .NET Framework 启动器会把内嵌网页释放到本机 LocalAppData 下的 Tidebell/1.1 目录，并调用默认浏览器。可以只使用 HTML 版。

存档属于当前浏览器和本地文件所在位置。换电脑、移动网页、更换启动方式、清除浏览器数据前，请先在「存档」中导出 JSON。自动档和两个决策备份之外，还有 10 个手动档和快存档。

## 操作

|输入|用途|
|---|---|
|方向键、WASD|移动，长按连走|
|鼠标、触屏|点选目标，仅穿越空地与可经过的楼梯。开锁、有损战斗另行确认|
|空格|使用脚下楼梯|
|E / M / F / B|调整姿态、怪物图鉴、楼层传送、背包|
|Z / Q / L|撤销、快存、快读|
|Esc|关闭弹窗或打开设置|

建议先试经典模式。先取左右两侧的晶石，再考虑清理中间的敌人。怪物脚下的数字就是预计损血。点击图鉴可查技能、攻防临界及加攻收益。在每章的第三、第七层停钟，能大幅降低章主强度。

## 内容与工具

- 五章，50 座正式楼层，5 个潮下空间。76 种敌人，9 位人物，5 份委托，11 个密匣事件，3 个结局。
- [航海攻略](WALKTHROUGH.md) 按层列出经典破晓线。另有 [设计说明](DESIGN.md)、[数值分析](BALANCE.md)、[技术架构](ARCHITECTURE.md)、[测试报告与已知问题](TEST_REPORT.md)、[开发记录](DEVELOPMENT.md) 和 [素材清单](ASSETS_LICENSE.md)。
- 双击 [dist/editor.html](dist/editor.html) 打开制图室。点选笔刷，左键放置，右键擦除。复制时点矩形两个角，再点粘贴位置。单层测试使用独立实验状态，正式通关工具从初始状态开始。编辑后导出地图或世界数据。
- 制图室中选「打开通关记录」，加载 [replays](replays) 下的 JSON。可单步、连续播放或跳至末尾。文件名第一位 0、1、2 对应休闲、经典、挑战，第二位 1、2、3 对应守潮人、破晓、万家灯火。

## 从源码构建

Node.js 24.19 已测试。正式游戏没有第三方运行依赖。所有命令在仓库根目录执行。

```sh
npm run build
npm run solve
npm test
npm run replay
npm run report
```

图形回归另需本机 Edge 与 Playwright Core。首次准备测试环境时运行 npm ci，再运行 npm run ui。可通过 BROWSER 环境变量选择其他已安装的 Chromium 通道。资产已提交，需要重新绘图时使用 Python 3、Pillow ，依次执行 python tools/art.py 和 python tools/classic.py。

Windows 下可在构建网页后用 PowerShell 运行 ./tools/windows.ps1 编译启动器并校验资源。编译依赖系统 .NET Framework 4.x 的 csc.exe。

![夜港标题画面](assets/title.png)
