# 上架到 Render（您只需在浏览器里点几次）

Cursor 里的 AI **不能登录您的 GitHub / Render**，所以账号授权这一步只能您本人完成。
下面从开始到生成 `https://…` **约 15 分钟**。

---

## 第一步：代码放到 GitHub

### 若没有仓库

1. 打开 https://github.com/new  
2. Repository name：`yanhe-survey-platform`  
3. 选 **Private**（推荐，公司内部用）  
4. **不要**勾选 “Add README”  
5. 点 **Create repository**

### 在项目目录推送（在您电脑终端执行）

```bash
cd /Users/zhaowei/Desktop/ppt/yanhe-survey-platform
git init
git add -A
git commit -m "Deploy: yanhe survey platform"
git branch -M main
git remote add origin https://github.com/你的用户名/yanhe-survey-platform.git
git push -u origin main
```

把 `你的用户名` 和仓库路径换成您在上一步创建的。

### 若终端提示输入 Password

GitHub 已不支持用「账户登录密码」推送。`Password` 处请粘贴 **Personal Access Token (classic)**，创建时：

- **Note** 必填（任意备注，如 `Mac push`）
- 勾选 **`repo`** 权限（私有仓库必须）

创建入口：<https://github.com/settings/tokens>

---

## 第二步：连 Render

1. 打开 https://render.com 注册/登录  
2. 点 **Dashboard** → **New** → **Blueprint**  
3. **Connect** 刚才的 GitHub 仓库  
4. 选中 `yanhe-survey-platform`  
5. Review 后出现 `render.yaml` 预览 → **Apply**

若没有 Blueprint 入口，改用 **Web Service**：

1. **New** → **Web Service** → Connect repo  
2. **Runtime**：Node  
3. **Build Command**：`npm install`  
4. **Start Command**：`npm start`  
5. **Advanced** → **Add Environment Variable**：
   - `NODE_VERSION` = `20`
   - `ADMIN_PASSWORD` = `您自选强密码`
   - `SESSION_SECRET` = `随便打32位以上英文字母数字`
6. **Create Web Service**

---

## 第三步：拿网址发全员

部署完成后顶部有 **Live URL**，例如：

`https://yanhe-survey-platform-xxxx.onrender.com`

- **员工填表**：把这个链接发微信群/邮箱（末尾可加 `/`，也可不加）  
- **您登录后台**：`https://同上/admin.html`

---

## 注意

1. Render **免费实例**在无访问时会休眠，第一次打开要等约 **30 秒** 唤醒  
2. 务必改 **ADMIN_PASSWORD**，不要用默认口令  
3. 填表页面**无任何登录**，知道链接就能提交；只适合发**内部**，不要发朋友圈  

---

遇到问题把 Render 页面的 **Logs** 里最后几十行报错复制下来即可排查。
