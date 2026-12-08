# DeadPixelTest — 屏幕检测研究成果合并升级方案 V1.4（2026-12-08）

## 1. 决策
现有资产 https://deadpixeltest.cc/，仓库 zqfqe/Dead-Pixel-Test，Astro SSG + React islands。维持域名、首页 Dead Pixel Test 定位、已有 canonical URL 和 50 URL sitemap 基线，不另建 Display Diagnostics Studio。新研究归入现有产品，不把市场验证当成本站排名、盈利或已实现功能。英文优先；原有 pt-BR 内容和 hreflang 保留，其他语种需目标国证据后才扩展。零新增固定成本，纯浏览器处理，Cloudflare Pages，GitHub 每月检查；不新增账号、数据库、API 或独立定时服务。

## 2. 研究依据与边界
- 私有 Playbook 项目 us-screen-display-testing；数据来源为用户 Semrush US Positions、Pages、Keyword Overview（2026-12-06/07/08 及 6/9 月历史），原始导出留在私有研究环境，禁止公开原始文件。
- TestUFO 精确刷新率 URL 200行：145个普通自然排名关键词，估算样本7098；初筛英文非品牌7027，低KD样本3965（仍含混合意图）。并非真实访问量。
- ScreenTester 全球自然流量120600、美国 Pages 19700；6月美国310，12月19700。刷新率同一无斜杠URL从64至约1200。成功站当前刷新率归组样本与头部20/20、1922/1922重合；保守22词样本995全部重合。弱增长站 ScreenTest.run：6月10、9月82美国自然流量，刷新率1→9；12月SERP工具页54。保守样本8/9、36/37重合。后者仍增长，非严格失败样本；截断和规范化有局限。
- ScreenTester 归属同一开发者矩阵（lukeio.com）；旧域迁移及站群贡献未排除，未获得严格A级独立成功结论。原独立新站立项因资产重叠不推荐，不等于市场不存在。
- 原始 GSC 历史基线见 docs/V1.2-IMPLEMENTATION.md（2026-11-08，3个月1579点击、约105000曝光；刷新率269点击、首页260）。不可冒充当前数据。保留现有有点击的路由。

## 3. 关键词—现有路由合同（US；V=搜索量，KD，CPC USD）
以下是本轮此前报告中已展示的选词；新 Keyword Overview 优先，其余为 Positions 或关键词变体报告，不能冒充同日复测。相关变体不累加当作流量，不批量制造页面。空白为未知，不代表0。

|关键词|V|KD|CPC|唯一主目标（现有URL）|动作|
|---|---:|---:|---:|---|---|
|refresh rate test|2400|19|0|/tests/refresh-rate|Title/H1/首屏，实时FPS检测|
|monitor refresh rate test|590|3|—|/tests/refresh-rate|同意图|
|screen refresh rate test|590|21|0|/tests/refresh-rate|同意图|
|display refresh rate test|390|29|—|/tests/refresh-rate|最新变体报告，旧报告320/KD14保留历史|
|check refresh rate|1300|16|0|/tests/refresh-rate|辅助|
|frameskip test|480|10|0|/tests/refresh-rate|保留跳帧功能和原词|
|hz test|2400|44|1.82|/tests/refresh-rate|混合声音意图，次要|
|fps test|12100|52|2.33|/tests/refresh-rate|次要，明确浏览器非游戏FPS|
|ghosting test|1600|12|0|/tests/response-time|主词与原 response time 兼顾|
|monitor ghosting test|320|10|0|/tests/response-time|同意图|
|black smearing test|880|16|0|/tests/response-time|已有黑拖尾预设|
|tv ghosting test|720|8|0|/tests/response-time|辅助电视场景|
|motion blur test|140|12|0|/tests/response-time|同意图|
|monitor response time test|260|25|0|/tests/response-time|保留原意图，非毫秒实测|
|touch screen test|2400|26|0|/tools/touch|主词，最新CPC已降至0|
|iphone touch screen test|1600|9|—|/tools/touch|iPhone操作指导，不建薄页|
|screen touch testing|1300|12|—|/tools/touch|同意图|
|test the touch screen|1000|14|—|/tools/touch|同意图|
|test touch screen|590|10|—|/tools/touch|同意图|
|touchscreen test|1300|13|4.76|/tools/touch|旧Positions CPC未独立复核|
|touchscreen tester|720|20|7.30|/tools/touch|旧Positions CPC未独立复核|
|oled burn in test|1300|24|—|/image-retention-test|主词，短时视觉检测|
|screen burn in test|590|27|0|/image-retention-test|同意图|
|burn in screen test|590|27|—|/image-retention-test|最新变体KD，旧KD15|
|burn in test|1600|30|2.95|/image-retention-test|混合工业压力测试，不做主词|
|hdr test|1300|17|0|待实质功能验收后决定|不将普通SDR图案当HDR实测|

