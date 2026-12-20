 $robots='<meta name="robots" content="noindex,nofollow">';
 $url='https://descubriendovenezuela.pulsove.site/admin/?v=';
 if($view==='empresa' && isset($GLOBALS['publishedCard'])){
    $card=$GLOBALS['publishedCard'];
    $url.='empresa&id='.(int)$card['id'];
    $desc=$card['sector'].' en '.$card['zone'].' · '.$card['label'];
    $schema=['@context'=>'https://schema.org','@type'=>'Organization','name'=>$card['label'],
             'url'=>$url,'description'=>$card['details'],'areaServed'=>$card['zone']];
 } elseif($view==='empresas' && count($_GET)===1 && $title==='Negocios en Venezuela'){
    $url.='empresas';
    $desc='Consulta negocios en Venezuela por categoría y localidad y contacta directamente con sus responsables.';
    $schema=['@context'=>'https://schema.org','@type'=>'CollectionPage','name'=>$title,'url'=>$url];
 }
 if(isset($schema)){
    $robots='<meta name="robots" content="index,follow"><link rel="canonical" href="'.h($url).'">'
        .'<meta name="description" content="'.h($desc).'"><meta property="og:title" content="'.h($title).'">'
        .'<meta property="og:url" content="'.h($url).'"><meta property="og:description" content="'.h($desc).'">'
        .'<script type="application/ld+json">'.json_encode($schema,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_QUOT|JSON_HEX_APOS).'</script>';
 }
