self.onmessage = ({data}) => {
  try {self.postMessage({value:JSON.parse(new TextDecoder().decode(data))});}
  catch(error) {self.postMessage({error:error.message});}
};
