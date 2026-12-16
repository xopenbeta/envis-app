# 更新日志 / Changelog

## [0.17.0] - 2026-12-16

### 新增 / Added
- ✨ Go service: install and manage Go 1.27.5 / 1.26.12 / 1.25.14 / 1.24.13 / 1.23.12 from the xopenbeta `go-archive` source, covering macOS / Linux / Windows, with `bin` added to PATH and `GOROOT` exported on activation.
- ✨ Go 服务：从 xopenbeta 的 `go-archive` 源安装管理 Go 1.27.5 / 1.26.12 / 1.25.14 / 1.24.13 / 1.23.12，覆盖 macOS / Linux / Windows；激活时把 `bin` 加入 PATH 并导出 `GOROOT`。
- ✨ C# / .NET SDK service: install and manage .NET SDK 11.0.101 / 10.0.405 / 9.0.321 / 8.0.428 from the xopenbeta `cs-archive` source, with the package root added to PATH and `DOTNET_ROOT` exported on activation.
- ✨ C# / .NET SDK 服务：从 xopenbeta 的 `cs-archive` 源安装管理 .NET SDK 11.0.101 / 10.0.405 / 9.0.321 / 8.0.428；激活时把包根目录加入 PATH 并导出 `DOTNET_ROOT`。
- ✨ Download dialog: shows the size of the package about to be downloaded, probed with a HEAD request and following the configured proxy.
- ✨ 下载弹窗：标注即将下载的包体积，用 HEAD 请求探测并跟随已配置的代理。

### 改进 / Improved
- ♻️ Inputs match the quick-set button style: the 1px border turns `primary` on hover and stays while focused, the 2px focus ring is gone, and the change animates with the same `transition-all duration-250`.
- ♻️ 输入框统一为快速设置按钮的样式：hover 时 1px 边框变 `primary`、聚焦时保持，去掉 2px 焦点环，并采用同样的 `transition-all duration-250` 动效。
- ♻️ Download dialog: the proxy block under advanced options no longer has an outer border.
- ♻️ 下载弹窗：高级选项里的代理模块去掉外边框。

## [0.16.0] - 2026-12-10

### 新增 / Added
- ✨ PHP service: install and manage PHP 8.6 / 8.5 / 8.4 / 8.3 / 8.2 from the xopenbeta `php-archive` source, with macOS / Linux / Windows packages and an automatic fallback from the macOS arm64 build to the Intel one.
- ✨ PHP 服务：从 xopenbeta 的 `php-archive` 源安装管理 PHP 8.6 / 8.5 / 8.4 / 8.3 / 8.2，覆盖 macOS / Linux / Windows；macOS arm64 包缺失时自动回落到 Intel 包。
- ✨ PHP activation: the selected version is prepended to PATH (`bin` + `sbin`) and exports `PHP_HOME`, plus `PHPRC` when the bundled `php.ini` exists, so `php`, `phpize` and `php-fpm` work in the terminal without further setup.
- ✨ PHP 激活：选中版本会把 `bin` + `sbin` 加入 PATH 并导出 `PHP_HOME`；包内 `php.ini` 存在时同时导出 `PHPRC`，终端里可直接使用 `php`、`phpize` 与 `php-fpm`。
- ✨ PHP panel: service summary (version, install directory, executable, config directory) plus a `php.ini` card with "Overview / Source" tabs and ini syntax highlighting.
- ✨ PHP 面板：服务摘要（版本、安装目录、可执行文件、配置目录），以及带「配置概览 / 配置源码」两个 Tab、支持 ini 语法高亮的 `php.ini` 卡片。
- ✨ php.ini path picker: the configuration file can be re-selected through the system file dialog; the choice is stored in the service metadata (`PHP_INI`).
- ✨ php.ini 路径选择：配置文件可通过系统文件选择框重新指定，结果写入服务 metadata（`PHP_INI`）。
- ✨ php.ini overview reports the effective values of `memory_limit`, `upload_max_filesize`, `post_max_size`, `max_execution_time` and `date.timezone`, ignoring commented-out lines.
- ✨ php.ini 概览展示 `memory_limit`、`upload_max_filesize`、`post_max_size`、`max_execution_time`、`date.timezone` 的**实际生效值**，自动忽略被注释掉的行。

### 改进 / Improved
- ♻️ PHP sits next to Java in the add-service menu and uses its own service icon.
- ♻️ PHP 在「添加服务」菜单里紧挨 Java 排列，并使用独立的服务图标。

## [0.15.3] - 2026-12-08

### 新增 / Added
- ✨ Configuration file picker: MySQL, MariaDB, PostgreSQL, MongoDB and Redis can now choose `my.cnf` / `mongod.conf` / `redis.conf` through the system file dialog; the picked path is written to the service metadata and the configuration is re-parsed immediately.
- ✨ 配置文件选择：MySQL、MariaDB、PostgreSQL、MongoDB、Redis 现在可以通过系统文件选择框挑选 `my.cnf` / `mongod.conf` / `redis.conf`，选中后写入服务 metadata 并立即重新解析。
- ✨ Startup timing: a `[startup]` summary reports how long each boot phase takes — module ready, first paint, system settings, environment list, UI ready and auto-start.
- ✨ 启动耗时埋点：新增 `[startup]` 汇总，分别报告模块就绪、首帧、系统设置、环境列表、界面可用与自动启动各阶段的耗时。

### 改进 / Improved
- ♻️ Faster startup: the interface is released as soon as the environment list arrives instead of waiting for auto-start to finish; system settings and the environment list are fetched in parallel; the focus refresh fired right after boot is skipped.
- ♻️ 启动提速：环境列表一到手就放行界面，不再等自动启动全部完成；系统设置与环境列表改为并行获取；跳过启动瞬间触发的重复 focus 刷新。
- ♻️ Custom service rows: the delete button now sits inside the input, stays visible, and turns red on hover.
- ♻️ 自定义服务行：删除按钮移入输入框内部、常驻可见，悬停时变红。
- ♻️ Removed the "saving / saved" indicator from the custom service panels.
- ♻️ 去掉自定义服务面板的「保存中 / 已保存」状态提示。
- ♻️ Form field spacing unified: with a description the control sits 4px below it and the description has no margin; without a description the control sits 8px below the title.
- ♻️ 表单字段间距统一：有描述时描述不带外边距、控件下移 4px；无描述时控件下移 8px。
- ♻️ Redis configuration overview now uses the same key-value rows as the other database panels.
- ♻️ Redis 配置概览改为与其他数据库一致的键值行。

