import type { World } from '../sim/world';
import type { Stance } from '../sim/types';
import { aliveVehicles, typeDef, weaponGroups } from '../sim/company';
import { VEHICLES } from '../data/weapons';
import { ENTRENCH_NAMES, ENTRENCH_THRESHOLDS } from '../sim/entrench';

/** Right-hand inspector: the per-weapon bookkeeping made visible. */
export function renderPanel(el: HTMLElement, world: World, selected: Set<number>): void {
  const companies = world.companies.filter((c) => selected.has(c.id) && !c.destroyed);
  if (companies.length === 0) {
    el.innerHTML = `<div class="muted">No company selected.<br><br>
      Drag to select &middot; right-click to order<br>
      Space pauses &middot; 1/2/3 sets speed</div>`;
    return;
  }

  const stances: { id: Stance; label: string }[] = [
    { id: 'defend', label: 'Defend' },
    { id: 'digin', label: 'Dig In' },
    { id: 'holdfire', label: 'Hold Fire' },
  ];
  const allShare = (s: Stance) => companies.every((c) => c.stance === s);
  const stanceRow = `<div class="stance-row">${stances
    .map(
      (s) =>
        `<button data-stance="${s.id}" class="${allShare(s.id) ? 'active' : ''}">${s.label}</button>`,
    )
    .join('')}</div>`;

  const parts: string[] = [stanceRow];
  for (const c of companies.slice(0, 4)) {
    const def = typeDef(c);
    const groups = weaponGroups(c);
    const rows = def.weapons
      .map((w) => {
        const g = groups.find((x) => x.weapon.id === w.weaponId);
        const have = c.weaponCounts[w.weaponId] ?? 0;
        const manned = g?.operational ?? 0;
        const silent = have - manned;
        return `<tr><td>${g?.weapon.name ?? w.weaponId}</td>
          <td class="num">${manned}/${have}${silent > 0 ? ` <span class="warn">(${silent} uncrewed)</span>` : ''}</td></tr>`;
      })
      .join('');

    let vehRow = '';
    if (def.vehicles) {
      const veh = VEHICLES[def.vehicles.vehicleId];
      vehRow = `<tr><td>${veh.name}</td>
        <td class="num">${aliveVehicles(c)}/${def.vehicles.count}</td></tr>`;
    }

    const status =
      c.flank === 'surrounded'
        ? '<span class="warn">CUT OFF</span>'
        : c.flank === 'flanked'
          ? '<span class="flank">FLANKED</span>'
          : c.engaged
            ? '<span class="warn">IN CONTACT</span>'
            : c.order
              ? 'moving'
              : c.stance === 'digin'
                ? 'digging in'
                : 'holding';

    let entrenchLine = '';
    if (c.entrenchLevel > 0 || c.stance === 'digin') {
      const nextAt = ENTRENCH_THRESHOLDS[c.entrenchLevel + 1];
      const pct =
        nextAt !== undefined
          ? ` &middot; ${Math.floor(
              ((c.entrenchProgress - ENTRENCH_THRESHOLDS[c.entrenchLevel]) /
                (nextAt - ENTRENCH_THRESHOLDS[c.entrenchLevel])) * 100,
            )}% to next`
          : '';
      entrenchLine = `<div class="stat">Position: <span class="num">${ENTRENCH_NAMES[c.entrenchLevel]}</span>${pct}</div>`;
    }

    parts.push(`
      <div class="unit-card">
        <div class="unit-name">${c.name}</div>
        <div class="unit-type">${def.name} &middot; ${status}</div>
        ${def.personnel > 0 ? `<div class="stat">Personnel <span class="num">${Math.floor(c.personnel)}/${def.personnel}</span></div>` : ''}
        ${entrenchLine}
        <table>${vehRow}${rows}</table>
      </div>`);
  }
  if (companies.length > 4) {
    parts.push(`<div class="muted">+${companies.length - 4} more selected</div>`);
  }
  el.innerHTML = parts.join('');
}

export function renderEvents(el: HTMLElement, world: World): void {
  const recent = world.events.slice(-6).reverse();
  el.innerHTML = recent
    .map((e) => `<div>${formatTime(e.time)} — ${e.text}</div>`)
    .join('');
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600) % 24;
  const m = Math.floor(seconds / 60) % 60;
  const s = Math.floor(seconds) % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}
