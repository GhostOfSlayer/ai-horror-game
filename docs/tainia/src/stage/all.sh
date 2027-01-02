# Ψήνει όλες τις στρώσεις: bash all.sh φάκελος πλάτος δείγματα
cd "$(dirname "$0")"; python3 build.py
node bake.js $1 $2 $3 night-cold,ember,frost & node bake.js $1 $2 $3 night-warm,candle,maps & node bake.js $1 $2 $3 fire & node bake.js $1 1080 8 out,dawn,flames & wait; echo DONE