### 修复 / Fixed
- 🐛 Disabled and read-only inputs no longer fade out or show a not-allowed cursor; they keep a grey fill, a normal cursor and selectable text.
- 🐛 修复禁用 / 只读输入框整体淡化、指针变成禁止符的问题；现在保持灰底、正常指针，且文字可以选中复制。
- 🐛 MongoDB no longer renders two stacked tab bars after the switch to the shared configuration tabs.
- 🐛 修复 MongoDB 在改用共享配置 Tab 之后出现两条重复 Tab 栏的问题。

## [0.15.2] - 2026-12-06

### 新增 / Added
- ✨ Config tabs: Nginx/Apache and MySQL/MariaDB/PostgreSQL/MongoDB/Redis now provide "Overview / Source" tabs with syntax-highlighted configuration source.
- ✨ 配置 Tab：Nginx/Apache 与 MySQL/MariaDB/PostgreSQL/MongoDB/Redis 配置区新增「配置概览 / 配置源码」切换，源码带语法高亮。
- ✨ Database config overview: MySQL, MariaDB, PostgreSQL and MongoDB show a flat key-value overview (config file, data directory, log file, host, port).
- ✨ 数据库配置概览：MySQL、MariaDB、PostgreSQL、MongoDB 以扁平 key-value 展示配置文件、数据目录、日志文件、主机与端口。
- ✨ Nginx config validation: new `nginx -t` check with a pass/fail toast.
- ✨ Nginx 配置校验：新增 `nginx -t` 校验，结果以 toast 提示。
- ✨ Node.js settings auto-save: registry, config prefix and PNPM_HOME are saved with 600ms debounce, folder picker and save status.
- ✨ Node.js 设置自动保存：仓库地址、配置前缀、PNPM_HOME 支持 600ms 防抖自动保存，并带文件夹选择与保存状态提示。
- ✨ Node.js version docs: the panel title and icon link to the localized envis.app Node.js versions article.
- ✨ Node.js 版本说明入口：面板标题与图标可跳转到对应语言的 envis.app Node.js 版本说明。

## [0.15.0] - 2026-11-28

### 新增 / Added
- ✨ 自定义服务配置支持自动保存

## [0.14.0] - 2026-11-01

### 新增 / Added
- ✨ 新增 Apache HTTP Server 服务（2.4.69）：支持从 apache-archive 下载安装（Windows / macOS / Linux）、生成环境级 `httpd.conf`、启动 / 停止 / 重启、配置校验（`httpd -t`）与运行状态探测
- ✨ Apache 服务面板：展示监听端口、ServerName、DocumentRoot、ErrorLog、已加载模块与虚拟主机概览，并支持一键校验配置、打开配置目录
- ✨ Apache 环境隔离：`APACHE_HOME` / `APACHE_CONF` 随环境激活注入，站点目录与日志按环境独立
- ✨ Apache 独立进程管理：Windows 使用 `-X` 单进程模式启动，Unix 非 root 时自动覆盖 `User` / `Group`，与发行包自带 `apachectl` 行为一致

### 改进 / Improved
- ♻️ 抽取 `archive`（zip / tar.gz 解压、单层目录提升、目录清理）与 `probe`（pid 文件、进程名、监听端口探测）公共模块，Nginx 与 Apache 共用，Nginx 侧减少约 240 行重复实现
- ♻️ GUI 全局锁统一改为 poison 恢复（`unwrap_or_else(|p| p.into_inner())`），单个后台 panic 不再引发后续 IPC 连锁失败

### 修复 / Fixed
- 🐛 修复 ShellManager 初始化失败（shell 配置备份被占用 / 拒绝访问）导致应用启动崩溃的问题：改为记录日志并降级运行，不再 panic
- 🐛 修复创建服务数据目录、写入服务配置文件在安全软件短暂锁定时直接失败的问题：增加约 2.5 秒重试，并在错误信息中带上完整路径与系统错误
- 🐛 修复 esbuild 临时文件被安全软件锁定导致构建失败的问题：Vite 构建临时目录改用项目内 `.tmp/vite-temp`
- 🐛 修复 Windows 下 Apache 父进程向子进程传递含空格 ServerRoot 失败（`AH00419`）的问题

## [0.13.16] - 2026-09-25

### 新增 / Added
- ✨ UI 设计语言规范与视觉速查页（`doc/design/`），并把设计 token 补齐为可执行体系：完整字阶、字族、动效时长、`color-scheme`、`::selection`、`prefers-reduced-motion`
- ✨ AI 助手面板支持 Markdown 渲染与代码语法高亮，新增消息复制、回到最新、错误态区分、输入框自动增高
- ✨ 新增两个构建守卫并接入 `build`：`check:i18n`（重复键 / 中英键对齐 / 键引用可解析）与 `check:a11y`（对话框标题 / 图标按钮可访问名）
- ✨ 环境列表与服务列表支持键盘操作；删除环境、清空日志、刷新页面补齐二次确认
- ✨ 应用图标更新为新的 E 标识，并新增矢量母版 `E.svg`、矢量导航 logo 与 favicon

