# DeadPixelTest V1.5 — 竞品研究驱动的完整升级实施合同
日期：2026-12-08；适用资产 deadpixeltest.cc；基线 fcec6e0068316fae5d8f5481cdc2fd5425674966，CI 47980142793 success；PR #8 尚未合并。V1.4 研究、已有功能、限制及原始路由合同见 DISPLAY-RESEARCH-UPGRADE-20261208.md。
本合同将用户批准的竞品优化清单转成单次完整交付范围。P0/P1/P2 表示风险和实施次序，不代表分批上线。未验收的功能/SEO路由不得提前发布，不增加独立站、域名、收费API、账号、数据库或后台定时服务。既有静态 Astro/React/Cloudflare Pages 和 GitHub Actions 每月维护策略保留。

## 1. 竞争基准与增量
参考 ScreenTester (https://screentester.io/)、TestUFO (https://testufo.com/)、ScreenTest.run (https://screentest.run/) 上轮已核查的公开功能。ScreenTester 的设备/问题/面板细分与连续色彩校准，TestUFO 的动画时序与专业运动测试，ScreenTest.run 的灰阶/纯色专项工具构成参考。只借鉴任务和功能，不复制专有图案、代码、商标、UI或文案。真实设备性能比较尚未完成，不声称超越竞品。
已有 V1.4：九类检测证据关联、四种设备模板、20个本地会话、JSON/PDF、100格触控覆盖、短时刷新率统计、真实PQ编码小图案、原有均匀性/色带/拖影/校准工具。V1.5 复用而非替换。

## 2. 原始关键词证据与路由合同
复核 2026-12-08 用户提供的 ScreenTester US Positions 300行原件（粘贴的文本 (1)(20261208-023520).txt；私有 Playbook source display-growth-20261208）。筛普通数字排名/站点子链，排除单独AI/图片结果；按末尾斜杠归组路径+关键词去重，保留最大估算流量记录。本表为原报告快照，词的更新日期不同；不是当前实时排名。V=美国月搜索量；CPC USD；T=该竞品排名记录的月估算流量贡献。未核实独立SERP不等于准入，不把词量相加当访问量。
|实际关键词|V|KD|CPC|排名|T|竞品路径|目标意图/建议|
|---|---:|---:|---:|---:|---:|---|---|
|monitor calibration|1900|21|0.59|1|250|/monitor-color-calibration/|综合色彩校准，候选独立入口|
|screen calibration tool|1000|30|0.48|1|132|同上|同一入口|
|monitor color calibration|1600|41|0.49|1|131|同上|同一入口|
|display color calibration|1600|34|0.55|2|131|同上|同一入口|
|display calibration tool|720|27|0.48|1|95|同上|同一入口|
|computer screen colour calibration|480|27|0.47|1|63|同上|同一入口|
|calibration monitor|720|29|0.60|1|59|同上|混合硬件购买/校准意图，次要|
|screen bleeding test android|2900|5|0|5|63|/backlight-bleed-test/|手机屏幕故障混合意图，勿当显示器漏光需求|
|screen bleeding|2400|18|0|6|52|同上|混合意图；不直接作为主词|
|grey banding|3600|15|0|4|68|/gray-banding-test/|OLED/灰阶条带观察，可能含知识意图|
|oled grey|4400|20|0|9|22|同上|含知识/其他意图|
|amoled grey uniformity|14800|15|0|9|44|/greyscale-test/|原报告值，异常高量需独立核查，不直接计需求|
|greyscale oled|1600|6|0|4|35|同上|同任务潜力，混合意图待核|
|grayscale test|170|2|0|1|13|同上|现有对比度灰阶/均匀性子模式|
|grayscale monitor test|50|11|0|1|12|同上|同上|
|oled screen test|1900|27|0|6|36|/oled-screen-test/|OLED综合验收候选|
|oled tester|720|13|0|3|59|同上|同一意图候选|
|oled black test|1000|15|0|4|24|同上|现有OLED专项视觉图案|
|hdr test|1300|17|0|5|16|/hdr-test/|独立HDR候选；先真实素材/兼容性验收|
|resolution checker|320|4|0|1|79|/resolution-checker/|强化 /screen-resolution-test|
|what is my monitor resolution|2900|13|0|7|69|同上|同页；浏览器CSS非面板原生分辨率|
|tv test screen|260|24|0|2|21|/tv-screen-test/|电视验收候选，暂保留工作台模板|

归组样本（非整页官方流量）：校准38个不同普通排名词/1779；分辨率39/1774；灰阶测试5/140；灰阶条带2/90；漏光2/115；OLED综合7/228；HDR1/16。部分泛词/品牌歧义/知识词未作严格非品牌同任务筛选，不作净工具流量。既有精确URL和关键词概览数据继续沿用V1.4全部26条映射；其刷新率、拖影、触控、烧屏最新单独概览优先于旧Positions，不重查。
新页面准入：先从真实报告核对非品牌工具意图→与现有路由逐一去重→同国Google SERP（国家/日期/真实排名URL）→实际独立功能→唯一Title/H1/Description→内链/结构化数据/Canonical→Sitemap及浏览器门禁。不要凭锚点变化重复建页，不以翻译词代替当地真实需求。
- 优先候选 /monitor-color-calibration：独立连续校准流程，与单项 /tests/gamma、/tests/brightness、/screen-contrast-test、/tests/color-gradient 不同，证据最强；准入前校验SERP和实际功能。
- /hdr-test：原有 /screen-contrast-test#hdr-test 先增强，专项真实HDR图案、浏览器输出边界及独立任务验收完成后才考虑独立URL。已有HDR部分继续作为对比度相关链接/说明，不做重复工具。
- /backlight-bleed-test：先增强 /tests/uniformity，不因 Android 泛词流量立即创建独立索引页；获得显示器专项同意图证据后准入。
- /oled-gray-test：先把低灰阶/条带流程加入现有 /tests/uniformity 与 /image-retention-test，后续判断独立意图；/oled-screen-test、/monitor-screen-test、/tv-screen-test 暂作为工作台模板/候选，非新索引页承诺。
- /screen-flicker-test、/screen-tearing-test：观察工具仅在实际有用且无危险闪烁、真实排名需求证据充分时准入；不提供伪测量或虚构频率。
- 旧路由不删不改名。50 URL 为V1.4发布基线；若V1.5准入新页，按明确获准路由集合更新测试与 sitemap 精确期望值，不机械保留50，也不先放开门禁。
- 英文US优先；保留已有pt-BR reciprocal hreflang；不主动印度，不自动翻译增页。没有新国家实测关键词证据不扩语种。

## 3. 完整功能规格与验收
|ID|优先级|功能与交付|验收要点|
|---|---|---|---|
|CAL|P0|连续视觉校准工作台：环境准备、亮度/近黑、对比度/近白、Gamma、RGB参考/灰阶、色带；每步独立启动退出、前后主观记录、导出|不修改系统ICC/显示器设置，不承诺校准色差、白点K值或物理亮度；全部图案原创；边界及键盘/触屏|
|TIM|P0|现有刷新率 quick check 增5/30秒模式、目标Hz（用户输入）、有限采样、完成后帧时序曲线/分布/标准差/CSV、重复比较；采样中仅低频文本进度、可暂停装饰动效|固定/抖动/异常间隔/隐藏标签/改变窗口/取消/长间隔/无样本；CSV原始间隔与统计一致；不报物理Hz/VRR硬件能力；不要渲染实时重图扰动采样|
|BLD|P0|均匀性加入黑/低灰、漏光与IPS Glow视觉区分、位置标记、观察距离/角度/亮度条件、会话附件|不自动诊断漏光，普通亮度，短时/退出；保存实际观察而非认证结论|
|OLED|P0|烧屏与均匀性增加明确的1/2/5/10%编码低灰、21级灰阶、条带/色偏模式、近黑细节；支持记录|百分比明确是数字编码值而非实际亮度比例；不声称OLED识别/修复；不长时高亮、无快速闪烁|
|HDR|P1|在V1.4 PQ AVIF上补充原创标记正确的SDR/PQ参考、近高光、宽色域能力/视觉比较；有明确未知/不可解码/SDR tone mapping状态|独立核验10-bit编码和色彩元数据；AVIF解码不证明HDR输出；iOS/Android/桌面真实HDR及SDR对照，不报测量nits/DeltaE/覆盖率|
|MOT|P1|拖影增相同速度多目标FPS（基于浏览器回调节拍，不能超出实际cadence）、原创移动边缘/文字/图案、追踪相机参考标记、并排参数比较|同步时间基准，验证速度与像素坐标、暂停恢复/窗口变化；不宣称GTG、MPRT或物理帧率实测|
|TCH|P1|触摸四种模式：多点、轨迹、覆盖、异常事件观察；事件时间间隔/峰值/覆盖统计与本地记录|同格重复不累加，触点结束/取消/方向重置、边缘OS手势、移动安全区；不声称触控硬件采样率或自动识别鬼触|
|INS|P1|综合验收从多标签手动表升级为顺序工作台；设备模板：办公/游戏/设计显示器、二手手机、笔记本、OLED电视；明确保存草稿、恢复、继续下一步、证据预览、历史对比、导入JSON/导出PDF+JSON|沿用原有路由、会话隔离；导入校验schema/大小/字段与恶意内容；附加测量不自动判合格；旧数据兼容/清除，报告分页，取消退出及设备切换无串数据|
|NAV|P1|现有菜单/工具库增统一工具搜索、分类、键盘快捷访问、相关工具/验收入口、原创图标|保留原导航、全站可访问URL、键盘/触屏/空搜索，移动首屏按钮可达|
|SEO|P1|上述关键词路由合同、唯一标题描述H1、真实FAQ/操作说明/局限/原创测试图案，现有SEO不回归|核对静态HTML，真实canonical/robots/hreflang/sitemap、无JS可读、不得将关键词堆砌或重复FAQ作功能|
|ADS|P0|在不擅自变更生产Adsterra代码前提下，验证广告真实遮挡、CLS、CPU长任务、触控及计时干扰；区分普通可变现页面与专业测量敏感环境|保留获准原生自动加载政策；不模拟点击、不规避合规；第三方脚本同源可读localStorage这一事实须明确，不能声称纯本地即隔离。若测量/记录需要隔离，优先独立无广告测量文档方案并审查用户广告标准；不得无授权改全站广告设置|
|UI|P1|保留Graphite Display Lab品牌，统一工具工作台、数据图表、设置控件、检测状态、移动安全区及反馈动效|先研究全球当前最佳真实产品5个/3领域/2类似交互；3可运行原型双尺寸；用户任务、截图、独立视觉评价、减少动画、性能及广告兼容门禁。不复制竞品界面，实际测量中不运行动效|
|I18N|P2|已批准语言保持稳定，新增语种只按真实关键词/国家/收益验证进入本次范围|当前无新语种准入证据，不造翻译SEO页；不阻断现有语言功能交付|

## 4. 工程及完整发布合同
- 直接沿用现有 components/tests、components/tools、InspectionWorkspace、inspectionEvidence、seoLandingPages、动态Astro路由。共用测试图案/计时/会话模块，新增组件不得重复同任务或破坏已通过测试的V1.4。
- 资源原创且本地；无远程字体、无第三方计算服务、新DB、账户或后端；安全静态资源编码可复核，保留旧导出格式兼容；私有Semrush原件不得推送。
- 生产广告须遵循现有 Website-Starter-Standard 及实际广告政策；保持当前脚本不变直到明确评估。测试真实广告状态只能被动观测。
- 验收：类型、单测核心数值/导入/会话、build、audit:routes、hreflang、noindex preview、正式站索引、50基线路由及获准新增路由；Chromium/Firefox/WebKit完整原有场景 + V1.5新增交互及故障场景；320/360/390/768/1024/1440截图与首屏/键盘/触控/横屏、焦点、减少动画，独立视觉审查。测试自动化浏览器不等于实体设备测试。
- 真实设备：iOS/Android、60/120/144+Hz、不同窗口/缩放/多屏、电源/VRR、HDR/SDR、OLED/LCD；记录实际硬件/OS/浏览器版本和方法，不能用模拟器冒充。广告环境记录长任务/CLS/输入与无广告控制组，实际未测不得PASS。
- 发布顺序：完整代码与功能契约→同一SHA CI→视觉/真机/广告审核→合并main→Cloudflare /site-release.json 确认SHA→HTTP/重定向/robots/canonical/sitemap→Search Console/广告状态独立登记。不得用CI代替线上，发布后实际排名和收益未知，不能承诺。
- 维护：每月一次现有GitHub Actions检查，零新增固定成本；域名已有。真实流量与RPM持续看已有经营日报，CPC不是RPM，不虚构收益。
- 当前状态：V1.5 本文件是实施合同，非已实现功能。V1.4已通过CI但未合并/部署；新功能与新路由无实际代码/测试/独立视觉及设备验收。本轮原始关键词复核不等于新SERP验证。独立新显示器站仍为NO_GO（已有资产重复），本次只优化既有网站。

## 5. 实施记录（2026-12-08）
- TIM：已提交5/30秒采样、目标Hz、统计标准差、峰值保留曲线、CSV、上次采样对照、采样中暂停CSS装饰动画。单元测试与浏览器测试已编写，尚未取得该版本CI通过；帧时间分布直方图及实体设备/真实广告对照未完成。
- CAL/BLD/OLED：现有 /screen-contrast-test#monitor-calibration、/tests/uniformity#oled-panel-check 新增原创视觉图案、校准步骤、低灰1/2/5/10%、21级灰阶、角度条件、手工位置标记、前后观察JSON与会话附加。单图20秒上限，数字信号值不是物理亮度。烧屏页链接到专项；现有50 URL未变。浏览器测试未确认通过。
- INS：新增游戏/设计/OLED设备模板、下一项定位、可选本地草稿恢复、限128KB的schema校验JSON导入（新会话ID）、历史附件对照、单独校准证据键。尚未完成单页面无新标签连续测试流程及完整导入回归。现有广告脚本未变；同源第三方脚本隐私和测量风险仍待评估。
- 其余HDR2.0、多帧率动态对照、触控四模式、导航、独立SEO路由准入、整站视觉/真机/广告性能、正式部署未完成。本记录只说明提交内容，不能替代CI、真机或生产验收。

### 本轮新增实施
- MOT：现有拖影测试加入同速同色30/60目标更新次数与原生回调对照、暂停/继续。目标更新次数不是实测屏幕刷新率；回调不足时实际更新次数可能较低。仍需速度/节拍验证及真机对照。
- TCH：四种独立显示模式（覆盖、多点、轨迹、事件观察）；新增浏览器事件、起始/取消触点与移动事件平均间隔；不推断硬件采样率或自动诊断鬼触。仍需移动端交互回归。
- HDR：原始PQ素材保留，增加SDR数字RGB参考与CSS Display-P3/sRGB对照、手工观察；并非亮度匹配或实际色域测量。真实HDR/SDR硬件比较和更多经编码验证的HDR素材尚未完成。
- NAV：首页真实工具目录快速搜索，保留原静态链接与现有URL；尚未完成全站快捷键及逐页UI验收。

- TIM补充帧间隔分布及边界单测；MOT采用共同时间基准的目标节拍分桶，避免每次更新重新累计产生长期漂移；新增导航、草稿恢复/导入、触控事件及HDR模式浏览器回归。未确认最新CI通过。

### V1.5 guided workflow and CI corrective changes
- Baseline a69a19b run 47987974419 failed Chromium: search result timeout and two 360px overflow assertions. Typecheck, frame timing, SEO and build gates passed. Firefox/WebKit and final production remain unverified.
- Added same-tab guided navigation using a temporary sessionStorage handoff, matching session ID and explicit return link on test pages, restoration of draft and prior manual observations, focus on returned check, next recommended test, and existing new-tab fallback. No inferred pass and no automatic persistent draft opt-in. URL/canonical/sitemap and advertising configuration remain unchanged. Added Chromium regression for same-tab evidence and return; search waits for hydration; constrained mobile file input/navigation widths. Root cause of overflow still requires browser verification; do not declare fixed until CI confirms.

### Calibration and OLED follow-up (2026-12-08)
Public function/search checks: https://onlinehardwaretest.com/monitor-calibration/, https://testyoursetup.com/monitor-calibration/, https://screenprobe.com/, https://testyoursetup.com/oled-test/, https://screentest.dev/hdr-test and https://jpegxl.info/resources/hdr-test-page.html. Not controlled US Google ranks or new Semrush data. Extended existing VisualCalibration with per-pattern manual outcomes, separate opened/recorded progress, SDR preparation guidance, OLED near-black, mid-gray and selectable RGB retention checks; added JSON outcomes and browser regressions. Existing routes, 20s timeout, ads and 50 URL baseline unchanged. Pending CI and physical hardware/advertising/visual acceptance; no new indexable pages admitted.

### Specialist page candidates (isolated development branch)
Public results on 2026-12-08 show separate calibration workflows (onlinehardwaretest.com/monitor-calibration/, screentest.dev/monitor-calibration) and OLED workflows (testyoursetup.com/oled-test/, screenprobe.com/, displayinspect.com/oled-screen-test/). These are search-result/function observations, not locale-controlled Google US rank evidence. Added standalone noindex candidate pages /monitor-color-calibration and /oled-screen-test, excluded from sitemap by design; OLED sequence adds dark-mode text and skips LCD-specific backlight bleed. Reuses VisualCalibration, no extra APIs. Keep candidate branch separate until main PR CI passes. Before indexing, validate country-specific search intent, deduplicate legacy anchor content and add inbound links, precise sitemap expectations, real device and ad-performance acceptance. Candidates are not production or index approved.

### HDR specialist follow-up
- New original 192×32 full-range 10-bit AVIF (100/200/400/600/800/1000 nominal PQ reference cd/m²). Independently verified locally using ffprobe: yuv444p10le, pc, bt2020nc, smpte2084, bt2020; decoded patch center codes 520/592/668/712/744/769; neutral Cb/Cr=512. No physical display output measured. Original 100–600 reference remains default. Separate gamut CSS comparison from PQ decoding, report CSS syntax support, store per-mode notes and export JSON. Existing 15s stop and ordinary-brightness warning retained. Added browser regression for mode isolation, six-patch decode, Escape and export. Candidate /hdr-test noindex, excluded from sitemap, not approved for production indexing. Pending candidate CI and physical HDR/SDR verification.

### UI instrument design follow-up
References reviewed 2026-12-08: Linear March 2026 refresh (https://linear.app/now/behind-the-latest-design-refresh), Raycast contextual actions (https://manual.raycast.com/action-panel), Chrome DevTools performance monitor (https://developer.chrome.com/docs/devtools/performance-monitor), Apple button guidelines (https://developer.apple.com/design/human-interface-guidelines/buttons). Applied consistent hierarchy, stable desktop step rail, compact responsive step cards, text-based state, single primary action, neutral graphitic pattern surround, tabular metrics and reduced-motion controls. Test images and timing loops not animated. Added 320/360/390/768/1440 screenshot and overflow tests for three candidate pages. This is implementation, not independent visual review; five-product/three-concept visual gate and production advertising/real-device verification remain open.

### Inspection workspace and candidate policy refinement
2026-12-08: CI 47990237573 completed successfully (106 Chromium, 14 Firefox/WebKit, 27 legacy mobile route audits and 12 legacy interactive checks). Integrate specialist instrument UI with inspection summary counts, direct check navigation, session-independent selection reset and shared report actions. Add browser summary and focus regression and explicit build policy asserting each of three specialist candidates exists, is noindex, excluded from sitemap and has one H1. No claim of screenshot review, real hardware verification or production advertising acceptance; no index-admission change.

### Legacy entry consistency, SEO evidence and ad QA
- Public web search 2026-12-08 confirmed standalone calibration tools (https://screentester.io/monitor-color-calibration//, https://onlinehardwaretest.com/monitor-calibration/, https://screencheck.app/calibrate); OLED (https://testyoursetup.com/oled-test/, https://screenprobe.com/, https://displayinspect.com/oled-screen-test/); HDR (https://screentest.dev/hdr-test, https://testufo.com/hdr, https://jpegxl.info/resources/hdr-test-page.html). This is public search-result evidence, not controlled US SERP rank export. Keep noindex pending admission.
- Shared embedded TestIntro now has a ready status, consistent full-width mobile start action, clear disclosure, reduced motion; no test pixels changed. Legacy matrix saves desktop/mobile screenshots for all 27 routes for actual human visual inspection. Not a completed visual audit.
- Added manual npm run audit:ad-performance (local preview by default; live use requires ALLOW_LIVE_AD_AUDIT=1 and --live; optional AUDIT_MOBILE=1, AUDIT_PATH). Passive one load per condition (normal/third-party blocked), layout shift session-window maximum, long tasks, frame intervals, center hit testing of in-viewport core controls, third-party requests and screenshots. No simulated ad interactions, scheduled requests or automatic production test. Headless data is not real hardware or representative ad fill. Ad script remains unchanged. Live /site-release.json was not accessible via public web tool; release, live ads and real device verification remain outstanding.

### Screenshot-driven visual review (2026-12-08)
Downloaded actual artifact 16139271918 from successful CI 47995008733 (21 PNGs). Reviewed 1440px calibration and 360px homepage/calibration/HDR crops. Desktop calibration hierarchy is clear but mobile calibration stacks all six step cards before the first action; HDR capability cards consume excess vertical space; native progress track appears as an unstyled gray rectangle. Refined specialist mobile hero, primary workbench order (DOM order and responsive placement), compact HDR status rows, preparation disclosure and progress track styling. Added mobile stage-before-rail regression. Actual updated screenshots and complete legacy visual review still pending. No ad changes and no SEO admission.

### Final visual review and release preparation
CI 47996536355 completed successfully for 11fb073. Reviewed actual archive 16139751421: 75 PNGs, including initial-viewport contact sheets for all 27 legacy tools in desktop/mobile (54 screenshots) and full-resolution mobile calibration/OLED/HDR crops. Observed repeated oversized headers in embedded utility tools, white rather than brand-color primary legacy controls, specialist start action still below preview, HDR options stacking on mobile. Compact six embedded utility headings, keep task-specific instructions and controls, use brand CTA, move visual start above preview and compact HDR mode row. Add regression for launch before preview, and passive local ad-audit execution/artifact in CI (no production traffic). This is initial viewport visual QA, not full-page or physical-device sign-off. Candidate SEO remains noindex. Live ad behavior cannot be certified by local preview.

### Release readiness checkpoint (2026-12-08)
- CI 47998116507 passed for 48374c2: 121 Chromium, 14 Firefox/WebKit, 27 legacy mobile audits and 12 legacy interactions. Local audit on 1440×900 homepage: both conditions 301 rAF samples, mean 16.6661 ms, p95 16.7 ms, no intervals >50 ms or long tasks, CLS 0.01087, start control reachable. Both had zero ad tags and no third-party hosts; this is an ad-free baseline, NOT live ad-performance validation. Artifact 16140725993 contains 78 files.
- Corrected live deployment workflow: verify exact main SHA before running production HTTP/SEO assertions. Replace optional full live browser interaction sweep with explicit one-page passive ad audit (manual workflow_dispatch, opt-in, page and viewport selection). No automatic monetized browser visits, no clicks, ad code unchanged.
- Updated published privacy notice and inspection workspace to disclose sessionStorage handoff and same-page script access risk; private contact remains unverified. No claims of actual third-party access to particular records. No new services.
- Release decision: maintain 50 indexable URLs; the three independent specialist candidates remain noindex until US-controlled SERP and actual device checks. Unavailable production marker through public web fetch is not evidence of deployment failure. Physical HDR/SDR, OLED/LCD, 60/120/144+Hz, iOS/Android and production ad observations still unverified. The explicit V1.5 release contract requires these before unrestricted release; do not silently mark them PASS or merge before the owner accepts a different policy.
