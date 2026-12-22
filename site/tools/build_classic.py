"""Build the main page (index.html at the repo root) from the original single-file 'anastasia-photographer (7).html':
its 3D models and photos become separate, cacheable files (loaded in parallel, with real progress), a fine grain moves
over the intro, the 3D keeps its frame rate by stepping quality down on slow machines, and the scrubbed statement and the
window-into-the-room become the new site's karaoke scrub + a continuous dive into the room.
Run after the React app's build (npm run build does both): it reuses the models the app ships in v2/models."""
import base64, hashlib, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'classic_src.html')            # the original single-file page, untouched
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))  # the repo root, where the site is served from
OUT = REPO + '/index.html'                      # the main page of the site
OLD = REPO + '/anastasia-photographer (7).html'  # the old link now just forwards here
ASSETS = 'classic'                      # served next to the page
os.makedirs(f'{REPO}/{ASSETS}/i', exist_ok=True)

s = open(SRC, encoding='utf-8').read()

def rep(a, b, n=1):
    global s
    c = s.count(a)
    assert c >= 1, 'not found: ' + a[:90]
    s = s.replace(a, b, n if n else c)

# ---------- 1. models out of the page ----------
m = re.search(r'<script>window\.MODELS=\{room:"([A-Za-z0-9+/=]+)",laptop:"([A-Za-z0-9+/=]+)"\};</script>', s)
# the very same models the new site already serves (and the browser may already have cached): reuse them
for name, b64 in (('room_tea.glb', m.group(1)), ('laptop.glb', m.group(2))):
    assert hashlib.md5(base64.b64decode(b64)).hexdigest() == hashlib.md5(open(f'{REPO}/v2/models/{name}', 'rb').read()).hexdigest(), name
s = s[:m.start()] + '<script>window.MODEL_URLS={room:"v2/models/room_tea.glb"};</script>' + s[m.end():]
rep('r("laptop","laptop.glb")', 'r("laptop","v2/models/laptop.glb")')
# report both models' progress, not only the room's (the laptop is tiny; the room is the wait)

# ---------- 2. photos out of the page ----------
seen = {}
def img(mm):
    kind, data = mm.group(1), mm.group(2)
    raw = base64.b64decode(data)
    h = hashlib.sha1(raw).hexdigest()[:12]
    ext = 'png' if kind == 'png' else 'jpg'
    name = f'{ASSETS}/i/{h}.{ext}'
    if h not in seen:
        open(f'{REPO}/{name}', 'wb').write(raw); seen[h] = name
    return name
s = re.sub(r'data:image/(jpeg|png);base64,([A-Za-z0-9+/=]+)', img, s)

# ---------- 3. light theme as it was, plus a fine moving grain over the intro; styles for the new statement ----------
s = s.replace('</style>\n</head>', """</style>
<style>
/* film grain over the intro (not over the room, which has its own) */
html.intro body:not(.in3d)::after{content:"";position:fixed;inset:-50%;z-index:70;pointer-events:none;opacity:.11;mix-blend-mode:multiply;
  background-image:url(classic/grain.png);background-size:180px 180px;animation:grain 1s steps(6) infinite}
@keyframes grain{0%{transform:translate(0,0)}17%{transform:translate(-7%,4%)}33%{transform:translate(5%,-6%)}50%{transform:translate(-3%,8%)}67%{transform:translate(8%,2%)}83%{transform:translate(-6%,-5%)}100%{transform:translate(2%,6%)}}
@media (prefers-reduced-motion:reduce){html.intro body:not(.in3d)::after{animation:none}}
/* the statement: dim words that light up one by one, a progress line under them */
.stx p{transform-origin:50% 50%;will-change:transform}
.stx .w{opacity:.13;white-space:pre;will-change:opacity,filter}
.stx .mu .w{color:var(--mu)}
.stx .foot{position:absolute;left:24px;right:24px;bottom:24px;display:grid;grid-template-columns:1fr minmax(120px,320px) 1fr;align-items:center;gap:18px;font:500 12px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;color:var(--mu);opacity:0}
.stx .foot span:last-child{justify-self:end}
.stx .bar{position:relative;height:1px;background:rgba(0,0,0,.12)}
.stx .bar i{position:absolute;inset:0;background:#0b0b0b;transform-origin:0 50%;transform:scaleX(0)}
.stx .lab{font-family:ui-monospace,"SF Mono",Menlo,monospace;text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}
@media (max-width:760px){.stx .foot{grid-template-columns:1fr 1fr;bottom:calc(22px + env(safe-area-inset-bottom))}.stx .bar{display:none}}
</style>
</head>""", 1)
assert 'film grain over the intro' in s, 'style block not inserted'
# a tile of grain
from PIL import Image
import random
g = Image.new('L', (180, 180)); g.putdata([max(0, min(255, int(random.gauss(128, 70)))) for _ in range(180 * 180)])
g.save(f'{REPO}/{ASSETS}/grain.png')