### 修复 / Fixed
- 🐛 修复暗色主题下主按钮、链接、勾选态、进度条、骨架屏集体失效（`.dark { --primary }` 引用了未声明的 `--n-30`）
- 🐛 修复 18 处指向不存在词条的 `t()` 调用（界面会直接把原始 key 渲染给用户）
- 🐛 修复 nginx / dnsmasq / host 三个配置页完全硬编码中文、绕过 i18n 的问题
- 🐛 修复暗色下 Tooltip 不可读（86% 灰底配白字，对比度仅 1.38:1）
- 🐛 修复 28 处输入框与所在卡片同色，导致看不到可输入区域
- 🐛 修复服务下载状态四态同为 success 绿，无法区分「下载中」与「已装好」
- 🐛 修复日志面板、服务列表选中态等处互相冲突的重复样式类
- 🐛 修复全屏加载遮罩缺少 z-index（`z-100` 不是有效类），会被日志面板与弹窗盖住
- 🐛 修复三栏分隔线不可见，以及中栏与 AI 栏表面层级在暗色下颠倒
- 🐛 修复 favicon 404（两个 HTML 引用的 `/envis.svg` 实际并不存在）
- 🐛 修复移动端「浅色外壳包着深色终端」的硬接缝
- 🐛 修复词条表中 en.json 整块重复的 58 键 `welcome` 段与 zh.json 的 3 个重复键（`JSON.parse` 会静默取最后一个）

### 改进 / Improved
- ♻️ 主题色恢复为最初设定的蓝色（`--primary` / `--focus` / `--ring` 同值），修正此前被改成近黑的主题色
- ♻️ 可访问性：47 个对话框补齐标题、104 个纯图标控件补齐可访问名、焦点环与 ring-offset 统一
- ♻️ 排版层级：列表行标题 14px / 副标题 12px；34 处卡片标题由 12px 提到 13px semibold（此前比正文还小）
- ♻️ 导航栏底部主操作按钮恢复主文字色、32px 命中区与 16px 图标（此前被按次要图标处理成浅灰）
- ♻️ 次要文字对比度提升到达标（3.95:1 → 4.95:1）
- ♻️ 对话框关闭按钮改为 28×28 命中区，浮动层圆角统一为 16px
- ♻️ 端口输入改为数字输入并限制在 1–65535
- ♻️ envis-core 版本列表新增 Node.js v24.21.0 (LTS Krypton)
- ♻️ 构建守卫兼容 Windows：路径解析改用 `fileURLToPath`（`URL.pathname` 在 Windows 上会得到 `/D:/...` 导致 ENOENT），换行统一按 LF 处理
- ♻️ 重写中英 README：修正协议声明（MIT → GPL-3.0）、补齐 15 种服务清单、架构分层、配置与数据位置、FAQ

## [0.13.15] - 2026-06-19

### 修复 / Fixed
- 🐛 修复Mariadb启动问题

## [0.13.14] - 2026-06-19

### 修复 / Fixed
- 🐛 修复Postgre启动问题

## [0.13.13] - 2026-06-19

### 新增 / Added
- ✨ 新增Postgre新机制

### 修复 / Fixed
- 🐛 修复生产环境日志行为：非移动 PC 入口在生产环境抑制控制台输出，避免运行期日志噪声
- 🐛 修复应用内日志采集稳定性：统一前端日志 store 与 Rust 日志事件映射，改进日志面板记录一致性

### 改进 / Improved
- ♻️ 增强移动端网络请求容错：新增主/备服务地址 fallback 机制，提升接口调用可用性

## [0.13.11] - 2026-05-29

### 改进 / Improved
- ♻️ 升级mysql版本
- ♻️ 添加代理能力

## [0.13.9] - 2026-05-29

### 改进 / Improved
- ♻️ 升级rust版本

## [0.13.8] - 2026-05-29

### 改进 / Improved
- ♻️ 升级rust版本

## [0.13.7] - 2026-05-14

### 改进 / Improved
- ♻️ 代码优化

## [0.13.6] - 2026-05-13

### 新增 / Added
- ✨ 新增服务运行状态自动推送机制：后端启动专用轮询线程（500ms 间隔），扫描所有已激活环境中的已激活服务，通过各服务管理器检测进程运行状态，一旦状态发生变化即主动向前端推送 `status:service` 事件，实现服务状态实时联动，无需前端主动轮询

### 改进 / Improved
- ♻️ 移除各服务面板（MariaDB / MongoDB / MySQL / Nginx / PostgreSQL / Redis）在启动 / 停止 / 重启操作后手动调用 `refreshServiceStatus()` 的逻辑，状态更新统一由后端事件驱动，降低前端冗余轮询开销

## [0.13.5] - 2026-05-12

### 新增 / Added
- ✨ 新增主动信息发送，解决windows运行过慢问题

### 修复 / Fixed
- 🐛 修复i18n

## [0.13.4] - 2026-05-11

### 新增 / Added
- ✨ 新增环境导出/导入功能：可将环境配置（远程仓库地址、镜像源等可移植配置）导出为 JSON 文件，并在其他机器上一键导入，快速复现环境结构；导入时自动处理同名冲突（追加序号）、跳过本地路径与初始化数据，安全且不触发下载流程
- ✨ 新增文件保存/打开对话框 IPC 接口（`save_file_dialog`、`open_file_dialog`、`write_file_content`），支持带文件类型过滤的原生对话框交互

### 修复 / Fixed
- 🐛 修复设置对话框（General / System / AI）初始状态初始化异常的问题

## [0.13.3] - 2026-05-11

### 新增 / Added
- ✨ Node.js 支持版本列表新增 v21.7.3 与 v23.11.1，覆盖更多非 LTS 版本场景

### 改进 / Improved
- ♻️ 设置对话框（General / System / AI）全面引入 pending 状态管理：所有改动在点击保存前仅存于本地临时状态，点击"恢复"可一键还原所有未保存更改，避免逐项即时生效导致的误操作
- ♻️ 数据目录迁移时机调整为保存时触发：文件夹选择操作仅更新 pending 路径，实际迁移与 Toast 提示统一在点击保存后执行，交互流程更清晰一致

## [0.13.2] - 2026-05-08

### 新增 / Added
- ✨ 新增自定义服务项目目录功能：支持在服务配置界面设置默认项目目录，激活环境时自动跳转至指定目录，并提供 VSCode 打开项目、文件管理器浏览、终端打开等快捷方式，提升自定义服务的工程化支持

