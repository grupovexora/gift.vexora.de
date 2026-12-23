const assert=require('node:assert/strict'),handler=require('./api/gift')
process.env.ADMIN_KEY='x'.repeat(40)
process.env.RESEND_API_KEY='test'
const body={action:'send',product:'Roblox',to:'test@example.com',name:'José',code:'TEST-1234'}
let payload
global.fetch=async(url,opts)=>{
 if(opts.body)payload=JSON.parse(opts.body)
 return Response.json(opts.body?{id:'ok'}:{data:[{from:payload.from,to:payload.to,subject:payload.subject,last_event:'sent'},{from:'codigos@gift.vxra.de',to:payload.to},{from:'other'}]})
}
async function call(data={},key=process.env.ADMIN_KEY){
 const res={code:200,setHeader(){},status(n){this.code=n;return this},json(data){this.data=data}}
 await handler({headers:{authorization:'Bearer '+key,'content-type':'application/json'},method:'POST',body:{...body,...data}},res)
 return res
}
;(async()=>{
 assert.equal((await call({},'bad')).code,401)
 assert.ok((await call({action:'login'})).data.ok)
 assert.equal((await call({name:'<script>'})).code,400)
 assert.equal((await call({to:'x@y.com,z@y.com'})).code,400)
 const {catalog}=(await call({action:'login'})).data
 assert.equal(Object.keys(catalog).length,7)
 assert.equal((await call({product:'Otra'})).code,400)
 for(const [product,[url,steps,label]] of Object.entries(catalog)){
 assert.equal((await call({product})).data.id,'ok')
 assert.ok(payload.html.includes(body.code)&&payload.html.includes(product))
 assert.ok(payload.html.includes("cid:vexora") && payload.attachments[0].content_id==="vexora" && payload.attachments[0].content.length>1000)
 assert.ok(payload.html.includes(url)&&payload.html.includes(steps)&&payload.html.includes(label)&&payload.text.includes(url))
 assert.equal(payload.from,'VeXora Gift Center <noreply@gift.vxra.de>')
 assert.ok(!payload.subject.includes(body.code))
 for(const field of ["subject","text","html"])assert.equal(payload[field].includes("USA"),["Xbox","PlayStation"].includes(product))
 if(catalog[product][3]){assert.ok(payload.html.indexOf("Estados Unidos")<payload.html.indexOf(body.code));for(const [title,detail] of catalog[product][3])assert.ok(payload.html.includes(detail)&&payload.text.includes(title))}
 }
 assert.equal((await call({action:'history'})).code,400)
 const items=[{product:'Xbox',codes:['DEMO1-XXXXX-XXXXX-XXXXX-XXXXX','DEMO2-XXXXX-XXXXX-XXXXX-XXXXX']}]
 assert.equal((await call({items})).code,200)
 assert.ok(payload.subject.includes('2 códigos de Xbox')&&payload.subject.includes('USA'))
 for(const code of items[0].codes)assert.ok(payload.html.split(code).length===2&&payload.text.includes(code)&&!payload.subject.includes(code))
 assert.ok(!payload.html.includes('PlayStation'))
 assert.equal((await call({items:[...items,{product:'PlayStation',codes:['DEMO-XXXX-XXXX']}]})).code,400)
 for(const codes of [[],['ABCD','ab-cd'],['<img>'],['   '],Array.from({length:51},(_,i)=>'CODE'+i)])
 assert.equal((await call({items:[{product:'Xbox',codes}]})).code,400)
 for(const product of Object.keys(catalog)){
 const codes=Array.from({length:50},(_,i)=>'TEST-'+i)
 assert.equal((await call({items:[{product,codes}]})).code,200)
 assert.ok(payload.html.includes('CÓDIGO 50 DE 50')&&Buffer.byteLength(payload.html)<100000)
 }
 global.fetch=async()=>{throw Error()}
 assert.equal((await call()).code,502)
 console.log('OK')
})()
