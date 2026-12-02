#!/usr/bin/env python3
import os,pathlib,sys
root=pathlib.Path(__file__).resolve().parent/'root'
os.environ['PATH']=str(root/'usr/bin')+':'+os.environ.get('PATH','')
os.environ['LD_LIBRARY_PATH']=str(root/'usr/lib/x86_64-linux-gnu')
cc=root/'usr/bin/aarch64-linux-gnu-gcc-13'
os.execv(str(cc),[str(cc),'-B'+str(root/'usr/bin')+'/', '--sysroot='+str(root),*sys.argv[1:]])
