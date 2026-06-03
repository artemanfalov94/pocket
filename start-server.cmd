@echo off
cd /d "%~dp0"
echo [%date% %time%] starting server>> server.run.log
node server.mjs >> server.run.log 2>> server.err.log
echo [%date% %time%] server stopped with code %errorlevel%>> server.run.log