补充真实流量入口（ScreenTester US Pages）：首页 screen test、burn-in-test、resolution-checker、monitor-color-calibration、dead-pixel-test、backlight-bleed-test、oled-screen-test、gray-screen；其中同斜杠变体不可简单加总为精确流量。现站 /、/screen-resolution-test、/tests/uniformity、/tests/local-dimming、/tests/gamma、/tests/color-gradient、/screen-contrast-test 已能覆盖大部分任务。颜色校准、漏光、灰阶、HDR具体关键词需按现有原始报告核对后再定新增URL，现阶段不杜撰V/KD/CPC。

## 4. 现有功能与增量产品要求
现有组件已实现：ScreenInspection 八色/标记/JSON及HTML；RefreshRateTest 120格跳帧/浏览器FPS；GhostingTest 黑拖尾、过冲、方向、速度；TouchTest 触点及轨迹；ReportDashboard PDF/图片；TestReportContext localStorage。已有统一原生 Astro 路由及React工具工作台。不得重复开发替代已可用功能。
- P0 刷新率：当前必须启动跳帧网格才显示FPS。增加独立、用户启动的短时刷新率采样（预热、前台有效样本、平均/中位帧间隔、P95、估算FPS、长间隔计数）；采样取消/隐藏页停止，尺寸/显示器切换重新开始；异常提示不是面板故障。保留既有120格、相机曝光提示、退出焦点及旧H1。
- P0 拖影：沿用原有黑拖尾/过冲预设、速度、方向和图案，补充清晰可读的设置对比和测试条件保存；不复制 TestUFO 品牌或专有图案，不声称可测GTG毫秒。
- P0 触控：保留触控轨迹；增加归一化网格覆盖率、最大同时触点数、清空重测、方向切换重置；明确覆盖不等于硬件完好、OS边缘手势可能拦截；真实iOS/Android验证。
- P0 烧屏：复用现有静态安全模式，强调OLED和LCD区别、短时观察、普通亮度、退出；禁止自动修复、强闪烁、高亮长时运行。
- P1 综合验收：同一站内引导式新显示器/二手手机/笔记本/电视检查，复用已有URL；本地会话带设备别名（非唯一硬件ID）、日期、条件、观察、不适用/未测；可选择旧记录对照。用户明确启动和清除，默认无上传，报告注明非保修/认证，PDF支持分页和完整记录，JSON带schema版本。当前报告已有导出，升级而不是重建。
- P1 色彩与HDR：现有Gamma/对比度/渐变/局部调光足以提供视觉校准辅助。若增HDR，先检测支持并以真实HDR资源/色彩管线验证；无法确认时明确不支持或未知，不以CSS亮色冒充HDR、不报色域覆盖/DeltaE/nits。
- P1 UI：现有品牌保持；研究优秀真实产品界面后统一仪表、测试区、设置、操作提示、移动端触控及减少动画选项。静态SEO信息与实际工具交互分离；广告不得遮挡检测区域或在采样时引入性能扰动。保留既有广告配置，独立评估合规与性能，不随意改脚本。

## 5. 验收与维护
发布范围一次性完整实现后上线，当前 PR 只把研究及低风险SEO优化纳入版本控制，不声称其余功能完成。现有生产 canonical、hreflang、robots、sitemap、旧GSC URL不得回归；不新增未经验证的重合索引页，不改域名、不变更广告配置。以现有50条 sitemap 作为本PR回归基线。
- npm run check:types; npm run build; npm run audit:routes; Chromium/Firefox/WebKit smoke；检测无重复canonical、路径有效、标题与描述唯一、预览noindex、旧URL不变。实际 iPhone/Android、60/120/144/高刷及多屏/节能/VRR对照、无JS静态内容、键盘退出、焦点恢复、报告存储和导出回归须另外验收。
- Cloudflare 发布后检查 /site-release.json 的真实SHA与main匹配；独立检查广告与测试相互隔离。GitHub CI成功不等于已上线、已索引或真实设备测量成功。
- 每月仅用已有GitHub Actions/现有统计复查链接、构建、依赖与真实收益；无需新服务。实际GSC和人类访问/RPM仍未知。示例：40000访问×1.5PV×$5/1000=$300月毛收入；现有域名成本不是新增支出，但净利应扣现有成本，不把估算竞品流量当实际可达PV。中等AI流量折减0.675，严重0.35；样例毛收入202.5/105美元。仅情景，不是收入预测。

## 6. 本次代码落地
调整既有刷新率、烧屏、拖影、触控页面的搜索意图、标题/描述、首页内部链接；不改变URL、核心功能或广告设置。保持现有跳帧及图像残留原关键词。完整功能增量、真机测试、最终上线验收仍未完成。当前是研究合并及SEO改动PR，不等同完整V1.4发布。

