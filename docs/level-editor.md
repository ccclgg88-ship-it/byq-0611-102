# 关卡编辑器 — JSON 字段说明

## levels.json 结构

关卡配置文件为 JSON 数组，每个元素代表一个关卡。

### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 关卡编号，从 1 开始递增 |
| targetScore | number | 是 | 过关所需目标分数 |
| maxMoves | number | 是 | 最大步数限制 |
| targetYun | object | 否 | 指定消除目标 |
| targetYun.yun | string | 是* | 目标蕴类型："form"/"feeling"/"perception"/"volition"/"consciousness" |
| targetYun.count | number | 是* | 需消除的目标数量 |
| initialBoard | number[][] | 否 | 初始棋盘布局（8×8），0-4 对应五蕴 |
| stars | [number, number, number] | 是 | 1/2/3 星分数阈值 |

### 蕴类型对照表

| 编号 | 英文标识 | 中文名 | 颜色 |
|------|---------|--------|------|
| 0 | form | 色 | #e74c3c |
| 1 | feeling | 受 | #3498db |
| 2 | perception | 想 | #2ecc71 |
| 3 | volition | 行 | #f39c12 |
| 4 | consciousness | 识 | #9b59b6 |

### 示例

```json
{
  "id": 1,
  "targetScore": 500,
  "maxMoves": 25,
  "targetYun": { "yun": "form", "count": 15 },
  "stars": [500, 750, 1000]
}
```

## narration.json 结构

旁白配置文件为 JSON 数组，每个元素代表一条旁白。

### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| levelId | number | 是 | 关联关卡编号 |
| trigger | string | 是 | 触发时机："start"/"clear"/"fail" |
| speaker | string | 是 | 说话者名称 |
| text | string | 是 | 旁白文字内容 |
| duration | number | 是 | 显示时长（毫秒） |
| skippable | boolean | 是 | 是否可跳过 |
