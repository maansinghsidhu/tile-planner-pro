# 瓷砖铺贴规划 Pro

> **语言：** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | **简体中文** | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

一款真正逐砖模拟铺贴排版、而非简单将面积相除的瓷砖计算器。

- Web 应用：https://tile-planner.web.app
- Android 包名：`app.tileplanner.pro`

## 核心功能

- **按真实排版计算，而非面积除法。** 计算引擎实际排布每一块砖，精确识别墙边裁切、余料复用与留缝宽度。
- **六种铺贴模式。** 正铺、1/2 工字铺、1/3 错缝、1/4 错缝、人字拼（45°/90°）与斜铺（45°）。
- **全套辅材清单。** 根据齿形刮刀规格计算瓷砖胶、填缝剂、水泥压力板、自流平、防水涂膜和收边条。
- **十三种程序化砖面质感**（大理石、石灰石、板岩、木纹、面包砖、文化砖、马赛克、六角砖、水磨石、混凝土、棋盘格与纯色），也支持拍摄自己的瓷砖照片。
- **2D 平面放样图、3D 门口透视图、PDF 放样单与 CSV 采购清单**一键导出。
- **本机离线相机数砖缝**（100% 免费离线），Play 版额外支持可选云端同步与 AI 设计工作室/顾问。
- **带来源与日期的材料价格指南**，支持替换为当地供应商报价。

## 构建与测试

```bash
npm install
npm test            # 单元测试 (vitest)
npm run typecheck   # tsc 类型检查
npm run lint        # ESLint 检查
npm run build       # 构建至 dist/
```
