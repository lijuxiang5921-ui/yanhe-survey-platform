# 言和组织调研平台（成形版）

前台：员工免登录填报 **一页总表**（含「填写范例」说明），历史多表类型仍可后台查看旧数据  
后台：`/admin.html` 登录后查看、筛选、删除、**导出 Excel**（含「调研一页总表」Sheet）  
存储：`data/records.json`（无 SQLite / 无需编译）

## 本地运行

```bash
cd yanhe-survey-platform
npm install
npm start
```

- 填报：<http://localhost:3000>  
- 后台：<http://localhost:3000/admin.html>

### 默认管理员（务必修改）

可通过环境变量覆盖：

| 变量 | 默认 |
|------|------|
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | `Admin@123456` |
| `SESSION_SECRET` | 开发用随机字符串（生产请换掉）|

示例：

```bash
export ADMIN_PASSWORD='你的强密码'
export SESSION_SECRET='至少32位随机串'
npm start
```

## 部署 Render

1. 代码上传到 GitHub，仓库根目录需包含：`package.json`、`server.js`、`public/`（含所有静态文件）。  
2. New → Web Service →  Connect 仓库  
3. **Build Command：** `npm install`  
4. **Start Command：** `npm start`  
5. 环境变量建议添加：`ADMIN_PASSWORD`、`SESSION_SECRET`；如遇 Node 版本问题可加 `NODE_VERSION` = `20`  
6. 部署成功后，首页为 `https://你的服务.onrender.com`，后台加 `/admin.html`

Render 免费实例会休眠；重要数据请勤用后台 **导出 Excel** 备份。

## 表单说明与评分口径

内置下拉已限制选项；与此前 Excel 模版字段对齐：

- **问题评分 / 严重程度 / 冗余评分**：1～5，越大表示问题越严重或部门越臃肿。  
- **可替代程度高**：流程规则清晰、重复性高，适合系统化或裁员增效前优先评估。

## 安全提示

- 生产环境必须使用 HTTPS（Render 默认满足）。  
- 定期修改管理员密码；`SESSION_SECRET` 勿泄露。  
- 问卷含组织信息，`records.json` 注意访问权限。
