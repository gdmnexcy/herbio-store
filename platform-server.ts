import crypto from 'node:crypto';
import { Pool } from 'pg';

const port = Number(process.env.PORT || 3000);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for the HERBIO platform');
const db = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false });
const adminPassword = process.env.ADMIN_PASSWORD;
const ready = (async () => { const schema = await Bun.file('./db/schema.sql').text(); await db.query(schema); })();
function telegramWebhookSecret(token: string) {
  return crypto.createHmac('sha256', token).update('herbio-login-webhook-v1').digest('hex');
}
void ready.then(async () => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    const response = await fetch('https://api.telegram.org/bot'+token+'/setWebhook', {
      method:'POST', headers:{'content-type':'application/json'}, signal:AbortSignal.timeout(8000),
      body:JSON.stringify({
        url:'https://herbio-app-production.up.railway.app/api/public/telegram/webhook',
        secret_token:telegramWebhookSecret(token), allowed_updates:['message'],
      }),
    });
    if (!response.ok) console.warn('Telegram login webhook registration failed',response.status);
  } catch {
    console.warn('Telegram login webhook registration failed');
  }
});

const html = (title: string, body: string) => `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | HERBIO</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Manrope:wght@500;600;700&display=swap" rel="stylesheet"><style>:root{--f:#1f4d36;--i:#163327;--c:#f7f5ed;--s:#e6efe1;--l:#d2dfcd}*{box-sizing:border-box}body{margin:0;background:var(--c);color:var(--i);font:16px 'DM Sans',sans-serif}.bar{background:var(--f);color:#fff;padding:15px 5vw;letter-spacing:.08em;text-align:center}.admin{max-width:1180px;margin:0 auto;padding:48px 28px}.brand{font:600 28px Manrope;letter-spacing:.14em}.eyebrow{letter-spacing:.18em;font-size:12px;font-weight:700;color:#527664}.hero{padding:48px 0 35px;border-bottom:1px solid var(--l)}h1{font:600 clamp(36px,5vw,66px)/1.05 Manrope;margin:12px 0}p{line-height:1.6}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:32px 0}.card{background:#fffefa;border:1px solid var(--l);padding:24px;min-height:170px}.card h2{font:600 20px Manrope;margin:10px 0}.button{display:inline-block;background:var(--f);color:white;border:0;padding:12px 17px;font:600 14px 'DM Sans';text-decoration:none;cursor:pointer}.muted{color:#587062}input,textarea,select{width:100%;margin:5px 0 13px;padding:11px;border:1px solid var(--l);background:#fffefa;font:inherit}.panel{margin-top:30px;padding:25px;background:#fffefa;border:1px solid var(--l)}@media(max-width:700px){.grid{grid-template-columns:1fr}.admin{padding:28px 18px}}</style></head><body>${body}</body></html>`;

const adminPage = html('Адмінка', `
<div class="bar">HERBIO · КЕРУВАННЯ МАГАЗИНОМ</div>
<main class="admin">
  <div class="brand">HERBIO <span>ADMIN</span></div>
  <section class="hero compact"><p class="eyebrow">ЄДИНА CMS</p><h1>Керуйте магазином і рекламою.</h1><p class="muted">Товари, сторінки сайту й окремі рекламні лендинги — без редагування коду.</p></section>
  <nav class="tabs"><button data-tab="products" class="active">Товари</button><button data-tab="landings">Лендинги</button><button data-tab="pages">Сторінки сайту</button><button data-tab="funnel">Воронка</button></nav>
  <section class="toolbar"><button class="button" id="create">+ Додати товар</button><button class="secondary" id="refreshFunnel" type="button" hidden>Оновити статистику</button><span id="notice" class="muted" role="status"></span></section>
  <section class="panel" id="editor" style="scroll-margin-top:16px" hidden></section><section class="products" id="items"><p class="muted">Завантаження…</p></section>
</main>
<style>
.funnel-scroll{max-width:100%;overflow-x:auto}.funnel-table{border-collapse:collapse;width:100%;min-width:680px;font-variant-numeric:tabular-nums}.funnel-table th,.funnel-table td{padding:12px;text-align:left;border-bottom:1px solid var(--l)}.funnel-table small{display:block;color:#587062}.funnel-campaign-table{min-width:1080px;table-layout:fixed}.funnel-campaign-table th,.funnel-campaign-table td{overflow-wrap:anywhere}.funnel-period,.funnel-date{max-width:240px}.funnel-filters{display:flex;gap:12px 18px;align-items:end;flex-wrap:wrap}.funnel-filters label{display:grid;gap:6px}.tabs{flex-wrap:wrap}.compact{padding-bottom:16px}.tabs{display:flex;gap:8px;border-bottom:1px solid var(--l);padding-bottom:14px}.tabs button,.secondary,.danger{border:1px solid var(--f);background:#fff;color:var(--f);padding:10px 14px;border-radius:7px;font-weight:700;cursor:pointer}.tabs button.active{background:var(--f);color:#fff}.toolbar{display:flex;gap:16px;align-items:center;margin:18px 0}.products{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.product{min-width:0;background:#fff;border:1px solid var(--l);padding:20px;border-radius:12px}.product-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.product h2{margin:0;font-size:22px}.product p{margin:7px 0}.tag{padding:5px 9px;border-radius:999px;background:#e6efe1;font-size:12px;font-weight:700}.tag.off{background:#eee;color:#666}.actions{display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap}.danger{border-color:#a13a33;color:#a13a33}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.form-grid .wide{grid-column:1/-1}input,textarea,select{width:100%;padding:12px;border:1px solid var(--l);border-radius:7px;font:inherit}textarea{min-height:88px}.check{display:flex;gap:8px;align-items:center}.check input{width:auto}@media(max-width:600px){.form-grid{grid-template-columns:1fr}.product-head{flex-direction:column}.tabs{overflow:auto}}
</style>
<script src="/admin.js?v=edit-panel" defer></script>`);

