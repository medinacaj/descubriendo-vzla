import {JSDOM} from 'jsdom';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('./web/guia.js',import.meta.url),'utf8');
for(const route of ['/','/lugares/658/','/negocios/']){
 const page=route==='/negocios/'?'panel/web/negocios/index.html':'site'+route+'index.html';
 const dom=new JSDOM(fs.readFileSync(page,'utf8'),{url:'https://example.org'+route,runScripts:'outside-only'});
 const w=dom.window;
 const calls=[];
 w.fetch=async (u,opts)=>{calls.push([u,opts?.method||"GET"]);return {ok:true,json:()=>[{id:1,title:'<b>Prueba</b>',url:'https://example.com',kind:'anuncio',body:'Prueba de renderizado'}]}};
 await w.eval(src);
 const ad=w.document.querySelector('.vem-stream article');
 assert.equal(ad.querySelector('h3').textContent,'<b>Prueba</b>');
 assert.equal(ad.querySelector('small').textContent,'PATROCINADO');
 assert.ok(ad.querySelector('a').rel.includes('sponsored'));
 const area=route==='/'?'':route==='/negocios/'?'directorio':'658';
 const expected=[['/admin/?v=feed&area='+area,'GET']];
 if(route==='/')expected.unshift(['/admin/?v=feed&area=hospedajes','GET']);
 assert.deepEqual(calls,expected);
 ad.querySelector('a').dispatchEvent(new w.Event('click'));
 assert.deepEqual(calls,[...expected,['/admin/?v=click&id=1','POST']]);
 dom.window.close()
}
console.log('OK portada, destino, directorio y clics');
