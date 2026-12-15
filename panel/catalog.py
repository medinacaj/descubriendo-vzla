from pathlib import Path
from html import unescape
import re,json,collections,base64,io
from PIL import Image
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else 'site')
dest=Path(sys.argv[2])
canon={x['id']:x for x in json.loads(Path('content/places.json').read_text())}
data={};pics={}
for f in sorted(root.glob('lugares/*/index.html')):
 s=f.read_text()
 def grab(p,t=None):
  m=re.search(p,s if t==None else t,re.S)
  return m[1] if m else ''
 def clean(t):return ' '.join(unescape(re.sub('<[^>]+>',' ',t)).split())
 def field(k):return clean(grab('<dt>'+k+'</dt>\\s*<dd>(.*?)</dd>')).removesuffix(' ↗')
 def links(t):return [dict(label=clean(b),url=unescape(a)) for a,b in re.findall('<a href="([^"]+)"[^>]*>(.*?)</a>',t,re.S)]
 title=clean(grab('<h1>(.*?)</h1>'))
 if not title:continue
 k=f.parent.name
 pic=grab('class="place-cover [^>]+>.*?<img src="([^"]+)"',grab('(<figure class="place-cover .*?</figure>)'))
 cap=grab('<figcaption>(.*?)</figcaption>')
 if pic:
  im=Image.open(root/pic.lstrip('/'));im.thumbnail((420,280));buf=io.BytesIO();im.save(buf,'WEBP',quality=75);pics[k]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
 data[k]=dict(id=k,title=title,kind=field('Tipo de lugar'),region=field('Territorio'),town=field('Localidad'),summary=clean(grab('class="place-intro__summary">(.*?)</p>')),description=clean(grab('class="description">(.*?)</p>')),reviewed=field('Última revisión documental'),access=field('Acceso y permisos'),hours=field('Horarios y servicios'),rates=field('Tarifas'),evidence=clean(grab('Alcance de la comprobación:</strong>(.*?)</p>')),sources=links(grab('<ul class="sources">(.*?)</ul>')),original=pic,credit=clean(cap),rights=links(cap),gallery=[],rooms=[],featured=False)
assert set(data)==set(canon)
for k,i in data.items():
 official=canon[k]
 assert i['title']==official['name'] and i['kind']==official['category'] and i['region']==official['region'],k
 i['mapOnly']='/mapa-' in i['original']
 i['town']=official.get('locality') or i['town']
 assert set(official['sourceUrls']).issubset({src['url'] for src in i['sources']}),k
print(len(data),len(pics),collections.Counter(x['kind'] for x in data.values()),{k:sum(not v[k] for v in data.values()) for k in list(data['cayo-sombrero'])[:15]})
assert len(data)==313
dest.write_text(json.dumps(data,ensure_ascii=False))
dest.with_name('pics.json').write_text(json.dumps(pics))
