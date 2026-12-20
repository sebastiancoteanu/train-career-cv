set -eu
bash offline/build.sh
node offline/model.mjs animate 24
for t in 0 1; do
 /tmp/metro-render 0 2048 1152 9 "$t" "dist/views/0-$t.webp"
 VIEWFILE=/tmp/model-phone /tmp/metro-render 0 936 2026 9 "$t" "dist/views/p-$t.webp"
 for i in {1..7}; do /tmp/metro-render "$i" 1600 900 4 "$t" "dist/views/$i-$t.webp"; done
done
bash offline/films.sh
