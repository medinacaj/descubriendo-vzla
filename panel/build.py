from pathlib import Path
import re,json,sys,html,zipfile,hashlib
root=Path(__file__).parent
src=Path(sys.argv[1])
out={str(f.relative_to(root/'web')):f.read_bytes() for f in (root/'web').rglob('*') if f.is_file() and f.name not in ['pics.json','base.json']}
import subprocess,tempfile
with tempfile.TemporaryDirectory() as temp:
 base=Path(temp)/'base.json'
 subprocess.run([sys.executable,str(root/'catalog.py'),str(src),str(base)],check=True)
 out['admin/base.json']=base.read_bytes()
catalog={}
blocks={}
def annotate(s,path):
 def repl(m):
  tag,attr,value=m.groups();attr=attr or ''
  if tag=='p' and any(k in attr for k in ['location','description','credit','note','cinematic-hero']):return m[0]
  if tag=='a' and not re.search(r'href="/(?:estados|posadas|explorar|directorio|mapa|privacidad|politica-editorial|contribuir|negocios)/"',attr):return m[0]
  if not value.strip() or len(value)>1200:return m[0]
  scope='Menú y pie' if tag=='a' or 'Este directorio no confirma' in value else ('Portada' if path=='index.html' else '/'+path.removesuffix('index.html'))
  key='b'+hashlib.sha256((scope+tag+value).encode()).hexdigest()[:16]
  blocks.setdefault(scope,{})[key]=html.unescape(value)
  return '<'+tag+attr+' data-vem="'+key+'">'+value+'</'+tag+'>'
 return re.sub(r'<(h1|h2|p|a)(\s[^>]*)?>([^<>]+)</\1>',repl,s)

for f in src.rglob('*.html'):
 s=f.read_text()
 path=str(f.relative_to(src))
 if path in ('index.html','atlas/index.html'):
  s,n=re.subn('ad-link" href="/contribuir/"','ad-link" href="/admin/?v=anunciar"',s)
  if n!=1:raise ValueError('Falta el acceso al formulario comercial en '+path)
  if path=='atlas/index.html':
   out[path]=s.encode()
   continue
 if '<footer>' not in s:continue
 s=s.replace('</head>','<link rel="stylesheet" href="/catalog.css"><script defer src="/catalog.js"></script></head>').replace('<a href="/explorar/">Explorar</a></nav>','<a href="/explorar/">Explorar</a><a href="/directorio/">Directorio</a></nav>')
 if path=='privacidad/index.html':s=s.replace('</main>','<section class="dv-block"><h2>Directorio y participación</h2><p>Al solicitar reserva, se comparte el correo con el gestor asignado y se depura al transcurrir 90 días desde la salida durante la siguiente ejecución de mantenimiento. Se conservan los registros de estancia y movimientos sin datos bancarios. El código de seguimiento es privado.</p><p>Las fichas registran visitas y clics de contacto agregados. Las consultas se comparten con el gestor asignado. Las opiniones se publican tras moderación. El correo se depura al tramitar actividad después de 90 días. Evita datos privados en el texto de opiniones públicas.</p></section></main>')
 place=path.startswith('lugares/') and '<h1>' in s
 if place:catalog[f.parent.name]=html.unescape(re.search('<h1>(.*?)</h1>',s)[1])
 if place or path=='index.html':
  s=s.replace('</head>','<link rel="stylesheet" href="/guia.css"><script src="/guia.js" defer></script></head>')
 if path=='index.html':
  s=s.replace('</a><a href="#creadores">Creadores</a>','</a><a href="/directorio/">Directorio</a><a href="#creadores">Creadores</a>')
  s=s.replace('class="stay-owner" href="/contribuir/">Propón un hospedaje','class="stay-owner" href="/admin/?v=anunciar&amp;espacio=hospedajes">Promociona tu hospedaje')
  if s.count('espacio=hospedajes')!=1 or s.count('href="/directorio/"')!=1:raise ValueError('Revisar acceso a Hospedajes o al directorio')
  # La portada de PulsoVE conserva las fichas en el catálogo y en sus regiones.
  s=re.sub(r'<section\b[^>]*aria-labelledby="independent-title"[^>]*>.*?</section>', '', s, flags=re.S)
  if 'independent-title' in s or 'Más allá de los destinos conocidos' in s:
   raise ValueError('Revisar la sección de destinos repetidos en portada')
  s,n=re.subn(r'<aside class="vem-business">.*?</aside>', '<aside class="vem-business"><div><b>¿Tu negocio recibe viajeros?</b>Presenta tu posada, restaurante o experiencia en la guía.</div><a href="/admin/?v=anunciar">Solicitar propuesta ↗</a></aside>',s,flags=re.S)
  if n!=1:raise ValueError('Se esperaba una única invitación en portada')
  s=s.replace('<a href="/atlas/">Atlas de viaje</a>', '<a href="/atlas/">Atlas de viaje</a><a href="mailto:contacto@pulsove.site">Contacto</a>')
 s=s.replace('Sin anuncios ni reservas activas','Patrocinios identificados · Reservas sujetas a confirmación').replace('</div><small>©','<a href="/negocios/">Directorio comercial</a><a href="/admin/?v=anunciar">Anuncia tu negocio</a></div><small>©')
 s=s.replace('Sin anuncios, reseñas, pagos ni patrocinios activos. Si se incorporan, las relaciones comerciales se identificarán claramente y no alterarán silenciosamente el orden editorial.','Los anuncios se identifican como patrocinados y se muestran en espacios separados. Pagar no cambia el orden editorial ni implica una recomendación. Solo los establecimientos habilitados pueden confirmar reservas. Los pagos se hacen directamente al hospedaje.')
 s=s.replace('Esta versión estática no usa cuentas, publicidad ni analítica propia.', 'La guía muestra espacios patrocinados y cuenta clics de forma agregada, sin perfiles de visitantes. El formulario comercial guarda negocio, zona, correo y espacio solicitado para responder durante 90 días. La depuración se realiza al tramitar solicitudes o acceder a administración. Solo administración accede a las solicitudes. El formulario y el panel usan una cookie de sesión técnica.')
 if path=='index.html':
  s=s.replace('<a href="/admin/?v=anunciar">Anuncia tu negocio</a>','')
 if not place:s=annotate(s,path)
 else:s=re.sub(r'<(?:header|footer)\b.*?</(?:header|footer)>',lambda m:annotate(m[0],path),s,flags=re.S)
 if path=='privacidad/index.html':
  from commerce_release import with_notice
  s=with_notice(s.encode()).decode()
 out[path]=s.encode()
from commerce_release import atlas_overlay
for name in ('atlas/viaje.js','atlas/atlas.css'):
 out[name]=atlas_overlay(src,name)
out['admin/layout.json']=json.dumps(blocks,ensure_ascii=False).encode()
assert len(catalog)==313 and b'guia.js' in out['index.html']
out['admin/catalogo.json']=json.dumps(dict(sorted(catalog.items(),key=lambda x:x[1].casefold())),ensure_ascii=False).encode()
sw=(src/'sw.js').read_text()
sw=re.sub('const REVISION="[^"]+";', 'const REVISION="'+hashlib.sha256(b''.join(out.values())).hexdigest()[:24]+'";',sw)
out['sw.js']=sw.replace('const PATHS=[','const PATHS=["guia.js","guia.css",').encode()
with zipfile.ZipFile(sys.argv[2],'w',8) as z:
 for k,v in out.items():
  z.writestr(k,v)
  z.getinfo(k).external_attr=0o100644<<16
print(len(out),'archivos',len(catalog),'destinos')
