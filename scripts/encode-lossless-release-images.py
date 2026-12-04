"""Re-encode shipping images without changing any decoded RGBA pixels."""
from pathlib import Path
from PIL import Image
import hashlib,json
root=Path(__file__).resolve().parents[1]
files=['assets/loading/vegas-at-dusk-v1.png','assets/blender/resort-facade-v2.png','assets/generated/vegas-distant-mirage-v1.png']
files += [f'npc-avatars/{family}-{i:02}.png' for family in ['civilian','authority'] for i in range(5,9)]
records=[]
for name in files:
 source=root/name;target=source.with_suffix('.webp');image=Image.open(source);rgba=image.convert('RGBA')
 options={'lossless':True,'quality':100,'method':4,'exact':True}
 if image.info.get('icc_profile'):options['icc_profile']=image.info['icc_profile']
 rgba.save(target,format='WEBP',**options)
 decoded=Image.open(target).convert('RGBA');assert decoded.size==rgba.size and decoded.tobytes()==rgba.tobytes(),name
 records.append({'source':name,'target':target.relative_to(root).as_posix(),'width':rgba.width,'height':rgba.height,'rgbaSha256':hashlib.sha256(rgba.tobytes()).hexdigest(),'sourceBytes':source.stat().st_size,'targetBytes':target.stat().st_size})
 print(name,'saved',source.stat().st_size-target.stat().st_size,'bytes; RGBA identical',flush=True)
(root/'source-imagery/lossless-release-images.json').write_text(json.dumps(records,indent=2)+'\n',encoding='utf8')
print('Total lossless savings',sum(r['sourceBytes']-r['targetBytes'] for r in records),flush=True)