### 改进 / Improved
- ♻️ 增强自定义服务配置面板展示，新增项目目录、环境变量、别名、PATH 等配置选项的统一管理界面，提升自定义服务的配置易用性

## [0.13.1] - 2026-05-06

### 新增 / Added
- ✨ CLI 新增 `rs` 子命令（`refresh` 缩写），并补齐 zsh/bash 补全与 shell wrapper 联动，支持更快捷地刷新 Shell 配置

### 修复 / Fixed
- 🐛 修复 Nginx 启动链路在后台进程场景下可能阻塞的问题：启动改为非阻塞 `spawn` 并关闭 stdout/stderr 捕获，避免前端启动流程卡死
- 🐛 修复 Nginx `error_log` 路径在含空格或 Windows 路径分隔符场景下的兼容性问题：自动规范化路径并补齐引号，提升跨平台启动稳定性
- 🐛 修复 Nginx `logs` 路径异常（同名文件占位）导致目录创建与启动异常的问题：启动前自动清理并重建日志目录
- 🐛 修复 Rust 服务激活与 CARGO_HOME 配置的环境变量联动问题：激活/更新时同步维护 `CARGO_HOME/bin` 的 PATH 注入与清理
- 🐛 修复 MySQL 数据目录解析错误：数据目录回归到安装目录下 `data` 子目录

### 改进 / Improved
- ♻️ 强化跨平台路径处理：新增统一路径转换工具并在 MongoDB/Redis/PostgreSQL/Nginx/FileManager 等模块复用，减少手工分隔符替换导致的路径风险
- ♻️ Rust 服务可用版本策略收敛到 `1.85.0+`，并在激活时增加 edition2024 最低版本校验，降低低版本工具链带来的兼容性问题

## [0.13.0] - 2026-04-28

### 新增 / Added
- ✨ 新增 Rust 服务支持：可在环境面板中添加并管理 Rust 工具链，支持配置 RUST_HOME 与 CARGO_HOME 路径，激活后自动注入 `RUST_HOME`、`CARGO_HOME` 环境变量并追加 `~/.cargo/bin` 到 PATH，实现多环境 Rust 版本隔离

### 修复 / Fixed
- 🐛 修复 Host、Java、Node.js、Python（pip）、SSL 等多个服务面板的激活状态判断依赖 prop 快照而非实时轮询的问题：统一接入 `useServiceDataStatus` 轮询 Hook，确保服务状态变更后面板 UI 实时联动

## [0.12.6] - 2026-04-27

### 新增 / Added
- ✨ Shell 命令行 Tab 补全支持：`envis` 与 `ev` 命令现支持 zsh 和 bash 的 Tab 补全，子命令（list/ls/use/refresh）与环境名称均可自动补全，提升命令行使用体验
- ✨ CLI 新增 `list`/`ls` 命令：在终端中执行 `envis list` 可列出所有环境及当前激活状态，活跃环境以 `*` 标记展示

### 修复 / Fixed
- 🐛 修复 macOS / Linux 下打开 PostgreSQL 客户端（psql）时因动态库路径缺失导致的启动失败：打开客户端时自动注入 `DYLD_LIBRARY_PATH`（macOS）或 `LD_LIBRARY_PATH`（Linux），确保 PostgreSQL 自带的动态库能被正确加载
- 🐛 修复环境状态、服务状态与服务数据轮询器在高频场景下产生重复并发请求的问题：新增请求锁（`isRefreshingRef`），轮询任务执行期间跳过后续触发，降低后端压力与状态竞争

### 改进 / Improved
- ♻️ 服务总览页面将系统监控面板上移至最顶部，优先展示资源使用概况，提升信息层级清晰度
- ♻️ 服务快捷命令卡片移除 Tooltip 外层包裹，简化 DOM 层级，优化渲染性能
- ♻️ 后端 `get_all_environments` 与环境切换链路新增分阶段性能日志，便于排查启动与切换慢的根因

## [0.12.5] - 2026-04-23

### 新增 / Added
- ✨ 欢迎页新增 Windows Defender 性能优化提示横幅：Windows 用户可查看将 Envis 工作目录加入排除项的操作步骤，并支持记住关闭状态，减少首次使用时的性能排查成本
- ✨ 服务总览新增自定义服务快捷命令区：自动汇总自定义服务 aliases，并支持在面板内一键执行命令与查看执行结果

### 修复 / Fixed
- 🐛 修复环境与服务数据相关 Hook 的导入、方法命名和参数契约不一致问题：同步调整创建、重命名、删除、激活服务及环境切换调用，避免前端交互链路因接口不匹配导致异常
- 🐛 修复环境启停与选中状态同步不稳定的问题：环境切换改为走统一的“切换并激活/停用”链路，补齐最后使用环境记录更新，降低环境状态与界面展示不一致的概率
- 🐛 修复应用设置初始化后主题与语言未稳定联动的问题：拆分 `useSettings`、`useI18n`、`useTheme` 责任边界，确保本地设置能正确驱动界面语言与主题
- 🐛 修复自定义服务快捷命令标题翻译键错误，补齐中英文文案映射

### 改进 / Improved
- ♻️ 抽离统一的环境/服务状态轮询 Hook，并整理应用级 store 结构，减少页面内重复轮询与分散状态访问，提升服务面板、导航栏和日志面板的状态同步一致性

## [0.12.3] - 2026-04-22

### 新增 / Added
- ✨ Node.js 服务新增 PNPM_HOME 环境变量管理能力：支持在服务配置界面设置 PNPM_HOME 路径，激活服务时自动导出 PNPM_HOME 环境变量并添加到 PATH，提升 pnpm 全局包管理体验

### 改进 / Improved
- ♻️ 增强 PostgreSQL 服务启动过程的日志记录：补充 pg_ctl 执行路径、数据目录、日志路径、环境变量等详细信息，便于启动问题排查
- ♻️ 优化 PostgreSQL 服务状态检查逻辑：状态查询接口增加 status 字段（Running/Stopped），提升状态展示的准确性
- ♻️ 优化 PostgreSQL 服务配置界面：移除超级用户密码显示区域，提升安全性

