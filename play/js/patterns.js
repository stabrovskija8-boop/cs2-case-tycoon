/* =========================================================
   ПАТТЕРНЫ И FLOAT
   Шаблон 0–999 и float у каждого нового экземпляра скина.
   Особые паттерны (Fade, Case Hardened, Crimson Web, Slaughter,
   Marble Fade, Heat Treated, фазы Doppler) влияют на цену.
   ========================================================= */
'use strict';

window.GamePatterns = (() => {
  /* границы износов — те же, что в market.js / модалке предмета */
  const WEAR_BOUNDS = {
    FN: [0, 0.07], MW: [0.07, 0.15], FT: [0.15, 0.38],
    WW: [0.38, 0.45], BS: [0.45, 1],
  };

  /* фазы Doppler: название -> вес при ролле */
  const DOPPLER_PHASES = [
    ['Phase 1', 27], ['Phase 3', 27], ['Phase 2', 21], ['Phase 4', 17],
    ['Emerald', 4], ['Ruby', 2], ['Sapphire', 1.3], ['Black Pearl', 0.7],
  ];

  const PHASE_MULT = {
    'Ruby': 3.2, 'Sapphire': 4.1, 'Black Pearl': 5.2, 'Emerald': 3.6,
    'Doppler Phase 2': 1.25, 'Doppler Phase 4': 1.15,
    'Phase 1': 1, 'Phase 2': 1.25, 'Phase 3': 1, 'Phase 4': 1.15,
    'Marble Fade': 1.4, 'Fire & Ice': 2.1,
  };

  const SLAUGHTER = [
    ['', 1], ['Heart', 1.15], ['Diamond', 1.35], ['Angel', 1.25], ['Phoenix', 1.3],
  ];

  function normPhase(phase) {
    if (!phase) return null;
    return String(phase).replace(/^Doppler\s+/i, '');
  }

  function phaseMult(phase) {
    if (!phase) return 1;
    if (PHASE_MULT[phase] != null) return PHASE_MULT[phase];
    const n = normPhase(phase);
    return PHASE_MULT[n] != null ? PHASE_MULT[n] : 1;
  }

  /* семейство паттернов по названию скина */
  function familyOf(it) {
    const s = String((it && it.s) || '');
    if (s === 'Fade') return 'fade';
    if (s === 'Marble Fade') return 'marble';
    if (s === 'Case Hardened') return 'case';
    if (s === 'Crimson Web') return 'crimson';
    if (s === 'Slaughter') return 'slaughter';
    if (s === 'Heat Treated') return 'heat';
    if (s === 'Doppler') return 'doppler';
    return null;
  }

  function rollTemplate() {
    return Math.floor(Math.random() * 1000);
  }

  function rollPhase(it) {
    if (familyOf(it) !== 'doppler') return null;
    const total = DOPPLER_PHASES.reduce((a, x) => a + x[1], 0);
    let r = Math.random() * total;
    for (const [name, w] of DOPPLER_PHASES) {
      r -= w;
      if (r < 0) return name;
    }
    return 'Phase 3';
  }

  /* float в пределах выбранного износа и допустимого диапазона скина */
  function rollFloat(it, wear) {
    const b = WEAR_BOUNDS[wear || 'FT'] || WEAR_BOUNDS.FT;
    const fmin = it && it.fmin != null ? it.fmin : 0;
    const fmax = it && it.fmax != null ? it.fmax : 1;
    const min = Math.max(b[0], fmin);
    const max = Math.min(b[1], fmax);
    let f;
    if (max > min) f = min + Math.random() * (max - min);
    else {
      const lo = Math.max(0, Math.min(1, fmin));
      const hi = Math.max(lo, Math.min(1, fmax));
      f = lo + Math.random() * (hi - lo);
    }
    return +f.toFixed(6);
  }

  function fmtFloat(flt) {
    if (flt == null || !isFinite(Number(flt))) return '';
    return Number(flt).toFixed(6);
  }

  /* влияние float: низкий float внутри износа ценится выше (≈ ±8%) */
  function floatFactor(wear, flt) {
    if (flt == null || !isFinite(Number(flt))) return 1;
    const b = WEAR_BOUNDS[wear || 'FT'] || WEAR_BOUNDS.FT;
    const span = b[1] - b[0] || 1;
    const t = Math.max(0, Math.min(1, (Number(flt) - b[0]) / span));
    return 0.92 + (1 - t) * 0.16;
  }

  function patternPremium(family, pat) {
    if (!family || pat == null || !isFinite(Number(pat))) return 1;
    const p = ((Math.round(Number(pat)) % 1000) + 1000) % 1000;
    switch (family) {
      case 'fade': {
        const pct = 80 + Math.round((p / 999) * 20);
        return 0.95 + ((pct - 80) / 20) * 0.4;
      }
      case 'case':
      case 'heat': {
        const blue = Math.round((p / 999) * 100);
        const top = family === 'case' ? 1.5 : 1.2;
        return 1 + Math.pow(blue / 100, 1.6) * top;
      }
      case 'crimson': {
        const webs = 1 + Math.floor((p / 1000) * 4);
        return 1 + (webs - 1) * 0.2;
      }
      case 'slaughter': {
        return SLAUGHTER[p % SLAUGHTER.length][1];
      }
      case 'marble': {
        const k = p % 100;
        if (k < 12) return 2.1;
        if (k < 40) return 1.4;
        if (k < 75) return 1.2;
        return 1.1;
      }
      default:
        return 1;
    }
  }

  function patternLabel(family, pat, phase) {
    if (family === 'doppler') {
      const ph = normPhase(phase);
      if (!ph) return '';
      if (ph === 'Phase 1' || ph === 'Phase 3') return `Doppler ${ph}`;
      if (ph === 'Phase 2' || ph === 'Phase 4') return `Doppler ${ph}`;
      return `Doppler ${ph}`;
    }
    if (pat == null || !isFinite(Number(pat))) return '';
    const p = ((Math.round(Number(pat)) % 1000) + 1000) % 1000;
    switch (family) {
      case 'fade': return `Fade ${80 + Math.round((p / 999) * 20)}%`;
      case 'case': return `Blue ${Math.round((p / 999) * 100)}%`;
      case 'heat': return `Blue ${Math.round((p / 999) * 100)}%`;
      case 'crimson': return `Паутина ×${1 + Math.floor((p / 1000) * 4)}`;
      case 'slaughter': {
        const nm = SLAUGHTER[p % SLAUGHTER.length][0];
        return nm ? `Slaughter · ${nm}` : '';
      }
      case 'marble': {
        const k = p % 100;
        if (k < 12) return 'Fire & Ice';
        if (k < 40) return 'Tri-color';
        if (k < 75) return 'Fade';
        return 'Gold';
      }
      default: return '';
    }
  }

  function info(it, wear, flt, pat, phase) {
    const family = familyOf(it);
    const ph = normPhase(phase);
    const fm = floatFactor(wear, flt);
    let pm = 1;
    if (family === 'doppler') pm = phase ? phaseMult(phase) : 1;
    else {
      pm = patternPremium(family, pat);
      if (phase) pm = Math.max(pm, phaseMult(phase));
    }
    const label = patternLabel(family, pat, phase) || (phase && family !== 'doppler' ? patternLabel(family, pat, phase) : '');
    return {
      family, phase: ph, label,
      floatMult: fm, patternMult: pm, mult: fm * pm,
      hasPat: pat != null, hasFloat: flt != null,
    };
  }

  function pickWeighted(list) {
    const total = list.reduce((a, x) => a + x[1], 0);
    let r = Math.random() * total;
    for (const [val, w] of list) {
      r -= w;
      if (r < 0) return val;
    }
    return list[0][0];
  }

  /* общий ролл паттерна/фазы для нового экземпляра */
  function rollFor(it, wear) {
    const pat = rollTemplate();
    const phase = rollPhase(it);
    const flt = wear ? rollFloat(it, wear) : null;
    return { pat, phase, float: flt };
  }

  function labelOf(it, wear, flt, pat, phase) {
    return info(it, wear, flt, pat, phase).label;
  }

  function mult(it, wear, flt, pat, phase) {
    return info(it, wear, flt, pat, phase).mult;
  }

  /* массив подписей для карточки/модалки */
  function tags(it, wear, flt, pat, phase) {
    const out = [];
    if (pat != null) out.push(`Шаблон #${pat}`);
    if (flt != null) out.push(`Float ${fmtFloat(flt)}`);
    const lb = labelOf(it, wear, flt, pat, phase);
    if (lb) out.push(lb);
    return out;
  }

  /* компактный HTML-бейдж с паттерном/float */
  function badge(it, wear, flt, pat, phase) {
    const out = [];
    const inf = info(it, wear, flt, pat, phase);
    if (pat != null) out.push(`<span class="pat-b" title="Шаблон паттерна">#${pat}</span>`);
    if (flt != null) out.push(`<span class="flt-b" title="Float">F ${fmtFloat(flt)}</span>`);
    if (inf.label) out.push(`<span class="pat-s" title="${inf.label} · ×${inf.patternMult.toFixed(2)}">${inf.label}</span>`);
    return out.join('');
  }

  function clearText(it, wear, flt, pat, phase) {
    const parts = [];
    if (pat != null) parts.push(`шаблон #${pat}`);
    if (flt != null) parts.push(`float ${fmtFloat(flt)}`);
    const lb = labelOf(it, wear, flt, pat, phase);
    if (lb) parts.push(lb);
    return parts.join(' · ');
  }

  return {
    WEAR_BOUNDS, DOPPLER_PHASES, PHASE_MULT,
    familyOf, rollTemplate, rollPhase, rollFloat, rollFor, fmtFloat,
    floatFactor, phaseMult, patternPremium, patternLabel, info,
    mult, priceMult: mult, labelOf, tags, badge, clearText, normPhase,
  };
})();
