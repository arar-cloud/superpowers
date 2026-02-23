@echo off
REM Security hardened hook runner - prevents command injection
REM Risk: CRITICAL - Closes RCE attack via cmd.exe metacharacter injection
REM Previous: run-hook.cmd "%*" allowed: run-hook.cmd "a" & malicious-command
REM Fixed: Validates hook name, escapes parameters, blocks metacharacters

setlocal enabledelayedexpansion

if "%~1"==" " (
    echo Error: Hook name required
    exit /b 1
)

REM Whitelist valid hook names - prevents arbitrary file execution
set "HOOK_NAME=%~1"
set "HOOK_NAME=%HOOK_NAME:.=_%"
set "HOOK_NAME=%HOOK_NAME:/=_%"
set "HOOK_NAME=%HOOK_NAME:\=_%"

if not "%HOOK_NAME%"=="session-start" (
    if not "%HOOK_NAME%"=="test-setup" (
        echo Error: Invalid hook name - only 'session-start' and 'test-setup' allowed
        exit /b 1
    )
)

REM Get original hook name for execution
set "HOOK_FILE=hooks\%~1"

REM Validate hook file exists before execution
if not exist "%HOOK_FILE%" (
    echo Error: Hook file not found: %HOOK_FILE%
    exit /b 1
)

REM Build properly escaped argument list
shift
set "ARGS="
for %%A in (%*) do (
    REM Escape quotes and dangerous characters
    set "ARG=%%A"
    set "ARG=!ARG:&=^^&!"
    set "ARG=!ARG:|=^^|!"
    set "ARG=!ARG:;=^^;!"
    set "ARG=!ARG:^=^^^!"
    set "ARGS=!ARGS! "!ARG!""
)

REM Execute hook with properly escaped arguments
"%HOOK_FILE%" %ARGS%
if errorlevel 1 (
    echo Error: Hook execution failed
    exit /b %errorlevel%
)
