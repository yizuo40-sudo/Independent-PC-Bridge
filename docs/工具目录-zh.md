# IPB 工具能力与迁移状态目录

> 这是从 0.3.5 原工具目录对照当前单仓库候选 Core 的迁移审计。工具注册不等于开放权限；默认全部关闭。

| 工具名 | 功能（原始描述） | 权限类别 | 实现迁移状态 | 安全/默认状态 |
|---|---|---|---|---|
| `status` | Bridge status and computer information | 只读与系统信息 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `list_dir` | List authorized directory entries; optional recursiveDepth 1-5 with protected/reparse paths skipped | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `read_file` | Read UTF-8 text in read-authorized directories; protected paths are blocked (max 1 MiB) | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `write_file` | Create, atomically replace, or append UTF-8 text in authorized directories; modifying existing files requires confirm:true | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `mkdir` | Create directories in write-authorized locations except protected paths | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `file_info` | Get file metadata; optional streaming SHA-256 for regular files | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `search_files` | Find file names in authorized directories, skipping protected paths (max 100) | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `search_text` | Search authorized directories while skipping protected paths (max 100 matches) | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `run_command` | Run an allowlisted application; requires confirm:true; shells and script hosts are blocked | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `run_shell` | Run one read-only allowlisted PowerShell or CMD command; referenced paths must be authorized | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `list_processes` | List Windows processes (bounded) | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_multiple_files` | Read multiple UTF8 files on enabled C/D/E drives; credential paths are blocked | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `move_file` | Move on enabled drives; requires confirm:true; protected paths are blocked | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `rename_file` | Rename a regular authorized file without overwriting an existing destination; requires confirm:true | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `remove_empty_directory` | Remove only an empty authorized directory; requires confirm:true | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `batch_file_operations` | Run up to 32 authorized file operations sequentially and stop at first failure; requires confirm:true | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `edit_block` | Edit a unique text block; requires confirm:true; protected paths are blocked | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `delete_file` | Delete a file; requires confirm:true; protected paths are blocked | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_process` | Start an allowlisted persistent process session; requires confirm:true and idempotency requestId | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_user_shell` | Start a persistent PowerShell or CMD session in a per-session AppContainer workspace with no network capability; requires confirm:true and requestId | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_task` | Start a locally registered fixed task; caller cannot supply executable, script or arguments; requires confirm:true and requestId | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_execution` | Run a locally configured executable profile with constrained script path, argv, cwd, environment and output; requires confirm:true | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_process_output` | Read stdout, stderr, or combined session output; optional byte offset and maxBytes enable resumable paging | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `interact_with_process` | Write to process stdin; eof:true closes stdin after writing | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `force_terminate` | Terminate a session started by this bridge; requires confirm:true | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `list_sessions` | List sessions started by bridge | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `get_recent_tool_calls` | Read last 50 audit entries | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `get_config` | Read non-secret bridge configuration | 高级管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `set_config_value` | Set supported non-secret configuration | 高级管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `get_usage_stats` | Summarize audit tool invocation counts | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_search` | Start background file name search | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `get_more_search_results` | Read search result page | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `stop_search` | Stop a background search | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `list_searches` | List active searches | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `kill_process` | Terminate a process started by bridge using sessionId | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `shutdown` | Gracefully request bridge shutdown (disabled remotely by default) | 高级管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_file_range` | Read line range of UTF8 file | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `gpu_status` | Read NVIDIA GPU name, VRAM and utilization from nvidia-smi | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `cuda_torch_status` | Check configured Python and PyTorch CUDA availability | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `process_status` | Check a process by exact executable name or PID | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `port_status` | Check whether a local TCP port has a listener | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `local_http_health` | Check a local HTTP endpoint on an explicitly allowed port | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `start_download` | Start a bounded HTTPS download into an authorized directory; requires expected SHA-256 and supports resume, retries and progress. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `download_github_release` | Download a GitHub Release asset over HTTPS with the same bounded, resumable verification engine. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `download_status` | Get persistent download progress, speed and integrity state. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `resume_download` | Resume or retry a failed/canceled HTTPS download. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `cancel_download` | Cancel a running download by task ID. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `extract_zip` | Safely extract a downloaded ZIP into an authorized destination using Windows Expand-Archive after central path checks. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `clone_github_repository` | Clone a public GitHub repository into a new, empty authorized destination, pinned to a branch or commit. No existing destination is overwritten. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `git_clone_status` | Query a persistent Git clone task by task ID. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `resume_git_clone` | Resume an interrupted clone only when its task-owned partial Git repository is intact; no destination is overwritten. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `cancel_git_clone` | Cancel a Git clone task by task ID. | 任务执行 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_file_chunk` | Read a bounded byte range from a regular authorized file; content is base64 so chunk boundaries preserve arbitrary bytes. | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `copy_file` | Copy a regular file to a new authorized destination without overwriting an existing file; verifies size and SHA-256 after copy. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `begin_file_write` | Begin a resumable large-file write transaction; final target is unchanged until size and SHA-256 verify. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `write_file_chunk` | Append one sequential base64 chunk (up to 1 MiB) to a pending file-write transaction. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `file_write_status` | Read the persistent state and next byte offset for a pending file-write transaction. | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `commit_file_write` | Verify expected size and SHA-256, recheck target conflict, then atomically publish the completed file. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `abort_file_write` | Remove a task-owned temporary file after explicit confirmation. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_spreadsheet` | Read a bounded range from an authorized XLSX/XLSM/CSV workbook. Macro streams are not executed or preserved. | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `write_spreadsheet` | Write rows to an authorized XLSX/CSV workbook. Replacing an existing file requires confirm:true. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `edit_spreadsheet_range` | Replace an exact rectangular range in an existing XLSX workbook while preserving unrelated workbook content and cell styles. Cell values may include {type:"formula",formula,result?} or {type:"date",value:ISO}. Requires confirm:true. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_pdf` | Extract text from an authorized PDF, optionally selecting 1-based pages. Output is bounded. | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `write_pdf` | Create a simple text PDF in an authorized directory using PDF-lib. Replacing an existing file requires confirm:true. Text is limited to WinAnsi characters. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `edit_pdf_pages` | Insert pages from another authorized PDF or delete selected 1-based pages from an existing PDF. Requires confirm:true. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_docx` | Extract paragraph and table text from an authorized DOCX document; output is bounded. | 文件管理 | 已移植到共享 Core | 隔离只读测试通过；需用户主动授权；外部安全复核待完成 |
| `write_docx` | Create a basic DOCX document from paragraphs in an authorized directory. Replacing an existing file requires confirm:true. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `edit_docx_text` | Replace literal text within DOCX text runs, preserving the surrounding OOXML package. Replacement count must match exactly; requires confirm:true. | 文件管理 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `read_url` | Read a public HTTPS URL as text with strict redirect, DNS and size limits; private and local network targets are blocked. | 只读与系统信息 | 已移植到共享 Core | 默认禁用；未通过安全验收 |
| `desktop_control` | Control the logged-in Windows desktop session: enumerate/focus windows, launch configured apps, click/type/keyboard, inspect UI Automation elements, invoke accessible controls, and capture screenshots. Actions that change the UI require confirm:true. | 桌面控制 | 适配代码已移植；所需辅助程序/服务未打包 | 当前不可用；安全审查未通过 |
| `admin_control` | Request a locally installed and Windows-token-verified administrator broker. Actions: status, run a PowerShell/CMD management command, read recent audit records, or emergency-disable future command execution. High-risk command patterns require confirm:true, highRiskConfirm:true, and a separate Yes click in a local interactive Windows dialog. Commands execute as the broker service identity and are audited. | 高级管理 | 适配代码已移植；所需辅助程序/服务未打包 | 当前不可用；安全审查未通过 |
