import bpy, json, struct, pathlib, shutil, numpy as np
root=pathlib.Path('E:/Codex/jc-blender-world')
out=pathlib.Path('E:/Codex/jc-photoreal-site')
raw=(root/'source/tiles/C15_R14.glb').read_bytes()
jlen=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+jlen]); binary=bytearray(raw[28+jlen:])
meshes={kind:bpy.data.objects.get('C15_R14 '+kind) for kind in ['walls','roofs']}
assert all(meshes.values()), 'Missing Blender building meshes'
cursors={kind:0 for kind in meshes}; totals={kind:0 for kind in meshes}
arrays={}
for kind,ob in meshes.items():
 m=ob.data
 assert all(p.loop_total==3 for p in m.polygons), 'Expected preserved triangles'
 positions=np.array([v.co[:] for v in m.vertices],dtype=np.float32)
 loops=np.array([v.vertex_index for v in m.loops])
 normals=np.array([v.vector[:] for v in m.corner_normals],dtype=np.float32)
 uv=np.array([v.uv[:] for v in m.uv_layers['SourceUV'].data],dtype=np.float32)
 arrays[kind]=(positions[loops],normals,uv)
def acc(a,typ,component=5126):
 a=np.ascontiguousarray(a,dtype='<u4' if component==5125 else '<f4'); binary.extend(b'\0'*((-len(binary))%4)); offset=len(binary); binary.extend(a.tobytes())
 vi=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':a.nbytes})
 ai=len(g['accessors']);g['accessors'].append({'bufferView':vi,'componentType':component,'count':len(a),'type':typ,'min':a.min(axis=0).tolist(),'max':a.max(axis=0).tolist()});return ai
for node in g['nodes']:
 if 'mesh' not in node:continue
 assert 'matrix' not in node and 'rotation' not in node and 'scale' not in node, 'Unexpected source transform'
 for prim in g['meshes'][node['mesh']]['primitives']:
  mat=g['materials'][prim['material']];kind='walls' if mat['name'].endswith('_walls') else 'roofs' if mat['name'].endswith('_roof') else None
  if kind is None:continue
  count=g['accessors'][prim['indices']]['count'] if 'indices' in prim else g['accessors'][prim['attributes']['POSITION']]['count']
  start=cursors[kind];end=start+count;p,n,uv=arrays[kind];p=p[start:end].copy();n=n[start:end].copy();uv=uv[start:end].copy()
  assert len(p)==count,'Blender/source topology mismatch'
  # Blender Z-up -> game/glTF Y-up; original per-building local translation is retained.
  pos=np.column_stack((p[:,0],p[:,2],-p[:,1]));normal=np.column_stack((n[:,0],n[:,2],-n[:,1]))
  uv[:,1]=1-uv[:,1]
  if kind=='roofs':uv=np.column_stack((pos[:,0]/1000,1+pos[:,2]/1000))
  pos-=np.array(node.get('translation',[0,0,0]),dtype=np.float32)
  prim['attributes']={'POSITION':acc(pos,'VEC3'),'NORMAL':acc(normal,'VEC3'),'TEXCOORD_0':acc(uv,'VEC2')};prim['indices']=acc(np.arange(count,dtype=np.uint32).reshape(-1,1),'SCALAR',5125)
  pbr=mat.setdefault('pbrMetallicRoughness',{});pbr['baseColorFactor']=[1,1,1,1];pbr['roughnessFactor']=.72 if kind=='walls' else .88;pbr['metallicFactor']=0
  cursors[kind]=end;totals[kind]+=count//3
for kind in meshes:assert cursors[kind]==len(arrays[kind][0]),'Unexported Blender faces'
for im in g.get('images',[]):
 if 'generated_stucco' in im.get('uri',''):im['uri']='../assets/blender/resort-facade-v2.png'
g['asset']['generator']='JC Blender scene export, Blender '+bpy.app.version_string
g['asset'].setdefault('extras',{})['blenderScene']='JC_Strip_Generated_Skin.blend'
g['asset']['extras']['blenderSkinVersion']=1
g['buffers']=[{'byteLength':len(binary)}]
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);binary.extend(b'\0'*((-len(binary))%4))
blob=struct.pack('<III',0x46546c67,2,28+len(j)+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary
(out/'assets/blender').mkdir(parents=True,exist_ok=True)
(out/'tiles/C15_R14-blender.glb').write_bytes(blob)
shutil.copyfile(root/'source/generated-las-vegas-resort-facade-v2.png',out/'assets/blender/resort-facade-v2.png')
report={'scene':str(root/'JC_Strip_Generated_Skin.blend'),'tile':'C15_R14','buildings':sum('buildingId' in n.get('extras',{}) for n in g['nodes']),'blenderTriangles':totals,'bytes':len(blob),'preserved':'Original building IDs, collider metadata, node translations and ground'}
(out/'assets/blender/export-report.json').write_text(json.dumps(report,indent=2))
print('BLENDER_GAME_EXPORT_COMPLETE',json.dumps(report),flush=True)