# ---------- 3b. the 3D: steadier frame rate ----------
# like the new site: watch the frame time and, if the machine can't keep up, step the resolution down, then drop the
# ambient-occlusion pass, then the bloom — instead of stuttering at full quality
rep('function g6(){if(!m9){ai.ticker.remove(g6),e3=!1;return}let s=performance.now(),e=(s-p6)/1e3,',
    'var __P={p:0,s:0,n:0,w:0};function __pf(now){let d=__P.p?now-__P.p:16;__P.p=now;if(d>250||document.hidden){__P.s=0;__P.n=0;return}if(__P.w<90){__P.w++;return}__P.s+=d;__P.n++;if(__P.n<40)return;let a=__P.s/__P.n;__P.s=0;__P.n=0;if(a<21)return;let r=z0.getPixelRatio();if(r>1.01){let q=Math.max(1,r-.25);z0.setPixelRatio(q);ns.setPixelRatio(q);a6()}else if(Dn){ns.removePass(Dn);Dn=null}else if(Jd&&Jd.enabled)Jd.enabled=!1}'
    'function g6(){if(!m9){ai.ticker.remove(g6),e3=!1;return}let s=performance.now();__pf(s);let e=(s-p6)/1e3,')
# hovering the desk ray-cast the laptop and every prop on each mouse move; ask again only when the mouse has really moved
rep('function dM(s,e){if(!fi||ui!=="idle")return null;',
    'function dM(s,e){let __n=performance.now();if(dM.t&&__n-dM.t<80&&Math.abs(s-dM.x)+Math.abs(e-dM.y)<24)return dM.r;dM.t=__n;dM.x=s;dM.y=e;return dM.r=dM0(s,e)}function dM0(s,e){if(!fi||ui!=="idle")return null;')

# ---------- 4. statement: karaoke scrub, then a continuous dive into the room ----------
rep('Step inside the studio — every series lives on the laptop.</p></div>',
    'Step inside the studio — every series lives on the laptop.</p><div class="foot"><span>Scroll to continue</span><span class="bar"><i id="stxBar"></i></span><span>Into the studio</span></div></div>')
rep("const G = { pa: 0, pb: 0, fr: 0 };", "const G = { pa: 0, pb: 0, fr: 0, ri: 0 };")
rep("    R.setIntro(pb);\n", "    R.setIntro(G.ri);\n")
old = """    .to('.stx .lab', { opacity: 1, duration: 0.05 }, H + 0.2)
    .fromTo(sw, { opacity: 0, y: 24, filter: 'none' }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.24 / Math.max(1, ns - 1), ease: 'sine.out' }, H + 0.2)
    .to(sw, { opacity: 0, y: -18, duration: 0.04, stagger: 0.08 / Math.max(1, ns - 1), ease: 'sine.in' }, H + 0.56)
    .to('.stx .lab', { opacity: 0, duration: 0.05 }, H + 0.6)
    .to(G, { pa: 1, duration: 0.1, ease: 'sine.inOut' }, H + 0.64)
    .to(G, { fr: 1, duration: 0.12, ease: 'sine.inOut' }, H + 0.64)
    .to(G, { pb: 1, duration: 0.24, ease: 'aInOut' }, H + 0.74)"""
new = """    // the statement comes up dim, then lights word by word as you scroll (the bar below fills with it)
    .to('.stx .lab, .stx .foot', { opacity: 1, duration: 0.05 }, H + 0.18)
    .fromTo(sw, { opacity: 0, y: 18 }, { opacity: 0.13, y: 0, duration: 0.05, stagger: 0.03 / Math.max(1, ns - 1), ease: 'sine.out' }, H + 0.18)
    .to(sw, { opacity: 1, duration: 0.05, stagger: 0.3 / Math.max(1, ns - 1), ease: 'none' }, H + 0.24)
    .fromTo('#stxBar', { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'none' }, H + 0.22)
    .to('.stx .lab, .stx .foot', { opacity: 0, duration: 0.04 }, H + 0.6)
    // then one continuous move forward: the words rush past the camera and the room glides in out of the dark
    .fromTo('#stxT', { scale: 1 }, { scale: 3.2, duration: 0.18, ease: 'power3.in' }, H + 0.6)
    .to(sw, { opacity: 0, filter: 'blur(10px)', duration: 0.12, ease: 'power2.in', stagger: { each: 0.05 / Math.max(1, ns - 1), from: 'center' } }, H + 0.63)
    .set(G, { pa: 1, pb: 1 }, H + 0.62)
    .to(G, { fr: 1, duration: 0.16, ease: 'sine.inOut' }, H + 0.66)
    .to(G, { ri: 1, duration: 0.34, ease: 'none' }, H + 0.62)"""
rep(old, new)

open(OUT, 'w', encoding='utf-8').write(s)
open(OLD, 'w', encoding='utf-8').write('<!doctype html><meta charset="utf-8"><title>anastasia</title><meta http-equiv="refresh" content="0; url=./"><script>location.replace("./"+location.hash)</script><a href="./">anastasia</a>')
print('page', round(len(s.encode()) / 1e6, 2), 'MB;', len(seen), 'photos')
