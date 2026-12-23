const {compose,giftLogo}=require('../correo')
const {timingSafeEqual,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest()
const sender='noreply@gift.vxra.de'
const catalog=require('../catalog.json')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const fail=(status,error)=>res.status(status).json({error})
 const {ADMIN_KEY,RESEND_API_KEY}=process.env
 if(!ADMIN_KEY||ADMIN_KEY.length<32||!RESEND_API_KEY)return fail(503,'Revisa las variables de Vercel.')
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return fail(400,'Solicitud inválida')
 if(!timingSafeEqual(hash(req.headers.authorization||''),hash('Bearer '+ADMIN_KEY)))return fail(401,'Clave incorrecta')
 const {action,to,product,code,name}=req.body||{}
 if(action==='login')return res.json({ok:true,catalog})
 const headers={Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','User-Agent':'VeXoraGift/1.0'}
 try{
 if(req.body.items!==undefined&&(!Array.isArray(req.body.items)||req.body.items.length!==1))return fail(400,'Selecciona una sola plataforma por correo.')
 if(action!=='send'||typeof to!=='string'||!/^[-a-zA-Z0-9_+.]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(to)||to.length>254)return fail(400,'Revisa el correo.')
 let mail
 try{mail=compose(req.body.items===undefined?[{product,codes:[code]}]:req.body.items,name)}catch(e){return fail(400,e.message)}
 headers['Idempotency-Key']=hash(JSON.stringify(mail.keys.length===1 && !req.body.items?[product,code]:mail.keys)).toString('hex')
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers,body:JSON.stringify({from:'VeXora Gift Center <'+sender+'>',to:[to],subject:mail.subject,html:mail.html,text:mail.text,attachments:[{filename:'vexora.jpg',content_id:'vexora',content:giftLogo}]})})
 const data=await r.json()
 if(!r.ok||!data.id)return fail(502,r.status===409?'Posible código repetido. Revisa Resend.':'Verifica el dominio, la clave y el límite de envíos en Resend.')
 return res.json({id:data.id})
 }catch{return fail(502,'Sin confirmación. Revisa Resend antes de repetir.')}
}