## [0.12.2] - 2026-04-21

### 修复 / Fixed
- 🐛 修复 PostgreSQL 安装链路对系统 `unzip` 的外部依赖：`.zip` 安装包改为内置解压流程，并补充安装目录清理与归档文件转移逻辑，避免“下载成功但安装失败”及安装包被误删的问题
- 🐛 修复 PostgreSQL 下载地址兼容性：下载源优先使用 `releases/latest/download`，并增加 `{version}`/`v{version}` 回退，避免 release tag 非语义版本号时出现 404
- 🐛 修复 PostgreSQL 初始化状态与数据目录的环境隔离问题：按 `environment_id` 维度判断与保存配置，避免新建服务被误判为“已初始化”
- 🐛 修复 PostgreSQL 启动失败时错误信息不明确的问题：在 `pg_ctl` 失败场景补充日志尾部信息，便于直接定位端口占用等根因
- 🐛 修复 Host 服务在 hosts 为空时激活反馈不明确的问题：空配置不再静默成功，并修正停用时对 Envis hosts 管理块的清理逻辑
- 🐛 修复“需下载服务”未安装状态下的删除误拦截：前端删除判断增加下载状态分支，未安装服务可直接删除

### 改进 / Improved
- ♻️ 更新 PostgreSQL 可用版本列表至 `17.4`、`16.8`、`15.12`，提升版本选项时效性
- ♻️ 优化 PostgreSQL 服务面板状态同步与初始化兜底逻辑，降低状态切换与首屏展示异常概率

## [0.12.1] - 2026-04-15

### 新增 / Added
- ✨ 新增独立 CLI 可执行入口：后端拆分为 Cargo workspace，并引入 `envis-core` 与 `envis-cli`，支持复用统一的环境命令处理链路
- ✨ Nginx 服务配置概览新增 Error Log 路径展示，便于快速定位日志文件

### 修复 / Fixed
- 🐛 修复 Nginx 配置与启动流程在日志目录不存在时的失败问题：启动前会自动补齐 `logs` 目录与相关运行路径，提升跨平台稳定性
- 🐛 修复新建/编辑环境名称时中文输入法组合输入阶段按回车会误触发保存的问题，兼容 composition 状态与回车确认场景

### 改进 / Improved
- ♻️ 后端工程升级为 Cargo workspace，核心服务与 CLI 能力从 Tauri GUI 工程中抽离复用，降低后续维护与扩展成本
- ♻️ 优化 Nginx 配置解析逻辑：解析前忽略注释并补充 `error_log` 提取，配置概览信息更完整

## [0.12.0] - 2026-04-14

### 修复 / Fixed
- 🐛 修复环境激活流程在部分服务激活失败时仍显示成功的问题：后端会汇总失败服务并返回明确错误，前端会直接提示失败原因并中止加载流程
- 🐛 修复 Nginx 安装与运行流程：改用预编译归档包下载，内置 tar/zip 解压与旧安装目录清理逻辑，并在启动、停止、重载时显式传入运行前缀与配置路径，提升跨平台稳定性
- 🐛 修复 Python 安装与激活路径处理：zip 解压时自动剥离顶层目录，Windows 平台按安装根目录识别可执行文件，并补充 `PYTHON_HOME` 环境变量
- 🐛 修复 Host 服务在 Windows 平台激活/停用时错误要求管理员密码的问题，非 Windows 平台仍保持密码校验

### 改进 / Improved
- ♻️ 更新 Nginx 可用版本列表至 1.28.3 与 1.26.3，并同步优化启动命令的错误回传逻辑
- ♻️ 更新 MongoDB 可用版本列表，提升版本选项的时效性

## [0.11.3] - 2026-04-13

### 新增 / Added
- ✨ MySQL 服务新增完整用户管理能力：支持用户列表查询、创建用户、删除用户与数据库授权更新（SELECT / ALL PRIVILEGES）
- ✨ PostgreSQL 服务新增初始化与管理能力：支持初始化状态检查、数据库列表/创建、表列表查询、角色列表/创建/删除与权限更新

### 修复 / Fixed
- 🐛 修复 MongoDB（mongosh）zip 解压对系统 `unzip` 命令的依赖，改为 Rust `zip` 库内置解压，提升跨平台安装稳定性（尤其是 Windows）
- 🐛 修复服务下载超时过短导致的大文件下载失败问题，将 HTTP 下载超时从 5 分钟延长到 30 分钟
- 🐛 修复服务激活/停用流程在密码场景下的兼容性问题，支持按次传入密码覆盖默认凭据

---

## [0.11.2] - 2026-04-09

### 新增 / Added
- ✨ MariaDB 服务面板新增配置信息展示区：从实际配置文件实时读取并展示数据目录、日志文件路径、监听主机及端口，支持一键在访达中打开对应目录
- ✨ 新增后端 `get_mariadb_config` Tauri 命令，解析 MariaDB `.cnf` 配置文件，结构化输出 port、bind-address、datadir、log-error 等运行时配置

### 改进 / Improved
- ♻️ MariaDB 服务面板 UI 重构：将 Root 密码从"配置信息"区移至"用户管理"区行内显示，与普通用户保持一致的视觉风格
- ♻️ MariaDB 用户列表精简：移除每行权限标签展示，列表更紧凑
- ♻️ MongoDB 管理员用户展示改为行内样式，密码内联显示；普通用户列表视觉精简；更换相关操作图标（UserPlus、ShieldCheck、Pencil）
- 💄 服务列表头部由固定文案改为动态显示当前环境名称

---

## [0.11.1] - 2026-04-08

