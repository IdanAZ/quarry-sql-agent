#!/bin/sh
cd "$(dirname "$0")" && cat src/*.js > site/app.js && node --check site/app.js && echo built site/app.js
