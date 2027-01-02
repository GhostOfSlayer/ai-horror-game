# Συνεχόμενα καρέ: bash seq.sh όνομα αρχή τέλος πόσα [πλάτος]
cd "$(dirname "$0")"; W=${5:-480}; rm -rf /tmp/$1; TS=$(python3 -c "print(','.join(f'{$2+($3-$2)*i/($4-1):.3f}' for i in range($4)))"); timeout 115 node shoot.js /tmp/$1 $W $((W*9/16)) 1 0 $TS | grep -vE "ready|ms"; python3 sheet.py /tmp/$1 /tmp/$1.jpg 4 480
