import fs from 'node:fs';
import {createVegasAuthenticPlan} from '../vegas-authentic-plan.js';
const p=createVegasAuthenticPlan();fs.writeFileSync(new URL('../vegas-authentic-plan.json',import.meta.url),JSON.stringify(p));console.log(JSON.stringify({properties:p.properties.length,parts:p.properties.reduce((n,g)=>n+g.parts.length,0)}));
