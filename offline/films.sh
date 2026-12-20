set -euo pipefail
export OMP_NUM_THREADS=8
build_film(){
 local width=$1 height=$2 night=$3 name=$4 view=${5:-0}
 echo "Rendering $name"
 /tmp/metro-circuit "$width" "$height" "$night" 1 "$view" | ffmpeg -y -v error -f rawvideo -pixel_format rgb24 -video_size "${width}x${height}" -framerate 24 -i - -an -c:v libx264 -preset fast -crf 17 -movflags +faststart -threads 4 -pix_fmt yuv420p "dist/views/$name.mp4"
}
for t in 0 1; do
 suffix=""; if [ "$t" = 1 ]; then suffix="-night"; fi
 for i in 5 1 2 3 4 6 7; do build_film 1440 810 "$t" "stop-$i-$t" "$i"; done
 build_film 1440 810 "$t" "metro$suffix"
 build_film 720 1558 "$t" "portrait$suffix"
done
