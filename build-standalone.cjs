const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const destination=process.argv[2]||path.join(root,'FC27-Kickoff.html');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Keep runtime GLB/module URLs relative to the source folder when building beside it.
const relative=path.relative(path.dirname(path.resolve(destination)),root).split(path.sep).join('/');
html=html.replace('<head>','<head><base href="'+(relative?'./'+relative+'/':'./')+'">');
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
  const css=fs.readFileSync(path.join(root,file.split('?')[0]),'utf8');
  return '<style>\n'+css+'\n</style>';
});
html=html.replace(/<script(?: defer)? src="([^"]+)"><\/script>/g,(_,file)=>{
  const js=fs.readFileSync(path.join(root,file.split('?')[0]),'utf8');
  if(/<\/script/i.test(js))throw Error('Cannot inline script closing tag in '+file);
  return '<script>\n'+js+'\n</script>';
});
fs.writeFileSync(destination,html,'utf8');
console.log('Wrote '+destination);
