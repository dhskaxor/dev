@echo off
cd /d C:\cursor\photo_diary\backend
echo Starting Photo Diary Backend Server...
call .\gradlew.bat clean bootRun
pause 