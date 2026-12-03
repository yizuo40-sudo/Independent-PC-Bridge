# Windows AI 电脑操作 MCP 桥接器｜解放AI · Liberate AI

[![Core MCP CI](https://github.com/yizuo40-sudo/Independent-PC-Bridge/actions/workflows/core-mcp-ci.yml/badge.svg?branch=main)](https://github.com/yizuo40-sudo/Independent-PC-Bridge/actions/workflows/core-mcp-ci.yml)

### 连接兼容 MCP 的 AI 与你授权的 Windows 电脑；隧道和 Tailnet 由用户自行配置。

**Unleash AI. Give Intelligence the Power to Act.**

为什么强大的 AI 仍只能告诉你怎么做，却不能在你授权后替你完成？为什么还要在 AI 和电脑之间反复复制代码、搬运文件、转发命令、汇报结果？

**解放AI，为此而生。**

Liberate AI 通过自主开发的 **Independent PC Bridge（IPB）**，把兼容 MCP 的 AI 与个人电脑连接起来。AI 可以在授权范围内调用本地工具，让分析进入执行，让执行结果返回对话，继续检查与处理。减少人与电脑之间反复传递信息的步骤，让 AI 从回答问题走向参与完成工作。

IPB 提供一套共享 Core 与两种连接方式：Cloud Edition 面向通过 OpenAI Secure MCP Tunnel 连接的 ChatGPT 用户；Private Network Edition 面向能够访问同一 Tailscale Tailnet 的兼容 MCP 客户端。用户自行建立隧道或私有网络；IPB 不托管远程服务。

> IPB 提供软件、工具与连接配置逻辑。用户自行创建 OpenAI Tunnel 或配置 Tailscale Tailnet。IPB 不替用户托管隧道、账号或远程服务。

[English](README.en.md) · [安装与连接教程](docs/zh/双版本连接与安装说明.md) · [71 项工具目录](docs/工具目录-zh.md) · [安全说明](SECURITY.md) · [版本记录](CHANGELOG.md)

**发行状态：** v0.1.0-beta.1 Public Pre-release，使用 Apache-2.0。

## 两种连接方式，一个共享核心

| 发行版 | 适合谁 | 连接路径 | 用户需要自行准备 |
|---|---|---|---|
| **IPB Cloud Edition** | 使用 ChatGPT Connector 的用户 | ChatGPT → OpenAI Secure MCP Tunnel → 本机官方 tunnel-client → IPB Core（stdio） | OpenAI Tunnel、Runtime API Key、ChatGPT Connector |
| **IPB Private Network Edition** | 使用可加入 Tailnet 的 MCP 客户端 | 客户端 → Tailscale HTTPS/Serve → 本机 loopback MCP → IPB Core | Tailscale 账号、Tailnet 设备授权、兼容 MCP 客户端 |

两种方式共用 `packages/ipb-core/runtime`。Edition 只提供不同连接入口、服务配置和认证参数，不复制两套工具实现。

### 架构图

```mermaid
flowchart LR
  subgraph Cloud Edition
    C[ChatGPT Connector] --> O[OpenAI Secure MCP Tunnel]
    O --> T[本机官方 tunnel-client]
    T -->|stdio| CORE[共享 IPB Core]
  end
  CORE --> G[本机权限与工具授权]
  G --> W[用户明确授权的本地工具]
```

```mermaid
flowchart LR
  A[兼容 MCP 客户端] -->|Tailnet HTTPS| TS[Tailscale Serve]
  TS -->|仅转发到 loopback| H[本机 HTTP MCP]
  H -->|Bearer 认证| CORE[共享 IPB Core]
  CORE --> G[默认拒绝与工具授权]
  G --> W[用户明确授权的本地工具]
```

Private Network 要求客户端设备能够进入用户自己的 Tailnet；并非所有云端 AI 平台都能直接加入 Tailscale。Tailnet 网络权限和 IPB 工具权限是两层独立控制。

## 不只是回答，而是行动

IPB 的 71 项工具能力目录覆盖文件与项目管理、程序执行、硬件和模型信息、办公文档及桌面操作等场景。目录列出的是能力范围，不代表全部已开放：当前 12 项只读工具通过隔离合成数据验收并可由用户授权启用，57 项仍默认禁用并等待安全验收，另有 2 项因缺少运行依赖而不可用。新安装默认零授权。

## 工具能力与权限现状

原 0.3.5 的 71 项能力已逐项映射至候选目录。代码迁移状态与安全开放状态分开记录：

| 现状 | 数量 | 当前行为 |
|---|---:|---|
| 核心代码已移植，共享 Core 中有实现 | 69 | 12 项只读能力通过隔离合成数据检查并可由用户选择；其余 57 项仍默认禁用，等待安全验收 |
| 适配代码已移植，但运行依赖未随包提供 | 2 | `desktop_control` 需要桌面辅助程序；`admin_control` 需要独立 AdminBroker。两项均不可用且保持禁用 |
| 默认开放 | 0 | 新安装不会自动开放任何工具 |

工具覆盖状态查询、目录与文件操作、任务执行、下载/Git、办公文档、桌面控制和高级管理。权限边界、依赖、迁移状态及验收说明见[中文工具目录](docs/工具目录-zh.md)、[英文工具目录](docs/tool-catalog-en.md)和[原始 71 项能力矩阵](packages/ipb-core/catalog/71-tool-capability-matrix.csv)。注册在目录中不代表已通过安全验收。

## 下载

公开测试版：`v0.1.0-beta.1`（Pre-release）。两个独立安装 ZIP 可从本仓库 Releases 页面获取：

| 安装包 | 文件 | 容量 | SHA-256 |
|---|---|---:|---|
| Cloud Edition | `Independent-PC-Bridge-Cloud-Edition-v0.1.0-beta.1.zip` | ~0.42 MB | [SHA-256](release-candidates/SHA256SUMS.txt) |
| Private Network Edition | `Independent-PC-Bridge-Private-Network-Edition-v0.1.0-beta.1.zip` | ~0.42 MB | [SHA-256](release-candidates/SHA256SUMS.txt) |

下载入口：[v0.1.0-beta.1 Release](https://github.com/yizuo40-sudo/Independent-PC-Bridge/releases/tag/v0.1.0-beta.1)。ZIP 是安装程序与代码入口，不包含 OpenAI 账号、Tunnel、Tailscale 网络、Node.js 依赖缓存或用户数据。安装器会检测 Node.js 24 并按锁文件安装 Core 依赖；Cloud 会获取固定版官方 tunnel-client。Private Network 按需提示安装官方签名版 Tailscale，由用户完成账号登录。

## 安装流程

1. 从 Release 下载与你要使用的连接方式对应的 ZIP，并完整解压。
2. 运行对应的 Cloud 或 Private Network 安装入口，选择程序目录与专用授权工作区。
3. 安装器检测并复用 Node.js 24；未检测到时获取官方便携版，并校验固定 SHA-256。
4. 阅读连接教程：Cloud 用户在自己的 OpenAI Platform 创建 Tunnel 与 Runtime Key；Private Network 用户自行登录 Tailnet 并授权设备。
5. 在 IPB 本地工具选择入口中明确授权工具。首次安装的默认授权为 0。
6. 启动 IPB，并在你自己的 AI/MCP 客户端配置连接地址和认证。
7. 运行环境自检；卸载时使用对应 Edition 的卸载入口。用户工作区和设置会保留。

完整中英文步骤： [中文图解教程](docs/zh/双版本连接与安装说明.md) · [English guide](docs/en/dual-edition-install-and-connection.md)。

## 已知状态与安全说明

- 参考已成功运行的 0.3.5 Cloud 架构；候选 Core 的 HTTP 与 stdio MCP 调用、Bearer 拒绝和 12 项只读工具授权已用合成夹具检查。记录见[验收结果](evidence/connection-acceptance-20261202.json)。
- 两种安装入口均已在 D 盘隔离目录安装并卸载，确认用户设置与工作区保留。细节见[本地安装验收](evidence/local-install-acceptance-20261202.json)。尚未进行干净 Windows 全流程和第三方独立安全审查；请按 Beta 候选测试，不要把 57 项禁用工具宣传为已就绪。
- 私有连接隧道和 Tailnet 由下载方自行创建与管理。网络可达不代表工具授权，工具授权也不自动开放网络。
- Cloud Runtime API Key 与 IPB 本地 Bearer Token 不要提交到代码库、工单或聊天中。仅使用本机安全输入与客户端私有设置。
- 私人电脑不应授予整盘访问。先选择专用工作区；安装完成后按需要逐项授权。
- 第三方运行时与依赖遵循其各自许可证；许可证清单、上游声明和文本随仓库与两个安装包提供。

## 问题反馈与贡献

遇到安装或兼容问题，请在仓库 Issues 提供 Windows 版本、Node.js 版本、发行版、错误阶段和去敏后的日志。请勿上传令牌、完整用户目录、审计日志或私人文件。

- [提交问题](https://github.com/yizuo40-sudo/Independent-PC-Bridge/issues/new/choose)
- [安全问题私下报告](SECURITY.md)
- [贡献指南](CONTRIBUTING.md)
- [版本更新记录](CHANGELOG.md)

安全问题请不要先开公开 Issue；依照 SECURITY.md 的私下渠道提交。

## 许可证与致谢

IPB 原创代码采用 Apache-2.0，详见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)。OpenAI tunnel-client、Node.js、Tailscale 与 npm 依赖各自保留上游版权与许可证；清单和文本见 [THIRD_PARTY_NOTICES.md](packages/ipb-core/catalog/THIRD_PARTY_NOTICES.md) 与 `packages/ipb-core/catalog/third-party/`。





