# ANTSPRO 图册站 · 部署指引（nginx）

目标：把 `antspro-site` 这套纯静态站部署到你的阿里云服务器（60.205.207.201，nginx）。

---

## 一、先搞清楚你的选择（二选一）

你现有的 www.antspro.com.cn 是 Shopify 挂的。新图册站部署后：

| 方案 | 地址 | 影响 |
|---|---|---|
| **A. 覆盖首页** | www.antspro.com.cn 直接指向图册站 | 替换掉现有 Shopify 首页 |
| **B. 子域名**（推荐过渡） | catalog.antspro.com.cn 指向图册站 | 保留现有 Shopify 首页，图册独立上线 |

**建议先用 B（子域名）**，两个网站并存，等图册完善后再切换成 A。下面的步骤按 B 写，末尾附 A 的差异。

---

## 二、步骤总览

1. 登录服务器
2. 上传站点文件到服务器
3. 添加 nginx 站点配置
4. 域名解析（DNS）加一条子域名记录
5. 测试访问

---

## 三、详细步骤

### 步骤 1：登录服务器（SSH）

在你**本地电脑**的终端（Terminal.app）里执行：

```bash
ssh root@60.205.207.201
```

- 用户名可能是 `root`（阿里云默认）
- 输入服务器密码（阿里云控制台设置的）
- 如果提示端口不是 22，改成 `ssh -p 端口 root@60.205.207.201`

> 阿里云 ECS 的 SSH 登录方式，在「阿里云控制台 → 云服务器 ECS → 实例 → 更多 → 远程连接」里也能查。有些新购实例默认禁止密码登录、要求密钥登录，如果密码登不上，告诉我，我教你怎么配密钥。

### 步骤 2：上传站点文件

站点文件我已经打包好了，需要先传到服务器。两种方式任选：

**方式 A（推荐，用 scp 从你电脑直接传）：**

在你**本地电脑**（不是服务器）新开一个终端窗口，执行：

```bash
scp /tmp/antspro-catalog-site.tar.gz root@60.205.207.201:/tmp/
```

> 注意：这个 tar.gz 文件现在在我（小莫）这台的 `/tmp/` 里，不在你电脑上。你需要先让我把文件发给你（用飞书发文件），你下载到本地电脑后再 scp 上传。或者下面方式 B 更简单。

**方式 B（在服务器上直接下载，绕过传文件）：**

登录服务器后，其实可以用更简单的办法——但需要你在服务器上能联网下载。我先不展开，建议用方式 A。

> 我这边可以直接通过飞书把 `antspro-catalog-site.tar.gz` 发给你，你下载到电脑，再 scp 上传到服务器。

### 步骤 3：解压到网站目录

登录服务器后执行：

```bash
# 创建网站目录
mkdir -p /var/www/antspro-catalog

# 解压
cd /tmp
tar -xzf antspro-catalog-site.tar.gz
cp -r antspro-site/* /var/www/antspro-catalog/

# 确认文件到位
ls -la /var/www/antspro-catalog/
```

应该能看到 `index.html`、`admin.html`、`css/`、`js/`、`data/`、`images/` 这些文件。

### 步骤 4：添加 nginx 站点配置

```bash
# 创建配置文件
vi /etc/nginx/conf.d/antspro-catalog.conf
```

粘贴以下内容（按 `i` 进入编辑，粘贴后按 `Esc`，输入 `:wq` 保存退出）：

```nginx
server {
    listen 80;
    server_name catalog.antspro.com.cn;

    root /var/www/antspro-catalog;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # JSON 和图片缓存
    location ~* \.(json|jpg|jpeg|png|webp|svg|css|js)$ {
        expires 1h;
        add_header Cache-Control "public";
    }
}
```

**（可选）如果要上 HTTPS**，可以之后用 certbot 免费申请证书，这里先 HTTP 跑通。

### 步骤 5：测试配置并重载 nginx

```bash
# 测试配置语法（有错误会提示）
nginx -t

# 重载（不中断现有服务）
nginx -s reload
```

看到 `syntax is ok` 和 `test is successful` 就说明配置没问题。

### 步骤 6：DNS 添加子域名解析

登录「阿里云控制台 → 域名 → 解析设置」（你域名 antspro.com.cn 的解析记录），**添加一条记录**：

| 类型 | 主机记录 | 记录值 |
|---|---|---|
| A | catalog | 60.205.207.201 |

（主机记录填 `catalog`，表示 catalog.antspro.com.cn；记录值填你的服务器 IP）

保存后等 1~10 分钟解析生效。

### 步骤 7：测试访问

浏览器打开：

```
http://catalog.antspro.com.cn
```

应该能看到图册了。手机也能访问。

---

## 四、如果要覆盖首页（方案 A）

把上面步骤里的 `catalog.antspro.com.cn` 全部改成 `www.antspro.com.cn`（或 `antspro.com.cn`），DNS 里 `www` 和 `@` 记录指向服务器 IP 即可。

---

## 五、常见问题

| 现象 | 原因 | 解决 |
|---|---|---|
| `nginx -t` 报错 | 配置语法错 | 检查分号、括号是否漏了 |
| 打开显示 403 | 目录权限问题 | `chmod -R 755 /var/www/antspro-catalog` |
| 打开显示 404 | 路径不对 | 确认文件在 `/var/www/antspro-catalog/index.html` |
| 域名解析了但打不开 | DNS 还没生效/防火墙 | 等几分钟；检查安全组是否放行 80 端口 |
| 阿里云安全组拦 80 端口 | 默认可能只开 22 | 控制台→安全组→放行 80 |

---

## 六、我现在就能帮你做的

1. **把站点文件发给你**（飞书发 tar.gz），你下载后上传
2. **等你告诉我 SSH 账号密码**（可选，你能自己操作就不用给我），我远程全自动部署

你先试到哪一步卡住了，随时截图/贴报错给我，我接着带你。
