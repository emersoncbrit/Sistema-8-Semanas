import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:390,height:844},permissions:['notifications']})
p.setDefaultTimeout(8000)
await p.goto(process.argv[2]||'http://localhost:8077')
await p.evaluate(async()=>{await navigator.serviceWorker.ready})
await p.getByText('Continuar sem conta').click()
  await p.getByText("Plano clássico de 8 semanas").click();
await p.getByText('Pular testes e usar padrões').click()
await p.getByRole('button',{name:'Ajustes'}).click()
await p.getByText('Instalar aplicativo').waitFor()
await p.screenshot({path:'/tmp/install.png'})
const worker=p.context().serviceWorkers()[0]
await worker.evaluate(()=>self.dispatchEvent(new PushEvent('push')))
await p.waitForTimeout(500)
const titles=await p.evaluate(async()=> (await (await navigator.serviceWorker.ready).getNotifications()).map(n=>n.title))
console.log('Notificações',titles)
await p.context().setOffline(true)
await p.reload()
await p.getByText('Hoje',{exact:true}).first().waitFor()
assert.ok(await p.evaluate(()=>!!navigator.serviceWorker.controller))
console.log('Offline OK')
}finally{await b.close()}
