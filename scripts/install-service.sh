#!/bin/bash
# PalestInk 开机自启动安装脚本

SERVICE_FILE="scripts/palest-ink.service"
SERVICE_NAME="palest-ink"
SYSTEMD_DIR="/etc/systemd/system"

echo "=== PalestInk 开机自启动安装 ==="
echo ""

# 检查是否以 root 运行
if [ "$EUID" -ne 0 ]; then
  echo "请以 root 权限运行此脚本 (sudo ./install-service.sh)"
  exit 1
fi

# 更新服务文件中的用户路径
CURRENT_USER=$(logname)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

sed -e "s|%USER%|$CURRENT_USER|g" \
    -e "s|/home/dx/data/web/palestInk|$PROJECT_DIR|g" \
    "$SERVICE_FILE" > "/tmp/$SERVICE_NAME.service"

# 复制服务文件到 systemd 目录
cp "/tmp/$SERVICE_NAME.service" "$SYSTEMD_DIR/$SERVICE_NAME.service"

# 重新加载 systemd
systemctl daemon-reload

# 启用服务
systemctl enable $SERVICE_NAME

# 启动服务
systemctl start $SERVICE_NAME

# 清理临时文件
rm "/tmp/$SERVICE_NAME.service"

echo ""
echo "✓ 服务已安装并启动"
echo ""
echo "常用命令:"
echo "  sudo systemctl status $SERVICE_NAME   # 查看状态"
echo "  sudo systemctl stop $SERVICE_NAME     # 停止服务"
echo "  sudo systemctl start $SERVICE_NAME    # 启动服务"
echo "  sudo systemctl disable $SERVICE_NAME  # 禁用开机自启"
echo ""
echo "服务运行在 http://localhost:3000"
