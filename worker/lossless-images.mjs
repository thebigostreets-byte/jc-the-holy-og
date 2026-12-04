// Existing model files and saved clients can continue requesting the PNG URLs.
// These WebP files decode to exactly the same RGBA pixels as their PNG sources.
export const LOSSLESS_IMAGE_ALIASES=Object.freeze({
 '/assets/loading/vegas-at-dusk-v1.png':'/assets/loading/vegas-at-dusk-v1.webp',
 '/assets/blender/resort-facade-v2.png':'/assets/blender/resort-facade-v2.webp',
 '/assets/generated/vegas-distant-mirage-v1.png':'/assets/generated/vegas-distant-mirage-v1.webp',
 '/npc-avatars/civilian-05.png':'/npc-avatars/civilian-05.webp',
 '/npc-avatars/civilian-06.png':'/npc-avatars/civilian-06.webp',
 '/npc-avatars/civilian-07.png':'/npc-avatars/civilian-07.webp',
 '/npc-avatars/civilian-08.png':'/npc-avatars/civilian-08.webp',
 '/npc-avatars/authority-05.png':'/npc-avatars/authority-05.webp',
 '/npc-avatars/authority-06.png':'/npc-avatars/authority-06.webp',
 '/npc-avatars/authority-07.png':'/npc-avatars/authority-07.webp',
 '/npc-avatars/authority-08.png':'/npc-avatars/authority-08.webp'
});
export function serveLosslessImage(request,env){
 const url=new URL(request.url),alias=LOSSLESS_IMAGE_ALIASES[url.pathname];if(!alias)return null;
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
 url.pathname=alias;return env.ASSETS.fetch(new Request(url,request));
}
