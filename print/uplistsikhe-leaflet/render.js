const { chromium } = require('playwright');
(async()=>{const [html,pdf,png]=process.argv.slice(2);const b=await chromium.launch();
const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:1.5});
await p.goto('file://'+html);await p.evaluate(()=>document.fonts.ready);
const over=await p.evaluate(()=>{const s=[...document.querySelectorAll('section')].pop().getBoundingClientRect();const f=document.querySelector('footer').getBoundingClientRect();return {lastBottom:s.bottom,footerTop:f.top}});
console.log(JSON.stringify(over));
await p.screenshot({path:png});await p.pdf({path:pdf,format:'A4',printBackground:true,preferCSSPageSize:true});await b.close();})();
