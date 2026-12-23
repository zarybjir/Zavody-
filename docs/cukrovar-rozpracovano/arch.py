import sys
from PIL import Image
L=sys.argv[2:]; s=Image.new('RGB',(1600,450*((len(L)+1)//2)))
for k,n in enumerate(L): s.paste(Image.open('/tmp/claude-0/s/164843945316/scratchpad/mapa2/'+n+'.jpg').resize((800,450)),((k%2)*800,(k//2)*450))
s.save('/tmp/claude-0/s/164843945316/scratchpad/mapa2/'+sys.argv[1])
