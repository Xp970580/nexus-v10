# 工程脚本

## 构建与发布

- `build/build_release.py`：生成发布包。运行前先确认脚本内的站点目录为 `v8`，输出包放 `releases/`。
- `build/verify_resources.py`：复验资源链接。
- `build/check_resources.py`：批量检查 89 条资源入口，结果写入 `reports/link-check-report.json`。

## 运行方式

在项目根目录执行：

```powershell
python scripts/build/check_resources.py
python scripts/build/verify_resources.py
python scripts/build/build_release.py
```

第三方接口、CORS、403/401 的结果只作为“待复验”，不当作站点失效结论。
