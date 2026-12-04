self.onmessage=({data:e})=>{try{self.postMessage({value:JSON.parse(new TextDecoder().decode(e))})}catch(s){self.postMessage({error:s.message})}};
