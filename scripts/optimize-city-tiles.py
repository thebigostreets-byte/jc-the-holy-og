#!/usr/bin/env python3
"""Quantize packaged city GLBs for smaller deployment payloads.

The map's GLB reader expands the tagged integer attributes back to metre/UV
floats at load time; standalone meshes, indices and world coordinates retain
their original topology and positions to sub-centimetre precision.
"""
import gzip
import json
import math
import struct
import sys
from pathlib import Path

TYPES = {
    5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2),
    5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4),
}
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def glb_chunks(data):
    magic, version, total = struct.unpack_from('<III', data, 0)
    if magic != 0x46546C67 or version != 2 or total != len(data):
        raise ValueError('invalid GLB 2 header')
    jlen, jtype = struct.unpack_from('<II', data, 12)
    if jtype != 0x4E4F534A:
        raise ValueError('missing GLB JSON chunk')
    gltf = json.loads(data[20:20+jlen])
    offset = 20 + jlen
    blen, btype = struct.unpack_from('<II', data, offset)
    if btype != 0x004E4942:
        raise ValueError('missing GLB binary chunk')
    return gltf, data[offset+8:offset+8+blen]

def read_accessor(gltf, binary, accessor):
    a = gltf['accessors'][accessor]
    if 'sparse' in a:
        raise ValueError('sparse accessors are not supported by this optimizer')
    width = WIDTHS[a['type']]
    fmt, size = TYPES[a['componentType']]
    view = gltf['bufferViews'][a['bufferView']]
    stride = view.get('byteStride', width*size)
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    values = []
    for row in range(a['count']):
        values.extend(struct.unpack_from('<'+fmt*width, binary, start+row*stride))
    return a, values, width

