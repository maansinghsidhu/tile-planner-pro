@echo off
REM Builds the Google Play bundle and a signed installable APK.
REM Needs android\keystore.properties to sign the release build.
setlocal
set JAVA_HOME=D:\Java\jdk21
set ANDROID_HOME=D:\Android\Sdk
set ANDROID_SDK_ROOT=D:\Android\Sdk
set GRADLE_USER_HOME=D:\gradle-cache
set PATH=%JAVA_HOME%\bin;%PATH%

cd /d D:\projects\tile-planner-pro
call npm run build
if errorlevel 1 goto :failed
call node_modules\.bin\cap.cmd sync android
if errorlevel 1 goto :failed

cd /d D:\projects\tile-planner-pro\android
call gradlew.bat bundleRelease assembleRelease --no-daemon --console=plain
if errorlevel 1 goto :failed

echo.
echo Bundle: android\app\build\outputs\bundle\release\app-release.aab
echo APK:    android\app\build\outputs\apk\release\app-release.apk
goto :end

:failed
echo.
echo BUILD FAILED
:end
endlocal
