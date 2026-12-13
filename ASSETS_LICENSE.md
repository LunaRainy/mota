# 素材记录

本仓库的游戏素材为本项目原创，随项目提供供游玩、构建和测试使用。未取用其他游戏的图像、声音、地图、角色或剧情。未另行指定开放源代码或素材再分发许可证。

|路径|内容与制作|
|---|---|
|tools/stone.py、assets/stone.png、stone-motion.png、stone.json、stone.ico、paving.png|1.2 默认画风，程序化绘制的原生 32 像素图块、待机帧、图标和铺地图案。参考 [24 层魔塔](https://github.com/z1137254268/24mota) 的配色和界面布局，自行绘制与实现，未打包该项目的文件|
|assets/uplands.png|晴空石塔封面，由 OpenAI 图像生成工具根据本项目的钟塔、海湾和草坡场景描述生成|
|tools/classic.py、assets/classic.png、assets/classic-motion.png、assets/classic.ico|1.1 默认的经典地牢图集、敌人第二帧、剑士图标。原创绘制，复用 atlas.json 坐标，不含原版魔塔贴图|
|data/classic-names.json|经典画风显示名，按章与敌人编号索引|
|tools/art.py|手绘索引像素模板、调色板、描边、姿态帧、砌石与港景绘制源。固定随机种子只用于装饰细节|
|assets/atlas.png、assets/atlas.json|32 像素格图集与像素坐标。包含 76 个敌人条目、9 个 NPC、四向各 3 帧主角，地面、墙、门、道具及界面图标。部分敌人共用基础轮廓，按章节变化冠饰与配色|
|assets/harbor.png、assets/bell.ico|480 × 270 标题背景、启动器图标|
|assets/music.json、src/sound.js|标题、五章、首领共七组原创音序。浏览器实时合成伴奏及移动、开门、命中、拾取、机关、失败、通关声效|
|assets/title.png、game.png、phone.png、book.png、editor.png、chapter4.png、ending.png|Edge 实机截图。ending 为自动化界面测试，画面中的计时不代表玩家时长|

中文字体使用浏览器可用的系统字体，不打包字体。Pillow 仅用于开发时绘图，Playwright Core 仅用于自动化测试，未嵌入发行网页。