def quantize(data):
    gltf, binary = glb_chunks(data)
    roles = {}
    for mesh in gltf.get('meshes', []):
        for primitive in mesh.get('primitives', []):
            for role, idx in primitive.get('attributes', {}).items():
                roles.setdefault(idx, role)
            if 'indices' in primitive:
                roles.setdefault(primitive['indices'], 'INDICES')
    new_binary = bytearray()
    new_views = []
    before = len(binary)
    for idx, accessor in enumerate(gltf.get('accessors', [])):
        a, values, width = read_accessor(gltf, binary, idx)
        role = roles.get(idx)
        extras = dict(a.get('extras', {}))
        encoded = None
        if role == 'POSITION' and width == 3 and a['componentType'] == 5126:
            low = [min(values[k::width]) for k in range(width)]
            high = [max(values[k::width]) for k in range(width)]
            packed = []
            for k, value in enumerate(values):
                axis = k % width
                span = high[axis]-low[axis]
                packed.append(0 if span == 0 else max(0, min(65535, round((value-low[axis])*65535/span))))
            encoded = struct.pack('<'+'H'*len(packed), *packed)
            extras.update(jcEncoding='position16', sourceMin=low, sourceMax=high)
            a.update(componentType=5123, normalized=True, min=[0]*width, max=[65535 if high[k]>low[k] else 0 for k in range(width)], extras=extras)
        elif role == 'NORMAL' and width == 3 and a['componentType'] == 5126:
            packed = [max(-127, min(127, round(value*127))) for value in values]
            encoded = struct.pack('<'+'b'*len(packed), *packed)
            extras.update(jcEncoding='normal8')
            a.update(componentType=5120, normalized=True, min=[-127]*width, max=[127]*width, extras=extras)
        elif role == 'TEXCOORD_0' and width == 2 and a['componentType'] == 5126:
            low = [min(values[k::width]) for k in range(width)]
            high = [max(values[k::width]) for k in range(width)]
            packed = []
            for k, value in enumerate(values):
                axis = k % width
                span = high[axis]-low[axis]
                packed.append(0 if span == 0 else max(0, min(65535, round((value-low[axis])*65535/span))))
            encoded = struct.pack('<'+'H'*len(packed), *packed)
            extras.update(jcEncoding='uv16', sourceMin=low, sourceMax=high)
            a.update(componentType=5123, normalized=True, min=[0]*width, max=[65535 if high[k]>low[k] else 0 for k in range(width)], extras=extras)
        elif role == 'INDICES' and width == 1 and a['componentType'] == 5125 and max(values, default=0) <= 65535:
            encoded = struct.pack('<'+'H'*len(values), *values)
            a.update(componentType=5123)
            a.pop('normalized', None)
        if encoded is None:
            view = gltf['bufferViews'][a['bufferView']]
            stride = view.get('byteStride', width*TYPES[a['componentType']][1])
            fmt, size = TYPES[a['componentType']]
            start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
            packed = bytearray()
            for row in range(a['count']):
                packed += struct.pack('<'+fmt*width, *struct.unpack_from('<'+fmt*width, binary, start+row*stride))
            encoded = bytes(packed)
        while len(new_binary)%4: new_binary.append(0)
        view_index = len(new_views)
        old_view = gltf['bufferViews'][a['bufferView']]
        fresh = {k:v for k,v in old_view.items() if k not in ('buffer','byteOffset','byteLength','byteStride')}
        fresh.update(buffer=0, byteOffset=len(new_binary), byteLength=len(encoded))
        new_views.append(fresh)
        new_binary.extend(encoded)
        a['bufferView']=view_index
        a['byteOffset']=0
    # Retain embedded-image or other buffer views which aren't accessors.
    used = {a['bufferView'] for a in gltf.get('accessors', [])}
    for image in gltf.get('images', []):
        if 'bufferView' in image: used.add(image['bufferView'])
    old_views = gltf['bufferViews']
    # Accessors now refer to fresh views, so only preserve views reached by images.
    image_views = {im['bufferView'] for im in gltf.get('images', []) if 'bufferView' in im}
    for old_idx in sorted(image_views):
        old = old_views[old_idx]
        start, length = old.get('byteOffset',0), old['byteLength']
        raw = binary[start:start+length]
        while len(new_binary)%4: new_binary.append(0)
        view = {k:v for k,v in old.items() if k not in ('buffer','byteOffset','byteLength','byteStride')}
        view.update(buffer=0,byteOffset=len(new_binary),byteLength=len(raw))
        new_views.append(view)
        for image in gltf.get('images', []):
            if image.get('bufferView')==old_idx: image['bufferView']=len(new_views)-1
        new_binary.extend(raw)
    gltf['bufferViews']=new_views
    gltf['buffers'][0]['byteLength']=len(new_binary)
    j=json.dumps(gltf,separators=(',',':'),ensure_ascii=False).encode('utf-8')
    j+=b' '*((-len(j))%4)
    new_binary.extend(b'\0'*((-len(new_binary))%4))
    total=12+8+len(j)+8+len(new_binary)
    result=struct.pack('<III',0x46546C67,2,total)+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(new_binary),0x004E4942)+new_binary
    return result, before, len(new_binary)

def main():
    args=sys.argv[1:]
    check=args[:1]==['--check']
    if check: args=args[1:]
    paths=[Path(p) for p in args] if args else sorted(Path('tiles').glob('C*_R*.glb.gz'))
    old_total=new_total=raw_total=0
    for i,path in enumerate(paths,1):
        source=gzip.decompress(path.read_bytes()) if path.suffix=='.gz' else path.read_bytes()
        optimized, before, after=quantize(source)
        packed=gzip.compress(optimized,compresslevel=9,mtime=0)
        old_total+=path.stat().st_size if path.suffix=='.gz' else len(gzip.compress(source,compresslevel=9,mtime=0))
        new_total+=len(packed);raw_total+=len(source)
        if not check and path.suffix=='.gz':
            temp=path.with_suffix(path.suffix+'.part')
            temp.write_bytes(packed);temp.replace(path)
        if i%100==0: print(f'Optimized {i}/{len(paths)} tiles…',flush=True)
    print(f'{len(paths)} tiles · source {raw_total:,} bytes · compact binary {new_total:,} bytes · original gzip baseline {old_total:,} bytes')

if __name__=='__main__': main()
