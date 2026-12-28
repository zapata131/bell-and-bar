#!/usr/bin/env python3
"""Embed ill/img/<slug>.jpg (base64) and ill/map.json (regex -> slug) into index.html."""
import base64, json, os, re
D = os.path.dirname(os.path.abspath(__file__))
IDX = os.path.join(D, '..', 'index.html')

def main():
    m = json.load(open(os.path.join(D, 'map.json')))
    imgs, mp = {}, []
    for rx, val in m:
        re.compile(rx)
        slugs = val if isinstance(val, list) else [val]
        for slug in slugs:
            p = os.path.join(D, 'img', slug + '.jpg')
            if not os.path.exists(p):
                print('warning: missing image', slug)
            elif slug not in imgs:
                imgs[slug] = 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
            pf = os.path.join(D, 'img', slug + '-f.jpg')
            if os.path.exists(pf) and (slug + '-f') not in imgs:
                imgs[slug + '-f'] = 'data:image/jpeg;base64,' + base64.b64encode(open(pf, 'rb').read()).decode()
        mp.append('  [/%s/, %s]' % (rx.replace('/', '\\/'), json.dumps(val)))
    block = '/*ILL-DATA-START*/\nconst ILL_MAP = [\n%s\n];\nconst ILL_IMG = {\n%s\n};\n/*ILL-DATA-END*/' % (
        ',\n'.join(mp), ',\n'.join('  %s: "%s"' % (json.dumps(k), v) for k, v in imgs.items()))
    s = open(IDX, newline='').read()
    crlf = '\r\n' in s
    s = s.replace('\r\n', '\n')
    pat = re.compile(r'/\*ILL-DATA-START\*/.*?/\*ILL-DATA-END\*/', re.S)
    assert pat.search(s)
    s = pat.sub(lambda _: block, s)
    if crlf: s = s.replace('\n', '\r\n')
    open(IDX, 'w', newline='').write(s)
    print('embedded %d images, %d map entries, index.html %d KB' % (len(imgs), len(mp), os.path.getsize(IDX) // 1024))

if __name__ == '__main__':
    main()
