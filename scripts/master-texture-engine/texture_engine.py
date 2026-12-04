#!/usr/bin/env python3
"""Offline core for Master Texture Engine. Estimated maps are artist defaults, not measured PBR."""
import argparse, json, math, hashlib, io, os, re, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageDraw

MATERIALS = {
 'asphalt':(.92,.0,.12),'concrete':(.83,.0,.19),'brick':(.86,.0,.27),
 'fabric':(.94,.0,.28),'glass':(.13,.0,.04),'painted_metal':(.38,.0,.10),
 'bare_metal':(.26,1.0,.08),'soil':(.98,.0,.3),'stone':(.82,.0,.22),
 'wood':(.75,.0,.18),'plastic':(.52,.0,.08),'neon':(.34,.0,.04)
}
PRESETS = {
 'vegas_asphalt':'Flat top-down asphalt pavement material, aggregate grain, faded surface wear, no lane markings',
 'vegas_sidewalk':'Top-down orthographic Las Vegas concrete sidewalk with subtle aggregate and hairline cracks',
 'vegas_casino':'Straight-on orthographic casino facade cladding, regular modular geometry, correct glass and stone materials',
 'vegas_parking':'Top-down orthographic parking-lot asphalt, separate markings into a decal layer',
 'jc_white_hoodie':'Flat fabric textile swatch for white hoodie, authentic woven threads, no folds, no cast shadows',
 'weapon_metal':'Flat orthographic machined gunmetal material swatch, fine brushed anisotropic detailing',
 'demonic_stone':'Flat scorched stone texture with cracks, separate emission channels for magma glow'
}

def safe_name(x): return re.sub(r'[^a-z0-9_-]+','_',x.lower()).strip('_')[:70] or 'material'
def srgb_luma(rgb):
 a=rgb.astype(np.float32)/255
 l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
 return l@np.array([.2126,.7152,.0722],dtype=np.float32)
def edge_error(a):
 arr=np.asarray(a.convert('RGB'),dtype=np.int16)
 return {'horizontal_mean_abs':round(float(np.abs(arr[:,0]-arr[:,-1]).mean()),3),'vertical_mean_abs':round(float(np.abs(arr[0]-arr[-1]).mean()),3)}
