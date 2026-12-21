"""Actualización incremental para instalaciones con la revisión 73."""
from pathlib import Path
import visibility as release

SRC = Path(__file__).resolve().parent / 'conversion'


def build(site):
    def extra(path):
        return (SRC / path).read_text(encoding='utf8')

    def live(path):
        return (site / path).read_text(encoding='utf8')

    edit = release.once
    guide = live('anunciantes/index.html')
    for key, title in [('free','Gratuita'),('plus','Destacada'),('premium','Premium'),('sponsor','Patrocinador')]:
        marker = f'<h3>{title}</h3>'
        description = guide.split(marker)[1].split('</article>')[0]
        link = f'<a href="/admin/?v=anunciar&amp;modalidad={key}">Elegir {title}</a>'
        guide = edit(guide, marker+description, marker+'<p>'+description+'</p>'+link)
    view = live('admin/commerce_views.php')
    view = edit(view, '    } ?>\n    <p class="intro">', """    }
    $choice=$_GET['modalidad']??null;
    if (!is_string($choice)||!isset($tiers[$choice])) $choice=$stayOffer?'premium':'free';
    ?>
    <script defer src="/admin/resumen.js"></script>
    <p class="intro">""")
    view = edit(view, "($stayOffer?'premium':'free')===$key", "$choice===$key")
    view = edit(view, '<fieldset class="tiers">', '<fieldset class="tiers" id="modalidades" tabindex="-1">')
    view = edit(view, '<p>Si eliges una modalidad de pago,', """<div hidden class="review-choice" aria-live="polite" aria-atomic="true">
    <b></b><span></span><p></p><a href="#modalidades">Cambiar modalidad</a></div>
    <p class="payment-help">Si eliges una modalidad de pago,""")
    view = edit(view, "echo '</div><h2>Transferencias por moneda</h2>';", "echo '</div>';\n"+extra('overview.inc')+"    echo '<h2>Transferencias por moneda</h2>';")
    view = edit(view, '<a href="#reporte">Consultar ingresos', '<a href="?v=comercio&amp;month=<?=h($cohort)?>#reporte">Consultar ingresos')
    return {path:data.encode() for path,data in {
        'anunciantes/guia.css':live('anunciantes/guia.css')+extra('plans.css'),
        'anunciantes/index.html':guide,
        'admin/resumen.js':extra('resumen.js'),
        'admin/commerce.css':live('admin/commerce.css')+extra('form.css'),
        'admin/commerce_views.php':view
    }.items()}


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['manifest','verify','apply','rollback','status'])
    parser.add_argument('--site',type=Path,default=Path.home()/release.HOST)
    args=parser.parse_args()
    site=args.site.resolve()
    backup=Path.cwd().resolve()/'respaldo'
    if backup.is_relative_to(site):
        parser.error('El respaldo debe quedar fuera de la web')
    release.os.umask(0o022)
    release.MANIFEST=SRC/'checks.json'
    release.build=build
    release.run(args.action,site,backup)
