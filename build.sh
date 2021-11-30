#!/bin/bash

rm -r build

mkdir build
cp index.html build/index.html
cp favicon.png build/favicon.png

tsc -p tsconfig.nowatch.json --outDir build
