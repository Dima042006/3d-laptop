"""Turn the single-file 'anastasia-photographer (7).html' into a light page with its 3D models and photos as separate,
cacheable files (loaded in parallel, with real progress), give it a black theme, and replace the scrubbed statement
and the window-into-the-room with the new site's karaoke scrub + continuous dive into the room."""
import base64, hashlib, os, re, sys

SRC = '/home/claude/old/a.html'
REPO = '/home/claude/3d-laptop'
OUT = REPO + '/anastasia-photographer (7).html'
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
    assert hashlib.md5(base64.b64decode(b64)).hexdigest() == hashlib.md5(open(f'{REPO}/models/{name}', 'rb').read()).hexdigest(), name
s = s[:m.start()] + '<script>window.MODEL_URLS={room:"models/room_tea.glb"};</script>' + s[m.end():]
rep('r("laptop","laptop.glb")', 'r("laptop","models/laptop.glb")')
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

# ---------- 3. black theme ----------
rep('html.intro body{height:auto;overflow:visible;overflow-x:clip;background:#ecece4}', 'html.intro body{height:auto;overflow:visible;overflow-x:clip;background:#0a0a0a}')
rep('#i2{--tx:#0b0b0b;--mu:#9b9b98;--card:#ececea;--line:rgba(0,0,0,.08);', '#i2{--tx:#efeee9;--mu:#6f6e6a;--card:#141414;--line:rgba(255,255,255,.1);')
rep('.side li{display:flex;justify-content:space-between;border-bottom:1px solid rgba(0,0,0,.12);padding:3px 0}', '.side li{display:flex;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.14);padding:3px 0}')
rep('#mask i,#veil{position:fixed;inset:0;background:#ecece4;will-change:transform;pointer-events:none}', '#mask i,#veil{position:fixed;inset:0;background:#0a0a0a;will-change:transform;pointer-events:none}')
rep('#veil{background:#ecece4;will-change:opacity}', '#veil{background:#0a0a0a;will-change:opacity}')
rep("html.classList.remove('lock'); html.style.background = '#fff';", "html.classList.remove('lock'); html.style.background = '#0a0a0a';")
# the covers sit on black now: a hairline between them, and their names stay legible
s = s.replace('</style>\n</head>', '''<style>
/* black theme + the new statement scrub */
html.intro,html.intro body{color-scheme:dark}
.cd3{box-shadow:-1px 0 0 #0a0a0a}
.cd3 b{mix-blend-mode:normal;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6)}
.top3,.side{color:var(--tx)}
.side{border-top-color:rgba(255,255,255,.4)}
.stx{color:var(--tx)}
.stx p{transform-origin:50% 50%;will-change:transform}
.stx .w{opacity:.13;white-space:pre;will-change:opacity,filter}
.stx .mu .w,.stx .mu{color:rgba(239,238,233,.62)}
.stx .foot{position:absolute;left:24px;right:24px;bottom:24px;display:grid;grid-template-columns:1fr minmax(120px,320px) 1fr;align-items:center;gap:18px;font:500 12px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;color:var(--mu);opacity:0}
.stx .foot span:last-child{justify-self:end}
.stx .bar{position:relative;height:1px;background:rgba(239,238,233,.16)}
.stx .bar i{position:absolute;inset:0;background:#efeee9;transform-origin:0 50%;transform:scaleX(0)}
.stx .lab{font-family:ui-monospace,"SF Mono",Menlo,monospace;text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}
@media (max-width:760px){.stx .foot{grid-template-columns:1fr 1fr;bottom:calc(22px + env(safe-area-inset-bottom))}.stx .bar{display:none}}
</style>
</head>''', 1) if '</style>\n</head>' in s else s
assert '/* black theme + the new statement scrub */' in s, 'theme block not inserted'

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
print('page', round(len(s.encode()) / 1e6, 2), 'MB;', len(seen), 'photos')
