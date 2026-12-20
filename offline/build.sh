set -eu
for render in render circuit; do
  g++ -std=c++17 -O3 -march=native -ffast-math -fopenmp "offline/$render.cpp" -o "/tmp/metro-$render" -l:libembree4.so.4 -l:libwebp.so.7
done
