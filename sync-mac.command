#!/bin/bash
cd "$(dirname "$0")" || exit 1
/usr/bin/env python3 sync/sync.py "$@"
echo
read -n 1 -s -r -p "按任意键关闭"
echo
