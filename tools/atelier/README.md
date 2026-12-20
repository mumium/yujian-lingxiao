# 御剑凌霄的 Blender 模型

使用 Blender 5.2 LTS。在仓库根目录运行下面的命令。已提交的压缩游戏资源可直接运行，只有重建模型时才需要 Blender。

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/atelier/build.py
node build.mjs
python tools/atelier/performance.py
blender -b --factory-startup --python-exit-code 1 -P tools/atelier/build.py -- immortal
```

第一步可加 `-- harbour junk` 等名称单独重建。输出为 `models/*.blend`、`models/*.glb` 和 `assets/*.mesh`。生成的工作文件保存在本机。使用 `--draft` 时只写预览网格，会覆盖同名的游戏资源，发布前要重建正式版本。

`performance.py` 需要 Python、Playwright 和 Edge，设置环境变量 `GAME_BROWSER=chrome` 可改用 Chrome。脚本采样浏览器内的骨架动作。最后一步需要已生成的 portrait、robes、relics 和 models/performance.json，组合生成 immortal.blend 及 GLB。打开工程按空格播放，时间线共 301 帧。布料形变使用近似形态键，实时剑光、粒子和景深留在游戏中。

| 名称 | 内容 |
| --- | --- |
| portrait、robes、relics | 头部、发冠、青袍、手部、飞剑与风雷双翼 |
| abyss | 赤渊蛟王，分为冠角躯干、下颌、成对的鳃鳍和长尾，含三档精度 |
| marauder、drake、frost、phoenix | 敌修与野外异兽 |
| guardians、whale | 四属性龙与巨星鲸鲲 |
| gardens、eaves | 草木、飞檐鸱吻和柱饰 |
| harbour、junk | 天星城双塔、星盘、雕花石座、垂旗和三桅楼船 |
| karst | 六组风化峰顶和七组崖岸碎岩 |

近景曲面提高了采样密度。Blender 根据相邻法线和边方向计算曲率，把沟槽和边缘的色差与环境遮蔽一起烘进顶点颜色。材质分别设置丝绸和羽毛的光泽，以及玉石、鳞片和金属的罩面。游戏端用实时法线和视线计算反光，远景切换为简化网格。

`karst.py` 中主峰和侧峰网格分别使用 52 × 36 和 22 × 16 的分段。调整分段时同步更新 `vistas.js` 中的植被采样。峰体每个高度的碰撞半径由变换后的顶点生成。

`sculpt.py` 在 Blender 中构造几何、材质和顶点遮蔽，按远近打包三级网格。浏览器由 `atelier.js` 解压。建模函数以 Y 为上方，朝向 +Z，工程按 Blender 的 Z 轴向上转换。海墙、塔院、街区和水幕的布局由 starcity.js 与 starsea.js 在游戏中生成。

可用系统 Python 安装 NumPy、SciPy 和 Pillow 后单独运行 `python tools/atelier/relief.py` 生成法线与材质图集。颜色贴图直接使用仓库中的 PNG。
