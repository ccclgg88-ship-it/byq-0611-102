# 五蕴消解

一款以佛教「五蕴」为主题的 2D 三消益智游戏。在 8×8 棋盘上交换蕴方块，三连消除得分，在佛陀旁白引导下体悟「诸行无常」。

## 技术栈

- React 18 + TypeScript + Vite
- Canvas 2D 渲染（逻辑 30 FPS，渲染 60 FPS）
- Zustand 状态管理
- Tailwind CSS
- Vitest 测试

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 运行测试
npm test

# 类型检查
npm run check
```

## 游戏玩法

1. **选关**：在关卡地图中选择已解锁的关卡
2. **游戏**：点击选择一个蕴方块，再点击相邻方块交换位置
3. **消除**：三个及以上同色蕴方块连线即消除得分
4. **般若炸弹**：四连消除生成般若炸弹，可炸毁周围 3×3
5. **Combo**：连锁消除倍率 ×1.5 递增，上限 ×5
6. **过关**：达到目标分数即过关，解锁下一关

## 项目结构

```
src/
├── engine/       游戏核心引擎（消除、combo、死局检测、洗牌）
├── renderer/     Canvas 2D 渲染层
├── store/        Zustand 状态管理
├── components/   UI 组件
├── pages/        页面（选关、游戏、结算）
├── data/         关卡和旁白配置 JSON
├── hooks/        自定义 React Hooks
├── utils/        工具函数（音效、存储）
└── types/        TypeScript 类型定义
```

## Docker 部署

```bash
# 构建
npm run build

# 启动
docker-compose up -d

# 访问
http://localhost:8080
```

## 文档

- [消除规则表](docs/rules.md)
- [关卡编辑器字段说明](docs/level-editor.md)
