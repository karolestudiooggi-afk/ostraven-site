"""Gera site/index.html a partir de template.html + src/*.js.
Uso:  python3 fonte/build.py          (three.js servido localmente de site/vendor/)
      python3 fonte/build.py --cdn    (three.js carregado do jsDelivr)"""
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
html = (here / "template.html").read_text(encoding="utf-8").replace("%%IMPORTMAP%%", imap).replace("%%MODULE%%", src)
(site / "index.html").write_text(html, encoding="utf-8")
print("site/index.html gerado (%d KB, three.js %s)" % (len(html) // 1024, "CDN" if "--cdn" in sys.argv else "local"))
