import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool, one, query, run, CATEGORIES } from '../db.js';
import { requireUser } from '../userAuth.js';
import { requireAdmin } from '../auth.js';
import { cleanBody, text, slugify } from '../sanitize.js';
import { sendMail } from '../email.js';
const r = Router();
const h = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const limit = rateLimit({windowMs: 15*60*1000, limit: 30});
const site = () => (process.env.SITE_URL || 'https://ayushonbrands.com').replace(/\/$/,'');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validImage = s => typeof s === 'string' && s.length < 2800000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s) && (()=>{const b=Buffer.from(s.split(',')[1],'base64');return (b[0]===255&&b[1]===216)||(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))||(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP');})();
function imageParts(s){const [head,data]=s.split(',');return [head.slice(5,-7),Buffer.from(data,'base64')];}
const profile = p => ({name:text(p.name,80), title:text(p.title,120), bio:text(p.bio,600), linkedin:text(p.linkedin,300), upi:text(p.upi,100), photo:p.photo||'', qr:p.qr||'', consent:p.consent===true});
const validProfile = p => p.name && p.title && p.bio && validImage(p.photo) && (!p.linkedin || /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/[^\s]+$/i.test(p.linkedin)) && (!p.upi || /^[a-z0-9._-]+@[a-z0-9.-]+$/i.test(p.upi)) && (!p.qr || validImage(p.qr)) && (!(p.upi||p.qr)||p.consent);
r.get('/contributions', requireUser, h(async(req,res)=>{
 const rows=await query('SELECT id,title,category,status,feedback,published_slug,created_at FROM contributions WHERE user_id=? ORDER BY id DESC',[req.user.id]);
 const last=await one('SELECT profile_json FROM contributions WHERE user_id=? ORDER BY id DESC LIMIT 1',[req.user.id]);
 res.json({rows,profile:last?JSON.parse(last.profile_json):{name:req.user.name}});
}));
r.post('/contributions', requireUser, limit, h(async(req,res)=>{
 const b=req.body||{}, p=profile(b.profile||{}), title=text(b.title,200), category=b.category, excerpt=text(b.excerpt,400), body=cleanBody(b.body||'');
 if(!validProfile(p)||!title||!excerpt||!CATEGORIES.includes(category)||!validImage(b.cover)||!body.replace(/<[^>]*>/g,'').trim()||b.agree!==true) return res.status(400).json({error:'Complete all required fields, upload valid images and confirm consent.'});
 const result=await run('INSERT INTO contributions(user_id,title,category,excerpt,body,cover,profile_json) VALUES(?,?,?,?,?,?,?)',[req.user.id,title,category,excerpt,body,b.cover,JSON.stringify(p)]);
 res.status(201).json({id:result.insertId});
}));
r.put('/admin/contributions/:id',requireAdmin,h(async(req,res)=>{
 const id=Number(req.params.id), current=await one('SELECT * FROM contributions WHERE id=?',[id]);
 if(!current) return res.status(404).json({error:'Submission not found'});
 if(current.status!=='pending') return res.status(409).json({error:'Only pending submissions can be edited here. Edit the published article from the Articles section.'});
 const b=req.body||{};
 let oldProfile={}; try { oldProfile=JSON.parse(current.profile_json||'{}'); } catch {}
 const incoming=b.profile||{};
 const nextProfile={...oldProfile,
   name:text(incoming.name??oldProfile.name,80),
   title:text(incoming.title??oldProfile.title,120),
   bio:text(incoming.bio??oldProfile.bio,600),
   linkedin:text(incoming.linkedin??oldProfile.linkedin,300),
   upi:text(incoming.upi??oldProfile.upi,100),
   // Keep contributor-uploaded image data and consent unchanged in this editor.
   photo:oldProfile.photo||'', qr:oldProfile.qr||'', consent:oldProfile.consent===true,
   read_time:text(b.read_time||oldProfile.read_time||'',30),
   article_slug:text(b.slug||oldProfile.article_slug||'',80)
 };
 const title=text(b.title??current.title,200), category=b.category??current.category, excerpt=text(b.excerpt??current.excerpt,400), body=cleanBody(b.body??current.body);
 if(!title||!CATEGORIES.includes(category)||!excerpt||!body.replace(/<[^>]*>/g,' ').trim()||!nextProfile.name||!nextProfile.title||!nextProfile.bio)
   return res.status(400).json({error:'Title, valid category, description, article body and author details are required.'});
 const updated=await run("UPDATE contributions SET title=?,category=?,excerpt=?,body=?,profile_json=? WHERE id=? AND status='pending'", [title,category,excerpt,body,JSON.stringify(nextProfile),id]);
 if(!updated.affectedRows) return res.status(409).json({error:'This submission is no longer pending. Refresh the submissions list.'});
 res.json({ok:true,message:'Submission updated successfully.'});
}));

r.get('/admin/contributions',requireAdmin,h(async(_req,res)=>{
 const rows=await query('SELECT c.*,u.email FROM contributions c JOIN users u ON u.id=c.user_id ORDER BY c.id DESC');
 // A malformed legacy profile must not make the entire submissions endpoint fail.
 res.json(rows.map(x=>{
   let profile={};
   try { profile=typeof x.profile_json==='string' ? JSON.parse(x.profile_json) : (x.profile_json||{}); }
   catch (e) { console.error('Invalid contributor profile JSON for submission',x.id,e.message); }
   return {...x,profile:profile&&typeof profile==='object'?profile:{},profile_json:undefined};
 }));
}));
async function notify(id){
 const c=await one('SELECT c.*,u.email FROM contributions c JOIN users u ON u.id=c.user_id WHERE c.id=?',[id]);
 if(!c||c.status!=='published') throw Error('Not published');
 const p=JSON.parse(c.profile_json), url=site()+'/post/'+encodeURIComponent(c.published_slug);
 try{
 await sendMail({to:c.email,subject:'Your article is live on AyushOnBrands!',text:`Hi ${p.name},\n\nYour article "${c.title}" has been approved and is now live.\nRead it here: ${url}\n\nTeam AyushOnBrands`,html:`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#14283d"><h2>AyushOnBrands</h2><h1>Your article is live!</h1><p>Hi ${esc(p.name)},</p><p>Your article <b>${esc(c.title)}</b> has been approved and published.</p><p><a style="background:#14283d;color:white;padding:12px 20px;display:inline-block" href="${esc(url)}">Read published article</a></p><p>Team AyushOnBrands</p></div>`});
 await run("UPDATE contributions SET mail_status='sent' WHERE id=?",[id]);
 return true;
 }catch(e){await run("UPDATE contributions SET mail_status='failed' WHERE id=?",[id]); console.error('Publication email:',e.message); return false;}
}
r.post('/admin/contributions/:id/approve',requireAdmin,h(async(req,res)=>{
 const id=Number(req.params.id), conn=await pool.getConnection(); let slug;
 try{
 await conn.beginTransaction();
 const [rows]=await conn.query('SELECT * FROM contributions WHERE id=? FOR UPDATE',[id]); const c=rows[0];
 if(!c||c.status!=='pending'){await conn.rollback();return res.status(409).json({error:'Submission is no longer pending'});}
 const p=JSON.parse(c.profile_json); slug=(slugify(p.article_slug||c.title)||'article').slice(0,75); if(!p.article_slug) slug+='-c'+id;
 const readTime=p.read_time||Math.max(1,Math.ceil(c.body.replace(/<[^>]*>/g,' ').trim().split(/\s+/).length/200))+' min read';
 async function storeImage(data){if(!data)return '';const [mime,buf]=imageParts(data);const [v]=await conn.query('INSERT INTO images(mime,data) VALUES(?,?)',[mime,buf]);return '/api/images/'+v.insertId;}
 const cover=await storeImage(c.cover), photo=await storeImage(p.photo), qr=await storeImage(p.qr);
 const [a]=await conn.query('INSERT INTO articles(slug,title,category,excerpt,image,body,custom_html,published,read_time) VALUES(?,?,?,?,?,?,0,1,?)',[slug,c.title,c.category,c.excerpt,cover,c.body,readTime]);
 await conn.query('INSERT INTO article_authors(article_id,name,title,bio,photo,linkedin,upi,qr) VALUES(?,?,?,?,?,?,?,?)',[a.insertId,p.name,p.title,p.bio,photo,p.linkedin,p.consent?p.upi:'',p.consent?qr:'']);
 await conn.query("UPDATE contributions SET status='published',published_slug=?,mail_status='pending' WHERE id=?",[slug,id]);
 await conn.commit();
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}
 const emailSent=await notify(id); res.json({ok:true,published:true,emailSent,slug});
}));
r.post('/admin/contributions/:id/reject',requireAdmin,h(async(req,res)=>{
 const v=await run("UPDATE contributions SET status='rejected',feedback=? WHERE id=? AND status='pending'",[text(req.body.feedback,1000),req.params.id]);
 if(!v.affectedRows)return res.status(409).json({error:'Not pending'});res.json({ok:true});
}));
r.post('/admin/contributions/:id/resend',requireAdmin,h(async(req,res)=>{await notify(Number(req.params.id));const c=await one('SELECT mail_status FROM contributions WHERE id=?',[req.params.id]);res.json({ok:c?.mail_status==='sent'});}));
r.get('/authors/:id',h(async(req,res)=>{const a=await one('SELECT aa.* FROM article_authors aa JOIN articles a ON a.id=aa.article_id WHERE aa.article_id=? AND a.published=1',[req.params.id]);if(!a)return res.status(404).json({error:'Not found'});res.json(a);}));
export default r;
