#!/bin/zsh -l
# Reopens the Claude Code conversation "Project status check" (session 766d471c-c7c7-4c77-88e5-7a746ad45688).
cd '/Users/ye/Documents/YZMUSA5500' || exit 1
CLAUDE=$(command -v claude || echo '/Users/ye/.local/bin/claude')
exec "$CLAUDE" --resume 766d471c-c7c7-4c77-88e5-7a746ad45688
