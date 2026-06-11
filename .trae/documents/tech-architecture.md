## 1. 架构设计

```mermaid
graph TB
    "前端 React 应用" --> "游戏核心引擎"
    "前端 React 应用" --> "UI 组件层"
    "游戏核心引擎" --> "棋盘状态管理"
    "游戏核心引擎" --> "消除判定引擎"
    "游戏核心引擎" --> "死局检测 & 洗牌"
    "游戏核心引擎" --> "Combo 计算器"
    "UI 组件层" --> "选关页面"
    "UI 组件层" --> "游戏页面（Canvas + HUD）"
    "UI 组件层" --> "结算页面"
    "UI 组件层" --> "旁白系统"
    "配置数据层" --> "levels.json"
    "配置数据层" --> "narration.json"
    "本地存储层" --> "localStorage 排行榜"
    "本地存储层" --> "游戏进度存档"
    "本地存储层" --> "设置（音效/旁白）"
```

## 2. 技术说明

- **前端框架**：React 18 + TypeScript + Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **游戏渲染**：Canvas 2D（逻辑 30 FPS，渲染 60 FPS）
- **测试框架**：Vitest
- **后端**：无服务端
- **数据持久化**：localStorage
- **部署**：Docker + Nginx

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 选关页面，关卡地图展示 |
| `/game/:levelId` | 游戏页面，8×8 棋盘游戏 |
| `/result/:levelId` | 结算页面，得分和排行榜 |

## 4. 项目目录结构

```
src/
├── components/          # UI 组件
│   ├── Board.tsx        # Canvas 棋盘组件
│   ├── Hud.tsx          # 游戏 HUD 信息栏
│   ├── Narration.tsx    # 旁白对话框
│   ├── PauseModal.tsx   # 暂停弹窗
│   └── StarRating.tsx   # 星级评定
├── pages/
│   ├── LevelSelect.tsx  # 选关页面
│   ├── Game.tsx         # 游戏页面
│   └── Result.tsx       # 结算页面
├── engine/              # 游戏核心引擎
│   ├── board.ts         # 棋盘状态管理
│   ├── matcher.ts       # 消除判定
│   ├── combo.ts         # Combo 倍率计算
│   ├── deadcheck.ts     # 死局检测
│   ├── shuffler.ts      # 洗牌算法
│   └── scorer.ts        # 得分计算
├── renderer/            # Canvas 渲染层
│   ├── boardRenderer.ts # 棋盘渲染
│   └── animator.ts      # 动画系统
├── store/               # Zustand 状态
│   ├── gameStore.ts     # 游戏状态
│   └── appStore.ts      # 应用全局状态
├── data/                # 配置数据
│   ├── levels.json      # 关卡配置
│   └── narration.json   # 旁白配置
├── hooks/               # 自定义 Hooks
│   ├── useGameLoop.ts   # 游戏主循环
│   └── useResize.ts     # 窗口 resize
├── utils/               # 工具函数
│   ├── audio.ts         # 音效管理
│   └── storage.ts       # localStorage 封装
├── types/               # TypeScript 类型
│   └── game.ts          # 游戏类型定义
├── App.tsx
└── main.tsx
public/
└── sprites/             # 蕴方块精灵图
docs/
├── rules.md             # 消除规则表
└── level-editor.md      # 关卡编辑器说明
docker-compose.yml
nginx.conf
```

## 5. 核心数据结构

### 5.1 棋盘类型

```typescript
type YunType = 'form' | 'feeling' | 'perception' | 'volition' | 'consciousness';

interface Cell {
  yun: YunType;
  isPrajna: boolean;
  row: number;
  col: number;
}

interface BoardState {
  cells: Cell[][];
  score: number;
  movesLeft: number;
  comboMultiplier: number;
  comboCount: number;
  undoStack: BoardSnapshot[];
  shuffleCount: number;
}
```

### 5.2 关卡配置（levels.json）

```typescript
interface LevelConfig {
  id: number;
  targetScore: number;
  maxMoves: number;
  targetYun?: { yun: YunType; count: number };
  initialBoard?: number[][];
  stars: [number, number, number]; // 1/2/3 星分数阈值
}
```

### 5.3 旁白配置（narration.json）

```typescript
interface Narration {
  levelId: number;
  trigger: 'start' | 'clear' | 'fail';
  speaker: string;
  text: string;
  duration: number;
  skippable: boolean;
}
```

### 5.4 排行榜数据

```typescript
interface LeaderboardEntry {
  score: number;
  levelId: number;
  date: string;
  stars: number;
}
```

## 6. 核心算法说明

### 6.1 消除判定
遍历棋盘所有行和列，检测连续 3 个及以上同色蕴方块。标记所有待消除位置，同时检测 4 连生成「般若」炸弹。

### 6.2 Combo 倍率
连锁消除时倍率递增：初始 ×1，每次连锁 ×1.5，上限 ×5。取值序列：1 → 1.5 → 2.25 → 3.375 → 5。

### 6.3 死局检测
穷举 8×8 棋盘上所有相邻交换（水平+垂直，约 112 种），模拟每次交换后检测是否产生消除。若全部不可消除则判定死局。

### 6.4 洗牌算法
Fisher-Yates 洗牌后重新检查是否存在可消除步，若不存在则重新洗牌，直到满足条件或达到最大尝试次数。

### 6.5 游戏循环
- 逻辑更新：30 FPS，处理消除判定、下落、combo
- 渲染更新：60 FPS，绘制棋盘、动画、特效
- 使用 requestAnimationFrame + 时间累积器分离逻辑与渲染帧率