### 新增 / Added
- ✨ MariaDB 服务面板新增完整用户管理功能：支持查看用户列表、创建用户（含权限配置）、删除用户、修改用户数据库权限（支持 SELECT / ALL PRIVILEGES 粒度控制），定时自动刷新
- ✨ 服务总览面板新增进程资源监控模块，实时展示活跃服务的 CPU 使用率、内存占用及磁盘 I/O，每 2 秒自动刷新
- ✨ 新增 `useServiceProcessStatus`、`useServiceActivationStatus`、`useServiceDownloadStatus` 三个服务状态轮询 Hooks，统一管理响应式轮询逻辑，替代各面板中内联的 `setInterval` 代码
- ✨ 新增后端 `get_services_process_stats` Tauri 命令，支持按服务类型批量查询进程资源统计（CPU、内存、磁盘读写、进程数）
- ✨ 新增后端 `list_mariadb_users`、`create_mariadb_user`、`delete_mariadb_user`、`update_mariadb_user_grants` Tauri 命令，完整支持 MariaDB 用户生命周期管理
- ✨ MariaDB 服务面板新增「打开终端客户端」功能，支持在系统终端（macOS Terminal / Windows CMD / Linux xterm）中直接连接 MariaDB，无需手动输入连接参数
- ✨ Redis 服务面板新增「Redis CLI」快捷按钮，服务运行中可一键打开系统终端并连接 Redis CLI

### 修复 / Fixed
- 🐛 修复 MariaDB 客户端命令未显式传入 `-u root` 参数，导致在部分系统上以当前 OS 用户身份连接而鉴权失败的问题
- 🐛 修复 Java / Maven / Gradle 安装包解压后出现多层嵌套目录的问题：tar.gz 格式新增 `--strip-components=1` 参数，zip 格式实现自定义 `extract_zip` 函数并自动剥离顶层公共目录
- 🐛 修复 Redis zip 安装包解压时未处理顶层目录前缀的问题，新增 `extract_zip` 通用函数，同时过滤 macOS `__MACOSX` 元数据文件
- 🐛 修复 MariaDB 激活状态变更后前端状态未自动同步的问题，新增激活状态轮询并回写到 store

---

## [0.10.0] - 2026-04-03

### 新增 / Added
- ✨ 新增 Redis 服务完整支持：接入后端服务管理器、Tauri 命令、前端服务面板与类型定义
- ✨ 新增 Redis 客户端连接能力，支持在 Redis 服务面板中配置与使用客户端选项
- ✨ 新增 Redis 持久化选项配置能力

### 修复 / Fixed
- 🐛 修复 Redis 服务接入与服务列表展示过程中的相关问题
- 🐛 修复 Redis 服务面板中的部分交互与配置问题

---

## [0.9.0] - 2026-04-01

### 新增 / Added
- ✨ 新增 MinGW 服务支持，为 Windows 平台提供原生 GCC 编译环境
- ✨ Java 服务模块化重构：将 Java 服务拆分为 Gradle、Maven 和核心 Java 三个独立模块，提升代码可维护性和扩展性

### 改进 / Improved
- ♻️ 优化 CLI 处理流程，实现早期 CLI 处理机制，无需依赖 Tauri 初始化，提升命令行工具响应速度
- ♻️ MySQL 服务功能增强，优化数据库管理和配置流程
- 💄 优化 Java 服务卡片 UI 样式，提升视觉展示效果和可读性

### 修复 / Fixed
- 🐛 修复环境变量处理相关问题
- 🐛 修复服务管理器中的多个边界情况和稳定性问题

---

## [0.8.0] - 2026-03-19

### 新增 / Added
- ✨ MariaDB 服务面板新增完整数据库管理功能：支持查看数据库列表、展开查看表列表、创建数据库、以及一键打开 MariaDB 客户端连接
- ✨ MariaDB 新增多版本支持（10.6 LTS、10.11 LTS、11.4 LTS、11.8 Current Stable、12.2/12.3 Development），可自由选择安装版本
- ✨ MariaDB 新增多来源多平台下载支持：macOS 从 GitHub Release 下载（支持主源与官方备用源），Linux/Windows 优先走清华镜像、阿里云镜像，最终回落官方下载站
- ✨ MariaDB 初始化流程新增图形化配置弹窗，支持设置 root 密码、监听端口、绑定地址，并提供高级选项展开
- ✨ 新增 `useMariadb()` Hook，统一封装 MariaDB 全部操作方法，方便前端调用
- ✨ 新增 `MariaDBMetadata` 类型接口，规范 MariaDB 服务元数据结构

### 修复 / Fixed
- 🐛 修复下载管理器未校验响应 Content-Type 的问题：服务器返回 HTML 错误页面时将被识别并抛出明确错误，避免误将 HTML 页面当作二进制文件保存

---

## [0.7.1] - 2026-03-06

### 修复 / Fixed
- 🐛 修复 Windows 平台下所有服务（Dnsmasq、Java、MariaDB、MongoDB、MySQL、Nginx、Node.js、PostgreSQL、Python、SSL、Shell Manager、System Info）在执行外部命令时弹出黑色 CMD 窗口的问题

### 改进 / Improved
- ♻️ 提取 `create_command` 统一工具函数，集中管理 Windows `CREATE_NO_WINDOW` 标志，消除各服务模块中重复的平台判断代码

---

## [0.7.0] - 2026-03-05

### 新增 / Added
- ✨ 新增自定义服务「终端自动跳转目录」功能，允许用户为每个自定义服务配置终端启动时自动 `cd` 进入指定目录，支持启用/禁用开关与路径持久化
- ✨ 新增 Windows 欢迎页 CMD 环境提示横幅，告知用户 CMD 配置与 PowerShell/Bash 的差异及示例，支持一键关闭并记住状态

