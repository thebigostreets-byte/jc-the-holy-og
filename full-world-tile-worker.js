import {buildFullWorldTile} from './full-world-tile.js';
import {decodeCityTileLocally} from './city-tile-decoder.js';
self.onmessage=async({data})=>{
 try{
  const value=await buildFullWorldTile(await decodeCityTileLocally(data.bytes),{onProgress:progress=>self.postMessage({id:data.id,progress})});
  const transfer=[];for(const batch of value.batches)for(const key of ['positions','normals','uvs','colors','indices'])transfer.push(batch[key].buffer);
  self.postMessage({id:data.id,value},transfer);
 }catch(error){self.postMessage({id:data.id,error:error?.message||String(error)});}
};
