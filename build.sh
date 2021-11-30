#!/bin/bash

rm -r build

mkdir build
cp index.html build/index.html
cp favicon.png build/favicon.png
cp NotoColorEmoji.ttf build/NotoColorEmoji.ttf

tsc -p tsconfig.nowatch.json --outDir build
