# Ενώνει τα κομμάτια του src/ σε ένα αρχείο HTML: python3 build.py [έξοδος]
import re,sys,pathlib
d=pathlib.Path(__file__).parent; r=lambda n:(d/n).read_text()
sh={k[:-5]:r(k) for k in ("bake.glsl","bake2.glsl","scene.glsl")}
for name,body in re.findall(r"//@(\w+)\n(.*?)(?=//@|\Z)",r("post.glsl"),re.S): sh[name]=body
tags="\n".join(f'<script type="x-shader" id="{k}">{v.strip()}\n</script>' for k,v in sh.items())
h=r("index.html").replace("<!--SHADERS-->",tags).replace("/*FILM*/",r("film.js")).replace("/*PLAY*/",r("sound.js")+r("play.js"))
out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else d.parent/"film.html"; out.write_text(h); print(out,len(h))
