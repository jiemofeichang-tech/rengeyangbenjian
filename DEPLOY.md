# 人格样本间部署说明

这套项目当前是：

- Next.js 15
- Node.js 20
- 生产端口：`3210`
- 反向代理：`Nginx -> 127.0.0.1:3210`
- 进程守护：`PM2`

## 1. 先确认服务器状态

从你截图看，这台云服务器当前还有两个阻塞点：

- 实例状态是“待开通”
- `IP数量 = 0`

这意味着现在还不能直接对外部署。至少要先满足：

1. 实例变成可用/运行中
2. 分配 1 个公网 IPv4
3. 能通过 SSH 登录
4. 安全组或防火墙放行：
   - `22`：SSH
   - `80`：HTTP
   - `443`：HTTPS（后续配证书时用）

## 2. 服务器初始化

以 Ubuntu 22.04 为例，登录后执行：

```bash
sudo mkdir -p /var/www
sudo chown -R $USER:$USER /var/www
```

把本项目里的初始化脚本传到服务器后执行：

```bash
chmod +x deploy/server-setup.sh
./deploy/server-setup.sh
```

## 3. 上传项目

把整个项目上传到：

```bash
/var/www/rengeyangbenjian
```

推荐方式：

- `scp`
- WinSCP
- 或者服务器上 `git clone`（如果你后续放到 Git 仓库）

最终目录里至少要有：

- `package.json`
- `package-lock.json`
- `app/`
- `components/`
- `lib/`
- `data/`
- `public/`（如果后续加入）
- `ecosystem.config.cjs`

## 4. 安装依赖并启动

进入项目目录：

```bash
cd /var/www/rengeyangbenjian
chmod +x deploy/deploy-app.sh
./deploy/deploy-app.sh
```

等价手工命令是：

```bash
npm ci
npm run build
pm2 startOrReload ecosystem.config.cjs
pm2 save
```

查看运行状态：

```bash
pm2 status
pm2 logs rengeyangbenjian
curl http://127.0.0.1:3210
```

## 5. 配置 Nginx

把 `deploy/nginx-rengeyangbenjian.conf` 放到：

```bash
/etc/nginx/sites-available/rengeyangbenjian
```

然后执行：

```bash
sudo ln -sf /etc/nginx/sites-available/rengeyangbenjian /etc/nginx/sites-enabled/rengeyangbenjian
sudo nginx -t
sudo systemctl reload nginx
```

如果默认站点占用，可以先删掉：

```bash
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 6. 可选：绑定域名和 HTTPS

域名解析到服务器公网 IP 后，可继续执行：

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
```

## 7. 更新发布

以后每次更新代码后，在服务器执行：

```bash
cd /var/www/rengeyangbenjian
npm ci
npm run build
pm2 startOrReload ecosystem.config.cjs
```

## 8. 当前结论

这项目本身已经可以部署，不依赖额外数据库环境变量。

现在真正缺的是服务器侧这三件事：

1. 实例开通完成
2. 公网 IP
3. SSH 登录信息

你把公网 IP、SSH 用户名和登录方式给我后，我可以继续把线上命令一步步给你，或者直接按这套配置帮你落地。