## 7. 功能实施记录（2026-12-08）
PR #8 已增加：独立6秒浏览器帧时序采样（1秒预热、5秒窗口）、平均/中位/P95及长间隔统计、取消和隐藏/窗口变化终止；触控100格实收事件覆盖及最大同时触点数、清空/尺寸变化重置；拖影条件随手动观察记录；报告JSON、PDF分页及未测状态；首页设备验收工作台含显示器、手机、笔记本、电视四种模板，手工记录、最多20个本地保存会话、对比和JSON导出。新增自动化回归脚本，隐私说明更新。未改变canonical或站点路由数量。
限制：验收工作台目前为手工关联工具与观察，不自动合并各工具的所有结果；未完成真实HDR测试资源、全面视觉升级、生产广告隔离实测、跨硬件真机验证。当前分支构建/浏览器回归尚需通过，未合并或部署。不得将实施代码当作验收通过。

## 8. 跨工具验收与HDR补充
- 新增会话范围的检测结果关联：八类检测（坏点、烧屏、刷新率、拖影、均匀性、色带、触控、分辨率）及HDR能力检查。通过工作台链接携带随机会话ID，用户主动附加读数/观察，跨标签页自动显示；不依据测量自动标记硬件合格。导出JSON/PDF及历史对比可保留附加证据，清除会话清除对应本地数据。URL中的随机ID可能出现在托管访问日志；不应包含个人信息。
- HDR在既有 /screen-contrast-test#hdr-test 实现，保持50条canonical基线。原创128×32 AVIF，ffprobe验证 yuv444p10le/全范围/BT.2020非恒定亮度/ST2084 PQ/BT.2020；100/200/400/600是编码参考亮度，不是面板实测nits。用户启动小面积图案，15秒自动结束；能力查询不等于HDR已启用。无新外部资源/API。独立HDR SEO路由暂不创建，避免未经验收扩展索引。
- UI增量：清晰的会话进度、测试证据卡、响应式指标、条件与观察分离、减少非必要动画。参考 Linear 2026 设计更新的统一层级/低噪音原则（https://linear.app/now/behind-the-latest-design-refresh），不复制其界面。没有完成整站逐页面视觉重构；真实设备及广告性能、所有CI检查、生产部署仍未验收。
- 新增回归：AVIF解码与关闭、跨标签页会话附件（不自动判定通过）。注意：仅编写测试不代表已运行成功。

## 9. 会话隔离与工作台可用性补充
- 从验收工作台打开的坏点/烧屏测试不再读取或覆盖普通检测草稿，防止不同设备记录混入。附加证据按会话ID显示；切换会话清理未保存的旧附件。
- 首页首屏增加工作台入口，表单调整为响应式排列，统一44px最小交互高度及主要操作样式。此为局部可用性优化，不是整站视觉重构。
- 前一提交54dcefe的类型检查、静态构建、50 URL sitemap、索引门禁已通过；浏览器验收未完成，当前修改必须重新完整验证。

## 10. 实际回归与触控断言修复
提交316234f的CI run 47978720446：类型、静态构建、索引、50 URL、96项Chromium及14项Firefox/WebKit均通过；旧工具矩阵仅触控覆盖断言失败。失败断言的正则错误地匹配字面反斜杠，现改为基于实际画布比例投放两处独立触点，严格检查2/100和重复输入不增加覆盖率；保留清空/退出与原有触控测试。移动HUD与安全区同步调整。当前提交尚需完整复测。既有生产广告原始脚本未改动；广告与本地记录/真实面板测试的隔离不能凭无广告CI结果认定通过。

## 11. 移动端真实截图复查与局部修正
依据 CI 47978720446 的 layout-screenshots 归档（artifact 16131476856，提交316234f），实际检查1366px首页及360px首页、对比度、分辨率截图。桌面主要操作与信息层级清楚；手机首屏说明占用较多空间，分辨率页指标名在过窄等宽字体列中频繁折行。针对性压缩移动端首屏留白、保留原说明和测试内容，指标名称改系统字体及稳定列宽；加入首屏按钮可见性和指标列宽回归断言。该复查属于同一代理的局部改动自查，非独立视觉验收，未完成标准要求的重大重设计研究、三原型、批准视觉基线、性能与真机广告验收。没有改变任何广告代码、路由或 canonical。修改后的截图和浏览器测试仍需复验。

## 12. V1.4 CI 与 V1.5 后续实施合同
提交 fcec6e0 的完整CI 47980142793 已通过（2026-12-08远端核实），PR #8 未合并。用户批准的竞品增量及原始排名证据复核、路由准入、工程和完整验收合同见 [DISPLAY-V1.5-IMPLEMENTATION.md](DISPLAY-V1.5-IMPLEMENTATION.md)。它不是新增功能已实现或已经上线的声明。
