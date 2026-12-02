"""Genera la web estática de SN Solutions en public/.

Uso: python3 tools/build.py

- src/config.json        datos de la empresa (teléfono, WhatsApp, email…), disponibles como {{clave}}
- src/layout.html        plantilla común (cabecera, menú, pie, iconos)
- src/partials/*.html    trozos reutilizables: {{> nombre clave="valor"}}
- src/pages/*.html       cada página empieza con <!--meta {...json...}--> y sigue con su contenido

Ayudas dentro de las páginas:
  {{img nombre alt="…" sizes="…" class="…" eager}}   foto responsive desde public/assets/img/nombre-{640,1280,1920}.webp
  {{icon nombre}}                                     icono del sprite del layout
  {{faq}}                                             acordeón con las preguntas del meta (y su JSON-LD FAQPage)
  {{breadcrumbs}}                                     migas de pan (y su JSON-LD BreadcrumbList)
"""
import json, os, re, struct, html, datetime
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'public')
CFG = json.load(open(os.path.join(SRC, 'config.json'), encoding='utf-8'))
IMG_DIR = os.path.join(OUT, 'assets', 'img')
WIDTHS = (640, 1280, 1920)


def webp_size(path):
    with open(path, 'rb') as f:
        d = f.read(40)
    kind = d[12:16]
    if kind == b'VP8 ':
        w, h = struct.unpack('<HH', d[26:30]); return w & 0x3fff, h & 0x3fff
    if kind == b'VP8L':
        b = d[21:25]; v = int.from_bytes(b, 'little'); return (v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1
    if kind == b'VP8X':
        return int.from_bytes(d[24:27], 'little') + 1, int.from_bytes(d[27:30], 'little') + 1
    raise ValueError(path)


def attrs(s):
    out = dict(re.findall(r'(\w[\w-]*)="([^"]*)"', s))
    for flag in re.findall(r'(?:^|\s)(\w+)(?=\s|$)', re.sub(r'\w[\w-]*="[^"]*"', ' ', s)):
        out[flag] = True
    return out


def img(m):
    a = attrs(m.group(2))
    name = m.group(1)
    base = f'/assets/img/{name}'
    w, h = webp_size(os.path.join(IMG_DIR, f'{name}-1280.webp'))
    srcset = ', '.join(f'{base}-{x}.webp {x}w' for x in WIDTHS)
    eager = a.get('eager')
    extra = f' class="{a["class"]}"' if a.get('class') else ''
    style = f' style="{a["style"]}"' if a.get('style') else ''
    return (f'<img src="{base}-1280.webp" srcset="{srcset}" sizes="{a.get("sizes", "100vw")}" '
            f'width="{w}" height="{h}" alt="{html.escape(a.get("alt", ""), quote=True)}"{extra}{style} '
            + ('fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"') + '>')


def icon(m):
    return f'<svg class="i" aria-hidden="true"><use href="#i-{m.group(1)}"/></svg>'


def partial(m, depth=0):
    name, a = m.group(1), attrs(m.group(2) or '')
    txt = open(os.path.join(SRC, 'partials', f'{name}.html'), encoding='utf-8').read()
    for k, v in a.items():
        txt = txt.replace('{{%s}}' % k, '' if v is True else v)
    txt = re.sub(r'\{\{\?(\w+)\}\}(.*?)\{\{/\1\}\}', lambda mm: mm.group(2) if a.get(mm.group(1)) else '', txt, flags=re.S)
    return expand(txt, depth + 1)


def expand(txt, depth=0):
    if depth > 6:
        return txt
    return re.sub(r'\{\{>\s*([\w-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\}\}', lambda m: partial(m, depth), txt)


def faq_html(items):
    out = ['<div class="faq">']
    for q, a in items:
        out.append(f'<details class="faq-item"><summary><h3>{q}</h3><span class="faq-plus" aria-hidden="true"></span></summary>'
                   f'<div class="faq-a"><p>{a}</p></div></details>')
    out.append('</div>')
    return '\n'.join(out)


def strip_tags(s):
    return re.sub(r'<[^>]+>', '', s)


def page_url(fname):
    slug = fname[:-5]
    if slug == 'index':
        return '/'
    if slug == '404':
        return '/404.html'
    return f'/{slug}/'


def build():
    layout = open(os.path.join(SRC, 'layout.html'), encoding='utf-8').read()
    pages = sorted(f for f in os.listdir(os.path.join(SRC, 'pages')) if f.endswith('.html'))
    sitemap = []
    today = datetime.date.today().isoformat()
    org = {
        '@type': ['ProfessionalService', 'LocalBusiness'], '@id': CFG['domain'] + '/#org',
        'name': CFG['brand'], 'legalName': CFG['legal_name'], 'taxID': CFG['cif'],
        'url': CFG['domain'] + '/', 'logo': CFG['domain'] + '/assets/logo-sn.png',
        'image': CFG['domain'] + '/assets/og-sn-solutions.jpg',
        'email': CFG['email'], 'telephone': CFG['phone_href'],
        'description': 'Gestión de alquileres para propietarios y mantenimiento preventivo y correctivo de inmuebles para empresas en Madrid.',
        'address': {'@type': 'PostalAddress', 'streetAddress': CFG['street'], 'postalCode': CFG['postal_code'],
                    'addressLocality': CFG['city'], 'addressRegion': 'Comunidad de Madrid', 'addressCountry': 'ES'},
        'areaServed': {'@type': 'City', 'name': 'Madrid'},
        'sameAs': [CFG['instagram'], CFG['linkedin']],
    }
    for fname in pages:
        raw = open(os.path.join(SRC, 'pages', fname), encoding='utf-8').read()
        m = re.match(r'\s*<!--meta\s*(\{.*?\})\s*-->', raw, re.S)
        meta = json.loads(m.group(1)); body = raw[m.end():]
        display_title = meta.get('display_title', meta['title'])
        url = page_url(fname)
        canonical = CFG['domain'] + url
        graph = [org]
        crumbs = [('Inicio', '/')] + ([(meta['crumb'], url)] if meta.get('crumb') else [])
        bc_html = ''
        if meta.get('crumb'):
            bc_html = ('<nav class="crumbs" aria-label="Migas de pan"><a href="/">Inicio</a><span aria-hidden="true">/</span>'
                       f'<span aria-current="page">{meta["crumb"]}</span></nav>')
            graph.append({'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': CFG['domain'] + u} for i, (n, u) in enumerate(crumbs)]})
        graph.append({'@type': 'WebPage', '@id': canonical + '#webpage', 'url': canonical, 'name': display_title,
                      'description': meta['description'], 'inLanguage': 'es-ES', 'isPartOf': {'@id': CFG['domain'] + '/#website'},
                      'about': {'@id': CFG['domain'] + '/#org'}})
        if fname == 'index.html':
            graph.append({'@type': 'WebSite', '@id': CFG['domain'] + '/#website', 'url': CFG['domain'] + '/',
                          'name': CFG['brand'], 'inLanguage': 'es-ES', 'publisher': {'@id': CFG['domain'] + '/#org'}})
        if meta.get('service'):
            s = meta['service']
            svc = {'@type': 'Service', 'name': s['name'], 'serviceType': s.get('type', s['name']), 'description': s['description'],
                   'provider': {'@id': CFG['domain'] + '/#org'}, 'areaServed': {'@type': 'City', 'name': 'Madrid'},
                   'audience': {'@type': 'Audience', 'audienceType': s.get('audience', '')}, 'url': canonical}
            if s.get('offer'):
                svc['offers'] = {'@type': 'Offer', 'description': s['offer'], 'priceCurrency': 'EUR'}
            graph.append(svc)
        faq = meta.get('faq') or []
        if faq:
            graph.append({'@type': 'FAQPage', 'mainEntity': [
                {'@type': 'Question', 'name': strip_tags(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip_tags(a)}} for q, a in faq]})
        jsonld = '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False) + '</script>'

        content = expand(body)
        content = content.replace('{{faq}}', faq_html(faq)).replace('{{breadcrumbs}}', bc_html)
        doc = layout.replace('{{content}}', content).replace('{{jsonld}}', jsonld)
        doc = expand(doc)
        doc = re.sub(r'\{\{img\s+([\w-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\}\}', img, doc)
        doc = re.sub(r'\{\{icon\s+([\w-]+)\s*\}\}', icon, doc)
        nav = meta.get('nav', '')
        values = dict(CFG)
        values.update({
            'title': meta['title'], 'display_title': display_title, 'description': meta['description'], 'canonical': canonical,
            'og_image': CFG['domain'] + '/assets/' + meta.get('og', 'og-sn-solutions.jpg'),
            'robots': 'noindex, follow' if meta.get('noindex') else 'index, follow, max-image-preview:large',
            'body_class': meta.get('body_class', ''), 'wa_text': quote(meta.get('wa_text', 'Hola, quería información sobre vuestros servicios')),
        })
        for key in ('propietarios', 'empresas', 'reformas', 'inquilinos', 'nosotros', 'contacto'):
            values['cur_' + key] = ' aria-current="page"' if nav == key else ''
        doc = re.sub(r'\{\{(\w+)\}\}', lambda mm: str(values.get(mm.group(1), mm.group(0))), doc)
        left = re.findall(r'\{\{[^}]*\}\}', doc)
        if left:
            print('  ! sin resolver en', fname, set(left))
        dest = os.path.join(OUT, 'index.html' if url == '/' else ('404.html' if fname == '404.html' else os.path.join(url.strip('/'), 'index.html')))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'w', encoding='utf-8').write(doc)
        if not meta.get('noindex') and fname != '404.html':
            sitemap.append((canonical, meta.get('priority', '0.7')))
        print('ok', url)

    xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, p in sitemap:
        xml.append(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>')
    xml.append('</urlset>')
    open(os.path.join(OUT, 'sitemap.xml'), 'w').write('\n'.join(xml) + '\n')
    open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /gracias/\n\nSitemap: {CFG["domain"]}/sitemap.xml\n')


if __name__ == '__main__':
    build()
