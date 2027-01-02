# 12 καρέ σε ένα φύλλο: bash round.sh όνομα
cd "$(dirname "$0")"; rm -rf /tmp/$1; (timeout 110 node shoot.js /tmp/$1 960 540 ${2:-2} 0 0.6,2.3,3.4,4.6,5.4,6.1 & timeout 110 node shoot.js /tmp/$1 960 540 ${2:-2} 0 7.0,7.9,8.8,9.4,10.1,11.3 & wait) | grep -vE "ready|ms"; python3 sheet.py /tmp/$1 /tmp/$1-a.jpg 2 960; python3 - $1 <<'P'
import sys; from PIL import Image
n=sys.argv[1]; s=Image.open(f'/tmp/{n}-a.jpg'); s.crop((0,0,1920,1620)).save(f'/tmp/{n}-1.jpg',quality=92); s.crop((0,1620,1920,3240)).save(f'/tmp/{n}-2.jpg',quality=92)
P
