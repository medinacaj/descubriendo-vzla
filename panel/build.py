from pathlib import Path
import re,json,sys,html,zipfile,hashlib
root=Path(__file__).parent
src=Path(sys.argv[1])
out={str(f.relative_to(root/'web')):f.read_bytes() for f in (root/'web').rglob('*') if f.is_file()}
catalog={}
for f in src.rglob('*.html'):
 s=f.read_text()
 path=str(f.relative_to(src))
 if '<footer>' not in s:continue
 place=path.startswith('lugares/') and '<h1>' in s
 if place:catalog[f.parent.name]=html.unescape(re.search('<h1>(.*?)</h1>',s)[1])
 if place or path=='index.html':
  s=s.replace('</head>','<link rel="stylesheet" href="/guia.css"><script src="/guia.js" defer></script></head>')
 if path=='index.html':
  # La portada de PulsoVE conserva las fichas en el catálogo y en sus regiones.
  s=re.sub(r'<section\b[^>]*aria-labelledby="independent-title"[^>]*>.*?</section>', '', s, flags=re.S)
  if 'independent-title' in s or 'Más allá de los destinos conocidos' in s:
   raise ValueError('Revisar la sección de destinos repetidos en portada')
  s=s.replace('</main>','<aside class="vem-business"><div><b>¿Tu negocio recibe viajeros?</b>Presenta tu posada, restaurante o experiencia en la guía.</div><a href="/admin/?v=anunciar">Solicitar propuesta ↗</a></aside></main>')
 s=s.replace('Sin anuncios ni reservas activas','Patrocinios identificados · Sin reservas en línea').replace('</div><small>©','<a href="/negocios/">Directorio comercial</a><a href="/admin/?v=anunciar">Anuncia tu negocio</a></div><small>©')
 s=s.replace('Sin anuncios, reseñas, pagos ni patrocinios activos. Si se incorporan, las relaciones comerciales se identificarán claramente y no alterarán silenciosamente el orden editorial.','Los anuncios se identifican como patrocinados y se muestran en espacios separados. Pagar no cambia el orden editorial ni implica una recomendación. No procesamos pagos ni reservas.')
 s=s.replace('Esta versión estática no usa cuentas, publicidad, analítica propia ni acceso a la geolocalización.', 'La guía muestra espacios patrocinados y cuenta clics de forma agregada, sin perfiles de visitantes. El formulario comercial guarda negocio, zona, correo y espacio solicitado para responder durante 90 días. La depuración se realiza al tramitar solicitudes o acceder a administración. Solo administración accede a las solicitudes. El formulario y el panel usan una cookie de sesión técnica. La guía no solicita geolocalización.')
 out[path]=s.encode()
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