def seamless(img, width=24):
 """Periodic blending at edges; may soften features. Keep original available."""
 a=np.asarray(img.convert('RGB'),dtype=np.float32).copy()
 h,w=a.shape[:2]; k=min(int(width),w//3,h//3)
 if k<2:return img.convert('RGB')
 # Blend matching first/last strips, not just endpoint pixels.
 for i in range(k):
  alpha=(1-i/k)*.5
  left=a[:,i].copy();right=a[:,w-1-i].copy()
  a[:,i]=left*(1-alpha)+right*alpha
  a[:,w-1-i]=right*(1-alpha)+left*alpha
 for i in range(k):
  alpha=(1-i/k)*.5
  top=a[i].copy();bottom=a[h-1-i].copy()
  a[i]=top*(1-alpha)+bottom*alpha
  a[h-1-i]=bottom*(1-alpha)+top*alpha
 # enforce exact matching boundary pixels
 edge=(a[:,0]+a[:,-1])*.5;a[:,0]=edge;a[:,-1]=edge
 edge=(a[0]+a[-1])*.5;a[0]=edge;a[-1]=edge
 return Image.fromarray(np.uint8(np.clip(a,0,255)))
def maps(image,material='concrete',strength=2.0,emissive_threshold=None):
 rough,metal,depth=MATERIALS[material]
 a=np.array(image.convert('RGB'))
 h,w=a.shape[:2]
 lum=srgb_luma(a)
 blurred=np.asarray(Image.fromarray(np.uint8(lum*255)).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)/255
 dy,dx=np.gradient(blurred)
 nx=-dx*strength; ny=-dy*strength;nz=np.ones_like(nx)
 norm=np.sqrt(nx*nx+ny*ny+nz*nz)
 normal=np.stack([(nx/norm*.5+.5)*255,(ny/norm*.5+.5)*255,(nz/norm*.5+.5)*255],axis=2)
 constant=lambda v: Image.new('L',(w,h),round(v*255))
 height=Image.fromarray(np.uint8(np.clip(blurred*255,0,255)),'L')
 out={'basecolor':image.convert('RGB'),'normal':Image.fromarray(np.uint8(normal),'RGB'),
      'roughness':constant(rough),'metallic':constant(metal),'height':height,
      'ao':constant(1.)}
 if emissive_threshold is not None:
  mask=np.where(lum>emissive_threshold,a,0).astype(np.uint8)
  out['emissive']=Image.fromarray(mask,'RGB')
 return out

def tile_preview(img):
 out=Image.new('RGB',(img.width*3,img.height*3))
 for y in range(3):
  for x in range(3):out.paste(img,(x*img.width,y*img.height))
 return out

def atlas(images,outfile,padding=8):
 items=[(str(p),Image.open(p).convert('RGBA')) for p in images]
 if not items:raise ValueError('Need images')
 cell_w=max(im.width for _,im in items)+2*padding
 cell_h=max(im.height for _,im in items)+2*padding
 cols=math.ceil(math.sqrt(len(items)));rows=math.ceil(len(items)/cols)
 out=Image.new('RGBA',(cols*cell_w,rows*cell_h),(0,0,0,0));coords={}
 for i,(p,im) in enumerate(items):
  x=(i%cols)*cell_w+padding;y=(i//cols)*cell_h+padding
  out.paste(im,(x,y));coords[Path(p).stem]={'pixel_rect':[x,y,im.width,im.height], 'uv_rect':[x/out.width,1-(y+im.height)/out.height,im.width/out.width,im.height/out.height]}
 out.save(outfile);Path(str(outfile)+'.json').write_text(json.dumps(coords,indent=2))
 return coords

def generate_via_api(prompt,size='1024x1024',model='gpt-image-1'):
 """Optional OpenAI Images API endpoint. Requires user's key and network. No silent mock fallback."""
 key=os.getenv('OPENAI_API_KEY')
 if not key:raise RuntimeError('OPENAI_API_KEY is required for image generation')
 import base64
 body=json.dumps({'model':model,'prompt':prompt,'size':size}).encode()
 req=urllib.request.Request('https://api.openai.com/v1/images/generations',data=body,
  headers={'Authorization':f'Bearer {key}','Content-Type':'application/json'},method='POST')
 with urllib.request.urlopen(req,timeout=180) as resp:result=json.load(resp)
 if result['data'][0].get('b64_json'):return Image.open(io.BytesIO(base64.b64decode(result['data'][0]['b64_json']))).convert('RGB')
 raise RuntimeError('Image provider returned no base64 image')

def process(args):
 name=safe_name(args.name or args.material)
 output=Path(args.output)/name;output.mkdir(parents=True,exist_ok=True)
 if args.generate:
  spec=PRESETS.get(args.preset,'')
  prompt=f'{spec}. {args.prompt}. Seamless material swatch, flat orthographic view, diffuse even neutral illumination, no cast shadows, no perspective. No text or watermark.'
  source=generate_via_api(prompt,args.gen_size,args.model)
  provenance={'kind':'ai_generated','prompt':prompt,'model':args.model,'reference':'none'}
 elif args.input:
  source=Image.open(args.input).convert('RGB')
  provenance={'kind':'user_supplied','path':str(args.input),'sha256':hashlib.sha256(Path(args.input).read_bytes()).hexdigest()}
 else:raise ValueError('Supply --input or --generate')
 source.save(output/'source.png')
 source=ImageOps.fit(source,(args.resolution,args.resolution),method=Image.Resampling.LANCZOS)
 if args.seamless:source=seamless(source,args.blend_width)
 maps_out=maps(source,args.material,args.normal_strength,args.emissive_threshold)
 for k,im in maps_out.items():im.save(output/f'{name}_{k}.png')
 tile_preview(source).save(output/'preview_tile_3x3.png')
 for tier,res in [('mobile',min(512,args.resolution)),('desktop',min(1024,args.resolution)),('hero',args.resolution)]:
  folder=output/'lod'/tier;folder.mkdir(parents=True,exist_ok=True)
  for k,im in maps_out.items():im.resize((res,res),Image.Resampling.LANCZOS if k in ('basecolor','emissive') else Image.Resampling.BILINEAR).save(folder/f'{name}_{k}.png')
 errors=edge_error(source)
 m={'schema':'master-texture-engine/2.0','asset':name,'material_class':args.material,'size':list(source.size),
    'maps':{k:{'file':f'{name}_{k}.png','colorspace':'sRGB' if k in ('basecolor','emissive') else 'linear','estimated':k not in ('basecolor','emissive')} for k in maps_out},
    'normal_convention':'OpenGL +Y','uv_wrap':'repeat' if args.seamless else 'clamp','source':provenance,
    'limitations':['RGB-derived height/normal are approximations; not photogrammetry','Roughness and metalness use user-selected material defaults','AO is neutral white without mesh baking','Facade dimensions and UV assignment require geometry review'],
    'qa':{'edge_error':errors,'tile_preview':'preview_tile_3x3.png','status':'needs_visual_review','seam_criterion_mean_abs_lt_3':all(v<3 for v in errors.values())},
    'export_notes':{'glTF':'basecolor sRGB, metallic/roughness linear, normal OpenGL +Y; pack ORM channels with engine-specific workflow','Unreal':'flip normal green for DirectX convention if needed','Godot':'StandardMaterial3D; import maps with correct sRGB/linear settings','Unity':'verify shader pipeline and normal import configuration'},
    'tiers':{'mobile':min(512,args.resolution),'desktop':min(1024,args.resolution),'hero':args.resolution}}
 (output/'manifest.json').write_text(json.dumps(m,indent=2));return output,m

def main():
 p=argparse.ArgumentParser(description='Master Texture Engine offline PBR estimator and texture packager')
 sub=p.add_subparsers(dest='command',required=True)
 q=sub.add_parser('build');q.add_argument('--input');q.add_argument('--generate',action='store_true');q.add_argument('--prompt',default='');q.add_argument('--preset',choices=list(PRESETS));q.add_argument('--model',default='gpt-image-1');q.add_argument('--gen-size',default='1024x1024');q.add_argument('--name');q.add_argument('--material',choices=list(MATERIALS),default='concrete');q.add_argument('--output',default='output');q.add_argument('--resolution',type=int,choices=(256,512,1024,2048,4096),default=1024);q.add_argument('--seamless',action='store_true');q.add_argument('--blend-width',type=int,default=24);q.add_argument('--normal-strength',type=float,default=2);q.add_argument('--emissive-threshold',type=float)
 r=sub.add_parser('atlas');r.add_argument('images',nargs='+');r.add_argument('--output',required=True);r.add_argument('--padding',type=int,default=8)
 args=p.parse_args()
 if args.command=='build':
  output,manifest=process(args);print(json.dumps({'output':str(output),'qa':manifest['qa']},indent=2))
 else: print(json.dumps(atlas(args.images,args.output,args.padding),indent=2))
if __name__=='__main__':main()
