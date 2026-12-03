"""Gera site/index.html a partir de template.html + src/*.js.
Uso:  python3 fonte/build.py                      (three.js servido localmente de site/vendor/)
      python3 fonte/build.py --cdn                (three.js carregado do jsDelivr)
      python3 fonte/build.py --url https://seu-dominio.com.br/   (endereço público, usado na imagem de prévia)"""
import pathlib, sys
here = pathlib.Path(__file__).resolve().parent
site = here.parent / "site"
VER = "0.170.0"
HEAD = """import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
"""
base = f"https://cdn.jsdelivr.net/npm/three@{VER}/" if "--cdn" in sys.argv else "./vendor/three/"
imap = ('<script type="importmap">{"imports":{"three":"%sbuild/three.module.js","three/addons/":"%sexamples/jsm/"}}</script>' % (base, base))
src = HEAD + "\n".join(p.read_text(encoding="utf-8") for p in sorted((here / "src").glob("*.js")))
url = sys.argv[sys.argv.index("--url") + 1] if "--url" in sys.argv else (here / "url.txt").read_text().strip() if (here / "url.txt").exists() else ""
if url and not url.endswith("/"): url += "/"
html = (here / "template.html").read_text(encoding="utf-8").replace("%%IMPORTMAP%%", imap).replace("%%MODULE%%", src).replace("%%BASEURL%%", url)
(site / "index.html").write_text(html, encoding="utf-8")
# jogo (Fase 1): mesmos módulos de mundo e personagens + rig e lógica do jogo
gbase = f"https://cdn.jsdelivr.net/npm/three@{VER}/" if "--cdn" in sys.argv else "../vendor/three/"
gimap = ('<script type="importmap">{"imports":{"three":"%sbuild/three.module.js","three/addons/":"%sexamples/jsm/"}}</script>' % (gbase, gbase))
gsrc = HEAD + "\n".join(p.read_text(encoding="utf-8") for p in [*sorted((here / "src").glob("*.js")), *sorted((here / "jogo").glob("*.js"))] if p.name != "40_main.js")
ghtml = (here / "jogo.html").read_text(encoding="utf-8").replace("%%IMPORTMAP%%", gimap).replace("%%MODULE%%", gsrc).replace("%%BASEURL%%", url)
(site / "jogar").mkdir(exist_ok=True)
(site / "jogar" / "index.html").write_text(ghtml, encoding="utf-8")
print("site/jogar/index.html gerado (%d KB)" % (len(ghtml) // 1024))
print("site/index.html gerado (%d KB, three.js %s)" % (len(html) // 1024, "CDN" if "--cdn" in sys.argv else "local"))
