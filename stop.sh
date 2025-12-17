#!/bin/bash

OS="$(uname -s)"

if [ "$OS" = "Linux" ]; then
    docker-compose down
elif [ "$OS" = "Darwin" ]; then
    docker compose down
else
    echo "Unsupported OS: $OS"
    exit 1
fi

docker image prune -f
echo "╭────────────────────────────────────────╮"
echo "│             AREA is Offline            │"
echo "╰────────────────────────────────────────╯"
