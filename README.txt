灰翼 · 个人作品集 — 独立静态网站
导出日期：2026-12-03
内容基于线上第 43 版：已移除 FINISH 和光效展示，UI Logo 放大 35%。

一、发布
将本文件所在文件夹中的全部文件上传到任意静态网站服务器的公开目录。
确保 index.html 位于该目录根部，assets 和 vendor 的相对位置保持不变。
不需要 Node.js、构建命令、数据库、ChatGPT 登录或后端服务。
可放在域名根目录或子目录；所有网站资源使用相对路径。
服务器需正常提供 .js、.json、.glb、.webp 和 .svg 文件，并使用正确 MIME 类型。

二、本地预览
不要直接双击 index.html：浏览器会限制 file:// 下的模块、JSON 和模型读取。
安装 Python 3 后，在此文件夹运行：
python -m http.server 8000
然后访问 http://localhost:8000
也可运行附带的 preview.py（仅监听本机）。

三、内容与修改
index.html：页面结构；style.css：样式与手机适配；app.js：交互。
portfolio.json：个人资料、作品信息与素材路径。
character-media.js：角色展示编排；viewer.js、tank-viewer.js：模型查看器。
assets：图片、GIF、模型和贴图；vendor/three：本地 3D 依赖及许可证。
页面采用系统字体，无需下载外部字体。
修改 portfolio.json 或素材后重新上传即可。
已有作品管理功能只保存当前浏览器草稿，不会自动修改服务器文件；
需导出 JSON 替换 portfolio.json 后重新上传。访客看不到其他人的本地草稿。

四、独立性与功能
保留响应式布局、作品分类、详情页、浮起效果、GIF 动画与 3D 模型交互。
3D 库已本地化，正常浏览无需访问 CDN 或原 chatgpt.site 域名。
资源需通过 HTTP/HTTPS 访问。外部联系链接仍按原配置打开。
素材权利归原作者/相应权利人；Three.js 使用 MIT 许可证，见 vendor/three/LICENSE。
