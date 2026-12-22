const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let ctx=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+'/../card-art.js','utf8'),ctx);
let art=ctx.CardArt;
assert.equal(art.theme({tier:'gold',rarity:'future_stars'}),'future-stars');
assert.equal(art.theme({tier:'gold',promo:{set:'Future Stars'}}),'future-stars');
assert.equal(art.theme({tier:'silver'}),'silver');
assert.equal(art.theme({tier:'bronze'}),'bronze');
console.log('PASS card rarity precedence');
