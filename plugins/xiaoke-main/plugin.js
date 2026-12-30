// 小克：所有功能都放在这一个插件里。不联网、不读别的数据。
//   一、自动换装：到点换衣服，过了点换回来
//   二、动作轻一点：把蹦跳、晃动收小放慢，坐在桌前时桌子不动
//   三、换姿势慢一点：不管在做什么，一个姿势都站一分钟左右；待机时少走神，吃蓝莓当彩蛋
//   四、干完就歇着：一轮收尾后晚到的「子任务结束」不再把她拉回思考（只看事件名和时间，不看内容）
CrossPet.register({
  apiVersion: 1,
  activate(ctx) {
    outfit(ctx)
    calm(ctx)
    const undo = [gentle(ctx), hold(), settle()]
    return () => undo.forEach(f => f())

  // ---- 一、自动换装。同一时段里只换一次：你手动换了别的，就听你的，到下个时段再说 ----
  function outfit(ctx) {
    const WHO = 'claude', HOME = 'claude-xiaoke-long-half'
    const SKIN = { night: 'claude-xiaoke-pajama', newyear: 'claude-xiaoke-newyear', spring: 'claude-xiaoke-spring' }
    const group = '自动换装'
    ctx.add('ui.settings', { id: 'nightOn', label: '夜里换睡衣', type: 'boolean', default: true, group })
    ctx.add('ui.settings', { id: 'nightFrom', label: '几点换上睡衣', type: 'integer', min: 18, max: 23, default: 23, group, visibleWhen: { id: 'nightOn', value: true } })
    ctx.add('ui.settings', { id: 'nightTo', label: '早上几点换回来', type: 'integer', min: 4, max: 12, default: 8, group, visibleWhen: { id: 'nightOn', value: true } })
    ctx.add('ui.settings', { id: 'newyearOn', label: '跨年换跨年装', type: 'boolean', default: true, group })
    ctx.add('ui.settings', { id: 'springOn', label: '春节换红色新衣', type: 'boolean', default: true, group })

    // 每年正月初一。直接写表：系统自带农历把 2027 年算晚了一天（那天的新月离半夜只差 4 分钟）
    const SPRING = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08', '2036-01-28']
    // 今天离初一几天：除夕是 -1，初一是 0
    function fromSpring(d) {
      const s = SPRING.find(x => x.startsWith(d.getFullYear() + '-'))
      if (!s) return NaN
      const [y, m, day] = s.split('-').map(Number)
      return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(y, m - 1, day)) / 864e5)
    }
    function slotOf(now, c) {
      const h = now.getHours(), M = now.getMonth() + 1, D = now.getDate()
      const sp = fromSpring(now)
      const nyEve = M === 12 && D === 31, nyDay = M === 1 && D === 1
      const spEve = sp === -1, spDay = sp >= 0 && sp <= 6
      // 跨年夜和除夕守岁：当晚 6 点到凌晨 2 点不换睡衣
      if (c.newyearOn && ((nyEve && h >= 18) || (nyDay && h < 2))) return 'newyear'
      if (c.springOn && ((spEve && h >= 18) || (sp === 0 && h < 2))) return 'spring'
      if (c.nightOn && (h >= c.nightFrom || h < c.nightTo)) return 'night'
      if (c.newyearOn && nyDay) return 'newyear'
      if (c.springOn && spDay) return 'spring'
      return 'day'
    }

    let running = false
    async function tick() {
      if (running || ctx.signal.aborted) return
      const me = (ctx.read('characters.list') || []).find(x => x.id === WHO)
      if (!me) return
      running = true
      try {
        const s = ctx.read('storage.snapshot').state || {}
        const slot = slotOf(new Date(), ctx.read('config.values'))
        if (slot === s.slot) return
        const worn = me.skin || '', byHand = !s.auto || worn !== s.auto   // 身上这件是不是你自己选的
        // 头一回运行时身上正好是睡衣这类：不能把它当成平时的衣服，不然天亮了换不回来
        const first = !s.slot && Object.values(SKIN).includes(worn)
        const base = first ? HOME : byHand ? worn : (s.base || '')
        let want = slot === 'day' ? base : SKIN[slot]
        const have = ctx.read('skins.list', { character: WHO }) || []
        if (!have.includes(want)) want = worn   // 没装这件就不动
        if (want !== worn) {
          const r = await ctx.request('skin.wear', { character: WHO, skin: want })
          if (!r.ok) return   // 正在干活或说话，下一分钟再试
        }
        await ctx.request('storage.set', { key: 'state', value: { slot, base, auto: slot === 'day' ? '' : want } })
      } finally { running = false }
    }
    ctx.on('plugin.ready', tick)
    ctx.on('config.changed', tick)
    ctx.on('app.resumed', tick)
    ctx.add('timers.every', { ms: 60000, run: tick })
  }

  // ---- 二、动作轻一点。CrossPet 的身体动作写死在页面里，这里加一段样式盖掉，只管小克的衣服，停用就去掉 ----
  function gentle(ctx) {
    ctx.add('ui.settings', { id: 'soft', label: '动作轻一点', type: 'boolean', default: true, group: '动作' })
    ctx.add('ui.settings', { id: 'amount', label: '动作幅度（0 不动，100 默认，最多 200）', type: 'integer', min: 0, max: 200, default: 100, group: '动作', visibleWhen: { id: 'soft', value: true } })
    const el = document.createElement('style')
    function css(k) {
      const n = (v, d = 3) => +(v * k).toFixed(d), s = v => +(1 + v * k).toFixed(4)
      const up = (name, v) => `@keyframes ${name}{50%{transform:translateY(-${n(v)}%)}}`
      const turn = (name, v) => `@keyframes ${name}{0%,100%{transform:rotate(-${n(v)}deg)}50%{transform:rotate(${n(v)}deg)}}`
      const me = 'html:not(.tucked-art) #body:has(> img.on[src*="/claude-xiaoke-"])'
      const use = (cls, name, sec) => `${me}.${cls}{animation:${name} ${sec}s ease-in-out infinite}`
      const desk = ['running', 'writing', 'compact', 'busy_left', 'busy_right', 'swamped_left']
        .map(p => `${me}:has(> img.on[src*="/${p}."])`).join(',')
      return [
        up('xk-float', .8), up('xk-rise', 1.3), turn('xk-lean', .7), turn('xk-daze', 2),
        `@keyframes xk-breath{50%{transform:scale(${s(.003)},${s(.012)})}}`,
        `@keyframes xk-start{0%,100%{transform:none}35%{transform:translateY(-${n(1.6)}%) rotate(-${n(.8)}deg)}}`,
        `@keyframes xk-tremble{0%,100%{transform:none}25%{transform:translateX(-${n(.35)}%)}75%{transform:translateX(${n(.35)}%)}}`,
        use('m-bob', 'xk-float', 4.5), use('m-hop', 'xk-rise', 3), use('m-jump', 'xk-rise', 2.4), use('m-quick', 'xk-float', 4.5),
        use('m-rock', 'xk-lean', 6), use('m-sway', 'xk-lean', 4), use('m-squish', 'xk-breath', 3), use('m-gift', 'xk-rise', 3),
        use('m-dizzy', 'xk-daze', 2.4), use('m-angry', 'xk-tremble', .5),
        `${me}.m-jolt,${me}.m-shake{animation:xk-start .7s ease-out 1,xk-float 4.5s ease-in-out .7s infinite}`,
        `${desk}{animation:xk-breath 4.5s ease-in-out infinite}`,
      ].join('\n')
    }
    function apply() {
      const c = ctx.read('config.values')
      el.textContent = c.soft === false ? '' : css(Math.min(200, Math.max(0, Number(c.amount ?? 100))) / 100)
    }
    apply()
    document.head.appendChild(el)
    ctx.on('config.changed', apply)
    return () => el.remove()
  }

  // 换掉页面里的一个函数，返回还原的办法。页面以后改了名字就什么都不做
  function wrap(name, make) {
    const old = window[name]
    if (typeof old !== 'function') return () => {}
    const now = make(old)
    window[name] = now
    return () => { if (window[name] === now) window[name] = old }
  }

  // ---- 三、换姿势慢一点 ----
  // 待机时偶尔伸懒腰、打哈欠、吃蓝莓：平均三分钟一次
  function calm(ctx) {
    const mine = skin => String(skin || '').startsWith('claude-xiaoke-')
    // CrossPet 每 20 秒掷一次骰子
    ctx.override('idle.schedule', ({ target }) => mine(target?.skin) ? { chance: 1 / 9 } : undefined)
    // 吃蓝莓（hum）平均四次里出一次，还是 4 秒；伸懒腰、打哈欠演满 8 秒
    ctx.override('idle.pool', ({ target, current }) => {
      const rest = current.poses.filter(p => p !== 'hum')
      if (!mine(target?.skin) || !rest.length || rest.length === current.poses.length) return
      return { poses: [...rest, ...rest, ...rest, ...rest.map(() => 'hum')] }
    })
    for (const pose of ['stretch', 'yawn'])
      ctx.override('pet.timing', { pose }, ({ target }) => mine(target?.skin) ? { ms: 8000 } : undefined)
  }
  // 同一个状态有几张图时（思考的托腮和试管、待机的站着和捧南瓜），页面满 8 秒就换，每次回到这个状态还会重新抽一张。
  // 这里记住每个状态正用哪张，一分钟内都用它。几秒就演完的短动作不管
  function hold() {
    const HOLD = 60000, kept = new Map()   // 状态 → 正用的图和开始时间
    const undo = [wrap('showImage', old => (url, instant) => {
      const key = String(url || '').split('?')[0].replace(/(-\d+)?\.\w+$/, '')
      if (key.includes('/claude-xiaoke-') && !(typeof TRANSIENT === 'object' && TRANSIENT[pose])) {
        const k = kept.get(key), now = Date.now()
        if (k && now - k.at < HOLD) url = k.url
        else kept.set(key, { url, at: now })
      }
      return old(url, instant)
    })]
    // 几个对话同时干活时，她左右两边来回转，也是一分钟一次
    let side = null, at = 0
    undo.push(wrap('multiPose', old => () => {
      if (typeof multi === 'object' && multi && !multi.asking && String(currentUrl).includes('/claude-xiaoke-')) {
        const now = Date.now()
        if (side && now - at < HOLD) multi.side = side
        else if (multi.side !== side) { side = multi.side; at = now }
      }
      return old()
    }))
    return () => undo.forEach(f => f())
  }

  // ---- 四、干完就歇着。Claude Code 收尾几秒后还会补一条 SubagentStop，CrossPet 当成又在干活，要思考三分钟才停 ----
  function settle() {
    const done = new Map()   // 会话 → 它收尾那条状态
    function fix(sid, s) {
      if (!sid || s?.source !== 'claude-hooks') return s
      const d = done.get(sid)
      if (s.event === 'Stop') {
        done.set(sid, s)
        if (done.size > 100) done.delete(done.keys().next().value)
      } else if (d && s.ts > d.ts) {
        if (s.event === 'SubagentStop') return d
        done.delete(sid)   // 又开工了
      }
      return s
    }
    const skip = old => (...a) => { const s = a[a.length - 1]; if (fix(s?.session, s) === s) return old(...a) }
    const undo = [wrap('applyCharState', skip), wrap('applyClientState', skip), wrap('setSessions', old => (id, map) =>
      old(id, map && Object.fromEntries(Object.entries(map).map(([sid, s]) => [sid, fix(sid, s)]))))]
    return () => undo.forEach(f => f())
  }
  }
})
