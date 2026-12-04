import {decodeCityTileLocally} from './city-tile-decoder.js';
// One reusable decoder keeps WASM compilation and decompression off the render thread.
self.onmessage=async({data:{id,bytes}})=>{
 try{const decoded=await decodeCityTileLocally(bytes);const output=decoded.slice();self.postMessage({id,bytes:output},[output.buffer]);}
 catch(error){self.postMessage({id,error:error.message});}
};
