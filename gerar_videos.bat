@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Gerando videos padronizados (Stories/Reels 9:16 e Feed 4:5)...
python scripts\render_video.py --config config\legenda_natal.json
echo.
echo Pronto! Confira a pasta "output".
pause
