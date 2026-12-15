const kind=document.querySelector('#kind'), amounts=document.querySelector('#amounts');
function update(){if(amounts) amounts.hidden=kind.value!=='anuncio'}
kind.addEventListener('change',update);update();
