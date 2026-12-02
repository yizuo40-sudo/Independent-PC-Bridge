# IPB Tool Capability and Migration Catalog

> Migration audit comparing the original 0.3.5 capability catalog with the shared single-repository candidate Core. Registration does not grant access; all tools are disabled by default.

| Tool | Function (source description) | Permission category | Implementation status | Security/default status |
|---|---|---|---|---|
| `status` | Bridge status and computer information | Read-only and system information | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `list_dir` | List authorized directory entries; optional recursiveDepth 1-5 with protected/reparse paths skipped | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `read_file` | Read UTF-8 text in read-authorized directories; protected paths are blocked (max 1 MiB) | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `write_file` | Create, atomically replace, or append UTF-8 text in authorized directories; modifying existing files requires confirm:true | File management | Implemented in shared Core | Default denied; not security accepted |
| `mkdir` | Create directories in write-authorized locations except protected paths | File management | Implemented in shared Core | Default denied; not security accepted |
| `file_info` | Get file metadata; optional streaming SHA-256 for regular files | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `search_files` | Find file names in authorized directories, skipping protected paths (max 100) | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `search_text` | Search authorized directories while skipping protected paths (max 100 matches) | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `run_command` | Run an allowlisted application; requires confirm:true; shells and script hosts are blocked | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `run_shell` | Run one read-only allowlisted PowerShell or CMD command; referenced paths must be authorized | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `list_processes` | List Windows processes (bounded) | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `read_multiple_files` | Read multiple UTF8 files on enabled C/D/E drives; credential paths are blocked | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `move_file` | Move on enabled drives; requires confirm:true; protected paths are blocked | File management | Implemented in shared Core | Default denied; not security accepted |
| `rename_file` | Rename a regular authorized file without overwriting an existing destination; requires confirm:true | File management | Implemented in shared Core | Default denied; not security accepted |
| `remove_empty_directory` | Remove only an empty authorized directory; requires confirm:true | File management | Implemented in shared Core | Default denied; not security accepted |
| `batch_file_operations` | Run up to 32 authorized file operations sequentially and stop at first failure; requires confirm:true | File management | Implemented in shared Core | Default denied; not security accepted |
| `edit_block` | Edit a unique text block; requires confirm:true; protected paths are blocked | File management | Implemented in shared Core | Default denied; not security accepted |
| `delete_file` | Delete a file; requires confirm:true; protected paths are blocked | File management | Implemented in shared Core | Default denied; not security accepted |
| `start_process` | Start an allowlisted persistent process session; requires confirm:true and idempotency requestId | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `start_user_shell` | Start a persistent PowerShell or CMD session in a per-session AppContainer workspace with no network capability; requires confirm:true and requestId | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `start_task` | Start a locally registered fixed task; caller cannot supply executable, script or arguments; requires confirm:true and requestId | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `start_execution` | Run a locally configured executable profile with constrained script path, argv, cwd, environment and output; requires confirm:true | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `read_process_output` | Read stdout, stderr, or combined session output; optional byte offset and maxBytes enable resumable paging | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `interact_with_process` | Write to process stdin; eof:true closes stdin after writing | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `force_terminate` | Terminate a session started by this bridge; requires confirm:true | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `list_sessions` | List sessions started by bridge | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `get_recent_tool_calls` | Read last 50 audit entries | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `get_config` | Read non-secret bridge configuration | Advanced administration | Implemented in shared Core | Default denied; not security accepted |
| `set_config_value` | Set supported non-secret configuration | Advanced administration | Implemented in shared Core | Default denied; not security accepted |
| `get_usage_stats` | Summarize audit tool invocation counts | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `start_search` | Start background file name search | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `get_more_search_results` | Read search result page | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `stop_search` | Stop a background search | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `list_searches` | List active searches | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `kill_process` | Terminate a process started by bridge using sessionId | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `shutdown` | Gracefully request bridge shutdown (disabled remotely by default) | Advanced administration | Implemented in shared Core | Default denied; not security accepted |
| `read_file_range` | Read line range of UTF8 file | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `gpu_status` | Read NVIDIA GPU name, VRAM and utilization from nvidia-smi | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `cuda_torch_status` | Check configured Python and PyTorch CUDA availability | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `process_status` | Check a process by exact executable name or PID | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `port_status` | Check whether a local TCP port has a listener | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `local_http_health` | Check a local HTTP endpoint on an explicitly allowed port | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `start_download` | Start a bounded HTTPS download into an authorized directory; requires expected SHA-256 and supports resume, retries and progress. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `download_github_release` | Download a GitHub Release asset over HTTPS with the same bounded, resumable verification engine. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `download_status` | Get persistent download progress, speed and integrity state. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `resume_download` | Resume or retry a failed/canceled HTTPS download. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `cancel_download` | Cancel a running download by task ID. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `extract_zip` | Safely extract a downloaded ZIP into an authorized destination using Windows Expand-Archive after central path checks. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `clone_github_repository` | Clone a public GitHub repository into a new, empty authorized destination, pinned to a branch or commit. No existing destination is overwritten. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `git_clone_status` | Query a persistent Git clone task by task ID. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `resume_git_clone` | Resume an interrupted clone only when its task-owned partial Git repository is intact; no destination is overwritten. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `cancel_git_clone` | Cancel a Git clone task by task ID. | Task execution | Implemented in shared Core | Default denied; not security accepted |
| `read_file_chunk` | Read a bounded byte range from a regular authorized file; content is base64 so chunk boundaries preserve arbitrary bytes. | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `copy_file` | Copy a regular file to a new authorized destination without overwriting an existing file; verifies size and SHA-256 after copy. | File management | Implemented in shared Core | Default denied; not security accepted |
| `begin_file_write` | Begin a resumable large-file write transaction; final target is unchanged until size and SHA-256 verify. | File management | Implemented in shared Core | Default denied; not security accepted |
| `write_file_chunk` | Append one sequential base64 chunk (up to 1 MiB) to a pending file-write transaction. | File management | Implemented in shared Core | Default denied; not security accepted |
| `file_write_status` | Read the persistent state and next byte offset for a pending file-write transaction. | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `commit_file_write` | Verify expected size and SHA-256, recheck target conflict, then atomically publish the completed file. | File management | Implemented in shared Core | Default denied; not security accepted |
| `abort_file_write` | Remove a task-owned temporary file after explicit confirmation. | File management | Implemented in shared Core | Default denied; not security accepted |
| `read_spreadsheet` | Read a bounded range from an authorized XLSX/XLSM/CSV workbook. Macro streams are not executed or preserved. | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `write_spreadsheet` | Write rows to an authorized XLSX/CSV workbook. Replacing an existing file requires confirm:true. | File management | Implemented in shared Core | Default denied; not security accepted |
| `edit_spreadsheet_range` | Replace an exact rectangular range in an existing XLSX workbook while preserving unrelated workbook content and cell styles. Cell values may include {type:"formula",formula,result?} or {type:"date",value:ISO}. Requires confirm:true. | File management | Implemented in shared Core | Default denied; not security accepted |
| `read_pdf` | Extract text from an authorized PDF, optionally selecting 1-based pages. Output is bounded. | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `write_pdf` | Create a simple text PDF in an authorized directory using PDF-lib. Replacing an existing file requires confirm:true. Text is limited to WinAnsi characters. | File management | Implemented in shared Core | Default denied; not security accepted |
| `edit_pdf_pages` | Insert pages from another authorized PDF or delete selected 1-based pages from an existing PDF. Requires confirm:true. | File management | Implemented in shared Core | Default denied; not security accepted |
| `read_docx` | Extract paragraph and table text from an authorized DOCX document; output is bounded. | File management | Implemented in shared Core | Isolated read-only checks passed; explicit opt-in; review pending |
| `write_docx` | Create a basic DOCX document from paragraphs in an authorized directory. Replacing an existing file requires confirm:true. | File management | Implemented in shared Core | Default denied; not security accepted |
| `edit_docx_text` | Replace literal text within DOCX text runs, preserving the surrounding OOXML package. Replacement count must match exactly; requires confirm:true. | File management | Implemented in shared Core | Default denied; not security accepted |
| `read_url` | Read a public HTTPS URL as text with strict redirect, DNS and size limits; private and local network targets are blocked. | Read-only and system information | Implemented in shared Core | Default denied; not security accepted |
| `desktop_control` | Control the logged-in Windows desktop session: enumerate/focus windows, launch configured apps, click/type/keyboard, inspect UI Automation elements, invoke accessible controls, and capture screenshots. Actions that change the UI require confirm:true. | Desktop control | Adapter present; required helper/service not bundled | Unavailable and security review pending |
| `admin_control` | Request a locally installed and Windows-token-verified administrator broker. Actions: status, run a PowerShell/CMD management command, read recent audit records, or emergency-disable future command execution. High-risk command patterns require confirm:true, highRiskConfirm:true, and a separate Yes click in a local interactive Windows dialog. Commands execute as the broker service identity and are audited. | Advanced administration | Adapter present; required helper/service not bundled | Unavailable and security review pending |
