# Hawkeye - 行为路径时间线

一个美观、现代化的前端项目，用于展示和管理行为路径的时间线。

## ✨ 特性

- 🎨 **精美的 UI 设计** - 使用渐变色、阴影和动画效果打造现代化界面
- 📅 **按日期分组** - 自动将事件按日期分组，方便查看
- 🔍 **可展开/折叠** - 日期组和事件详情都可以展开/折叠
- 🏷️ **分类标签** - 支持多种事件分类（订单、支付、用户、系统等）
- ➕ **添加记录** - 可以通过表单添加新的行为记录
- 💾 **导入/导出** - 支持 JSON 格式的数据导入和导出
- 📱 **响应式设计** - 适配不同屏幕尺寸
- ⚡ **流畅动画** - 使用 CSS 动画提升用户体验

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

然后在浏览器中打开 `http://localhost:5173`

### 3. 构建生产版本

```bash
npm run build
```

### 4. 预览生产构建

```bash
npm run preview
```

## 📊 数据格式

每个行为路径事件的数据格式如下：

```typescript
{
  id: string;           // 唯一标识符
  route: string;        // 路由名称，如 "order", "payment"
  date: string;         // 日期，格式：YYYY-MM-DD
  time: string;         // 时间，格式：HH:MM:SS
  timestamp: number;    // Unix 时间戳
  category?: string;    // 分类（可选）：order, payment, user, system, error
  description?: string; // 描述信息（可选）
}
```

### 示例数据

```json
{
  "id": "1",
  "route": "order",
  "date": "2025-10-20",
  "time": "10:20:25",
  "timestamp": 1729418425000,
  "category": "order",
  "description": "用户创建订单"
}
```

## 🎨 技术栈

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Tailwind CSS** - 样式框架
- **Lucide React** - 图标库

## 📁 项目结构

```
Hawkeye/
├── src/
│   ├── components/
│   │   └── Timeline.tsx       # 时间线组件
│   ├── types/
│   │   └── index.ts          # TypeScript 类型定义
│   ├── App.tsx               # 主应用组件
│   ├── main.tsx              # 应用入口
│   └── index.css             # 全局样式
├── public/                   # 静态资源
├── index.html               # HTML 模板
├── package.json             # 项目配置
├── tsconfig.json            # TypeScript 配置
├── vite.config.ts           # Vite 配置
└── tailwind.config.js       # Tailwind 配置
```

## 🎯 使用指南

### 添加新记录

1. 点击右上角的"添加记录"按钮
2. 填写路由名称（必填）
3. 选择分类、日期和时间
4. 可选添加描述信息
5. 点击"确认添加"

### 查看详情

- 点击日期头部可以展开/折叠该日期下的所有事件
- 点击单个事件卡片可以展开/折叠事件详情

### 导出数据

点击"导出"按钮，将当前所有数据导出为 JSON 文件

### 导入数据

点击"导入"按钮，选择之前导出的 JSON 文件进行导入

## 🎨 自定义分类颜色

在 `Timeline.tsx` 中的 `getCategoryColor` 函数可以自定义不同分类的颜色：

```typescript
const getCategoryColor = (category?: string) => {
  const colors: Record<string, string> = {
    order: 'bg-blue-500',      // 蓝色
    payment: 'bg-green-500',   // 绿色
    user: 'bg-purple-500',     // 紫色
    system: 'bg-gray-500',     // 灰色
    error: 'bg-red-500',       // 红色
    default: 'bg-indigo-500'   // 默认靛蓝色
  };
  return colors[category || 'default'] || colors.default;
};
```

修改

## 📝 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

Made with ❤️ by Hawkeye Team


