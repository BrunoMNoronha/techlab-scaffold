@echo off
setlocal
pushd "%~dp0" || exit /b 1
node setup.mjs %*
set "rc=%errorlevel%"
popd
exit /b %rc%
