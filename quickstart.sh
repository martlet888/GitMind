#!/bin/bash

# 知识库系统快速启动脚本

echo "🚀 知识库系统快速启动"
echo "========================"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js 20+"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"

# 安装依赖
echo ""
echo "📦 安装依赖..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi

echo "✅ 依赖安装完成"

# 创建 .env 文件（如果不存在）
if [ ! -f .env ]; then
    echo ""
    echo "📝 创建环境配置文件..."
    cp .env.example .env
    echo "✅ 已创建 .env 文件，请编辑设置您的 API 密钥"
fi

# 启动选项
echo ""
echo "请选择启动模式："
echo "1) 启动 API 服务器（供 MCP 客户端连接）"
echo "2) 启动本地 MCP 服务器（直接访问本地文件）"
echo "3) 退出"
read -p "请输入选项 [1-3]: " choice

case $choice in
    1)
        echo ""
        echo "🌐 启动 API 服务器..."
        echo "API 地址: http://localhost:3000/api"
        echo "按 Ctrl+C 停止"
        npm run start:api
        ;;
    2)
        echo ""
        echo "📁 启动本地 MCP 服务器..."
        npm run start
        ;;
    3)
        echo "再见！"
        exit 0
        ;;
    *)
        echo "无效选项"
        exit 1
        ;;
esac
