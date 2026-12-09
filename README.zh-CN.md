<div align="center">

# 录音机

**只录你想录的那个应用，不混入整个系统的声音。**

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Version](https://img.shields.io/badge/version-0.1.0-blue)](https://github.com/okazaki112/audio-recorder/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-lightgrey)](https://github.com/okazaki112/audio-recorder/releases)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Build](https://img.shields.io/badge/build-GitHub%20Actions-2088FF)](../../actions)

🎙️ 免费、开源的 Windows 按应用录音工具。只捕获指定运行中应用的音频，可混入麦克风，保存为 MP3——不会录入系统范围的杂音。

</div>

## 目录

- [为什么需要它](#为什么需要它)
- [功能特性](#功能特性)
- [快速开始](#快速开始)
- [使用方法](#使用方法)
- [从源码构建](#从源码构建)
- [测试与检查](#测试与检查)
- [架构](#架构)
- [已知限制](#已知限制)
- [路线图](#路线图)
- [发布版本](#发布版本)
- [许可证](#许可证)

## 为什么需要它

录制会议、浏览器标签页或游戏时，通常需要捕获整个系统——连通知和无关应用的声音也一起录进去。本工具只接入**你选择的那一个进程**，输出里只有你要的声音。需要讲解？一个开关即可混入麦克风。

| 痛点 | 本项目如何解决 |
|---|---|
| 系统录音混入杂音 | Windows 进程回环采集（WASAPI / 进程回环） |
| 需要人声 + 应用声 | 可选麦克风混音，合成为单个 MP3 |
| 缺少轻量录音工具 | 基于 Tauri 2 的小型桌面应用，无 Electron 运行时 |
| 难以定位目标应用 | 可搜索、分类的进程列表，带图标 |

## 功能特性

| 功能 | 说明 |
|---|---|
| 按应用录制 | 只录制所选进程的音频 |
| 麦克风录制 | 通过 `cpal` 从默认输入设备录音 |
| 麦克风混音 | 将人声与应用声合成为单个 MP3（会议 + 讲解） |
| MP3 输出 | 使用 `mp3lame-encoder` 实时编码 |
| 实时电平表 | 录音时实时反馈音量 |
| 应用选择器 | 可搜索列表，按浏览器 / 会议软件 / 其他分组 |
| 系统托盘 | 无需保持窗口打开即可操作 |
| 可配置输出 | 可在设置中指定并持久化默认保存目录，也可按次覆盖 |
| 一键打开保存目录 | 控制区常驻入口；录完可高亮定位刚生成的 MP3；托盘菜单也可打开 |

![录音机界面](ui.png)

## 快速开始

**要求：** Windows 10/11。普通用户权限即可；麦克风访问遵循 Windows 隐私设置。

| 渠道 | 下载 |
|---|---|
| 稳定版 | [Latest Release](https://github.com/okazaki112/audio-recorder/releases/latest) |
| 尝鲜版 | [Nightly prerelease](https://github.com/okazaki112/audio-recorder/releases/tag/nightly) |

安装下载的 `.msi` 或 `-setup.exe`。安装包使用固定升级码，新版本会自动找到并覆盖已有安装。

## 使用方法

1. 启动应用，打开进程列表。
2. 搜索并选择要录制的应用。
3. 如需加入自己的声音，开启**混合麦克风**。
4. 点击**开始录音**，完成后点击**停止**。
5. MP3 保存到默认录音文件夹。点击**默认目录…**可更改并持久化该目录；**另存为…**只影响当前这一次。
6. 点击**打开目录**可随时查看保存位置；录音结束后的提示条中点**定位文件**，可直接在资源管理器中选中刚生成的 MP3。若文件已被移动或删除，则退回到打开所在文件夹。

## 从源码构建

```powershell
cd window_
npm ci
npm run tauri:dev      # 开发模式
npm run tauri:build    # 生产安装包
```

若要执行打包并复制发布产物，运行自带的 PowerShell 脚本（Windows PowerShell 5.1+）：

```powershell
.\发布.ps1
```

安装包输出到 `window_\发布版\<版本号>\`。

**前置条件：** Node.js 18+、npm、Rust 稳定版（1.77+），以及勾选"使用 C++ 的桌面开发"工作负载的 Visual Studio Build Tools。

## 测试与检查

```powershell
cd window_
npm run typecheck                 # tsc --noEmit
npm run build                     # 类型检查 + Vite 生产构建
cd src-tauri
cargo test --lib                  # Rust 单元测试
```

| 检查项 | 命令 | 门禁 |
|---|---|---|
| 前端类型检查 | `npm run typecheck` | 必须通过 |
| 生产构建 | `npm run build` | 必须通过 |
| Rust 单元测试 | `cargo test --lib` | 必须通过 |
| CI 编译工作流 | GitHub Actions（分支 push / PR 触发，含完整打包） | 必须全绿 |
| CI 发布工作流 | GitHub Actions（push main / tag 触发） | 必须全绿 |

## 架构

<details>
<summary>项目结构与模块</summary>

本仓库在 `window_/` 下包含一个 Tauri 2 项目。

```
window_/
├── src/                    # React 18 + TypeScript 前端
│   ├── App.tsx             # 布局、权限门控、事件绑定
│   ├── api.ts              # invoke/listen 类型化封装
│   ├── store.ts            # zustand 状态
│   └── components/         # 进程列表、控制、电平表、权限引导
└── src-tauri/              # Rust 后端
    └── src/
        ├── commands.rs     # Tauri 命令
        ├── capture/        # Windows WASAPI 进程回环采集
        ├── mic.rs          # 麦克风输入（cpal）
        ├── mixer.rs        # 采样率处理与混音
        ├── encoder.rs      # MP3 编码与 ID3 元数据
        ├── process_list.rs # 进程枚举与分类
        └── tray.rs         # 系统托盘图标与菜单
```

**技术栈：** Tauri 2（`dialog`、`fs`、`opener`、`process` 插件）· Rust（`cpal`、`windows`、`mp3lame-encoder`、`crossbeam-channel`、`sysinfo`、`tracing`）· React 18 + TypeScript · Vite · zustand。

**数据流：** 前端调用 `list_recordable_processes`；用户选择进程并可开启麦克风混音；`start_recording` 启动采集后端、麦克风流与混音器，将 PCM 送入 MP3 编码器；音量通过 `audio-level` 事件发送；`stop_recording` 刷新编码器并返回输出路径与时长。`open_recordings_dir` 在 Rust 侧解析目标（默认目录 / 定位文件），再用 `explorer.exe /select,` 拉起资源管理器，前端只传可选的文件路径。

</details>

## 已知限制

<details>
<summary>当前约束</summary>

- 仅支持 Windows——本 fork 已移除 macOS 项目。
- 安装包**未签名**，Windows SmartScreen 首次安装时可能提示警告。
- 按进程采集依赖 WASAPI 进程回环后端，并非所有音源都能单独隔离。
- 麦克风录制需要可用的默认输入设备。

</details>

## 路线图

- [x] Windows 按应用音频采集
- [x] 麦克风混音与 MP3 编码
- [x] 中文界面与仅 Windows 打包
- [x] 通过 GitHub Actions 自动发布 Windows Release
- [x] 一键打开保存目录并定位刚生成的录音文件
- [ ] 安装包代码签名
- [ ] 自动更新检查

## 发布版本

预编译安装包发布于 [Releases 页面](https://github.com/okazaki112/audio-recorder/releases)。稳定版使用 `fork-v*` tag 命名空间；`nightly` 是从 `main` 构建的滚动预发布版。最新发布说明见 [RELEASE_NOTES.md](RELEASE_NOTES.md)。

## 许可证

基于 [MIT License](LICENSE) 发布——永久免费，可用于任何用途（个人或商业），前提是保留版权声明。软件按"原样"提供，**使用风险自负**。
