# Windows 支持

## 已支持

- 插件本体与测试套件在 Windows 上运行。
- worker 命令 shim 在 Windows 上写成 `.cmd` 批处理：`cmd.exe` 通过 `PATHEXT` 解析命令，无扩展名的脚本无法启动。shim 去掉自身目录的 PATH 过滤用批处理表达，PATH 分隔符跟随平台。
- 配置中的 CLI 按 `PATHEXT` 解析（`gh` 可命中 `gh.exe` 或 `gh.cmd`），`stateDir` 与其它路径字段接受 `C:\`、`C:/` 与 UNC 路径。
- 启动检查通过子进程的 `env` 传入 PATH 与提示变量，不再拼 `env KEY=…`（Windows 没有 `env` 命令）。

## 平台差异

- 文件权限：Windows 没有 POSIX mode 位，访问由 ACL 决定；mode 断言只在 POSIX 上检查，Windows 上改为检查文件已创建。
- 测试里的替身 CLI：`tests/portable.ts` 让同一段 JavaScript 逻辑在两个平台上运行，POSIX 写 shell 启动器，Windows 写 `.cmd` 启动器。

## 已知限制

- 服务安装与控制脚本 `scripts/dsh-superagent` 是 Python 3 程序（`#!/usr/bin/env python3`），依赖 fcntl、tmux、ps 与信号等 POSIX 设施；Windows 上不可用，其测试在 Windows 上跳过。
- 飞书事件消费测试依赖 `/bin/sh` 替身、sleep 与信号，Windows 上跳过。

## 类型检查

`pnpm typecheck` 在 main（aedd8ff）上因 TS2883 失败：`Config` 的推断类型引用了 schemastery 内部未导出的 `Schema` 别名，声明生成无法为它命名。这是上游 main 已有的独立问题，由 [PR #4](https://github.com/comeonzhj/SuperAgent-General/pull/4) 承接修复，本改动不重复处理。合并 PR #4 之前 typecheck 仍失败；`pnpm test` 与 `pnpm build` 不受影响。

## 测试

`pnpm test` 在 Windows 上运行全部可移植的测试；依赖 POSIX shell 的用例以 `skipIf(win32)` 就地跳过，测试体保持不变，在 POSIX 上照常运行。
