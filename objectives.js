// Deterministic calendar and progression helpers. Mutations are saved by UltimateTeam.
globalThis.FC27Objectives = (() => {
  const C = globalThis.FC27_ECONOMY, day = 86400000;
  const integer = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  function calendar(now = Date.now()) {
    const d = Math.floor(now / day), monday = d - ((d + 3) % 7 + 7) % 7;
    const epoch = Date.parse(C.seasonEpoch), span = C.seasonDays * day;
    const season = Math.floor((now - epoch) / span);
    return { daily:String(d), weekly:String(monday), season:String(season),
      seasonEnd:epoch + (season + 1) * span, dailyEnd:(d + 1) * day };
  }
  function normalize(raw, now = Date.now()) {
    let c = calendar(now), r = raw && typeof raw === 'object' ? raw : {};
    let out = { season:c.season, daily:c.daily, weekly:c.weekly, progress:{}, claimed:{},
      rerolled:[], rerolls:0, stockDay:c.daily, stock:{}, refreshes:0, pity:{},
      cosmetics:Array.isArray(r.cosmetics) ? r.cosmetics.filter(x=>typeof x==='string').slice(0,100) : [],
      equipped:typeof r.equipped==='string'?r.equipped:'',
      feedback:r.feedback===true };
    for (let tier of ['daily','weekly','promo','milestone']) {
      if (tier !== 'milestone' && r[tier] !== c[tier]) continue;
      for (let o of C[tier]) {
        out.progress[o.id] = Math.min(o.target, integer(r.progress?.[o.id]));
        if (r.claimed?.[o.id] === true) out.claimed[o.id] = true;
      }
    }
    if (r.daily === c.daily) {
      out.rerolled = Array.isArray(r.rerolled) ? r.rerolled.filter(id=>C.daily.some(o=>o.id===id)) : [];
      out.rerolls = integer(r.rerolls);
    }
    if (r.stockDay === c.daily) {
      out.refreshes = integer(r.refreshes);
      for (let k of Object.keys(C.packs)) out.stock[k] = integer(r.stock?.[k]);
    }
    for (let k of Object.keys(C.packs)) out.pity[k] = integer(r.pity?.[k]);
    return out;
  }
  function sync(s, now = Date.now()) {
    const previous = s.objectives, c = calendar(now);
    if (previous && previous.season === c.season && previous.daily === c.daily && previous.weekly === c.weekly) return previous;
    const next = normalize(previous, now);
    if (previous && previous.season !== next.season) {
      s.sp = 0; s.seasonPassClaims = []; s.premiumPassUnlocked = false;
    }
    s.objectives = next;
    return next;
  }
  function list(s, now = Date.now()) {
    let o = sync(s, now);
    let offset=((Number(o.daily)%C.daily.length)+C.daily.length)%C.daily.length;
    let daily = [...C.daily.slice(offset),...C.daily.slice(0,offset)]
      .filter(x=>!o.rerolled.includes(x.id)).slice(0,3);
    return [...daily.map(x=>({...x,tier:'daily'})), ...C.weekly.map(x=>({...x,tier:'weekly'})),
      ...(C.promo||[]).map(x=>({...x,tier:'promo'})),
      ...C.milestone.map(x=>({...x,tier:'milestone'}))];
  }
  function progress(s, event, amount = 1, now = Date.now()) {
    let o = sync(s, now);
    if (!Number.isSafeInteger(amount) || amount < 1) return false;
    let changed = false;
    for (let task of list(s, now)) if (task.event === event && !o.claimed[task.id]) {
      let before = o.progress[task.id] || 0;
      o.progress[task.id] = Math.min(task.target, before + amount);
      changed ||= before !== o.progress[task.id];
    }
    return changed;
  }
  function claim(s, id, now = Date.now()) {
    let o = sync(s, now), task = list(s, now).find(x=>x.id===id);
    if (!task || o.claimed[id] || (o.progress[id] || 0) < task.target) return null;
    o.claimed[id] = true;
    let xp = Math.round(task.xp * (s.premiumPassUnlocked ? C.premiumXpMultiplier : 1));
    s.sp += xp; s.coins += task.coins;
    let tokens=task.promoTokens||0;if(tokens)s.promoTokens=(s.promoTokens||0)+tokens;
    if(task.pack)s.packTokens[task.pack]=(s.packTokens[task.pack]||0)+1;
    return {xp, coins:task.coins,tokens,pack:task.pack||null};
  }
  function reroll(s, id, now = Date.now()) {
    let o = sync(s, now), task = list(s, now).find(x=>x.id===id && x.tier==='daily');
    if (!task || o.claimed[id]) throw Error('Choose an unclaimed daily objective');
    if (o.rerolls >= C.dailyRerolls + (s.premiumPassUnlocked ? C.premiumExtraRerolls : 0)) throw Error('Daily reroll limit reached');
    let replacement = C.daily.find(x=>!list(s, now).some(y=>y.id===x.id) && !o.rerolled.includes(x.id));
    if (!replacement) throw Error('No daily replacements available');
    if (!s.unlimitedCoins && s.coins < C.dailyRerollCost) throw Error('Not enough Coins');
    if (!s.unlimitedCoins) s.coins -= C.dailyRerollCost;
    o.rerolled.push(id); o.rerolls++; return replacement;
  }
  function odds(s, key, now = Date.now()) {
    let o = sync(s, now), p = C.packs[key];
    if (!p) return null;
    let bonus = Math.min(C.pityMaxBonus, Math.floor(o.pity[key] / C.pityStep) * C.pityGoldWeight);
    let w = [...p.weights]; w[2] += bonus;
    let total = w.reduce((a,b)=>a+b,0);
    return w.map(x=>x/total);
  }
  function stockPrice(s, now = Date.now()) {
    let o = sync(s, now); return C.stockRefreshCost + o.refreshes * C.stockRefreshStep;
  }
  function refreshStock(s, now = Date.now()) {
    let o = sync(s, now), cost = stockPrice(s, now);
    if (!s.unlimitedCoins && s.coins < cost) throw Error('Not enough Coins');
    if (!s.unlimitedCoins) s.coins -= cost;
    o.stock = {}; o.refreshes++; return cost;
  }
  return {calendar,normalize,sync,list,progress,claim,reroll,odds,stockPrice,refreshStock};
})();