const adminSession = adminPassword ? crypto.createHash('sha256').update(adminPassword).digest('hex') : '';
const sameSecret = (left: string, right: string) => {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a,b);
};
const adminClient = String.raw`window.addEventListener('error',function(event){console.error('HERBIO Admin error',event.error||event.message)});window.addEventListener('unhandledrejection',function(event){console.error('HERBIO Admin request error',event.reason)});

const items=document.getElementById('items'),editor=document.getElementById('editor'),notice=document.getElementById('notice'),create=document.getElementById('create');const refreshFunnel = document.getElementById('refreshFunnel');
const adminViewKey = 'herbio_admin_view';
let adminView = {};
try { adminView = JSON.parse(sessionStorage.getItem(adminViewKey) || '{}') || {}; } catch {}
let tab=['products','landings','pages','funnel'].includes(adminView.tab)?adminView.tab:'products',cache=[],loadVersion=0;
function rememberAdminView() {
  try { sessionStorage.setItem(adminViewKey,JSON.stringify({tab,period:funnelPeriod,date:funnelDate,landing:funnelLanding})); } catch {}
}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));const money=v=>new Intl.NumberFormat('uk-UA',{style:'currency',currency:'UAH',maximumFractionDigits:0}).format(Number(v)/100);
async function api(path,opt={}){const r=await fetch(path,{credentials:'same-origin',headers:{'content-type':'application/json'},...opt});const d=await r.json().catch(()=>null);if(!r.ok||!d)throw Error(d?.error||'Не вдалося виконати запит ('+r.status+'). Спробуйте ще раз.');return d}function msg(t,b=false){notice.textContent=t;notice.style.color=b?'#a13a33':'#1f4d36';setTimeout(()=>notice.textContent='',5000)}function cancel(){editor.hidden=true}
function productForm(p={active:true,catalog_visible:true}){editor.hidden=false;editor.innerHTML='<p class="eyebrow">'+(p.id?'РЕДАГУВАННЯ ТОВАРУ':'НОВИЙ ТОВАР')+'</p><h2>'+ (p.id?'Змінити товар':'Додати товар')+'</h2><form id="form" class="form-grid"><input name="name" required placeholder="Назва" value="'+esc(p.name)+'"><input name="category" placeholder="Категорія" value="'+esc(p.category)+'"><input name="price" required type="number" min="0" step="0.01" placeholder="Базова ціна, ₴" value="'+(p.price_kopecks==null?'':p.price_kopecks/100)+'"><input name="format" placeholder="Формат" value="'+esc(p.format)+'"><label class="wide">Фасовки та ціни <textarea name="variants" placeholder="100 г | 449">'+esc((Array.isArray(p.variants)?p.variants:[]).map(v=>v.grams+' | '+v.price).join('\n'))+'</textarea><small>Кожна фасовка з нового рядка, наприклад «100 г | 449». Перша фасовка обрана за замовчуванням. Для товару з однією фасовкою можна залишити це поле порожнім.</small></label><textarea class="wide" name="shortDescription" placeholder="Короткий опис">'+esc(p.short_description)+'</textarea><textarea class="wide" name="description" placeholder="Повний опис">'+esc(p.description)+'</textarea><input class="wide" name="note" placeholder="Примітка" value="'+esc(p.note)+'"><label class="wide">Фото товару <input name="image" type="file" accept="image/png,image/jpeg,image/webp"></label><label class="check wide"><input name="isHot" type="checkbox" '+(p.is_hot?'checked':'')+'> HOT · показувати в топ-3 на головній</label><label class="check wide"><input name="active" type="checkbox" '+(p.active?'checked':'')+'> Товар активний для замовлень</label><label class="check wide"><input name="catalogVisible" type="checkbox" '+(p.catalog_visible!==false?'checked':'')+'> Показувати у каталозі та на головній</label><div class="wide actions"><button class="button">Зберегти</button><button class="secondary" type="button" id="cancel">Скасувати</button></div></form>';document.getElementById('cancel').onclick=cancel;document.getElementById('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),body={name:f.get('name'),category:f.get('category'),price:Number(f.get('price')),format:f.get('format'),shortDescription:f.get('shortDescription'),description:f.get('description'),note:f.get('note'),variants:f.get('variants'),active:f.get('active')==='on',catalogVisible:f.get('catalogVisible')==='on',isHot:f.get('isHot')==='on'};const file=f.get('image');try{if(file&&file.name){const fd=new FormData();fd.append('file',file);const up=await fetch('/api/admin/media',{method:'POST',body:fd});const media=await up.json();if(!up.ok)throw Error(media.error||'Не вдалося завантажити фото');body.imageId=media.id}await api(p.id?'/api/admin/products/'+p.id:'/api/admin/products',{method:p.id?'PATCH':'POST',body:JSON.stringify(body)});cancel();msg('Товар збережено');load()}catch(e){msg(e.message,true)}}}
function landingForm(l={status:'draft',upsell_product_ids:[]}){editor.hidden=false;const opts=cache.products.map(p=>'<option value="'+p.id+'" '+(p.id===l.product_id?'selected':'')+'>'+esc(p.name)+'</option>').join('');const ups=cache.products.filter(p=>p.id!==l.product_id).map(p=>'<option value="'+p.id+'" '+((l.upsell_product_ids||[]).includes(p.id)?'selected':'')+'>'+esc(p.name)+'</option>').join('');editor.innerHTML='<p class="eyebrow">'+(l.id?'РЕДАГУВАННЯ ЛЕНДИНГУ':'НОВИЙ ЛЕНДИНГ')+'</p><h2>'+ (l.id?'Змінити рекламну сторінку':'Створити лендинг')+'</h2><form id="form" class="form-grid"><input name="slug" required placeholder="URL: spirulina" value="'+esc(l.slug)+'"><select name="productId"><option value="">Без товару</option>'+opts+'</select><input name="title" required placeholder="Назва в адмінці" value="'+esc(l.title)+'"><select name="status"><option value="draft" '+(l.status==='draft'?'selected':'')+'>Чернетка</option><option value="published" '+(l.status==='published'?'selected':'')+'>Опубліковано</option></select><input class="wide" name="heroTitle" required placeholder="Головний заголовок" value="'+esc(l.hero_title)+'"><div class="wide"><button class="secondary" type="button" data-page-heading>Підзаголовок</button><small> Виділіть рядок або поставте в нього курсор.</small><textarea name="heroText" placeholder="Текст під заголовком">'+esc(l.hero_text)+'</textarea></div><small class="wide">Форматування: <b>**жирний текст**</b> · <i>*курсив*</i> · новий абзац — порожній рядок.</small><label class="wide">Фото обкладинки лендингу <input name="heroImage" type="file" accept="image/png,image/jpeg,image/webp"></label><input name="ctaLabel" placeholder="Текст кнопки покупки" value="'+esc(l.cta_label||'Купити')+'"><input name="catalogCtaLabel" placeholder="Текст кнопки каталогу" value="'+esc(l.catalog_cta_label||'Переглянути каталог')+'"><label class="wide">Допродажі: оберіть до 3 товарів <select name="upsells" multiple size="4">'+ups+'</select></label><label class="wide">Оффери на лендингу <textarea name="offerCards" placeholder="Бейдж | Заголовок | Опис | Стара ціна | Акційна ціна | Текст кнопки | slug товару"></textarea><small>Один рядок — одна картка. Приклад: Вигідний набір | GREEN DUO | Спіруліна + хлорела | 1748 | 1499 | Купити набір | spirulina</small></label><input name="b1t" placeholder="Блок 1 — заголовок" value="'+esc(l.benefit_1_title)+'"><textarea name="b1x" placeholder="Блок 1 — текст">'+esc(l.benefit_1_text)+'</textarea><input name="b2t" placeholder="Блок 2 — заголовок" value="'+esc(l.benefit_2_title)+'"><textarea name="b2x" placeholder="Блок 2 — текст">'+esc(l.benefit_2_text)+'</textarea><input name="b3t" placeholder="Блок 3 — заголовок" value="'+esc(l.benefit_3_title)+'"><textarea name="b3x" placeholder="Блок 3 — текст">'+esc(l.benefit_3_text)+'</textarea><input class="wide" name="metaTitle" placeholder="Meta title" value="'+esc(l.meta_title)+'"><textarea class="wide" name="metaDescription" placeholder="Meta description">'+esc(l.meta_description)+'</textarea><div class="wide actions"><button class="button">Зберегти</button><button class="secondary" type="button" id="cancel">Скасувати</button></div></form>';bindPageHeading(editor);document.querySelector('[name="offerCards"]').value=(Array.isArray(l.offer_cards)?l.offer_cards:[]).filter(x=>x&&typeof x==='object').map(x=>[x.badge,x.title,x.text,x.oldPrice,x.price,x.cta,x.productSlug].join(' | ')).join('\n');document.getElementById('cancel').onclick=cancel;document.getElementById('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),body=Object.fromEntries(f);body.status=f.get('status')==='published'?'published':'draft';body.upsellProductIds=f.getAll('upsells').slice(0,3);body.benefit1Title=f.get('b1t');body.benefit1Text=f.get('b1x');body.benefit2Title=f.get('b2t');body.benefit2Text=f.get('b2x');body.benefit3Title=f.get('b3t');body.benefit3Text=f.get('b3x');body.offerCards=String(f.get('offerCards')||'').split(/\n+/).map(function(line){const a=line.split('|').map(function(v){return v.trim()});return {badge:a[0]||'',title:a[1]||'',text:a[2]||'',oldPrice:a[3]||'',price:a[4]||'',cta:a[5]||'Купити',productSlug:a[6]||''}}).filter(function(x){return x.title});const file=f.get('heroImage');try{if(file&&file.name){const fd=new FormData();fd.append('file',file);const up=await fetch('/api/admin/media',{method:'POST',body:fd});const media=await up.json();if(!up.ok)throw Error(media.error||'Не вдалося завантажити фото');body.heroImageId=media.id}const saved=await api(l.id?'/api/admin/landings/'+l.id:'/api/admin/landings',{method:l.id?'PATCH':'POST',body:JSON.stringify(body)});cancel();msg(saved.status==='published'?'Лендинг опубліковано: herbio.store/l/'+saved.slug:'Чернетку лендингу збережено');load()}catch(e){msg(e.message,true)}};if(l.id){appendLandingMetaForm(l);appendLandingTikTokForm(l)}}
function appendLandingMetaForm(landing) {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = '<h3>Meta Pixel та Conversions API</h3><form class="form-grid"><label>Pixel ID<input name="pixelId" required inputmode="numeric" pattern="[0-9]{5,30}" value="'+esc(landing.meta_pixel_id)+'"></label><label>Токен Conversions API<input name="token" type="password" autocomplete="new-password" placeholder="'+(landing.meta_has_token?'Токен збережено':'Вставте токен')+'"></label><label class="check wide"><input type="checkbox" name="enabled" '+(landing.meta_enabled!==false?'checked':'')+'> Увімкнути Meta для цього лендингу</label><p class="muted wide">Порожнє поле токена зберігає попередній токен для того самого Pixel ID.</p><div class="wide actions"><button class="button">Зберегти Meta</button><span role="status"></span></div></form>';
  editor.append(panel);
  const form = panel.querySelector('form');
  const status = panel.querySelector('[role="status"]');
  form.onsubmit = async event => {
    event.preventDefault();
    const fields = new FormData(form);
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = 'Зберігаємо…';
    try {
      const saved = await api('/api/admin/landings/'+landing.id+'/meta', {
        method:'PUT', body:JSON.stringify({pixelId:fields.get('pixelId'),token:fields.get('token'),enabled:fields.has('enabled')}),
      });
      Object.assign(landing, {meta_pixel_id:saved.pixel_id,meta_has_token:saved.has_token,meta_enabled:saved.enabled});
      form.elements.token.value = '';
      form.elements.token.placeholder = saved.has_token ? 'Токен збережено' : 'Вставте токен';
      status.textContent = saved.enabled ? (saved.has_token ? 'Pixel і токен збережено' : 'Pixel збережено. Додайте токен для серверних подій.') : 'Meta вимкнено';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}
function bindPageHeading(panel) {
  const input = panel.querySelector('[name="lead"], [name="heroText"]');
  panel.querySelector('[data-page-heading]').onclick = () => {
    const value = input.value;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const first = start ? value.lastIndexOf('\n', start - 1) + 1 : 0;
    const lastBreak = value.indexOf('\n', end > start ? end - 1 : start);
    const last = lastBreak === -1 ? value.length : lastBreak;
    const lines = value.slice(first, last).split('\n');
    const formatted = lines.map(line => {
      if (/^#{2,6}[ \t]/.test(line) || (!line.trim() && lines.length > 1)) return line;
      return '## ' + line.trimStart();
    }).join('\n');
    input.focus();
    input.setRangeText(formatted, first, last, 'end');
  };
}
function appendLandingTikTokForm(landing) {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = '<h3>TikTok Pixel</h3><form class="form-grid"><label class="wide">Pixel ID<input name="pixelId" pattern="[A-Za-z0-9]{10,40}" maxlength="40" autocomplete="off" value="'+esc(landing.tiktok_pixel_id)+'"></label><p class="muted wide">Подія Lead спрацьовує після прийняття замовлення. Щоб вимкнути TikTok Pixel, очистьте поле та збережіть.</p><div class="wide actions"><button class="button">Зберегти TikTok</button><span role="status"></span></div></form>';
  editor.append(panel);
  const form = panel.querySelector('form');
  const status = panel.querySelector('[role="status"]');
  form.onsubmit = async event => {
    event.preventDefault();
    const input = form.elements.namedItem('pixelId');
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = 'Зберігаємо…';
    try {
      const result = await api('/api/admin/landings/'+landing.id+'/tiktok', {
        method:'PUT', body:JSON.stringify({pixelId:input.value.trim()}),
      });
      landing.tiktok_pixel_id = result.tiktok_pixel_id;
      input.value = result.tiktok_pixel_id || '';
      status.textContent = result.tiktok_pixel_id ? 'TikTok Pixel збережено' : 'TikTok Pixel вимкнено';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}
function pageForm(p){editor.hidden=false;const c=p.content||{};editor.innerHTML='<p class="eyebrow">СТОРІНКА САЙТУ</p><h2>'+esc(p.title)+'</h2><form id="form" class="form-grid"><input class="wide" name="title" required placeholder="Назва сторінки" value="'+esc(p.title)+'"><input name="eyebrow" placeholder="Надзаголовок" value="'+esc(c.eyebrow)+'"><input name="headline" placeholder="Заголовок" value="'+esc(c.headline)+'"><div class="wide"><button class="secondary" type="button" data-page-heading>Підзаголовок</button><small> Виділіть рядок або поставте в нього курсор.</small><textarea class="wide" name="lead" placeholder="Основний текст">'+esc(c.lead)+'</textarea></div><input class="wide" name="cta" placeholder="Текст кнопки (за потреби)" value="'+esc(c.cta)+'"><div class="wide actions"><button class="button">Зберегти тексти</button><button class="secondary" type="button" id="cancel">Скасувати</button></div></form>';document.getElementById('cancel').onclick=cancel;bindPageHeading(editor);document.getElementById('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{await api('/api/admin/pages/'+p.page_key,{method:'PATCH',body:JSON.stringify({title:f.get('title'),content:{eyebrow:f.get('eyebrow'),headline:f.get('headline'),lead:f.get('lead'),cta:f.get('cta')}})});cancel();msg('Тексти сторінки збережено');load()}catch(e){msg(e.message,true)}}}
function card(x,type){if(type==='products')return '<article class="product"><div class="product-head"><div><p class="eyebrow">'+esc(x.category||'HERBIO')+'</p><h2>'+esc(x.name)+'</h2><p>'+esc(x.short_description||x.description||'Без опису')+'</p><strong>'+money(x.price_kopecks)+'</strong></div><span class="tag '+(x.active?'':'off')+'">'+(x.active?'Активний':'Вимкнений')+'</span><span class="tag '+(x.catalog_visible!==false?'':'off')+'">'+(x.catalog_visible!==false?'У каталозі':'Лише лендинги')+'</span>'+(x.is_hot?'<span class="tag">HOT</span>':'')+'</div><div class="actions"><button class="secondary" data-edit="'+x.id+'">Редагувати</button><button class="secondary" data-toggle="'+x.id+'">'+(x.active?'Сховати':'Показати')+'</button><button class="danger" data-delete="'+x.id+'">Видалити</button></div></article>';if(type==='landings')return '<article class="product"><p class="eyebrow">'+(x.status==='published'?'ОПУБЛІКОВАНО':'ЧЕРНЕТКА')+'</p><h2>'+esc(x.title)+'</h2><p>URL: /l/'+esc(x.slug)+' · Товар: '+esc(x.product_name||'не обрано')+'</p><div class="actions"><button class="secondary" data-edit="'+x.id+'">Редагувати</button>' +(x.status==='published'?'<a class="secondary" href="https://herbio.store/l/'+esc(x.slug)+'" target="_blank" rel="noopener">Відкрити</a><a class="secondary" href="https://herbio.store/l/'+esc(x.slug)+'?herbio_preview=1" target="_blank" rel="noopener">Перегляд без статистики</a>':'')+'</div></article>';return '<article class="product"><p class="eyebrow">СТОРІНКА</p><h2>'+esc(x.title)+'</h2><p>'+esc(x.content?.headline||'')+'</p><div class="actions"><button class="secondary" data-edit="'+x.page_key+'">Редагувати тексти</button></div></article>'}
let funnelPeriod = ['today','yesterday','date','7','30'].includes(adminView.period) ? adminView.period : 'today';
let funnelDate = typeof adminView.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(adminView.date) ? adminView.date : '';
let funnelLanding = typeof adminView.landing === 'string' ? adminView.landing : '';
function kyivFunnelDate(daysAgo = 0) {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const day = new Date(today+'T00:00:00Z');
  day.setUTCDate(day.getUTCDate()-daysAgo);
  return day.toISOString().slice(0,10);
}
async function loadFunnel(version) {
  create.hidden = true;
  items.textContent = 'Завантаження…';
  const today = kyivFunnelDate();
  const date = funnelPeriod === 'today' ? today : funnelPeriod === 'yesterday' ? kyivFunnelDate(1) :
    funnelPeriod === 'date' ? funnelDate || today : '';
  const path = '/api/admin/funnel?'+(date ? 'date='+encodeURIComponent(date) : 'days='+funnelPeriod);
  const [rows,campaigns,newVisitors,loads] = await Promise.all([
    api(path,{cache:'no-store'}),
    api(path+'&breakdown=campaign',{cache:'no-store'}),
    api(path+'&breakdown=new-visitors',{cache:'no-store'}),
    api(path+'&breakdown=loads',{cache:'no-store'}),
  ]);
  if (version !== loadVersion) return;
  const fmt = new Intl.NumberFormat('uk-UA',{maximumFractionDigits:1});
  const step = (count, previous) => {
    const drop = previous && previous > count ? '<small>Відсів: '+fmt.format((previous-count)*100/previous)+'%</small>' : '';
    return '<td>'+fmt.format(count)+drop+'</td>';
  };
  const cells = row => step(row.views,0)+step(row.buy_clicks,row.views)+step(row.checkouts,row.buy_clicks)+
    step(row.orders,row.checkouts)+'<td>'+(row.views?fmt.format(row.orders*100/row.views)+'%':'—')+'</td>';
  const landingCell = row => '<th scope="row">'+esc(row.title)+'<small>/l/'+esc(row.slug)+'</small></th>';
  const loadsBySlug = new Map(loads.map(row=>[row.slug,row.loads]));
  const body = rows.map(row => '<tr>'+landingCell(row)+'<td>'+fmt.format(loadsBySlug.get(row.slug)||0)+'</td>'+cells(row)+'</tr>').join('');
  if (funnelLanding && !rows.some(row=>row.slug === funnelLanding)) funnelLanding = '';
  const campaignRows = () => campaigns.filter(row => !funnelLanding || row.slug === funnelLanding).map(row =>
    '<tr>'+landingCell(row)+'<td>'+esc(row.attribution?.campaign||(row.attribution?.adset||row.attribution?.ad?'—':'Джерело не визначено'))+
    '</td><td>'+esc(row.attribution?.adset||'—')+'</td><td>'+esc(row.attribution?.ad||'—')+'</td>'+cells(row)+'</tr>'
  ).join('') || '<tr><td colspan="9">Даних за цей період ще немає.</td></tr>';
  items.innerHTML = '<section class="product"><h2>Воронка лендингів</h2>'+
    '<div class="funnel-filters"><label>Період<select class="funnel-period" data-funnel-period><option value="today">Сьогодні</option><option value="yesterday">Вчора</option><option value="date">Обрана дата</option><option value="7">Останні 7 днів</option><option value="30">Останні 30 днів</option></select></label>'+
    '<label>Дата<input type="date" class="funnel-date" data-funnel-date max="'+esc(today)+'" value="'+esc(date)+'"></label></div>'+
    '<p><strong>Нові відвідувачі всього сайту: '+fmt.format(newVisitors.count)+'</strong></p>'+
    '<p class="muted">Перший зафіксований візит браузера після згоди на аналітику. Дані накопичуються з моменту запуску лічильника.</p>'+
    '<p class="muted">«Усі відкриття» включають повторні завантаження лендингу. Для цього показника згода, cookies та пікселі не потрібні.</p>'+
    '<p class="muted">Перегляд лендингу зараховується один раз на браузер і лендинг за день (Київ), якщо відвідувач дозволив аналітику. Наступні дії зараховуються до дня заходу. У звітах за кілька днів денні перегляди підсумовуються.</p>'+
    '<div class="funnel-scroll"><table class="funnel-table"><thead><tr><th>Лендинг</th><th>Усі відкриття</th><th>Унікальні перегляди</th><th>Почали покупку</th><th>Відкрили оформлення</th><th>Замовили</th><th>Конверсія</th></tr></thead><tbody>'+body+'</tbody></table></div></section>'+
    '<section class="product"><h2>Кампанії та оголошення</h2><label>Лендинг <select class="funnel-period" data-funnel-landing><option value="">Усі лендинги</option>'+
    rows.map(row=>'<option value="'+esc(row.slug)+'">'+esc(row.title)+'</option>').join('')+'</select></label>'+
    '<div class="funnel-scroll"><table class="funnel-table funnel-campaign-table"><thead><tr><th>Лендинг</th><th>Кампанія</th><th>Група оголошень</th><th>Оголошення</th><th>Унікальні перегляди</th><th>Почали покупку</th><th>Відкрили оформлення</th><th>Замовили</th><th>Конверсія</th></tr></thead><tbody data-funnel-campaigns>'+campaignRows()+'</tbody></table></div></section>';
  const landing = items.querySelector('[data-funnel-landing]');
  landing.value = funnelLanding;
  landing.onchange = () => {
    funnelLanding = landing.value;
    rememberAdminView();
    items.querySelector('[data-funnel-campaigns]').innerHTML = campaignRows();
  };
  const select = items.querySelector('[data-funnel-period]');
  const dateInput = items.querySelector('[data-funnel-date]');
  select.value = funnelPeriod;
  select.onchange = () => {
    if (select.value === 'date') funnelDate = dateInput.value || today;
    funnelPeriod = select.value;
    rememberAdminView();
    load();
  };
  dateInput.onchange = () => {
    if (!dateInput.value || !dateInput.validity.valid) return;
    funnelDate = dateInput.value;
    funnelPeriod = 'date';
    rememberAdminView();
    load();
  };
}
function revealEditor() {
  const heading = editor.querySelector('h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  editor.scrollIntoView({block:'start'});
}

function currentList() {
  return tab === 'landings' ? cache.list : cache;
}

items.addEventListener('click', async event => {
  const button = event.target.closest('button[data-edit], button[data-toggle], button[data-delete]');
  if (!button || !items.contains(button)) return;
  const {edit, toggle, delete: remove} = button.dataset;
  const entry = currentList().find(row => row[tab === 'pages' ? 'page_key' : 'id'] === (edit ?? toggle ?? remove));
  if (!entry) return;
  try {
    if (edit !== undefined) {
      if (tab === 'products') productForm(entry);
      else if (tab === 'landings') landingForm(entry);
      else pageForm(entry);
      revealEditor();
      return;
    }
    if (remove !== undefined && !confirm('Видалити «'+entry.name+'» назавжди?')) return;
    const version = loadVersion;
    button.disabled = true;
    const path = '/api/admin/products/'+entry.id;
    if (remove !== undefined) {
      await api(path,{method:'DELETE'});
      msg('Товар видалено');
    } else {
      await api(path,{method:'PATCH',body:JSON.stringify({active:!entry.active})});
      msg(entry.active?'Товар приховано':'Товар показано');
    }
    if (version === loadVersion) await load({keepEditor:true});
  } catch (error) {
    msg(error.message,true);
  } finally {
    button.disabled = false;
  }
});

async function load({keepEditor=false,refresh=false} = {}) {
  const version = ++loadVersion;
  const section = tab;
  if (!keepEditor) cancel();
  create.hidden = section === 'funnel';
  refreshFunnel.hidden = section !== 'funnel';
  refreshFunnel.disabled = true;
  create.disabled = true;
  items.textContent = 'Завантаження…';
  try {
    if (section === 'funnel') {
      await loadFunnel(version);
      if (refresh && version === loadVersion) msg('Статистику оновлено');
      return;
    }
    let result;
    if (section === 'landings') {
      const [list, products] = await Promise.all([api('/api/admin/landings'),api('/api/admin/products')]);
      result = {list,products};
    } else {
      result = await api('/api/admin/'+section);
    }
    if (version !== loadVersion) return;
    cache = result;
    create.textContent = section === 'products' ? '+ Додати товар' : section === 'landings' ? '+ Створити лендинг' : 'Редагуйте картки нижче';
    create.disabled = section === 'pages';
    items.innerHTML = currentList().map(entry=>card(entry,section)).join('') || '<p class="muted">Поки що порожньо.</p>';
  } catch (error) {
    if (version !== loadVersion) return;
    items.innerHTML = '<p class="muted">Не вдалося завантажити дані.</p>';
    msg(error.message,true);
  } finally {
    if (version === loadVersion) refreshFunnel.disabled = false;
  }
}
refreshFunnel.onclick=()=>{if(tab==='funnel')load({refresh:true});};
create.onclick=()=>{
  if (tab === 'products') productForm();
  else if (tab === 'landings') landingForm();
  else return;
  revealEditor();
};
const tabs = document.querySelectorAll('[data-tab]');
function showActiveTab() {
  tabs.forEach(button=>button.classList.toggle('active',button.dataset.tab===tab));
}
tabs.forEach(button=>button.onclick=()=>{
  tab=button.dataset.tab;
  rememberAdminView();
  showActiveTab();
  load();
});
showActiveTab();
load();
`;

