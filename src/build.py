import os,base64,json
b=open('src/body.html',encoding='utf-8').read()
sig=open('/home/user/hs/shared/signals.js',encoding='utf-8').read()
app=open('src/app.js',encoding='utf-8').read()
aud={}
for f in sorted(os.listdir('audio')):
    if f.endswith('.mp3') and not f.endswith('_raw.mp3') and os.path.getsize('audio/'+f)>0:
        aud[f[:-4]]='data:audio/mpeg;base64,'+base64.b64encode(open('audio/'+f,'rb').read()).decode()
assert '</script' not in sig and '</script' not in app
b=b.replace('/*__SIGNALS__*/',sig).replace('/*__APP__*/',app)
i=b.index('<div id="hs-app">')
head,body=b[:i],b[i:]
open('out/index.html','w',encoding='utf-8').write('<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'+head+'</head>\n<body>\n'+body+'</body>\n</html>\n')
print(len(aud),'clips')
