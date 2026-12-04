// Fixed-size timing buffers; reports CPU frame work, never fabricated GPU FPS.
export function createRuntimePerformance(capacity=240){
 const cpu=new Float64Array(capacity),gaps=new Float64Array(capacity);let count=0,cursor=0,last=null,flightAt=-Infinity,flightWorstCpu=0,flightWorstGap=0;
 return {markFlight(now){flightAt=now;flightWorstCpu=flightWorstGap=0;},record(now,milliseconds){const gap=last===null?0:Math.max(0,now-last);last=now;cpu[cursor]=milliseconds;gaps[cursor]=gap;cursor=(cursor+1)%capacity;count=Math.min(capacity,count+1);if(now-flightAt<2000){flightWorstCpu=Math.max(flightWorstCpu,milliseconds);flightWorstGap=Math.max(flightWorstGap,gap);}},snapshot(){const sorted=Array.from(cpu.subarray(0,count)).sort((a,b)=>a-b);return {samples:count,cpuP95Ms:sorted[Math.max(0,Math.ceil(count*.95)-1)]||0,cpuMaxMs:sorted[count-1]||0,flightWorstCpuMs:flightWorstCpu,flightWorstFrameGapMs:flightWorstGap,browserGpuMeasured:false};}};
}
export function setMaterialMap(material,map){
 if(material.map===map)return false;
 const prior=material.map;material.map=map;
 if(!prior||!map||prior.channel!==map.channel||prior.mapping!==map.mapping)material.needsUpdate=true;
 return true;
}
