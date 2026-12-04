const {chromium}=require('../../.qa/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const output='.qa/results/programs';fs.mkdirSync(output,{recursive:true});
 const errors=[];const results=[];
 for(const [width,height,motion] of [[1440,900,'no-preference'],[1903,908,'no-preference'],[1280,720,'no-preference'],[1024,600,'no-preference'],[390,844,'no-preference'],[320,568,'no-preference'],[1440,900,'reduce']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://localhost:8001/#programs');await page.waitForSelector('.pe-scene',{state:'attached'});
  const cinematic=width>900&&height>=600&&motion!=='reduce';
  assert.equal(await page.locator('.pe-scene').count(),4);
  assert.equal(await page.locator('.pe-cinematic').count(),cinematic?1:0);
  for(let i=0;i<4;i++){
   await page.locator('[data-program-go]').nth(i).click();
   await page.waitForTimeout(850);
   assert.equal(await page.locator('[data-program-go]').nth(i).getAttribute('aria-current'),'step');
   const panel=page.locator('.pe-scene').nth(i);
   assert.equal(await panel.locator('a').getAttribute('href'),`#programs/0${i+1}`);
   const box=await panel.locator('a').boundingBox();
   if(cinematic)assert(box.y>=90&&box.y+box.height<=(await page.locator('.pe-navigation').boundingBox()).y,`CTA clipped ${width} ${i}: ${JSON.stringify(box)}`);
   const textBox=await panel.locator('.pe-copy').boundingBox();
   assert(textBox.x>=0&&textBox.x+textBox.width<=width+1);
   await page.screenshot({path:`${output}/${width}-${motion}-${i+1}.png`});
  }
  await page.locator('[data-program-go]').nth(1).click();await page.waitForTimeout(850);
  await page.locator('.pe-scene').nth(1).locator('a').click();await page.waitForURL('**/#programs/02');
  await page.goBack();await page.waitForSelector('.pe-scene',{state:'attached'});await page.waitForTimeout(150);
  assert.equal(await page.locator('[data-program-go]').nth(1).getAttribute('aria-current'),'step');
  await page.reload();await page.waitForSelector('.pe-scene',{state:'attached'});
  if(cinematic){assert.equal(await page.locator('[data-program-go]').first().getAttribute('aria-current'),'step');
   await page.evaluate(()=>scrollBy(0,innerHeight*3));await page.waitForTimeout(150);
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(150);
   assert.equal(await page.locator('[data-program-go]').first().getAttribute('aria-current'),'step');
   await page.locator('[data-program-go]').first().focus();await page.keyboard.press('End');await page.waitForTimeout(850);
   assert.equal(await page.locator('[data-program-go]').last().getAttribute('aria-current'),'step');
  }
  await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));await page.waitForTimeout(150);
  assert((await page.locator('.footer').boundingBox()).y<height);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  results.push({width,height,motion,passed:true});await page.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(`${output}/results.json`,JSON.stringify({results,errors},null,2));
 console.log(JSON.stringify(results));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
