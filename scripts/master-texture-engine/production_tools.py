#!/usr/bin/env python3
"""Practical downstream tools for Master Texture Engine v3.0.
PBR estimates remain estimates; this module does not claim photo-derived physical accuracy.
"""
import argparse, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps

def load_gray(path, size=None, default=255):
    if path is None:
        if size is None: raise ValueError('size required for default map')
        return Image.new('L', size, default)
    im=Image.open(path).convert('L')
    if size and im.size!=size: raise ValueError(f'Map size mismatch {path}: {im.size} != {size}')
    return im

def pack_orm(ao_path,rough_path,metal_path,out_path):
    rough=load_gray(rough_path)
    ao=load_gray(ao_path,rough.size,255)
    metal=load_gray(metal_path,rough.size,0)
    packed=Image.merge('RGB',(ao,rough,metal)); packed.save(out_path)
    return str(out_path)

def evaluate(image_path, normal_path=None, rough_path=None, metallic_path=None):
    from texture_engine import edge_error
    im=Image.open(image_path).convert('RGB'); a=np.asarray(im,dtype=np.float32)
    if min(im.size)<8:raise ValueError('Textures smaller than 8px cannot be validated')
    edge=edge_error(im); stats={
        'dimensions':list(im.size), 'edges':edge,
        'seam_pass':all(v<=3 for v in edge.values()),
        'dynamic_range':round(float(np.percentile(a,99)-np.percentile(a,1)),2),
        'mean_luma':round(float(np.mean(a @ np.array([.2126,.7152,.0722]))),2),
        'sha256':hashlib.sha256(Path(image_path).read_bytes()).hexdigest(),
        'warnings':[]}
    if max(im.size)>8192:stats['warnings'].append('Over 8192px: check memory budget')
    if normal_path:
        n=np.asarray(Image.open(normal_path).convert('RGB'),dtype=np.float32)/127.5-1.
        if n.shape[:2]!=a.shape[:2]:raise ValueError('Normal resolution mismatch')
        lengths=np.linalg.norm(n,axis=2)
        stats['normal_unit_length_mean_error']=round(float(np.mean(abs(lengths-1))),4)
        stats['normal_pass']=bool(np.mean(abs(lengths-1))<.025)
    for label,path in [('roughness',rough_path),('metallic',metallic_path)]:
        if path and Image.open(path).size!=im.size:raise ValueError(f'{label} resolution mismatch')
    if not stats['seam_pass']:stats['warnings'].append('Border differences visible; not seamless')
    return stats

def apply_to_glb(mesh_path,basecolor_path,out_path,wrap='repeat'):
    """Apply texture to existing UVs. Never silently invent UVs or overwrite source."""
    import trimesh
    from trimesh.visual.texture import TextureVisuals
    source=trimesh.load(mesh_path,force='scene',process=False)
    if not source.geometry:raise ValueError('No geometry in mesh')
    texture=Image.open(basecolor_path).convert('RGBA')
    result={}
    for name,mesh in source.geometry.items():
        if not isinstance(mesh,trimesh.Trimesh):raise ValueError(f'Unsupported geometry: {name}')
        uv=getattr(mesh.visual,'uv',None)
        if uv is None or len(uv)!=len(mesh.vertices):
            raise ValueError(f'Mesh {name} missing usable UV coordinates; export from DCC with UVs')
        if not np.isfinite(uv).all():raise ValueError(f'Mesh {name} has invalid UVs')
        mesh.visual=TextureVisuals(uv=np.array(uv,copy=True),image=texture.copy())
        result[name]={'vertices':len(mesh.vertices),'faces':len(mesh.faces),'uv_present':True}
    destination=Path(out_path)
    if destination.suffix.lower()!='.glb':raise ValueError('Output must end .glb')
    destination.parent.mkdir(parents=True,exist_ok=True)
    destination.write_bytes(source.export(file_type='glb'))
    return {'output':str(destination),'geometry':result,'note':'Applies the SAME basecolor image to all meshes; requires per-material mapping for heterogeneous models. No PBR channels embedded.'}

def main():
    p=argparse.ArgumentParser(description='Verified PBR map packing, QA and existing-UV GLB basecolor texturing')
    s=p.add_subparsers(dest='command',required=True)
    q=s.add_parser('orm');q.add_argument('--roughness',required=True);q.add_argument('--metallic');q.add_argument('--ao');q.add_argument('--out',required=True)
    q=s.add_parser('qa');q.add_argument('--basecolor',required=True);q.add_argument('--normal');q.add_argument('--roughness');q.add_argument('--metallic');q.add_argument('--out')
    q=s.add_parser('apply-glb');q.add_argument('--mesh',required=True);q.add_argument('--basecolor',required=True);q.add_argument('--out',required=True)
    a=p.parse_args()
    if a.command=='orm': result={'output':pack_orm(a.ao,a.roughness,a.metallic,a.out),'channels':{'R':'ao','G':'roughness','B':'metallic'}}
    elif a.command=='qa':
        result=evaluate(a.basecolor,a.normal,a.roughness,a.metallic)
        if a.out:Path(a.out).write_text(json.dumps(result,indent=2))
    else:result=apply_to_glb(a.mesh,a.basecolor,a.out)
    print(json.dumps(result,indent=2))
if __name__=='__main__':main()
