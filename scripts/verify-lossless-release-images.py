from pathlib import Path
from PIL import Image
import hashlib,json
root=Path(__file__).resolve().parents[1]
records=json.loads((root/'source-imagery/lossless-release-images.json').read_text())
for r in records:
 source=Image.open(root/r['source']);target=Image.open(root/r['target']);a=source.convert('RGBA');b=target.convert('RGBA')
 assert a.size==b.size==(r['width'],r['height'])
 assert a.tobytes()==b.tobytes(),r['source']
 assert hashlib.sha256(b.tobytes()).hexdigest()==r['rgbaSha256']
 assert source.info.get('icc_profile')==target.info.get('icc_profile')
print('Verified identical RGBA pixels, dimensions and ICC profiles for',len(records),'images.')