### 修复 / Fixed
- 🐛 修复 Windows PowerShell profile 中 PATH 写入方式，由 `"...;$env:Path"` 改为 `"...;" + $env:PATH`，避免 profile 加载时 PATH 被静态展开导致后续变更失效
- 🐛 修复 CMD AutoRun 注册表写入方式，从依赖 PowerShell 改为原生 `reg.exe`，降低权限要求并避免 PowerShell 策略限制
- 🐛 修复 CMD AutoRun 初始化逻辑，优先复用注册表中已有的脚本路径，避免重复覆盖
- 🐛 修复 PowerShell 别名（Alias）写入逻辑，无参数别名改用 `Set-Alias`，含参数别名回退为 `function { @args }` 包装，并兼容旧格式清理
- 🐛 修复旧版 `$env:Path =` 格式的清理逻辑，添加向后兼容处理，避免升级后旧 profile 中残留重复 PATH 行
- 🐛 修复 `envis` Shell 函数：`refresh` 子命令与 `use` 一样触发环境刷新，确保手动刷新时也能同步 Shell 变量
- 🐛 修复 Windows 平台执行 `reg` 相关注册表命令时弹出黑色 CMD 窗口的问题，统一添加 `CREATE_NO_WINDOW` 标志

---

## [0.6.1] - 2026-03-05

### 修复 / Fixed
- 🐛 修复 Windows 平台执行 PostgreSQL 停止命令（`taskkill`）时弹出黑色 CMD 窗口的问题，添加 `CREATE_NO_WINDOW` 标志隐藏控制台窗口
- 🐛 修复 Windows 平台执行 PowerShell 命令（Shell 自动运行配置、环境变量注入）时弹出黑色 CMD 窗口的问题
- 🐛 修复 Windows 平台执行 `wmic`、`ipconfig` 等系统信息采集命令时弹出黑色 CMD 窗口的问题

---

## [0.6.0] - 2026-03-03

### 新增 / Added
- ✨ 新增 NASM 服务完整支持（后端服务管理器、Tauri 命令、前端服务面板、服务路由接入）
- ✨ 新增 NASM 版本下载与安装流程，支持安装状态检测、下载进度查询、下载取消与安装完成状态更新
- ✨ 新增 NASM 服务类型与图标接入，支持在“添加服务”菜单中选择并创建 NASM 服务
- ✨ 新增 NASM 中英文国际化文案（标题、描述、当前版本）

### 修复 / Fixed
- 🐛 修复/优化 Node.js 全局包安装弹窗挂载位置，避免配置区域交互割裂

### 改进 / Improved
- ♻️ 优化 Node.js Registry 与全局包配置区域间距与布局层次，提升可读性
- ♻️ 优化 Python Pip 配置卡片间距与快捷配置区域布局细节
- ♻️ 优化 MongoDB 服务未运行状态提示文案，提示语更通用

---

## [0.5.0] - 2026-03-03

### 新增 / Added
- ✨ 新增 Maven 完整支持：自动下载安装、进度跟踪、`MAVEN_HOME` 初始化、远程仓库配置（含阿里云/清华镜像快捷切换）、本地仓库路径配置
- ✨ 新增 Maven 安装状态检测，未安装时展示独立下载卡片，已安装未初始化时展示独立初始化卡片
- ✨ 新增 Maven `settings.xml` 自动管理，支持读写远程镜像仓库地址与本地仓库路径
- ✨ 新增 Gradle 完整支持：自动下载安装、进度跟踪、`GRADLE_HOME` 自动配置、`GRADLE_USER_HOME` 配置
- ✨ 新增 Gradle 安装状态检测，未安装时展示独立下载卡片，下载完成后自动配置 `GRADLE_HOME`
- ✨ 新增 Java 服务 Maven/Gradle 相关 IPC 命令：检测安装状态、初始化、获取下载进度、设置各环境变量、设置本地仓库
- ✨ 新增 Java 版本信息折叠面板，可查看运行时版本、供应商、安装路径等详细信息
- ✨ 新增 Node.js 服务 Registry 与全局包路径配置的 Tooltip 说明

### 修复 / Fixed
- 🐛 修复 Java 服务面板部分国际化文案缺失的问题，补齐 Maven/Gradle 相关中英文翻译键
- 🐛 修复 Gradle 下载完成后未自动写入 `GRADLE_HOME` 环境变量的问题
- 🐛 修复 Gradle 轮询下载进度完成时未通过 `check_gradle_installed` 获取实际安装路径的问题

### 改进 / Improved
- ♻️ 重构 Java 服务面板 UI，Maven 与 Gradle 配置区域拆分为独立卡片，状态感知更清晰（检测中 / 未安装 / 未初始化 / 已配置）
- ♻️ Maven 初始化入口从内嵌按钮升级为独立状态卡片，视觉层级与下载卡片对齐
- ♻️ 优化 Python 虚拟环境面板与 Pip 配置面板的布局细节

---

## [0.4.0] - 2026-02-27

### 新增 / Added
- ✨ 新增 Python 服务 `uv` 安装检测与冲突告警，提示可能的环境变量与命令行为风险
- ✨ 新增 Python `venv` 一键激活能力，可直接打开终端并自动激活目标虚拟环境
- ✨ 新增 Python `venv` 更多操作入口，支持从列表直接打开虚拟环境文件夹

### 修复 / Fixed
- 🐛 修复 Python 服务设置与虚拟环境相关操作缺少统一反馈的问题，补齐成功/失败提示
- 🐛 修复 Python 服务部分交互文案未完整国际化的问题，统一中英文翻译键与提示内容

### 改进 / Improved
- ♻️ 优化 Python 虚拟环境管理交互，列表操作从单一按钮升级为“激活 + 菜单”组合操作
- ♻️ 优化 Python 配置面板与虚拟环境面板的布局细节与可读性

---

## [0.3.3] - 2026-02-25

### 新增 / Added
- ✨ 无

### 修复 / Fixed
- 🐛 修复设置对话框中部分提示文案缺失国际化的问题，统一中英文文案键
- 🐛 修复设置项切换与错误提示逻辑，失败提示统一使用国际化文案
- 🐛 修复应用退出清理流程：按配置停止活跃环境服务并清理 Shell 环境块
- 🐛 修复启动时自动恢复上次环境的健壮性，规范化并去重历史环境 ID

### 改进 / Improved
- ♻️ 改进终端配置方式：支持自定义终端程序名/路径，留空时回退系统默认终端
- ♻️ 改进导航面板折叠体验，侧边面板收起/展开增加平滑过渡动画

