#!/usr/bin/env bash
# Assembles video/right-bin-nyc-demo.mp4 (and ./demo.mp4) from the recorded scenes.
# Every clip is normalized to 1280x720, 30 fps CFR, yuv420p, SAR 1, AAC 48 kHz stereo,
# then joined with the concat *filter* (full re-encode), so there are no timebase or format mismatches.
set -euo pipefail
cd "$(dirname "$0")/../video"
B=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
R=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
mkdir -p norm
VN="fps=30,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p"
ENC=(-c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 -video_track_timescale 15360 -c:a aac -b:a 160k -ar 48000 -ac 2)
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

# Still card: PNG (drawtext) -> looped clip with silent stereo audio.
card() { # name secs drawtext-filter
  ffmpeg -y -v error -f lavfi -i "color=c=0x0e1726:s=1280x720:r=30" -vf "$3" -frames:v 1 "norm/$1.png"
  ffmpeg -y -v error -loop 1 -framerate 30 -i "norm/$1.png" -f lavfi -i "anullsrc=r=48000:cl=stereo" \
    -t "$2" -vf "$VN" -tune stillimage "${ENC[@]}" -shortest "norm/$1.mp4"
}
t() { echo "drawtext=fontfile=$1:text='$2':fontsize=$3:fontcolor=$4:x=(w-text_w)/2:y=$5"; }

card title 4 "$(t $B 'Right Bin NYC' 72 white 250),$(t $R 'Sort it right. Measure it. Fix your building.' 34 0xb8c4d6 350),$(t $R 'Arbiter Hacks V1 - Theme Track\: Rethinking Waste' 26 0xffb703 430)"

# Scenes s1..s5: screen capture + narration, trimmed/padded to narration + 1.2 s.
for s in s1 s2 s3 s4 s5; do
  L=$(python3 -c "print(round($(dur $s.mp3)+1.2,3))")
  ffmpeg -y -v error -i $s.webm -i $s.mp3 -filter_complex \
    "[0:v]$VN,tpad=stop_mode=clone:stop_duration=6,trim=duration=$L,setpts=PTS-STARTPTS[v];[1:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=duration=$L,asetpts=PTS-STARTPTS[a]" \
    -map "[v]" -map "[a]" "${ENC[@]}" norm/$s.mp4
done

# s6: quiz footage while the narration covers Sort Sprint (0-7.0 s), then a summary card for
# "Right Bin NYC: sort it right, measure it, fix your building" (7.0-11.2 s), then a tech card for
# "built with plain JavaScript, 56 unit tests, 34 browser checks, open source" (11.2 s-end).
L6=$(python3 -c "print(round($(dur s6.mp3)+1.2,3))")
T2=$(python3 -c "print(round($L6-11.2,3))")
ffmpeg -y -v error -i s6.webm -vf "$VN,trim=start=0.6:duration=7.0,setpts=PTS-STARTPTS" -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 norm/s6a_v.mp4
ffmpeg -y -v error -f lavfi -i "color=c=0x0e1726:s=1280x720:r=30" -vf "\
drawbox=x=440:y=150:w=120:h=120:color=0x1f6fd1:t=fill,drawbox=x=580:y=150:w=120:h=120:color=0x1d8a4a:t=fill,drawbox=x=720:y=150:w=120:h=120:color=0x8a5a2b:t=fill,\
$(t $B 'Right Bin NYC' 68 white 320),$(t $R 'Sort it right   •   Measure it   •   Fix your building' 34 0xffb703 420),\
$(t $R 'DSNY-accurate answers  |  real district data  |  2-minute building bin audit' 24 0xb8c4d6 490)" -frames:v 1 norm/s6b.png
ffmpeg -y -v error -loop 1 -framerate 30 -i norm/s6b.png -t 4.2 -vf "$VN" -tune stillimage -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 norm/s6b_v.mp4
ffmpeg -y -v error -f lavfi -i "color=c=0x0e1726:s=1280x720:r=30" -vf "\
$(t $B 'How it is built' 54 white 120),\
drawtext=fontfile=$R:text='Plain JavaScript ES modules  -  no framework, zero runtime dependencies':fontsize=26:fontcolor=white:x=150:y=230,\
drawtext=fontfile=$R:text='56 unit + data tests (node --test)  -  ESLint 0 errors, 0 warnings':fontsize=26:fontcolor=white:x=150:y=290,\
drawtext=fontfile=$R:text='34 headless-Chrome end-to-end checks  -  0 console errors':fontsize=26:fontcolor=white:x=150:y=350,\
drawtext=fontfile=$R:text='Data\: DSNY Monthly Tonnage (NYC Open Data)  -  Rules\: official DSNY pages':fontsize=26:fontcolor=white:x=150:y=410,\
drawtext=fontfile=$R:text='Static site on GitHub Pages  -  MIT licensed, open source':fontsize=26:fontcolor=0xffb703:x=150:y=470" -frames:v 1 norm/s6c.png
ffmpeg -y -v error -loop 1 -framerate 30 -i norm/s6c.png -t "$T2" -vf "$VN" -tune stillimage -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 norm/s6c_v.mp4
ffmpeg -y -v error -i norm/s6a_v.mp4 -i norm/s6b_v.mp4 -i norm/s6c_v.mp4 -i s6.mp3 -filter_complex \
  "[0:v][1:v][2:v]concat=n=3:v=1:a=0,$VN,trim=duration=$L6,setpts=PTS-STARTPTS[v];[3:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=duration=$L6,asetpts=PTS-STARTPTS[a]" \
  -map "[v]" -map "[a]" "${ENC[@]}" norm/s6.mp4

card end 5 "$(t $B 'Right Bin NYC' 64 white 210),$(t $R 'Rules\: NYC DSNY   |   Data\: DSNY Monthly Tonnage (NYC Open Data)' 26 0xb8c4d6 320),$(t $R '56 unit tests   |   34 browser checks   |   MIT licensed' 26 0xb8c4d6 370),$(t $R 'Measure it\: misplaced-item rate per building, before vs. after' 26 0xffb703 440),$(t $R 'github.com/mogzz2008/right-bin-nyc' 24 white 520)"

# Join with the concat filter (decode + re-encode everything once more, uniformly).
IN=(); F=""; i=0
for c in title s1 s2 s3 s4 s5 s6 end; do IN+=(-i norm/$c.mp4); F+="[$i:v][$i:a]"; i=$((i+1)); done
ffmpeg -y -v error "${IN[@]}" -filter_complex "${F}concat=n=$i:v=1:a=1[v0][a];[v0]$VN[v]" \
  -map "[v]" -map "[a]" "${ENC[@]}" -g 60 -movflags +faststart right-bin-nyc-demo.mp4
cp right-bin-nyc-demo.mp4 ../demo.mp4
echo "total $(dur right-bin-nyc-demo.mp4) s"
