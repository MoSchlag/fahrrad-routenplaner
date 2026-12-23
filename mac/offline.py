"""Packt die Web-App samt Karten-Bibliothek und Profilen in eine einzige Datei."""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent
s = (R/'index.html').read_text('utf-8')
def r(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
r('<link rel="stylesheet" href="vendor/leaflet.css">', '<style>' + (R/'vendor/leaflet.css').read_text('utf-8') + '</style>')
r('<script src="vendor/leaflet.js"></script>', '<script>' + (R/'vendor/leaflet.js').read_text('utf-8').replace('</script', '<\\/script') + '</script>')
brf = {n: (R/n).read_text('utf-8') for n in ('radwege.brf', 'touren.brf', 'gravel.brf', 'mtb.brf', 'rennrad.brf')}
r("const txt=await (await fetch(PROFILES[name].file,{cache:'no-store'})).text();", 'const txt=(' + json.dumps(brf).replace('</', '<\\/') + ')[PROFILES[name].file];')
pathlib.Path(sys.argv[1]).write_text(s, 'utf-8')
