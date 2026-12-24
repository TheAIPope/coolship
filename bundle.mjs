import { existsSync,readFileSync as read,writeFileSync,readdirSync } from 'node:fs'
import { resolve,extname } from 'node:path'
const text=path=>read(path,'utf8')
const assets={'tour.mp3':'data:audio/mpeg;base64,'+read('dist/tour.mp3').toString('base64')}
if(existsSync('dist/Dawn.mp4'))assets['Dawn.mp4']='data:video/mp4;base64,'+read('dist/Dawn.mp4').toString('base64')
for(const file of readdirSync('dist/materials')){
  const mime=extname(file)==='.webp'?'image/webp':extname(file)==='.png'?'image/png':'image/jpeg'
  assets['materials/'+file]='data:'+mime+';base64,'+read('dist/materials/'+file).toString('base64')
}
const embed=(_,file)=>{
  const format=extname(file).slice(1)
  if(file.includes('materials/'))return 'var(--asset-'+file.split('/').pop().split('.')[0]+')'
  return 'url(data:font/'+format+';base64,'+read(resolve('dist/assets',file)).toString('base64')+')'
}
const notices=['three',...['cormorant-garamond','eb-garamond','source-sans-3','caveat'].map(f=>'@fontsource/'+f)]
  .map(name=>name+'\n'+text('node_modules/'+name+'/LICENSE')).join('\n\n')+'\n'+text('MATERIALS.md')
writeFileSync('dist/licenses.txt',notices)
const html=text('dist/index.html')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)">/,(_,file)=>'<style>'+text('dist/'+file).replace(/url\(([^)]+)\)/g,embed)+'</style>')
  .replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/,(_,file)=>`<script>
  // Use short blob URLs to stay within CSS custom property length limits.
  window.CELLAR_ASSETS={}
  for(const [key,img] of Object.entries(${JSON.stringify(assets)})){
    const raw=atob(img.slice(img.indexOf(',')+1)), bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
    const url=URL.createObjectURL(new Blob([bytes],{type:img.slice(5,img.indexOf(';'))}))
    CELLAR_ASSETS[key]=url
    document.documentElement.style.setProperty("--asset-"+key.split("/").pop().split(".")[0],"url("+url+")")
  }
  </script><script type="module">`+text('dist/'+file).replaceAll('</script','<\\/script')+'</script>')
  .replace('</body>',()=>'<template>'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>\n</body>')
writeFileSync('Coolship.html',html)