---

## [0.3.2] - 2026-02-24

### 新增 / Added
- ✨ 无

### 修复 / Fixed
- 🐛 无

### 改进 / Improved
- ♻️ 新增QQ群曝光

---

## [0.3.1] - 2026-02-12

### 新增 / Added
- ✨ 新增 Java 23 版本支持（non-LTS, 2024-09-17）

### 修复 / Fixed
- 🐛 修复 Python 预编译下载文件命名格式，统一为小写格式以匹配实际文件名（macOS→macos, ARM64→arm64, X64→x86_64）

### 改进 / Improved
- ♻️ 切换 Java 下载源为 `xopenbeta/java-archive`，采用简化的 URL 和文件命名格式
- ♻️ 简化 Java 架构映射逻辑，移除 Java 8 在 macOS ARM 上的特殊处理
- ♻️ 统一 Java 平台标识符命名（mac→macos）
- ♻️ 简化 Java 版本验证逻辑，移除特定 release 版本号映射

---

## [0.3.0] - 2026-02-11

### 新增 / Added
- ✨ 新增 Java 服务完整支持（后端管理器、Tauri 命令、前端面板、IPC 通信、Hooks）
- ✨ 新增 Java 服务版本管理，支持 JDK 8/11/17/21 的下载与安装
- ✨ 新增 Java 服务面板 UI，支持版本切换、环境变量配置（JAVA_HOME、JAVA_OPTS、MAVEN_HOME、GRADLE_HOME）
- ✨ 新增 Java 服务的默认 metadata 构建器
- ✨ 新增 `ServiceType::Java` 类型定义及相关 PATH/环境变量配置

### 修复 / Fixed
- 无

### 改进 / Improved
- ♻️ 重构 Python 服务下载源，改用自定义预编译版本（xopenbeta/python-archive）
- ♻️ 简化 Python 预编译安装流程，统一 tar.gz/zip 解压方式，移除 Python 2.7 特殊的 .pkg/.msi 处理
- ♻️ 新增 macOS 平台 Python 安装后自动修复 dylib 动态链接库路径
- ♻️ 更新 Python 可用版本列表（3.13.1、2.7.18）

---

## [0.2.1] - 2026-02-09

### 新增 / Added
- 无

### 修复 / Fixed
- 🐛 修正 Shell 管理器配置路径查找逻辑并改进命令行处理
- 🐛 移除冗余的 Python 安装方法并更新错误消息
- 🐛 修复服务类型转换及数据处理问题
- 🐛 修复应用锁机制相关问题
- 🐛 修复 Prompt 提示显示问题
- 🐛 修复多个通用逻辑错误

### 改进 / Improved
- ♻️ 重构 Python 服务面板代码，抽取 VenvView 组件
- ♻️ 优化 Shell 管理器及其配置路径处理

---

## [0.1.5] - 2026-01-15

### 新增 / Added
- 无

### 修复 / Fixed
- 无

### 改进 / Improved
- ♻️ 改进逻辑

---

## [0.1.4] - 2026-01-15

### 新增 / Added
- 无

### 修复 / Fixed
- 无

### 改进 / Improved
- ♻️ 移除 `BaseService` 组件包装，简化服务面板组件层级
- ♻️ 优化 MariaDB、MongoDB、MySQL、Nginx、Node.js、PostgreSQL、Python、SSL 服务面板布局结构
- ♻️ 统一服务面板的布局样式，使用 `p-3` 和 `space-y-4` 进行一致化处理
- 🗑️ 删除未使用的 `service-layout.tsx` 文件
- 💄 优化 Node.js 服务面板的代码结构和缩进
- 💄 改进 Nginx 配置视图的内边距样式

---

## [0.1.3] - 2026-01-14

### 新增 / Added
- 无

### 修复 / Fixed
- 🐛 修复 MongoDB 服务面板用户图标显示问题
- 🐛 修复滚动区域显示问题

### 改进 / Improved
- ♻️ 重构环境面板组件结构，优化代码组织
- ♻️ 将服务路由器组件整合到主面板中，简化组件层级
- ♻️ 抽离环境面板头部为独立组件 `EnvPanelHeader`
- ♻️ 简化 `BaseService` 组件，移除冗余头部渲染逻辑
- ♻️ 恢复导航栏诊断功能按钮显示
- 💄 优化服务面板布局结构和滚动区域

---

## [0.1.2] - 2026-01-12

### 新增 / Added
- ✨ 右键菜单打开环境文件夹
- ✨ nodejs面板显示全局npm包

### 修复 / Fixed
- 无

### 改进 / Improved
- npm prefix 设置优化

---

## [0.1.1] - 2026-01-12

### 新增 / Added
- ✨ pnpm隔离

### 修复 / Fixed
- 无

### 改进 / Improved
- 服务active逻辑优化

---

## [0.0.16] - 2025-12-26

### 新增 / Added
- ✨ 实现自动更新功能，冷启动时自动检查更新
- ✨ 新增更新对话框，展示完整更新内容
- ✨ 支持中英文国际化的更新提示

### 改进 / Improved
- 💄 优化更新对话框 UI，增加滚动区域展示更新内容
- 🌐 完善国际化支持，优化用户体验

---

## [0.0.13] - 2025-12-26

### 新增 / Added
- ✨ 实现自动更新功能，冷启动时自动检查更新
- ✨ 新增更新对话框，展示完整更新内容
- ✨ 支持中英文国际化的更新提示

### 修复 / Fixed
- 🐛 修复环境切换时的状态同步问题

### 改进 / Improved
- 💄 优化更新对话框 UI，增加滚动区域展示更新内容
- 🌐 完善国际化支持，优化用户体验

---

## [0.0.8] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.7] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.6] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.5] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.4] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.3] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.2] - 2025-12-26

### 新增 / Added
- 新功能实现

### 修复 / Fixed
- 修复 bug

### 改进 / Improved
- 性能优化

---

## [0.0.1] - 2025-XX-XX

### 新增 / Added
- 初始版本发布
- 基础功能实现
