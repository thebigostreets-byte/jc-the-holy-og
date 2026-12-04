from pathlib import Path
import sys,json,hashlib
from PIL import Image
sys.path.insert(0,str(Path(__file__).parent/'master-texture-engine'))
from texture_engine import maps,seamless,edge_error
from production_tools import evaluate
source=Path(sys.argv[1]);out=Path('assets/master-v9');out.mkdir(parents=True,exist_ok=True)
records={}
for name,kind in [('travertine','stone'),('blackmetal','bare_metal'),('concrete','concrete'),('asphalt','asphalt')]:
 p=source/name/(name+'_basecolor.png')
 image=seamless(Image.open(p).convert('RGB').resize((256,256)))
 layers=maps(image,kind,strength=.7)
 for key in ['basecolor','normal']:
  layers[key].save(out/f'{name}_{key}.webp',lossless=True)
 Image.merge('RGB',(layers['ao'],layers['roughness'],layers['metallic'])).save(out/f'{name}_orm.webp',lossless=True)
 records[name]={'source_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'class':kind,'size':[256,256],'edges':edge_error(image),'normal':'OpenGL +Y; estimated from luminance','orm':'R neutral AO; G class roughness; B class metalness','basecolor':'sRGB','data_maps':'linear'}
(out/'manifest.json').write_text(json.dumps({'engine':'User supplied Master Texture Engine v9 / texture_engine.py','scope':'Near Strip architectural trim and pavement; original identity facades retained','materials':records,'limitations':['Estimated PBR, not measured scans','Architectural trim is approximate, not surveyed reconstruction']},indent=2)+'\n')
print('Prepared',len(records),'shared material sets with matching edges')
