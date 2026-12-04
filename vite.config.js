import {createLocalCityAssetsMiddleware} from './scripts/local-city-assets.mjs';
export default {root:'dist/client',publicDir:false,server:{host:'0.0.0.0',allowedHosts:['terminal.local']},optimizeDeps:{noDiscovery:true},plugins:[{name:'static-production-parity',configureServer(server){server.middlewares.use(createLocalCityAssetsMiddleware());}}]};
