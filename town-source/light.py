import sys,numpy as np
from PIL import Image
o=sys.argv[1];d=sys.argv[2];L=1.7;a=np.load(o+'/lm.npy').astype(np.float32)[::-1];a=np.sqrt(np.clip(a/L,0,1))
im=Image.fromarray((a*255+.5).astype(np.uint8));import os;os.makedirs(d,exist_ok=True)
im.save(d+'/light.webp',quality=int(sys.argv[3]) if len(sys.argv)>3 else 78,method=5);print(im.size,os.path.getsize(d+'/light.webp')//1024,'KB')