const requireAdmin = (request: Request) => {
  const auth = request.headers.get('authorization') || '';
  const encoded = auth.match(/^Basic\s+(.+)$/i)?.[1];
  const token = encoded ? Buffer.from(encoded, 'base64').toString('utf8').split(':').slice(1).join(':') : auth.replace(/^Bearer\s+/i, '');
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)herbio_admin=([^;]+)/)?.[1] || '';
  return Boolean(adminPassword && ((token && sameSecret(token, adminPassword)) || (cookie && adminSession && sameSecret(cookie, adminSession))));
};
const json = (data: unknown, status = 200) => Response.json(data, { status });
const escape = (value: unknown) => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]!));
const landingMarkup = (landing: any, product: any, pixelId?: string) => html(landing.meta_title || landing.title, `<div class="bar">Безкоштовна доставка від 2 000 ₴ · Турбота — у вашому ритмі</div><main class="admin"><div class="brand">HERBIO</div><section class="hero"><p class="eyebrow">НАТУРАЛЬНИЙ WELLNESS</p><h1>${escape(landing.hero_title)}</h1><p class="muted">${escape(landing.hero_text)}</p><a class="button" href="#buy">${escape(landing.cta_label || 'Купити')}</a></section><section class="grid"><article class="card">${product?.image_id ? `<img src="/media/${escape(product.image_id)}" alt="${escape(product?.name || landing.title)}" style="width:100%;max-height:340px;object-fit:cover;border-radius:10px;margin-bottom:16px">` : ''}<p class="eyebrow">${escape(product?.category || 'HERBIO')}</p><h2>${escape(product?.name || landing.title)}</h2><p>${escape(product?.short_description || product?.description || '')}</p><p><strong>${product ? `${Number(product.price_kopecks / 100).toLocaleString('uk-UA')} ₴` : ''}</strong></p><button class="button" id="buy">${escape(landing.cta_label || 'Купити')}</button></article><article class="card"><p class="eyebrow">ПРОЗОРО</p><h2>Формула для вашого ритму</h2><p>Склад, формат та спосіб використання редагуються в адмінці.</p></article><article class="card"><p class="eyebrow">ДОСТАВКА</p><h2>Дбайливо до ваших дверей</h2><p>Безкоштовна доставка для замовлень від 2 000 ₴.</p></article></section></main>${pixelId ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${escape(pixelId)}');fbq('track','PageView');fbq('track','ViewContent',{content_ids:['${escape(product?.slug || '')}'],content_type:'product',currency:'UAH',value:${Number(product?.price_kopecks || 0) / 100}});</script>` : ''}`);


let googleTokenCache:{token:string,expiresAt:number}|null=null;
const b64url=(value:string|Buffer)=>Buffer.from(value).toString('base64url');
async function googleAccessToken(){if(googleTokenCache&&googleTokenCache.expiresAt>Date.now()+60000)return googleTokenCache.token;const raw=process.env.GOOGLE_SERVICE_ACCOUNT_JSON||'';if(!raw)throw new Error('Google Sheets не налаштовано');const key=JSON.parse(raw);const now=Math.floor(Date.now()/1000);const claim={iss:key.client_email,scope:'https://www.googleapis.com/auth/spreadsheets',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600};const unsigned=b64url(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64url(JSON.stringify(claim));const signer=crypto.createSign('RSA-SHA256');signer.update(unsigned);signer.end();const assertion=unsigned+'.'+signer.sign(key.private_key).toString('base64url');const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});const data:any=await response.json();if(!response.ok)throw new Error(data.error_description||'Не вдалося авторизувати Google Sheets');googleTokenCache={token:data.access_token,expiresAt:Date.now()+Math.max(60,Number(data.expires_in||3600)-60)*1000};return googleTokenCache.token}
async function appendOrderToSheet(input:{publicId:string;customer:any;city:string;branch:string;contact:string;source:string;landing:string;items:any[];total:number;discount:number;createdAt:Date;attribution:AdAttribution}){const sheetId=process.env.GOOGLE_SHEETS_SPREADSHEET_ID||'';if(!sheetId)return;const token=await googleAccessToken();const when=input.createdAt.toLocaleString('uk-UA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});const [date,time]=when.split(', ');const normal=input.items.filter((x:any)=>!x.isUpsell),upsells=input.items.filter((x:any)=>x.isUpsell);const format=(list:any[])=>list.map((x:any)=>x.name+' × '+x.quantity).join('; ');const itemText=format(normal),upsellText=format(upsells);const row=[date||'',time||'',input.publicId,input.customer.fullName||'',input.customer.phone||'',(input.city?input.city+', ':'')+input.branch,input.contact,input.source,input.landing||'',itemText,'',upsellText,String(input.items.reduce((sum:number,x:any)=>sum+x.quantity,0)),String(input.total/100),input.total>=200000?'Так':'Ні','new',input.discount ? 'Instagram −10%: '+(input.discount/100)+' ₴' : '',input.attribution.campaign||'',input.attribution.adset||'',input.attribution.ad||''];const response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sheetId)+'/values/'+encodeURIComponent('Лист1!A:T')+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({values:[row]})});if(!response.ok)throw new Error('Google Sheets повернув '+response.status)}
async function sendOrderToTelegram(input:{publicId:string;customer:any;city:string;branch:string;contact:string;items:any[];total:number;discount:number}){const token=process.env.TELEGRAM_ORDERS_BOT_TOKEN||'';if(!token)return;const chatId=(process.env.TELEGRAM_ORDERS_CHAT_ID||'').trim();if(!/^-?\d{1,20}$/.test(chatId))return;const normal=input.items.filter((x:any)=>!x.isUpsell),upsells=input.items.filter((x:any)=>x.isUpsell);const lines=(list:any[])=>list.length?list.map((x:any)=>'• '+x.name+' × '+x.quantity).join('\n'):'—';const sum=(list:any[])=>list.reduce((n:number,x:any)=>n+Number(x.amount||0),0);const delivery=input.city?(input.city+', '+input.branch):input.branch;const free=input.total>=200000?'✅ Так':'❌ Ні';const money=(n:number)=>(n/100).toLocaleString('uk-UA')+' ₴';const text=['🛍 Нове замовлення '+input.publicId,'','👤 ФІО: '+(input.customer.fullName||'—'),'📞 Номер: '+(input.customer.phone||'—'),'💬 Спосіб зв’язку: '+(input.contact||'—'),'','📦 Замовлення:',lines(normal),'💰 Сума: '+money(sum(normal)),'','➕ Допродажі:',lines(upsells),'💰 Сума допродажів: '+money(sum(upsells)),'',...(input.discount?['🏷 Instagram −10%: '+money(input.discount)]:[]),'💳 Всього: '+money(input.total),'🚚 Доставка: '+(delivery||'—'),'🎁 Безкоштовна доставка: '+free].join('\n');const deliveryResponse=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chatId,text}),signal:AbortSignal.timeout(5000)});if(!deliveryResponse.ok)console.warn('Telegram order notification rejected',deliveryResponse.status);}
const tokenHash = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const funnelVisitPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type AdAttribution = Partial<Record<'campaign'|'adset'|'ad',string>>;
function cleanAdAttribution(input: unknown): AdAttribution {
  if (!input || typeof input !== 'object') return {};
  const fields = input as Record<string,unknown>;
  const result: AdAttribution = {};
  for (const key of ['campaign','adset','ad'] as const) {
    const raw = fields[key];
    if (typeof raw !== 'string') continue;
    const name = Array.from(raw.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim()).slice(0,180).join('');
    if (name && !name.startsWith('{{')) result[key] = name;
  }
  return result;
}
const mergeFunnelStage = "stage=GREATEST(landing_funnel_sessions.stage,EXCLUDED.stage), attribution=CASE WHEN landing_funnel_sessions.attribution='{}'::jsonb THEN EXCLUDED.attribution ELSE landing_funnel_sessions.attribution END";
const contactOptions = new Set(['Telegram','Viber','WhatsApp','Телефонний дзвінок']);
function requestAddress(request: Request) {
  const forwarded = (request.headers.get('x-forwarded-for') || '').split(',').pop()?.trim();
  return request.headers.get('x-herbio-client-address') || request.headers.get('x-real-ip') || forwarded || 'unknown';
}
async function allowRequest(scope: string, key: string, limit: number, windowSeconds: number) {
  const digest = crypto.createHmac('sha256',adminPassword || process.env.DATABASE_URL!)
    .update(scope + ':' + key.slice(0,300)).digest('hex');
  const bucket = Math.floor(Date.now()/1000/windowSeconds);
  const { rows } = await db.query(
    'INSERT INTO security_rate_limits(digest,bucket,hits,expires_at) VALUES($1,$2,1,now()+($4::int * interval \'2 seconds\')) ON CONFLICT (digest,bucket) DO UPDATE SET hits=security_rate_limits.hits+1 WHERE security_rate_limits.hits<$3 RETURNING hits',
    [digest,bucket,limit,windowSeconds],
  );
  if (Math.random() < 0.01) void db.query('DELETE FROM security_rate_limits WHERE expires_at<now()').catch(()=>{});
  return rows.length > 0;
}
const tooManyRequests = () => Response.json({error:'Забагато спроб. Спробуйте пізніше.'},{status:429,headers:{'retry-after':'300'}});

const instagramDiscount = {
  businessId: process.env.INSTAGRAM_BUSINESS_ID || '',
  accessToken: process.env.INSTAGRAM_ACCESS_TOKEN || '',
  appSecret: process.env.INSTAGRAM_APP_SECRET || '',
  verifyToken: process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN || '',
};
const instagramDiscountEnabled = process.env.INSTAGRAM_DISCOUNT_ENABLED === 'true' &&
  /^\d{1,30}$/.test(instagramDiscount.businessId) &&
  Boolean(instagramDiscount.accessToken && instagramDiscount.appSecret && instagramDiscount.verifyToken);
const instagramSessionPattern = /^[a-f0-9]{64}$/;
const instagramSenderHash = (id: string) => tokenHash('herbio-instagram-discount:' + id);
const promoJson = (data: unknown, status = 200) => Response.json(data, {status, headers:{'cache-control':'no-store'}});

async function handleInstagramWebhook(request: Request, url: URL) {
  if (request.method === 'GET') {
    const token = url.searchParams.get('hub.verify_token') || '';
    const challenge = url.searchParams.get('hub.challenge') || '';
    if (!instagramDiscount.verifyToken || !sameSecret(token, instagramDiscount.verifyToken) ||
        url.searchParams.get('hub.mode') !== 'subscribe' || !/^\d{1,80}$/.test(challenge)) return new Response(null,{status:403});
    return new Response(challenge,{headers:{'content-type':'text/plain; charset=utf-8'}});
  }
  if (request.method !== 'POST') return new Response(null,{status:405});
  if (!instagramDiscount.appSecret) return new Response(null,{status:403});
  if (Number(request.headers.get('content-length') || 0)>131072) return new Response(null,{status:413});
  const raw = Buffer.from(await request.arrayBuffer());
  if (raw.length > 131072) return new Response(null,{status:413});
  const expected = 'sha256=' + crypto.createHmac('sha256',instagramDiscount.appSecret).update(raw).digest('hex');
  if (!sameSecret(request.headers.get('x-hub-signature-256') || '',expected)) return new Response(null,{status:403});
  if (!instagramDiscountEnabled) return new Response(null,{status:200});
  let data;
  try { data = JSON.parse(raw.toString('utf8')); } catch { return new Response(null,{status:400}); }
  if (data?.object !== 'instagram' || !Array.isArray(data.entry)) return new Response(null,{status:200});
  for (const entry of data.entry) {
    if (entry?.id !== instagramDiscount.businessId || !Array.isArray(entry.messaging)) continue;
    for (const event of entry.messaging) {
      const sender = event?.sender?.id;
      if (typeof sender !== 'string' || !/^\d{1,30}$/.test(sender) || event?.recipient?.id !== instagramDiscount.businessId ||
          event.message?.is_echo || sender === instagramDiscount.businessId) continue;
      const ref = event.referral?.ref ?? event.message?.referral?.ref ?? event.postback?.referral?.ref;
      const text = typeof event.message?.text === 'string' ? event.message.text.trim() : '';
      const code = (typeof ref === 'string' && /^HERBIO-[0-9A-F]{12}$/.test(ref) ? ref :
        text.match(/^(?:Хочу отримати знижку 10%\. Мій код: )?(HERBIO-[0-9A-F]{12})$/i)?.[1])?.toUpperCase();
      if (!code) continue;
      await db.query(
        'UPDATE instagram_discount_challenges SET instagram_sender=$2 WHERE code=$1 AND instagram_sender IS NULL AND expires_at>now()',
        [code,sender],
      );
    }
  }
  return new Response(null,{status:200});
}

async function checkInstagramDiscount(sessionHash: string) {
  const {rows:[claim]} = await db.query(
    'SELECT instagram_sender FROM instagram_discount_challenges WHERE session_hash=$1 AND expires_at>now()',
    [sessionHash],
  );
  if (!claim) return promoJson({status:'expired'});
  if (!claim.instagram_sender) return promoJson({status:'awaiting_message'});
  const sender = claim.instagram_sender;
  const used = await db.query('SELECT 1 FROM instagram_discount_redemptions WHERE sender_hash=$1',[instagramSenderHash(sender)]);
  if (used.rowCount) return promoJson({status:'used'});
  try {
    const url = new URL('https://graph.instagram.com/v27.0/'+sender);
    url.searchParams.set('fields','is_user_follow_business');
    const response = await fetch(url,{headers:{authorization:'Bearer '+instagramDiscount.accessToken},signal:AbortSignal.timeout(4500)});
    const profile = await response.json();
    if (!response.ok || typeof profile.is_user_follow_business !== 'boolean') return promoJson({status:'unavailable'},503);
    if (!profile.is_user_follow_business) {
      await db.query('UPDATE instagram_discount_challenges SET verified_at=NULL WHERE session_hash=$1',[sessionHash]);
      return promoJson({status:'not_following'});
    }
    const result = await db.query('UPDATE instagram_discount_challenges SET verified_at=now() WHERE session_hash=$1 AND expires_at>now()',[sessionHash]);
    return promoJson({status:result.rowCount?'verified':'expired'});
  } catch {
    return promoJson({status:'unavailable'},503);
  }
}

const loyaltyRate = (kopecks: number) => kopecks >= 5000000 ? 5 : kopecks >= 2500000 ? 4 : kopecks >= 1000000 ? 3 : kopecks >= 500000 ? 2 : kopecks >= 100000 ? 1 : 0;
async function currentCustomer(request: Request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const { rows } = await db.query('SELECT c.* FROM auth_sessions s JOIN customers c ON c.id=s.customer_id WHERE s.token_hash=$1 AND s.expires_at>now()', [tokenHash(token)]);
  if (!rows[0]) return null;
  await db.query('UPDATE auth_sessions SET last_seen_at=now() WHERE token_hash=$1', [tokenHash(token)]);
  return rows[0];
}
async function createCustomerSession(customerId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO auth_sessions(customer_id,token_hash,expires_at) VALUES($1,$2,now()+interval \'30 days\')', [customerId, tokenHash(token)]);
  return token;
}
async function customerSummary(customerId: string) {
  const customer = (await db.query('SELECT * FROM customers WHERE id=$1', [customerId])).rows[0];
  if (!customer) return null;
  const spend = Number((await db.query("SELECT COALESCE(SUM(total_kopecks),0) AS total FROM orders WHERE customer_id=$1 AND status<>\'cancelled\'", [customerId])).rows[0].total || 0);
  return { id:customer.id, name:customer.name, email:customer.email, emailVerified:Boolean(customer.email_verified_at), phone:customer.phone, telegramUsername:customer.telegram_username, telegramUserId:customer.telegram_user_id, novaPoshtaCity:customer.nova_poshta_city, novaPoshtaCityRef:customer.nova_poshta_city_ref, novaPoshtaBranch:customer.nova_poshta_branch, totalSpent:Math.round(spend/100), loyaltyRate:loyaltyRate(spend), nextThreshold:[100000,500000,1000000,2500000,5000000].find(x=>spend<x) ? Math.round(([100000,500000,1000000,2500000,5000000].find(x=>spend<x)!-spend)/100) : null };
}
function telegramFromMiniApp(initData: string) {
  const params = new URLSearchParams(initData); const hash = params.get('hash') || ''; params.delete('hash');
  const token = process.env.TELEGRAM_BOT_TOKEN || ''; if (!token || !hash) return null;
  const authDate = Number(params.get('auth_date') || 0); if (!authDate || Date.now()/1000-authDate > 86400) return null;
  const check = Array.from(params.entries()).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');
  const secret = crypto.createHmac('sha256','WebAppData').update(token).digest();
  const actual = crypto.createHmac('sha256',secret).update(check).digest('hex');
  if (actual.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(actual),Buffer.from(hash))) return null;
  try { return JSON.parse(params.get('user') || '{}'); } catch { return null; }
}
function telegramFromWidget(body: any) {
  const token = process.env.TELEGRAM_BOT_TOKEN || ''; const hash=String(body.hash || ''); if (!token || !hash) return null;
  const authDate=Number(body.auth_date||0); if(!authDate || Date.now()/1000-authDate>86400) return null;
  const check=Object.entries(body).filter(([k])=>k!=='hash').sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+String(v)).join('\n');
  const secret=crypto.createHash('sha256').update(token).digest();
  const actual=crypto.createHmac('sha256',secret).update(check).digest('hex');
  if(actual.length!==hash.length || !crypto.timingSafeEqual(Buffer.from(actual),Buffer.from(hash)))return null;
  return body;
}
async function upsertTelegramCustomer(user: any) {
  if (!user?.id) return null;
  const name=[user.first_name,user.last_name].filter(Boolean).join(' ');
  const { rows }=await db.query('INSERT INTO customers(telegram_user_id,telegram_username,name,updated_at) VALUES($1,$2,$3,now()) ON CONFLICT(telegram_user_id) DO UPDATE SET telegram_username=EXCLUDED.telegram_username,name=COALESCE(NULLIF(EXCLUDED.name,\'\'),customers.name),updated_at=now() RETURNING *',[Number(user.id),user.username||null,name||null]);
  return rows[0];
}

function metaTokenKey(version: string) {
  const secret = version === 'key' ? process.env.META_TOKEN_ENCRYPTION_KEY : adminPassword;
  if (!secret) throw Error('Missing Meta encryption key');
  return crypto.createHash('sha256').update('herbio-meta-token:').update(secret).digest();
}
function encryptMetaToken(token: string) {
  const version = process.env.META_TOKEN_ENCRYPTION_KEY ? 'key' : 'admin';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', metaTokenKey(version), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return [version, iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
}
function decryptMetaToken(stored: string) {
  const [version, iv, tag, encrypted] = stored.split('.');
  if (!['key', 'admin'].includes(version) || !iv || !tag || !encrypted) throw Error('Invalid Meta token format');
  const decipher = crypto.createDecipheriv('aes-256-gcm', metaTokenKey(version), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
}
async function postMetaEvent(integration: any, event: object, testEventCode?: string) {
  const url = 'https://graph.facebook.com/v25.0/' + encodeURIComponent(integration.pixel_id) + '/events';
  const token = decryptMetaToken(integration.capi_token_encrypted);
  const body = new FormData();
  body.set('access_token',token);
  body.set('data',JSON.stringify([event]));
  if (testEventCode) body.set('test_event_code',testEventCode);
  const response = await fetch(url,{method:'POST',body,signal:AbortSignal.timeout(3500)});
  const result: any = await response.json().catch(() => null);
  let pixelReadStatus;
  if (testEventCode && !response.ok) {
    try {
      const readUrl = 'https://graph.facebook.com/v25.0/' + encodeURIComponent(integration.pixel_id) + '?fields=id';
      const read = await fetch(readUrl,{headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(2500)});
      pixelReadStatus = read.status;
    } catch {}
  }
  return {
    pixelReadStatus,
    accepted: response.ok && result?.events_received > 0,
    status:response.status,
    eventsReceived: Number(result?.events_received || 0),
    code:result?.error?.code,
    subcode:result?.error?.error_subcode,
    traceId:result?.fbtrace_id || result?.error?.fbtrace_id,
  };
}

async function sendMetaEvent(integration: any, event: {event_name: string}) {
  const result = await postMetaEvent(integration,event);
  if (!result.accepted) {
    console.warn('Meta event rejected', {event:event.event_name,status:result.status,code:result.code,subcode:result.subcode});
  }
  return result.accepted;
}

function parseVariants(text: unknown) {
  if (typeof text !== 'string' || text.length > 3500) return null;
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length > 12) return null;
  const variants = [];
  for (const line of lines) {
    const fields = line.split('|').map(field => field.trim());
    const [grams, rawPrice] = fields;
    if (fields.length !== 2 || !grams || grams.length > 80 || !/^\d{1,7}(?:[.,]\d{1,2})?$/.test(rawPrice)) return null;
    const id = crypto.createHash('sha256').update(grams.toLowerCase()).digest('hex').slice(0,16);
    const price = Number(rawPrice.replace(',','.'));
    if (price <= 0 || variants.some(variant => variant.id === id)) return null;
    variants.push({ id, name: grams, grams, price });
  }
  return variants;
}

async function createProduct(body: any) {
  const slug = String(body.slug || body.name || '').toLowerCase().trim().replace(/[^a-z0-9а-яіїєґ]+/gi, '-').replace(/^-|-$/g, '');
  const { rows } = await db.query('INSERT INTO products(slug,name,category,short_description,description,format,note,price_kopecks,image_id,is_hot,catalog_visible,variants,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *', [slug, body.name, body.category, body.shortDescription || '', body.description || '', body.format || '', body.note || '', Math.round(Number(body.price || 0) * 100), body.imageId || null, Boolean(body.isHot), body.catalogVisible !== false,JSON.stringify(body.variants || []),body.active !== false]);
  return rows[0];
}

Bun.serve({ port, async fetch(request) {
  await ready;
  const url = new URL(request.url);
  if (url.pathname === '/api/instagram/webhook') return handleInstagramWebhook(request,url);
  if (url.pathname === '/api/public/instagram-promo') {
    if (request.method === 'GET') return promoJson({enabled:instagramDiscountEnabled});
    if (request.method !== 'POST') return new Response(null,{status:405});
    if (!instagramDiscountEnabled) return promoJson({status:'unavailable'},503);
    if (Number(request.headers.get('content-length') || 0)>256) return promoJson({status:'invalid'},413);
    const raw = await request.text();
    if (raw.length > 256) return promoJson({status:'invalid'},400);
    let body;
    try { body = JSON.parse(raw); } catch { return promoJson({status:'invalid'},400); }
    if (body?.action === 'start') {
      if (!await allowRequest('instagram-start-ip',requestAddress(request),12,900)) return tooManyRequests();
      const code = 'HERBIO-' + crypto.randomBytes(6).toString('hex').toUpperCase();
      const session = crypto.randomBytes(32).toString('hex');
      await db.query('DELETE FROM instagram_discount_challenges WHERE expires_at<=now()');
      await db.query(
        "INSERT INTO instagram_discount_challenges(code,session_hash,expires_at) VALUES($1,$2,now()+interval '30 minutes')",
        [code,tokenHash(session)],
      );
      return promoJson({session,code});
    }
    const session = body?.session;
    if (body?.action !== 'check' || typeof session !== 'string' || !instagramSessionPattern.test(session)) return promoJson({status:'invalid'},400);
    const sessionHash = tokenHash(session);
    if (!await allowRequest('instagram-check',sessionHash,16,300) || !await allowRequest('instagram-check-ip',requestAddress(request),60,300)) return tooManyRequests();
    return checkInstagramDiscount(sessionHash);
  }
  if (url.pathname === '/health') return new Response('ok');
  const mediaMatch = url.pathname.match(/^\/media\/([0-9a-f-]+)$/);
  if (mediaMatch && request.method === 'GET') {
    const { rows } = await db.query('SELECT content_type, bytes FROM media_assets WHERE id=$1', [mediaMatch[1]]);
    if (!rows[0]) return new Response('Not found', { status: 404 });
    return new Response(rows[0].bytes, { headers: { 'content-type': rows[0].content_type, 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  if (url.pathname === '/api/public/products' && request.method === 'GET') {
    const { rows } = await db.query('SELECT * FROM products WHERE active=true AND catalog_visible=true ORDER BY created_at ASC');
    return json(rows.map(p => ({ id:p.id, slug:p.slug, name:p.name, category:p.category, short_description:p.short_description, description:p.description, format:p.format, note:p.note, price:p.price_kopecks/100, variants:p.variants, is_hot:p.is_hot, image_url:p.image_id ? 'https://herbio-app-production.up.railway.app/media/' + p.image_id : null })));
  }
  const publicPageMatch = url.pathname.match(/^\/api\/public\/pages\/([a-z-]+)$/);
  if (publicPageMatch && request.method === 'GET') {
    const { rows } = await db.query('SELECT page_key,title,content,updated_at FROM content_pages WHERE page_key=$1', [publicPageMatch[1]]);
    if (!rows[0]) return json({ error: 'Not found' }, 404);
    return json(rows[0]);
  }
  if (url.pathname === '/api/public/landing-slugs' && request.method === 'GET') {
    const {rows}=await db.query("SELECT slug FROM landing_pages WHERE status='published' ORDER BY slug");
    return json(rows.map(row=>row.slug));
  }
  const publicLandingMatch = url.pathname.match(/^\/api\/public\/landings\/([a-z0-9-]+)$/);
  if (publicLandingMatch && request.method === 'GET') {
    const { rows } = await db.query('SELECT * FROM landing_pages WHERE slug=$1 AND status=$2', [publicLandingMatch[1], 'published']);
    const landing = rows[0];
    if (!landing) return json({ error: 'Not found' }, 404);
    const pixel = (await db.query('SELECT pixel_id FROM meta_integrations WHERE landing_id=$1 AND enabled=true', [landing.id])).rows[0];
    const product = landing.product_id ? (await db.query('SELECT * FROM products WHERE id=$1', [landing.product_id])).rows[0] : null;
    const upsells = landing.upsell_product_ids?.length ? (await db.query('SELECT * FROM products WHERE id = ANY($1::uuid[]) AND active=true', [landing.upsell_product_ids])).rows : [];
    const productData = product ? { ...product, price: product.price_kopecks/100, image_url: product.image_id ? 'https://herbio-app-production.up.railway.app/media/' + product.image_id : null } : null;
    const upsellData = upsells.map(p => ({ ...p, price:p.price_kopecks/100, image_url:p.image_id ? 'https://herbio-app-production.up.railway.app/media/' + p.image_id : null }));
    return json({ landing:{...landing, offer_cards:Array.isArray(landing.offer_cards)?landing.offer_cards:[], hero_image_url:landing.hero_image_id ? 'https://herbio-app-production.up.railway.app/media/' + landing.hero_image_id : null}, product:productData, upsells:upsellData, metaPixelId:pixel?.pixel_id || null, tiktokPixelId:landing.tiktok_pixel_id || null });
  }



  if (url.pathname === '/api/public/landing-load' && request.method === 'POST') {
    if (request.headers.get('origin') !== 'https://herbio.store') return json({error:'Forbidden'},403);
    if (Number(request.headers.get('content-length') || 0) > 256) return json({error:'Invalid landing'},413);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 256) return json({error:'Invalid landing'},413);
    let payload;
    try { payload = JSON.parse(raw); } catch { return json({error:'Invalid landing'},400); }
    if (typeof payload?.landing !== 'string' || !/^[a-z0-9-]{1,120}$/.test(payload.landing)) return json({error:'Invalid landing'},400);
    await db.query(
      "INSERT INTO landing_daily_loads(landing_id,day,loads) SELECT id,(now() AT TIME ZONE 'Europe/Kyiv')::date,1 FROM landing_pages WHERE slug=$1 AND status='published' ON CONFLICT (landing_id,day) DO UPDATE SET loads=landing_daily_loads.loads+1",
      [payload.landing],
    );
    return new Response(null,{status:204});
  }

  if (url.pathname === '/api/public/site-visit' && request.method === 'POST') {
    if (request.headers.get('origin') !== 'https://herbio.store') return json({error:'Forbidden'},403);
    if (Number(request.headers.get('content-length') || 0) > 256) return json({error:'Invalid visit'},413);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 256) return json({error:'Invalid visit'},413);
    let payload;
    try { payload = JSON.parse(raw); } catch { return json({error:'Invalid visit'},400); }
    if (typeof payload?.id !== 'string' || !funnelVisitPattern.test(payload.id)) return json({error:'Invalid visit'},400);
    await db.query('INSERT INTO site_first_visits(visitor_key) VALUES($1) ON CONFLICT DO NOTHING',[
      tokenHash(payload.id.toLowerCase()),
    ]);
    return new Response(null,{status:204});
  }

  if (url.pathname === '/api/public/funnel' && request.method === 'POST') {
    if (request.headers.get('origin') !== 'https://herbio.store') return json({error:'Forbidden'},403);
    if (Number(request.headers.get('content-length') || 0) > 4096) return json({error:'Invalid event'},400);
    const bodyText = await request.text();
    if (Buffer.byteLength(bodyText) > 4096) return json({error:'Invalid event'},400);
    let body: any;
    try { body = JSON.parse(bodyText); } catch { return json({error:'Invalid event'},400); }
    const slug = String(body?.landing || '');
    const visit = String(body?.visit || '');
    const stage = body?.stage;
    if (!/^[a-z0-9-]{1,120}$/.test(slug) || !funnelVisitPattern.test(visit) || ![1,2,3].includes(stage)) {
      return json({error:'Invalid event'},400);
    }
    await db.query(
      "INSERT INTO landing_funnel_sessions(landing_id,visit_id,stage,attribution) SELECT id,$2::uuid,$3,$4::jsonb FROM landing_pages WHERE slug=$1 AND status='published' ON CONFLICT(landing_id,visit_id) DO UPDATE SET "+mergeFunnelStage,
      [slug,visit,stage,JSON.stringify(cleanAdAttribution(body.attribution))],
    );
    return new Response(null,{status:204});
  }

  if (url.pathname === '/api/public/telegram/orders-webhook') return json({error:'Not found'},404);
  if (url.pathname === '/api/public/telegram/webhook' && request.method === 'POST') {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const supplied = request.headers.get('x-telegram-bot-api-secret-token') || '';
    if (!token || !/^[0-9a-f]{64}$/.test(supplied) || !sameSecret(supplied, telegramWebhookSecret(token))) {
      return json({error:'Forbidden'},403);
    }
    const update:any=await request.json().catch(()=>({}));const message=update?.message;const text=String(message?.text||'');const match=text.match(/^\/start\s+login_([A-Za-z0-9_-]{20,})/);
    if(match&&message?.from){const nonce=match[1];const row=(await db.query('SELECT * FROM telegram_login_requests WHERE nonce_hash=$1 AND customer_id IS NULL AND expires_at>now()',[tokenHash(nonce)])).rows[0];if(row){const customer=await upsertTelegramCustomer(message.from);await db.query('UPDATE telegram_login_requests SET customer_id=$1 WHERE id=$2',[customer.id,row.id]);const botToken=process.env.TELEGRAM_BOT_TOKEN||'';if(botToken)fetch('https://api.telegram.org/bot'+botToken+'/sendMessage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:message.chat.id,text:'✅ Вхід до HERBIO підтверджено. Натисніть кнопку нижче — кабінет відкриється вже авторизованим.',reply_markup:{inline_keyboard:[[{text:'Відкрити кабінет HERBIO',url:'https://herbio.store/account?tg_login='+encodeURIComponent(nonce)}]]}})}).catch(()=>{});}}
    return json({ok:true});
  }
  if (url.pathname === '/api/public/auth/telegram/start' && request.method === 'POST') {
    const botToken=process.env.TELEGRAM_BOT_TOKEN||'';if(!botToken)return json({error:'Telegram-бот ще не підключений'},503);
    const nonce=crypto.randomBytes(24).toString('base64url');await db.query('INSERT INTO telegram_login_requests(nonce_hash,expires_at) VALUES($1,now()+interval \'10 minutes\')',[tokenHash(nonce)]);
    let username='herbioshop_bot';try{const d:any=await (await fetch('https://api.telegram.org/bot'+botToken+'/getMe',{signal:AbortSignal.timeout(3000)})).json();username=d?.result?.username||username}catch{}
    return json({url:'https://t.me/'+username+'?start=login_'+nonce,expiresIn:600});
  }
  if (url.pathname === '/api/public/auth/telegram/status' && request.method === 'GET') {
    const nonce=String(url.searchParams.get('nonce')||'');if(!nonce)return json({error:'Відсутній код входу'},400);
    const row=(await db.query('SELECT * FROM telegram_login_requests WHERE nonce_hash=$1 AND expires_at>now()',[tokenHash(nonce)])).rows[0];if(!row)return json({error:'Вхід прострочено. Спробуйте ще раз.'},400);if(!row.customer_id)return json({pending:true});
    if(row.consumed_at)return json({error:'Цей вхід вже використано'},400);await db.query('UPDATE telegram_login_requests SET consumed_at=now() WHERE id=$1',[row.id]);const token=await createCustomerSession(row.customer_id);return json({pending:false,token,customer:await customerSummary(row.customer_id)});
  }
  if (url.pathname === '/api/public/auth/settings' && request.method === 'GET') { let telegramBotUsername=''; const botToken=process.env.TELEGRAM_BOT_TOKEN; if(botToken){try{const r=await fetch('https://api.telegram.org/bot'+botToken+'/getMe',{signal:AbortSignal.timeout(3000)});const d:any=await r.json();telegramBotUsername=d?.result?.username||''}catch{}} return json({ telegramBotUsername, emailLoginEnabled: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM) }); }
  if (url.pathname === '/api/public/auth/email/start' && request.method === 'POST') {
    const b:any=await request.json().catch(()=>({})); const email=String(b.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({error:'Вкажіть коректний email'},400);
    if(!await allowRequest('email-send-address',email,3,900)||!await allowRequest('email-send-ip',requestAddress(request),20,900)) return tooManyRequests();
    if(!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return json({error:'Email-вхід ще не налаштований. Скористайтеся Telegram.'},503);
    const codeBytes=new Uint32Array(1);crypto.getRandomValues(codeBytes);const code=String(100000+(codeBytes[0]%900000));
    await db.query('UPDATE email_login_codes SET consumed_at=now() WHERE lower(email)=lower($1) AND consumed_at IS NULL',[email]);
    await db.query('INSERT INTO email_login_codes(email,code_hash,expires_at) VALUES($1,$2,now()+interval \'10 minutes\')',[email,tokenHash(code)]);
    const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+process.env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[email],subject:'Код входу HERBIO',html:'<p>Ваш код входу до HERBIO: <strong style="font-size:24px;letter-spacing:4px">'+code+'</strong></p><p>Код дійсний 10 хвилин.</p>'})});
    if(!sent.ok) return json({error:'Не вдалося надіслати код. Спробуйте Telegram-вхід.'},502);
    return json({ok:true});
  }
  if (url.pathname === '/api/public/auth/email/verify' && request.method === 'POST') {
    const b:any=await request.json().catch(()=>({}));const email=String(b.email||'').trim().toLowerCase(),code=String(b.code||'').trim();
    if (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) return json({error:'Перевірте адресу та код'},400);
    if (!await allowRequest('email-verify-address',email,8,900)||!await allowRequest('email-verify-ip',requestAddress(request),50,900)) return tooManyRequests();
    const row=(await db.query('SELECT * FROM email_login_codes WHERE lower(email)=lower($1) AND code_hash=$2 AND consumed_at IS NULL AND expires_at>now() ORDER BY created_at DESC LIMIT 1',[email,tokenHash(code)])).rows[0];
    if(!row)return json({error:'Код недійсний або прострочений'},400);
    await db.query('UPDATE email_login_codes SET consumed_at=now() WHERE id=$1',[row.id]);
    let customer=(await db.query('SELECT * FROM customers WHERE lower(email)=lower($1)',[email])).rows[0];
    if(!customer) customer=(await db.query('INSERT INTO customers(email,email_verified_at,updated_at) VALUES($1,now(),now()) RETURNING *',[email])).rows[0];
    else customer=(await db.query('UPDATE customers SET email_verified_at=now(),updated_at=now() WHERE id=$1 RETURNING *',[customer.id])).rows[0];
    const token=await createCustomerSession(customer.id);return json({token,customer:await customerSummary(customer.id)});
  }
  if (url.pathname === '/api/public/auth/telegram' && request.method === 'POST') {
    const b:any=await request.json().catch(()=>({}));const user=b.initData?telegramFromMiniApp(String(b.initData)):telegramFromWidget(b.user||b);
    if(!user)return json({error:'Не вдалося підтвердити Telegram-вхід'},401);
    const customer=await upsertTelegramCustomer(user);if(!customer)return json({error:'Не вдалося створити профіль'},400);
    const token=await createCustomerSession(customer.id);return json({token,customer:await customerSummary(customer.id)});
  }
  if (url.pathname === '/api/public/auth/me' && request.method === 'GET') {
    const customer=await currentCustomer(request);if(!customer)return json({error:'Unauthorized'},401);return json(await customerSummary(customer.id));
  }
  if (url.pathname === '/api/public/auth/logout' && request.method === 'POST') {
    const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();if(token)await db.query('DELETE FROM auth_sessions WHERE token_hash=$1',[tokenHash(token)]);return json({ok:true});
  }
  if (url.pathname === '/api/public/account/orders' && request.method === 'GET') {
    const customer=await currentCustomer(request);if(!customer)return json({error:'Unauthorized'},401);
    const {rows}=await db.query("SELECT o.public_id,o.status,o.total_kopecks,o.currency,o.created_at,COALESCE(json_agg(json_build_object('name',concat_ws(' · ',p.name,NULLIF(oi.variant_label,'')),'quantity',oi.quantity,'price',oi.unit_price_kopecks)) FILTER (WHERE p.id IS NOT NULL),'[]') AS items FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id LEFT JOIN products p ON p.id=oi.product_id WHERE o.customer_id=$1 GROUP BY o.id ORDER BY o.created_at DESC",[customer.id]);
    return json(rows.map(o=>({...o,total:Math.round(o.total_kopecks/100)})));
  }
  if (url.pathname === '/api/public/nova-poshta/cities' && request.method === 'GET') {
    const q=(url.searchParams.get('q')||'').trim();if(q.length<2)return json([]);
    const apiKey=process.env.NOVA_POSHTA_API_KEY||'';if(!apiKey)return json({error:'Сервіс Нової пошти ще не налаштований'},503);
    try{const response=await fetch('https://api.novaposhta.ua/v2.0/json/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({apiKey,modelName:'Address',calledMethod:'searchSettlements',methodProperties:{CityName:q,Limit:'10'}})});const data:any=await response.json();const list=(data?.data?.[0]?.Addresses||[]).map((x:any)=>({name:x.Present||x.MainDescription||'',ref:x.DeliveryCity||x.Ref||''})).filter((x:any)=>x.name&&x.ref);return json(list)}catch{return json({error:'Не вдалося знайти місто'},502)}
  }
  if (url.pathname === '/api/public/nova-poshta/warehouses' && request.method === 'GET') {
    const cityRef=(url.searchParams.get('cityRef')||'').trim(),q=(url.searchParams.get('q')||'').trim();if(!cityRef)return json([]);
    const apiKey=process.env.NOVA_POSHTA_API_KEY||'';if(!apiKey)return json({error:'Сервіс Нової пошти ще не налаштований'},503);
    try{const response=await fetch('https://api.novaposhta.ua/v2.0/json/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({apiKey,modelName:'AddressGeneral',calledMethod:'getWarehouses',methodProperties:{CityRef:cityRef,FindByString:q,Limit:'20',Page:'1'}})});const data:any=await response.json();return json((data?.data||[]).map((x:any)=>({name:x.Description||'',ref:x.Ref||''})).filter((x:any)=>x.name))}catch{return json({error:'Не вдалося знайти відділення'},502)}
  }
  if (url.pathname === '/api/public/orders' && request.method === 'POST') {
    if (Number(request.headers.get('content-length') || 0)>16000) return json({error:'Запит завеликий'},413);
    const raw = await request.text();
    if (raw.length>16000) return json({error:'Запит завеликий'},413);
    let b: any;
    try { b=JSON.parse(raw); } catch { return json({error:'Некоректний запит'},400); }
    if (!b || b.website) return json({error:'Некоректний запит'},400);
    const c = b.customer || {};
    const fullName = String(c.fullName||'').trim().replace(/\s+/g,' ');
    let phone = String(c.phone||'').replace(/[()\s+-]/g,'');
    if (/^0\d{9}$/.test(phone)) phone='38'+phone;
    const city = String(c.novaPoshtaCity||'').trim();
    const branch = String(c.novaPoshtaBranch||'').trim();
    const cityRef = String(c.novaPoshtaCityRef||'');
    const contact = String(b.contactMethod||c.contactMethod||'');
    if (fullName.length<3 || fullName.length>120 || !/^[\p{L}\p{M} .’ʼ'-]+$/u.test(fullName)) return json({error:'Вкажіть коректне ім’я та прізвище'},400);
    if (!/^380\d{9}$/.test(phone)) return json({error:'Вкажіть український номер у форматі +380'},400);
    if (!city || city.length>240 || !branch || branch.length>300 || !uuidPattern.test(cityRef)) return json({error:'Оберіть місто й відділення Нової пошти зі списку'},400);
    if (!contactOptions.has(contact)) return json({error:'Оберіть спосіб зв’язку'},400);
    if (!Array.isArray(b.items)||!b.items.length||b.items.length>50) return json({error:'Перевірте склад кошика'},400);
    const quantities = new Map<string,number>();
    for (const item of b.items) {
      const id = String(item?.productId || '').toLowerCase();
      const variantId = String(item?.variantId || '');
      if (variantId && !/^[0-9a-f]{16}$/.test(variantId)) return json({error:'Оберіть доступну фасовку'},400);
      const key = id + '~' + variantId;
      const quantity = Number(item?.quantity ?? 1);
      if (!uuidPattern.test(id)||!Number.isInteger(quantity)||quantity<1||quantity>99) return json({error:'Перевірте товари та кількість'},400);
      const sum = (quantities.get(key)||0)+quantity;
      if (sum>99) return json({error:'Забагато одиниць одного товару'},400);
      quantities.set(key,sum);
    }
    if (!await allowRequest('order-phone',phone,5,600) || !await allowRequest('order-ip',requestAddress(request),30,600)) return tooManyRequests();
    Object.assign(c,{fullName,phone:'+'+phone,novaPoshtaCity:city,novaPoshtaCityRef:cityRef,novaPoshtaBranch:branch,contactMethod:contact});
    b.contactMethod = contact;
    const productIds = Array.from(new Set([...quantities.keys()].map(key=>key.split('~')[0])));
    const {rows:catalogProducts}=await db.query('SELECT id,slug,name,price_kopecks,catalog_visible,variants FROM products WHERE id=ANY($1::uuid[]) AND active=true',[productIds]);
    if(catalogProducts.length!==productIds.length)return json({error:'Один із товарів недоступний'},400);
    const linesByKey = new Map<string,any>();
    for (const [key, quantity] of quantities) {
      const [id, variantId] = key.split('~');
      const product = catalogProducts.find(product=>product.id===id);
      const variant = variantId ? product.variants.find((variant:any)=>variant.id===variantId) : product.variants[0];
      if (variantId && !variant) return json({error:'Обрана фасовка більше недоступна'},400);
      const lineKey = id + '~' + (variant?.id || '');
      const combined = quantity + (linesByKey.get(lineKey)?.quantity || 0);
      if (combined > 99) return json({error:'Забагато одиниць однієї фасовки'},400);
      linesByKey.set(lineKey, {...product,quantity:combined,variant_id:variant?.id || '',variant_label:variant?.grams || '',price_kopecks:variant ? Math.round(variant.price*100) : product.price_kopecks});
    }
    const products = [...linesByKey.values()];
    const landingSlug = String(b.landingSlug || '');
    const inputSlugs = [landingSlug,...(Array.isArray(b.cartLandings)?b.cartLandings.slice(0,50):[])];
    const slugs = Array.from(new Set(inputSlugs.filter(slug=>typeof slug==='string' && /^[a-z0-9-]{1,120}$/.test(slug)))).slice(0,5);
    const relatedLandings = slugs.length ? (await db.query(
      "SELECT l.id,l.slug,l.title,l.product_id,l.upsell_product_ids,l.offer_cards,l.tiktok_pixel_id,m.pixel_id,m.capi_token_encrypted FROM landing_pages l LEFT JOIN meta_integrations m ON m.landing_id=l.id AND m.enabled=true WHERE l.slug=ANY($1::text[]) AND l.status='published'", [slugs],
    )).rows : [];
    const belongs = (landing: any, product: any) =>
      product.id === landing.product_id || landing.upsell_product_ids?.includes(product.id) ||
      (Array.isArray(landing.offer_cards) && landing.offer_cards.some((card: any) => card?.productSlug === product.slug));
    if (products.some(product=>!product.catalog_visible&&!relatedLandings.some(landing=>belongs(landing,product)))) {
      return json({error:'Акційний товар доступний за посиланням на відповідну пропозицію'},400);
    }
    const linkedLanding = relatedLandings.find(landing=>landing.slug===landingSlug&&products.some(product=>belongs(landing,product))) || null;
    const orderLanding = linkedLanding || (!landingSlug && relatedLandings.find(landing =>
      landing.slug === slugs[0] && products.some(product=>belongs(landing,product)))) || null;
    const funnelVisit = b.marketingConsent === true && orderLanding && typeof b.funnelVisit === 'string' &&
      funnelVisitPattern.test(b.funnelVisit) ? b.funnelVisit : null;
    let attribution: AdAttribution = {};
    if (funnelVisit) {
      const session = await db.query('SELECT attribution FROM landing_funnel_sessions WHERE landing_id=$1 AND visit_id=$2',
        [orderLanding.id,funnelVisit]);
      const saved = cleanAdAttribution(session.rows[0]?.attribution);
      attribution = Object.keys(saved).length ? saved : cleanAdAttribution(b.adAttribution);
    }
    const promoSession = b.instagramPromo;
    if (promoSession !== undefined && (typeof promoSession !== 'string' || !instagramSessionPattern.test(promoSession) ||
        !instagramDiscountEnabled || slugs.length || products.some(product=>!product.catalog_visible))) {
      return json({error:'Знижка Instagram доступна для звичайних замовлень із каталогу.'},409);
    }
    const subtotal = products.reduce((sum,p)=>sum+Number(p.price_kopecks)*p.quantity,0);
    const discount = promoSession ? Math.round(subtotal / 10) : 0;
    const total = subtotal - discount;
    const promoRejected = () => json({error:'Знижку Instagram вже використано або час підтвердження минув. Перевірте підписку ще раз або оформіть без знижки.'},409);
    let senderHash = null;
    if (promoSession) {
      const claim = await db.query(
        "SELECT instagram_sender FROM instagram_discount_challenges WHERE session_hash=$1 AND expires_at>now() AND verified_at>=now()-interval '10 minutes'",
        [tokenHash(promoSession)],
      );
      if (!claim.rows[0]?.instagram_sender) return promoRejected();
      senderHash = instagramSenderHash(claim.rows[0].instagram_sender);
    }
    let customer=await currentCustomer(request);
    if(customer) customer=(await db.query("UPDATE customers SET name=COALESCE(NULLIF($1,''),name),phone=COALESCE(NULLIF($2,''),phone),nova_poshta_city=COALESCE(NULLIF($3,''),nova_poshta_city),nova_poshta_city_ref=COALESCE(NULLIF($4,''),nova_poshta_city_ref),nova_poshta_branch=COALESCE(NULLIF($5,''),nova_poshta_branch),updated_at=now() WHERE id=$6 RETURNING *",[String(c.fullName||''),String(c.phone||''),String(c.novaPoshtaCity||''),String(c.novaPoshtaCityRef||''),String(c.novaPoshtaBranch||''),customer.id])).rows[0];
    else customer=(await db.query('INSERT INTO customers(name,phone,nova_poshta_city,nova_poshta_city_ref,nova_poshta_branch,updated_at) VALUES($1,$2,$3,$4,$5,now()) RETURNING *',[String(c.fullName||''),String(c.phone||''),String(c.novaPoshtaCity||''),String(c.novaPoshtaCityRef||''),String(c.novaPoshtaBranch||'')])).rows[0];
    const profile=await customerSummary(customer.id);const publicId='HB-'+crypto.randomUUID().slice(0,8).toUpperCase();
    const metaEventId = crypto.randomUUID();
    const order=(await db.query(
      "WITH accepted_discount AS (INSERT INTO instagram_discount_redemptions(sender_hash,order_public_id) SELECT $14::text,$1 WHERE $14::text IS NOT NULL ON CONFLICT (sender_hash) DO NOTHING RETURNING sender_hash), new_order AS (INSERT INTO orders(public_id,customer_id,source,total_kopecks,meta_event_id,full_name,phone,nova_poshta_branch,contact_method,loyalty_rate,landing_id,discount_kopecks,ad_attribution) SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$13,$15::jsonb WHERE $14::text IS NULL OR EXISTS (SELECT 1 FROM accepted_discount) RETURNING id,public_id), saved_items AS (INSERT INTO order_items(order_id,product_id,quantity,unit_price_kopecks,variant_id,variant_label) SELECT new_order.id, line.id, line.quantity, line.price_kopecks, line.variant_id, line.variant_label FROM new_order CROSS JOIN jsonb_to_recordset($12::jsonb) AS line(id uuid, quantity int, price_kopecks int, variant_id text, variant_label text)) SELECT id,public_id FROM new_order",
      [publicId,customer.id,b.telegramInitData?'telegram':'web',total,metaEventId,String(c.fullName||''),String(c.phone||''),String(c.novaPoshtaBranch||''),String(c.contactMethod||''),profile?.loyaltyRate||0,orderLanding?.id || null,JSON.stringify(products),discount,senderHash,JSON.stringify(attribution)],
    )).rows[0];
    if (!order) return promoRejected();
    if (funnelVisit) {
      try {
        await db.query(
          'INSERT INTO landing_funnel_sessions(landing_id,visit_id,stage,attribution) VALUES($1,$2,4,$3::jsonb) ON CONFLICT(landing_id,visit_id) DO UPDATE SET '+mergeFunnelStage,
          [orderLanding.id,funnelVisit,JSON.stringify(attribution)],
        );
      } catch {
        console.warn('Landing funnel purchase recording failed', {orderId: order.public_id});
      }
    }
    const contents = products.map(product => ({
      id: product.variant_id ? product.id+'~'+product.variant_id : product.id, quantity: product.quantity, item_price: Number(product.price_kopecks) / 100,
    }));
    const marketing = b.marketingConsent === true;
    const leadParameters = marketing && orderLanding?.pixel_id ? {
      currency: 'UAH', value: total / 100, order_id: order.public_id,
      content_type: 'product', content_ids: contents.map(item => item.id), contents,
      num_items: contents.reduce((count, item) => count + item.quantity, 0),
      content_name: orderLanding.title,
    } : null;
    const leadEventId = metaEventId+'-lead';
    let metaLeadDelivery: Promise<boolean> | null = null;
    if (leadParameters && orderLanding.capi_token_encrypted) {
      const userData: Record<string, string | string[]> = {
        client_user_agent: request.headers.get('user-agent') || '',
      };
      let phone = String(c.phone || '').replace(/\D/g, '');
      if (/^0\d{9}$/.test(phone)) phone = '38' + phone;
      if (/^[1-9]\d{10,14}$/.test(phone)) userData.ph = [crypto.createHash('sha256').update(phone).digest('hex')];
      for (const name of ['fbp', 'fbc']) {
        const value = String(b.metaAttribution?.[name] || '');
        if (/^fb\.\d+\.\d+\.[A-Za-z0-9_.-]{1,250}$/.test(value)) userData[name] = value;
      }
      metaLeadDelivery = sendMetaEvent(orderLanding, {
        event_name: 'Lead', event_id: leadEventId, event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        event_source_url: 'https://herbio.store/checkout?landing=' + encodeURIComponent(orderLanding.slug),
        user_data: userData, custom_data: leadParameters,
      }).catch(() => {
        console.warn('Meta Lead delivery failed', {orderId:order.public_id});
        return false;
      });
    }
    let sheetSynced=true;try{await appendOrderToSheet({publicId:order.public_id,customer:c,city:String(c.novaPoshtaCity||''),branch:String(c.novaPoshtaBranch||''),contact:String(b.contactMethod||''),source:b.telegramInitData?'telegram':'web',landing:orderLanding?.slug||'',attribution,items:products.map((p:any)=>({name:[p.name,p.variant_label].filter(Boolean).join(' · '),quantity:p.quantity,isUpsell:Array.isArray(b.upsellProductIds)&&b.upsellProductIds.includes(p.id),amount:Number(p.price_kopecks)*p.quantity})),total,discount,createdAt:new Date()})}catch(error){sheetSynced=false;console.error('Google Sheets order sync failed',error)};
    void sendOrderToTelegram({publicId:order.public_id,customer:c,city:String(c.novaPoshtaCity||''),branch:String(c.novaPoshtaBranch||''),contact:String(b.contactMethod||''),items:products.map((p:any)=>({name:[p.name,p.variant_label].filter(Boolean).join(' · '),quantity:p.quantity,isUpsell:Array.isArray(b.upsellProductIds)&&b.upsellProductIds.includes(p.id),amount:Number(p.price_kopecks)*p.quantity})),total,discount}).catch(error=>console.error('Telegram order notify failed',error));
    return json({orderId:order.public_id,loyaltyRate:profile?.loyaltyRate||0,sheetSynced, ...(leadParameters ? { metaLead: {pixelId:orderLanding.pixel_id,eventId:leadEventId,parameters:leadParameters}, metaLeadServerSent: await metaLeadDelivery } : {}), ...(marketing && orderLanding?.tiktok_pixel_id ? { tiktokLead: {pixelId:orderLanding.tiktok_pixel_id, eventId:leadEventId} } : {})},201);
  }
  if (url.pathname === '/admin.js') { if (!requireAdmin(request)) return new Response('Unauthorized', { status: 401 }); return new Response(adminClient, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' } }); }
  if (url.pathname === '/') return Response.redirect(new URL('/admin', url), 302);
  if (url.pathname === '/admin') {
    if (!requireAdmin(request)) return new Response('Authentication required', { status: 401, headers: { 'www-authenticate': 'Basic realm="HERBIO Admin"' } });
    return new Response(adminPage, { headers: { 'content-type': 'text/html; charset=utf-8', 'set-cookie': 'herbio_admin=' + adminSession + '; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict' } });
  }
  if (url.pathname.startsWith('/api/admin/')) {
    if (!requireAdmin(request)) return json({ error: 'Unauthorized' }, 401);
    if (url.pathname === '/api/admin/meta/test' && request.method === 'POST') {
      const body = await request.json().catch(() => null);
      const slug = body?.slug;
      const code = body?.testEventCode;
      const targetPixel = body?.targetPixel;
      if (targetPixel !== undefined && (typeof targetPixel !== 'string' || !/^\d{5,30}$/.test(targetPixel))) {
        return json({error:'Некоректний ідентифікатор набору даних Meta.'},400);
      }
      if (typeof slug !== 'string' || !/^[a-z0-9-]{1,120}$/.test(slug) ||
          typeof code !== 'string' || !/^TEST\d{3,20}$/.test(code)) {
        return json({error:'Вкажіть лендинг і код Test Events з Meta.'},400);
      }
      const {rows:[integration]} = await db.query(
        "SELECT m.landing_id,m.pixel_id,m.capi_token_encrypted FROM meta_integrations m JOIN landing_pages l ON l.id=m.landing_id WHERE l.slug=$1 AND l.status='published' AND m.enabled",
        [slug],
      );
      if (!integration?.capi_token_encrypted) return json({error:'На цьому лендингу потрібно увімкнути Meta й зберегти токен.'},409);
      if (!await allowRequest('meta-test-pixel',integration.pixel_id,5,300)) return tooManyRequests();
      const pixelId = targetPixel ?? integration.pixel_id;
      const eventId = 'herbio-capi-test-' + crypto.randomUUID();
      try {
        const result = await postMetaEvent({...integration,pixel_id:pixelId},{
          event_name:'Lead',
          event_id:eventId,
          event_time:Math.floor(Date.now()/1000),
          action_source:'website',
          event_source_url:'https://herbio.store/l/'+encodeURIComponent(slug),
          user_data:{
            em:[tokenHash('herbio-capi-test@example.com')],
            client_user_agent:'Mozilla/5.0 (compatible; HERBIO CAPI Test)',
          },
          custom_data:{currency:'UAH',value:1,order_id:eventId},
        },code);
        if (!result.accepted || targetPixel === undefined || pixelId === integration.pixel_id) {
          return json({eventId,pixelId,...result},result.accepted?200:502);
        }
        const updated = await db.query(
          'UPDATE meta_integrations SET pixel_id=$1,updated_at=now() WHERE landing_id=$2 AND pixel_id=$3 AND capi_token_encrypted=$4 AND enabled',
          [pixelId,integration.landing_id,integration.pixel_id,integration.capi_token_encrypted],
        );
        if (!updated.rowCount) return json({eventId,pixelId,...result,pixelUpdated:false,error:'Налаштування Meta змінилися під час тесту.'},409);
        return json({eventId,pixelId,...result,pixelUpdated:true});
      } catch {
        return json({eventId,error:'Meta не підтвердила прийняття тестового запиту.'},502);
      }
    }
    if (url.pathname === '/api/admin/funnel' && request.method === 'GET') {
      const date = url.searchParams.get('date');
      const days = url.searchParams.get('days') === '7' ? 7 : 30;
      if (date !== null) {
        const validFormat = /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date);
        const parsed = validFormat ? new Date(date+'T00:00:00Z') : null;
        if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== date) {
          return json({error:'Укажіть коректну дату'},400);
        }
      }

      const inPeriod = (column: 's.started_at'|'s.first_seen_at') => date
        ? column+" >= ($1::date::timestamp AT TIME ZONE 'Europe/Kyiv') AND "+column+" < (($1::date + 1)::timestamp AT TIME ZONE 'Europe/Kyiv')"
        : column+" >= now()-($1::int * interval '1 day')";
      const period = [date ?? days];
      if (url.searchParams.get('breakdown') === 'new-visitors') {
        const {rows} = await db.query('SELECT count(*)::int AS count FROM site_first_visits s WHERE '+inPeriod('s.first_seen_at'),period);
        return Response.json(rows[0],{headers:{'cache-control':'private, no-store'}});
      }
      if (url.searchParams.get('breakdown') === 'loads') {
        const loadPeriod = date
          ? "s.day=$1::date"
          : "s.day>=(now() AT TIME ZONE 'Europe/Kyiv')::date-($1::int-1)";
        const {rows} = await db.query(
          "SELECT l.slug,sum(s.loads)::int AS loads FROM landing_daily_loads s JOIN landing_pages l ON l.id=s.landing_id WHERE "+loadPeriod+" GROUP BY l.slug",
          period,
        );
        return Response.json(rows,{headers:{'cache-control':'private, no-store'}});
      }
      const periodFilter = inPeriod('s.started_at');
      if (url.searchParams.get('breakdown') === 'campaign') {
        const {rows} = await db.query(
          "SELECT l.title,l.slug,s.attribution,count(*)::int AS views,count(*) FILTER (WHERE s.stage>=2)::int AS buy_clicks,count(*) FILTER (WHERE s.stage>=3)::int AS checkouts,count(*) FILTER (WHERE s.stage=4)::int AS orders FROM landing_funnel_sessions s JOIN landing_pages l ON l.id=s.landing_id WHERE "+periodFilter+" GROUP BY l.id,s.attribution ORDER BY orders DESC,views DESC,l.title,s.attribution",
          period,
        );
        return Response.json(rows,{headers:{'cache-control':'private, no-store'}});
      }
      const {rows} = await db.query(
        "SELECT l.title,l.slug,count(s.visit_id)::int AS views,count(*) FILTER (WHERE s.stage>=2)::int AS buy_clicks,count(*) FILTER (WHERE s.stage>=3)::int AS checkouts,count(*) FILTER (WHERE s.stage=4)::int AS orders FROM landing_pages l LEFT JOIN landing_funnel_sessions s ON s.landing_id=l.id AND "+periodFilter+" WHERE l.status='published' OR s.visit_id IS NOT NULL GROUP BY l.id ORDER BY views DESC,l.title",
        period,
      );
      return Response.json(rows,{headers:{'cache-control':'private, no-store'}});
    }
    if (url.pathname === '/api/admin/media' && request.method === 'POST') {
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File) || !file.size) return json({ error: 'Оберіть файл зображення' }, 400);
      if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return json({ error: 'Підтримуються JPG, PNG або WEBP' }, 400);
      if (file.size > 8 * 1024 * 1024) return json({ error: 'Максимальний розмір — 8 МБ' }, 400);
      const bytes = Buffer.from(await file.arrayBuffer());
      const { rows } = await db.query('INSERT INTO media_assets(filename,content_type,bytes,alt_text) VALUES($1,$2,$3,$4) RETURNING id', [file.name, file.type, bytes, String(form.get('alt') || '')]);
      return json({ id: rows[0].id, url: new URL('/media/' + rows[0].id, url).toString() }, 201);
    }
    if (url.pathname === '/api/admin/products' && request.method === 'GET') return json((await db.query('SELECT * FROM products ORDER BY updated_at DESC')).rows);
    if (url.pathname === '/api/admin/products' && request.method === 'POST') {
      const body = await request.json();
      body.variants = parseVariants(body.variants ?? '');
      if (!body.variants) return json({error:'Перевірте фасовки: один рядок «вага | ціна» для кожного варіанта.'},400);
      return json(await createProduct(body),201);
    }
    const productMatch = url.pathname.match(/^\/api\/admin\/products\/([0-9a-f-]+)$/);
    if (productMatch && request.method === 'PATCH') {
      const b:any = await request.json();
      const variants = b.variants === undefined ? undefined : parseVariants(b.variants);
      if (variants === null) return json({error:'Перевірте фасовки: один рядок «вага | ціна» для кожного варіанта.'},400);
      const { rows } = await db.query('UPDATE products SET name=COALESCE($1,name), category=COALESCE($2,category), short_description=COALESCE($3,short_description), description=COALESCE($4,description), format=COALESCE($5,format), note=COALESCE($6,note), price_kopecks=COALESCE($7,price_kopecks), active=COALESCE($8,active), image_id=COALESCE($9,image_id), is_hot=COALESCE($10,is_hot), catalog_visible=COALESCE($11,catalog_visible), variants=COALESCE($13::jsonb,variants), updated_at=now() WHERE id=$12 RETURNING *', [b.name ?? null, b.category ?? null, b.shortDescription ?? null, b.description ?? null, b.format ?? null, b.note ?? null, b.price === undefined ? null : Math.round(Number(b.price) * 100), typeof b.active === 'boolean' ? b.active : null, b.imageId ?? null, typeof b.isHot === 'boolean' ? b.isHot : null, typeof b.catalogVisible === 'boolean' ? b.catalogVisible : null, productMatch[1],variants === undefined ? null : JSON.stringify(variants)]);
      if (!rows[0]) return json({ error: 'Товар не знайдено' }, 404);
      return json(rows[0]);
    }
    if (productMatch && request.method === 'DELETE') {
      const linked = await db.query('SELECT 1 FROM order_items WHERE product_id=$1 LIMIT 1', [productMatch[1]]);
      if (linked.rows[0]) return json({ error: 'Товар є в історії замовлень. Сховайте його з вітрини замість видалення.' }, 409);
      const result = await db.query('DELETE FROM products WHERE id=$1 RETURNING id', [productMatch[1]]);
      if (!result.rows[0]) return json({ error: 'Товар не знайдено' }, 404);
      return json({ ok: true });
    }
    if (url.pathname === '/api/admin/pages' && request.method === 'GET') return json((await db.query('SELECT * FROM content_pages ORDER BY page_key')).rows);
    const pageMatch = url.pathname.match(/^\/api\/admin\/pages\/([a-z-]+)$/);
    if (pageMatch && request.method === 'PATCH') {
      const b:any=await request.json();
      const { rows }=await db.query('UPDATE content_pages SET title=COALESCE($1,title), content=COALESCE($2,content), updated_at=now() WHERE page_key=$3 RETURNING *',[b.title??null,b.content??null,pageMatch[1]]);
      if(!rows[0]) return json({ error:'Сторінку не знайдено' },404);
      return json(rows[0]);
    }
    const landingTikTokMatch = url.pathname.match(/^\/api\/admin\/landings\/([0-9a-f-]{36})\/tiktok$/);
    if (landingTikTokMatch && request.method === 'PUT') {
      const body = await request.json().catch(() => null);
      const pixel = typeof body?.pixelId === 'string' ? body.pixelId.trim() : null;
      if (pixel === null || (pixel && !/^[A-Za-z0-9]{10,40}$/.test(pixel))) {
        return json({error:'Перевірте TikTok Pixel ID'},400);
      }
      if (!uuidPattern.test(landingTikTokMatch[1])) return json({error:'Лендинг не знайдено'},404);
      const {rows} = await db.query('UPDATE landing_pages SET tiktok_pixel_id=$1,updated_at=now() WHERE id=$2 RETURNING tiktok_pixel_id',
        [pixel || null,landingTikTokMatch[1]]);
      return rows.length ? json(rows[0]) : json({error:'Лендинг не знайдено'},404);
    }
    const landingMetaMatch = url.pathname.match(/^\/api\/admin\/landings\/([0-9a-f-]{36})\/meta$/);
    if (landingMetaMatch && request.method === 'PUT') {
      const body: any = await request.json().catch(() => null);
      const pixel = String(body?.pixelId || '').trim();
      const token = String(body?.token || '').trim();
      if (!/^\d{5,30}$/.test(pixel) || token.length > 4096 || /\s/.test(token)) {
        return json({ error: 'Перевірте Pixel ID і токен Conversions API' }, 400);
      }
      const id = landingMetaMatch[1];
      if (!(await db.query('SELECT id FROM landing_pages WHERE id=$1', [id])).rows.length) {
        return json({ error: 'Лендинг не знайдено' }, 404);
      }
      const encrypted = token ? encryptMetaToken(token) : '';
      const { rows } = await db.query(
        "INSERT INTO meta_integrations(landing_id,pixel_id,capi_token_encrypted,enabled) VALUES($1,$2,$3,$4) ON CONFLICT (landing_id) DO UPDATE SET pixel_id=EXCLUDED.pixel_id,capi_token_encrypted=CASE WHEN EXCLUDED.capi_token_encrypted<>'' OR meta_integrations.pixel_id<>EXCLUDED.pixel_id THEN EXCLUDED.capi_token_encrypted ELSE meta_integrations.capi_token_encrypted END,enabled=EXCLUDED.enabled,updated_at=now() RETURNING pixel_id,enabled,(capi_token_encrypted<>'') AS has_token",
        [id, pixel, encrypted, body.enabled === true],
      );
      return json(rows[0]);
    }
    const landingMatch=url.pathname.match(/^\/api\/admin\/landings\/([0-9a-f-]+)$/);
    if(landingMatch && request.method==='PATCH'){
      const b:any=await request.json();
      const {rows}=await db.query('UPDATE landing_pages SET slug=COALESCE($1,slug), product_id=CASE WHEN $21::boolean THEN $2 ELSE product_id END, title=COALESCE($3,title), meta_title=COALESCE($4,meta_title), meta_description=COALESCE($5,meta_description), hero_title=COALESCE($6,hero_title), hero_text=COALESCE($7,hero_text), cta_label=COALESCE($8,cta_label), status=COALESCE($9,status), hero_image_id=COALESCE($10,hero_image_id), catalog_cta_label=COALESCE($11,catalog_cta_label), benefit_1_title=COALESCE($12,benefit_1_title), benefit_1_text=COALESCE($13,benefit_1_text), benefit_2_title=COALESCE($14,benefit_2_title), benefit_2_text=COALESCE($15,benefit_2_text), benefit_3_title=COALESCE($16,benefit_3_title), benefit_3_text=COALESCE($17,benefit_3_text), upsell_product_ids=COALESCE($18,upsell_product_ids), offer_cards=COALESCE($19::jsonb,offer_cards), published_at=CASE WHEN COALESCE($9,status)=\'published\' THEN COALESCE(published_at,now()) ELSE published_at END, updated_at=now() WHERE id=$20 RETURNING *',[b.slug??null,b.productId||null,b.title??null,b.metaTitle??null,b.metaDescription??null,b.heroTitle??null,b.heroText??null,b.ctaLabel??null,b.status??null,b.heroImageId??null,b.catalogCtaLabel??null,b.benefit1Title??null,b.benefit1Text??null,b.benefit2Title??null,b.benefit2Text??null,b.benefit3Title??null,b.benefit3Text??null,Array.isArray(b.upsellProductIds)?b.upsellProductIds.filter(id=>id!==b.productId):null,Array.isArray(b.offerCards)?JSON.stringify(b.offerCards):null,landingMatch[1],Object.hasOwn(b,'productId')]);
      if(!rows[0])return json({error:'Лендинг не знайдено'},404);return json(rows[0]);
    }
    if (url.pathname === '/api/admin/landings' && request.method === 'GET') return json((await db.query('SELECT l.*, p.name AS product_name, m.pixel_id AS meta_pixel_id, m.enabled AS meta_enabled, COALESCE(m.capi_token_encrypted<>\'\',false) AS meta_has_token FROM landing_pages l LEFT JOIN products p ON p.id=l.product_id LEFT JOIN meta_integrations m ON m.landing_id=l.id ORDER BY l.updated_at DESC')).rows);
    if (url.pathname === '/api/admin/landings' && request.method === 'POST') { const b:any=await request.json(); const { rows }=await db.query('INSERT INTO landing_pages(slug,product_id,title,meta_title,meta_description,hero_title,hero_text,cta_label,hero_image_id,catalog_cta_label,benefit_1_title,benefit_1_text,benefit_2_title,benefit_2_text,benefit_3_title,benefit_3_text,upsell_product_ids,offer_cards,status,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19,CASE WHEN $19::text=\'published\' THEN now() END) RETURNING *',[b.slug,b.productId||null,b.title,b.metaTitle||b.title,b.metaDescription||'',b.heroTitle||b.title,b.heroText||'',b.ctaLabel||'Купити',b.heroImageId||null,b.catalogCtaLabel||'Переглянути каталог',b.benefit1Title||'',b.benefit1Text||'',b.benefit2Title||'',b.benefit2Text||'',b.benefit3Title||'',b.benefit3Text||'',Array.isArray(b.upsellProductIds)?b.upsellProductIds.filter(id=>id!==b.productId):[],JSON.stringify(Array.isArray(b.offerCards)?b.offerCards:[]),b.status==='published'?'published':'draft']); return json(rows[0],201); }
    return json({ error: 'Not found' }, 404);
  }
  if (url.pathname.startsWith('/l/')) return Response.redirect('https://herbio.store' + url.pathname, 302);
  return json({ error: 'Not found' }, 404);
}});
