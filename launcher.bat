@echo off
REM ============================================================
REM Voice Assistant — One-Click Launcher (for Windows)
REM ============================================================
REM Double-click this file. It calls the PowerShell script.
REM The window stays open so you can read any errors.
REM ============================================================
powershell -NoExit -ExecutionPolicy Bypass -File "%~dp0voice-assistant.ps1" %*