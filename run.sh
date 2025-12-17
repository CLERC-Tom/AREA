#!/bin/bash
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

OS="$(uname -s)"

if [ "$OS" = "Linux" ]; then
    docker-compose down
elif [ "$OS" = "Darwin" ]; then
    docker compose down
else
    echo -e "${RED}Unsupported OS: $OS${NC}"
    exit 1
fi

docker image prune -f

if [ "$OS" = "Linux" ]; then
    docker-compose up --build -d
elif [ "$OS" = "Darwin" ]; then
    docker compose up --build -d
else
    echo -e "${RED}Unsupported OS: $OS${NC}"
    exit 1
fi

echo "⏳ Waiting for services to start..."
sleep 5

FRONTEND_STATUS=$(curl -L -o /dev/null -s -w "%{http_code}" http://localhost:8081)
BACKEND_STATUS=$(curl -L -o /dev/null -s -w "%{http_code}" http://localhost:8080)

# ──────────────── Colors for status ────────────────
if [ "$BACKEND_STATUS" = "200" ] || [ "$BACKEND_STATUS" = "302" ]; then
    BACKEND_MSG="${GREEN}Server : http://localhost:8080  ${NC}"
else
    BACKEND_MSG="${RED}Server : http://localhost:8080  ${NC}"
fi

if [ "$FRONTEND_STATUS" = "200" ] || [ "$FRONTEND_STATUS" = "302" ]; then
    FRONTEND_MSG="${GREEN}Web Client : http://localhost:8081  ${NC}"
else
    FRONTEND_MSG="${RED}Web Client : http://localhost:8081  ${NC}"
fi


echo
echo "╭────────────────────────────────────────╮"
echo "│               AREA STATUS              │"
echo "│                                        │"
echo -e "│       ${BACKEND_MSG}" │
echo -e "│   ${FRONTEND_MSG}" │
echo "╰────────────────────────────────────────╯"
echo

if [[ "$FRONTEND_STATUS" != "200" && "$FRONTEND_STATUS" != "302" ]] || [[ "$BACKEND_STATUS" != "200" && "$BACKEND_STATUS" != "302" ]]; then
    exit 1
fi
