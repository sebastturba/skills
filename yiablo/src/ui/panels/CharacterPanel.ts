import { computeBuild } from '../../characters/Build';
import { xpToNext } from '../../classes/Progression';
import { CLASSES, type Attributes } from '../../data/classes';
import { respecCost } from '../../items/crafting';
import { ATTR, deriveStats } from '../../stats/Derived';
import { button, el, fmt, pct } from '../dom';
import { frame, type Panel, type PanelContext } from './Panel';

const ATTRS: Array<{ key: keyof Attributes; name: string; desc: (primary: boolean) => string }> = [
  { key: 'strength', name: 'Fuerza', desc: (p) => `+${ATTR.ARMOR_PER_STR} armadura por punto${p ? ' · +1 % de daño' : ''}` },
  { key: 'dexterity', name: 'Destreza', desc: (p) => `+${(ATTR.CRIT_PER_DEX * 100).toFixed(1)} % crítico y esquiva por punto${p ? ' · +1 % de daño' : ''}` },
  { key: 'intelligence', name: 'Inteligencia', desc: (p) => `+${(ATTR.RES_PER_INT * 100).toFixed(2)} % resistencias por punto${p ? ' · +1 % de daño' : ''}` },
  { key: 'vitality', name: 'Vitalidad', desc: () => `+${ATTR.LIFE_PER_VIT} de vida por punto` },
];

/** Ficha del personaje: atributos asignables y estadísticas derivadas. */
export class CharacterPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;

  constructor(private readonly ctx: PanelContext) {
    const f = frame('Personaje', ctx);
    this.root = f.overlay;
    this.body = f.body;
    this.render();
  }

  render(): void {
    const { hero } = this.ctx;
    const cls = CLASSES[hero.classId];
    const build = computeBuild(hero);
    const s = deriveStats(build.base, build.block);
    this.body.innerHTML = '';
    const wrap = el('div', 'char scroll', '', this.body);

    const left = el('div', 'col', '', wrap);
    el('div', '', `<b style="color:var(--gold-hi);font-weight:normal">${hero.name}</b> · ${cls.name} · Nivel ${hero.level}`, left);
    el('div', 'hint', `Experiencia ${fmt(hero.xp)} / ${fmt(xpToNext(hero.level))}`, left);
    el('div', '', `Puntos de atributo: <b style="color:var(--gold-hi)">${hero.attributePoints}</b>`, left);
    for (const a of ATTRS) {
      const row = el('div', 'attr', '', left);
      const b = el('b', '', a.name, row);
      el('small', '', a.desc(cls.primary === a.key), b);
      el('span', 'v', String(Math.round(build.block[a.key] ?? 0)), row);
      const plus = button('plus', '+', () => {
        if (hero.attributePoints <= 0) return;
        hero.attributePoints--;
        hero.allocated[a.key]++;
        this.ctx.changed();
        this.render();
      }, row, `Asignar ${a.name}`);
      plus.disabled = hero.attributePoints <= 0;
    }
    const spent = Object.values(hero.allocated).reduce((x, y) => x + y, 0);
    const cost = respecCost(hero);
    const r = button('btn small', `Reiniciar atributos (${fmt(cost)} oro)`, () => {
      if (hero.gold < cost) return this.ctx.toast('Oro insuficiente', 'warn');
      hero.gold -= cost;
      hero.attributePoints += spent;
      hero.allocated = { strength: 0, dexterity: 0, intelligence: 0, vitality: 0 };
      this.ctx.changed();
      this.render();
    }, left);
    r.disabled = spent === 0;

    const right = el('div', 'statlist', '', wrap);
    const avgDmg = ((s.weaponMin + s.weaponMax) / 2) * s.dmgMult.physical;
    const rows: Array<[string, string]> = [
      ['Vida', fmt(s.maxLife)],
      ['Regeneración de vida', `${s.lifeRegen.toFixed(1)}/s`],
      [cls.resourceName, fmt(s.maxResource)],
      ['Daño del arma', `${fmt(s.weaponMin)}–${fmt(s.weaponMax)}`],
      ['Daño medio (físico)', fmt(avgDmg)],
      ['Probabilidad de crítico', pct(s.critChance, 1)],
      ['Daño crítico', `+${pct(s.critMulti)}`],
      ['Velocidad de ataque', pct(s.attackSpeed)],
      ['Velocidad de movimiento', pct(s.moveSpeed / build.base.baseMoveSpeed)],
      ['Armadura', fmt(s.armor)],
      ['Esquiva', pct(s.dodge, 1)],
      ['Bloqueo', pct(s.block, 1)],
      ['Res. fuego / frío', `${pct(s.res.fire)} / ${pct(s.res.cold)}`],
      ['Res. rayo / veneno', `${pct(s.res.lightning)} / ${pct(s.res.poison)}`],
      ['Reducción de enfriamiento', pct(s.cdr)],
      ['Prob. de estado', `+${pct(s.statusChance)}`],
      ['Hallazgo mágico / oro', `+${pct(s.magicFind)} / +${pct(s.goldFind)}`],
      ['Espinas', fmt(s.thorns)],
      ['Muertes / bajas', `${hero.stats.deaths} / ${fmt(hero.stats.kills)}`],
      ['Jefes derrotados', String(hero.stats.bossKills)],
      ['Tiempo jugado', `${Math.floor(hero.stats.playMs / 3600000)} h ${Math.floor((hero.stats.playMs / 60000) % 60)} min`],
    ];
    for (const [k, v] of rows) {
      el('span', '', k, right);
      el('span', '', v, right);
    }
  }
}
