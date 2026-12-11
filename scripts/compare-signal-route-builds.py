"""Compare actual baseline/candidate static HTML, not simulated metadata."""
from html.parser import HTMLParser
from pathlib import Path
import json, re, os, xml.etree.ElementTree as ET
from urllib.parse import urlparse

TARGETS = {"index.html", "laptop-screen-dead-pixel-test.html", "phone-screen-dead-pixel-test.html", "pt-br.html", "pt-br/pixel-morto-notebook.html", "pt-br/pixel-morto-iphone.html"}
if os.getenv("SIGNAL_ADVANCED_CANDIDATE") == "1":
    TARGETS.update({"dead-pixel-fixer.html", "dead-pixel-line-test.html", "image-retention-test.html", "screen-contrast-test.html", "pt-br/reparar-pixel-preso.html", "pt-br/teste-de-cores.html"})
if os.getenv("SIGNAL_MEASUREMENT_CANDIDATE") == "1":
    TARGETS.update({"display-size-planner.html", "screen-resolution-test.html"})
if os.getenv("SIGNAL_LEGACY_MEASUREMENT_CANDIDATE") == "1":
    TARGETS.update({"tools/ppi-calculator.html", "tools/ruler.html"})
if os.getenv("SIGNAL_ALL_ADVANCED_CANDIDATE") == "1":
    TARGETS.update({"hdr-test.html","oled-screen-test.html","monitor-color-calibration.html","tests/brightness.html","tests/color-distance.html","tests/color-gradient.html","tests/contrast.html","tests/gamma.html","tests/local-dimming.html","tests/matrix.html","tests/test-patterns.html","tests/text-clarity.html","tests/uniformity.html","tests/viewing-angle.html","tools/burn-in-wiper.html","tools/color-blindness.html"})
if os.getenv("SIGNAL_DEVICE_CANDIDATE") == "1":
    TARGETS.update({"tests/audio-sync.html","tests/refresh-rate.html","tests/response-time.html","tools/controller.html","tools/double-click-test.html","tools/input-lag.html","tools/keyboard.html","tools/mouse-polling.html","tools/reaction-time.html","tools/speaker-test.html","tools/touch.html","tools/webcam.html"})
READING_TARGETS=set()
if os.getenv("SIGNAL_READING_CANDIDATE") == "1":
    READING_TARGETS={"about.html","blog.html","blog/dead-pixel-vs-stuck-pixel-ultimate-guide.html","blog/ips-glow-vs-backlight-bleed-guide.html","blog/monitor-calibration-guide-no-hardware.html","contact.html","privacy-policy.html","pt-br/o-que-e-dead-pixel.html","terms-of-service.html","what-is-a-dead-pixel.html"}
    TARGETS.update(READING_TARGETS)
def norm(s): return re.sub(r"\s+", " ", s).strip()
class Snapshot(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.meta=[]; self.alts=[]; self.links=[]; self.headings=[]; self.schemas=[]; self.body=[]; self.lower=[]; self.title=[]
        self.inside_body=False; self.in_lower=False; self.heading=None; self.in_title=False; self.in_script=False; self.in_style=False; self.schema=None; self.lang=None
        self.feed(source); self.close()
    def handle_starttag(self, tag, attrs):
        d=dict(attrs)
        if tag=="html": self.lang=d.get("lang")
        if tag=="body": self.inside_body=True
        if tag=="title": self.in_title=True
        if tag=="meta" and ("name" in d or "property" in d): self.meta.append((d.get("name",d.get("property")),d.get("content")))
        if tag=="link" and d.get("rel") in ("canonical","alternate"): self.alts.append((d.get("rel"),d.get("hreflang"),d.get("href")))
        if tag=="a" and d.get("href"): self.links.append(d["href"])
        if tag in ("h1","h2","h3"): self.heading=(tag,[])
        if tag=="script": self.in_script=True; self.schema=[] if d.get("type")=="application/ld+json" else None
        if tag=="style": self.in_style=True
        if d.get("id")=="quick-answer": self.in_lower=True
    def handle_endtag(self, tag):
        if tag=="title": self.in_title=False
        if tag=="script":
            if self.schema is not None: self.schemas.append(json.loads("".join(self.schema)))
            self.in_script=False; self.schema=None
        if tag=="style": self.in_style=False
        if self.heading and tag==self.heading[0]: self.headings.append((tag,norm("".join(self.heading[1]))));self.heading=None
        if tag=="body": self.inside_body=False
        if tag=="main": self.in_lower=False
    def handle_data(self,data):
        if self.in_script:
            if self.schema is not None: self.schema.append(data)
            return
        if self.in_style:return
        if self.in_title:self.title.append(data)
        if self.heading:self.heading[1].append(data)
        if self.inside_body:self.body.append(data)
        if self.in_lower:self.lower.append(data)
    def record(self):
        return dict(lang=self.lang,title=norm("".join(self.title)),meta=sorted(self.meta),alternates=sorted(self.alts,key=str),schema=self.schemas,links=sorted(self.links),headings=self.headings,lower=norm(" ".join(self.lower)),body=norm(" ".join(self.body)))
before=Path("baseline-dist");after=Path("dist")
def inventory(root):return {p.relative_to(root).as_posix():p for p in root.rglob("*.html")}
old,new=inventory(before),inventory(after)
assert set(old)==set(new),(set(old)-set(new),set(new)-set(old))
assert TARGETS<=set(old),TARGETS-set(old)
for name in ("sitemap.xml","robots.txt","_redirects"):
    if (before/name).exists(): assert (before/name).read_bytes()==(after/name).read_bytes(),name
locs=[x.text for x in ET.parse(after/"sitemap.xml").getroot().findall("{*}url/{*}loc")]
assert len(locs)==54 and len(set(locs))==54
matrix=json.loads(Path("design/signal-strip-route-matrix.json").read_text())
listed=[p for group in matrix["groups"] for p in group["routes"]]
actual={urlparse(loc).path for loc in locs}
assert len(listed)==54 and len(set(listed))==54 and set(listed)==actual, {"matrix_only":sorted(set(listed)-actual),"sitemap_only":sorted(actual-set(listed))}
rows=[];errors=[]
for name in sorted(old):
    a,b=(Snapshot(p.read_text()).record() for p in (old[name],new[name]))
    fields=["lang","title","meta","alternates","schema","links","headings","lower"]
    if name not in TARGETS or name in READING_TARGETS:fields.append("body")
    diff=[f for f in fields if a[f]!=b[f]]
    if diff:errors.append({"file":name,"differences":diff})
    rows.append({"file":name,"scope":"route-candidate" if name in TARGETS else "unchanged", "protectedFields":fields,"status":"FAIL" if diff else "PASS"})
out=Path("study-evidence");out.mkdir(exist_ok=True)
result={"status":"FAIL" if errors else "PASS","scope":"Local static production-like test only; no publication", "canonicalCount":len(locs),"htmlCount":len(rows),"changedRouteCount":len(TARGETS),"records":rows,"errors":errors}
(out/"route-parity.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="records"},indent=2))
assert not errors,errors
