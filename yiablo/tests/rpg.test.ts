import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { computeBuild } from '../src/characters/Build';
import { createHero, INVENTORY_SIZE, unlockedSkills } from '../src/characters/HeroData';
import { grantXp, MAX_LEVEL, monsterXp, xpToNext } from '../src/classes/Progression';
import { BOSSES } from '../src/data/enemies';
import { SKILLS } from '../src/data/skills';
import { TREES } from '../src/data/trees';
import { ZONES } from '../src/data/zones';
import { equipFromInventory, unequip } from '../src/equipment/Equipment';
import { addItem, freeSlot, sortInventory } from '../src/inventory/Inventory';
import { generateItem, generateUnique, rollRarity } from '../src/items/generator';
import { canEquip, compareItems, itemStats } from '../src/items/stats';
import { CATEGORIES, RARITIES, type ItemCategory } from '../src/items/types';
import { UNIQUES } from '../src/items/uniques';
import { POWERS } from '../src/items/powers';
import { bossDrops, chestDrops, monsterDrops } from '../src/loot/LootTables';
import { QUESTS } from '../src/quests/QuestData';
import { questEvent, syncQuests } from '../src/quests/QuestSystem';
import { migrate } from '../src/save/SaveSystem';
import { canAllocate, canRefund, nodeEffects } from '../src/skills/SkillTree';

describe('Objetos', () => {
  it('la generación es determinista con la misma semilla', () => {
    const a = generateItem(new Rng(5), { itemLevel: 10 });
    const b = generateItem(new Rng(5), { itemLevel: 10 });
    expect({ ...a, uid: '' }).toEqual({ ...b, uid: '' });
  });
  it('cada rareza tiene su número de afijos y los legendarios un poder', () => {
    const rng = new Rng(9);
    for (const rarity of ['normal', 'magic', 'rare', 'epic', 'legendary'] as const) {
      for (let i = 0; i < 30; i++) {
        const it = generateItem(rng, { itemLevel: 20, rarity });
        expect(it.rarity).toBe(rarity);
        if (rarity === 'normal') expect(it.affixes.length).toBe(0);
        if (rarity === 'legendary') expect(it.power && POWERS[it.power]).toBeTruthy();
      }
    }
  });
  it('genera las 12 categorías pedidas', () => {
    const cats: ItemCategory[] = ['helm', 'chest', 'gloves', 'pants', 'boots', 'sword', 'axe', 'staff', 'bow', 'shield', 'ring', 'amulet'];
    const rng = new Rng(3);
    for (const c of cats) {
      expect(CATEGORIES[c]).toBeTruthy();
      expect(generateItem(rng, { itemLevel: 5, category: c }).category).toBe(c);
    }
  });
  it('el hallazgo mágico y la rareza mínima mejoran la rareza', () => {
    const rng = new Rng(1);
    const score = (mf: number) => {
      let s = 0;
      for (let i = 0; i < 4000; i++) s += RARITIES.indexOf(rollRarity(rng, mf));
      return s;
    };
    expect(score(2)).toBeGreaterThan(score(0));
    for (let i = 0; i < 200; i++) expect(RARITIES.indexOf(rollRarity(rng, 0, 'rare'))).toBeGreaterThanOrEqual(2);
  });
  it('los objetos de más nivel son más fuertes', () => {
    const low = generateItem(new Rng(2), { itemLevel: 1, category: 'sword', rarity: 'normal' });
    const high = generateItem(new Rng(2), { itemLevel: 40, category: 'sword', rarity: 'normal' });
    expect(high.damage!.max).toBeGreaterThan(low.damage!.max);
    expect(high.reqLevel).toBeGreaterThan(low.reqLevel);
  });
  it('todos los únicos de jefes existen y se generan', () => {
    for (const b of Object.values(BOSSES)) {
      for (const id of b.uniqueDrops) {
        expect(UNIQUES[id]).toBeTruthy();
        const u = generateUnique(new Rng(1), id, 10);
        expect(u.rarity).toBe('unique');
        expect(u.name).toBe(UNIQUES[id].name);
      }
    }
  });
  it('restricciones de clase y nivel', () => {
    const staff = generateItem(new Rng(1), { itemLevel: 1, category: 'staff' });
    expect(canEquip(staff, 'warrior', 50).ok).toBe(false);
    expect(canEquip(staff, 'sorcerer', 50).ok).toBe(true);
    const hi = generateItem(new Rng(1), { itemLevel: 40, category: 'ring' });
    expect(canEquip(hi, 'sorcerer', 1).ok).toBe(false);
  });
  it('comparar contra un hueco vacío solo da mejoras', () => {
    const ring = generateItem(new Rng(4), { itemLevel: 10, category: 'ring', rarity: 'rare' });
    for (const d of compareItems(ring, undefined)) expect(d.delta).toBeGreaterThan(0);
  });
});

describe('Inventario y equipo', () => {
  it('añadir, ordenar y detectar inventario lleno', () => {
    const hero = createHero('warrior', 'T', 't');
    const rng = new Rng(1);
    for (let i = 0; i < INVENTORY_SIZE; i++) expect(addItem(hero, generateItem(rng, { itemLevel: 1 }))).toBe(i);
    expect(freeSlot(hero)).toBe(-1);
    expect(addItem(hero, generateItem(rng, { itemLevel: 1 }))).toBe(-1);
    sortInventory(hero);
    expect(hero.inventory.filter(Boolean).length).toBe(INVENTORY_SIZE);
  });
  it('equipar cambia las estadísticas y lo anterior vuelve al inventario', () => {
    const hero = createHero('warrior', 'T', 't');
    const rng = new Rng(2);
    const a = generateItem(rng, { itemLevel: 1, category: 'sword', rarity: 'rare' });
    const b = generateItem(rng, { itemLevel: 1, category: 'sword', rarity: 'magic' });
    addItem(hero, a);
    addItem(hero, b);
    expect(equipFromInventory(hero, 0).ok).toBe(true);
    expect(hero.equipment.weapon?.uid).toBe(a.uid);
    expect(equipFromInventory(hero, 1).ok).toBe(true);
    expect(hero.equipment.weapon?.uid).toBe(b.uid);
    expect(hero.inventory[1]?.uid).toBe(a.uid);
    expect(computeBuild(hero).weaponStyle).toBe('sword');
    expect(unequip(hero, 'weapon').ok).toBe(true);
    expect(hero.equipment.weapon).toBeUndefined();
  });
  it('cada clase empieza con un arma que puede usar', () => {
    for (const id of ['warrior', 'sorcerer', 'hunter'] as const) {
      const h = createHero(id, 'T', 't');
      expect(h.equipment.weapon).toBeTruthy();
      expect(canEquip(h.equipment.weapon!, id, 1).ok).toBe(true);
    }
  });
  it('un arma a dos manos quita el escudo', () => {
    const hero = createHero('hunter', 'T', 't');
    const rng = new Rng(3);
    addItem(hero, generateItem(rng, { itemLevel: 1, category: 'sword' }));
    equipFromInventory(hero, 0);
    // El cazador no usa escudo: probamos con el guerrero y un hacha a dos manos si existe.
    const w = createHero('warrior', 'T', 't');
    addItem(w, generateItem(rng, { itemLevel: 1, category: 'shield' }));
    equipFromInventory(w, 0);
    expect(w.equipment.offhand).toBeTruthy();
    const twoH = Object.entries(CATEGORIES).find(([, c]) => c.twoHanded && (!c.classes || c.classes.includes('warrior')));
    if (twoH) {
      addItem(w, generateItem(rng, { itemLevel: 1, category: twoH[0] as ItemCategory }));
      equipFromInventory(w, w.inventory.findIndex(Boolean));
      expect(w.equipment.offhand).toBeUndefined();
    }
  });
  it('los anillos ocupan los dos huecos', () => {
    const hero = createHero('sorcerer', 'T', 't');
    const rng = new Rng(4);
    addItem(hero, generateItem(rng, { itemLevel: 1, category: 'ring' }));
    addItem(hero, generateItem(rng, { itemLevel: 1, category: 'ring' }));
    equipFromInventory(hero, 0);
    equipFromInventory(hero, 1);
    expect(hero.equipment.ring1 && hero.equipment.ring2).toBeTruthy();
  });
  it('itemStats suma afijos y armadura', () => {
    const it = generateItem(new Rng(8), { itemLevel: 10, category: 'chest', rarity: 'rare' });
    const s = itemStats(it);
    expect(s.armor).toBe(it.armor);
    expect(Object.keys(s).length).toBeGreaterThanOrEqual(it.affixes.length);
  });
});

describe('Progresión', () => {
  it('la experiencia sube de nivel y da puntos', () => {
    const hero = createHero('warrior', 'T', 't');
    const gained = grantXp(hero, xpToNext(1) + xpToNext(2));
    expect(gained).toBe(2);
    expect(hero.level).toBe(3);
    expect(hero.attributePoints).toBe(10);
    expect(hero.skillPoints).toBe(2);
  });
  it('el nivel máximo es un tope', () => {
    const hero = createHero('warrior', 'T', 't');
    grantXp(hero, 1e12);
    expect(hero.level).toBe(MAX_LEVEL);
    expect(grantXp(hero, 1000)).toBe(0);
  });
  it('los monstruos muy por debajo dan menos experiencia', () => {
    expect(monsterXp(10, 1, 20)).toBeLessThan(monsterXp(10, 20, 20));
  });
});

describe('Árbol de habilidades', () => {
  for (const [cls, tree] of Object.entries(TREES)) {
    it(`${cls}: todo el árbol es alcanzable desde el inicio y los enlaces son simétricos`, () => {
      const seen = new Set([tree.start]);
      const stack = [tree.start];
      while (stack.length) {
        for (const l of tree.nodes[stack.pop()!].links) {
          if (!seen.has(l)) {
            seen.add(l);
            stack.push(l);
          }
        }
      }
      expect(seen.size).toBe(Object.keys(tree.nodes).length);
      for (const n of Object.values(tree.nodes)) for (const l of n.links) expect(tree.nodes[l].links).toContain(n.id);
    });
    it(`${cls}: cada nodo tiene un efecto real y las habilidades existen`, () => {
      for (const n of Object.values(tree.nodes)) {
        if (n.kind === 'start') continue;
        expect(nodeEffects(n).length).toBeGreaterThan(0);
        if (n.skill) expect(SKILLS[n.skill]).toBeTruthy();
        for (const m of n.mods ?? []) expect(SKILLS[m.skill]).toBeTruthy();
      }
    });
  }
  it('asignar exige conexión y quitar no deja nodos sueltos', () => {
    const tree = TREES.warrior;
    const first = tree.nodes[tree.start].links[0];
    const second = tree.nodes[first].links.find((l) => l !== tree.start)!;
    const alloc = new Set([tree.start]);
    expect(canAllocate(tree, alloc, second)).toBe(false);
    expect(canAllocate(tree, alloc, first)).toBe(true);
    alloc.add(first);
    alloc.add(second);
    expect(canRefund(tree, alloc, first)).toBe(false);
    expect(canRefund(tree, alloc, second)).toBe(true);
  });
  it('los nodos asignados cambian las estadísticas y desbloquean habilidades', () => {
    const hero = createHero('sorcerer', 'T', 't');
    const tree = TREES.sorcerer;
    const skillNode = Object.values(tree.nodes).find((n) => n.skill)!;
    // Asigna el camino más corto hasta el nodo de habilidad (BFS).
    const prev = new Map<string, string>();
    const q = [tree.start];
    const seen = new Set(q);
    while (q.length) {
      const c = q.shift()!;
      for (const l of tree.nodes[c].links) if (!seen.has(l)) {
        seen.add(l);
        prev.set(l, c);
        q.push(l);
      }
    }
    const path: string[] = [];
    for (let c = skillNode.id; c !== tree.start; c = prev.get(c)!) path.unshift(c);
    const before = JSON.stringify(computeBuild(hero).block);
    hero.tree.push(...path);
    expect(unlockedSkills(hero)).toContain(skillNode.skill);
    expect(JSON.stringify(computeBuild(hero).block)).not.toBe(before);
  });
});

describe('Misiones', () => {
  it('hay misión principal y dos secundarias por zona', () => {
    for (const z of ZONES) {
      const qs = QUESTS.filter((q) => q.zone === z.index);
      expect(qs.filter((q) => q.kind === 'main').length).toBe(1);
      expect(qs.filter((q) => q.kind === 'side').length).toBeGreaterThanOrEqual(2);
    }
  });
  it('matar al jefe completa la misión principal', () => {
    const hero = createHero('warrior', 'T', 't');
    syncQuests(hero);
    expect(hero.quests.length).toBeGreaterThan(0);
    const done = questEvent(hero, { type: 'boss', zone: 0, boss: ZONES[0].boss });
    expect(done.map((q) => q.kind)).toContain('main');
    // Repetir no la completa otra vez.
    expect(questEvent(hero, { type: 'boss', zone: 0, boss: ZONES[0].boss }).length).toBe(0);
  });
  it('las misiones de otras zonas no avanzan', () => {
    const hero = createHero('warrior', 'T', 't');
    syncQuests(hero);
    expect(questEvent(hero, { type: 'boss', zone: 3, boss: ZONES[3].boss }).length).toBe(0);
  });
  it('desbloquear zona activa sus misiones', () => {
    const hero = createHero('warrior', 'T', 't');
    syncQuests(hero);
    const n = hero.quests.length;
    hero.zones.unlocked = 1;
    syncQuests(hero);
    expect(hero.quests.length).toBeGreaterThan(n);
  });
});

describe('Botín', () => {
  const ctx = { level: 10, classId: 'warrior' as const, magicFind: 0, goldFind: 0 };
  it('el jefe deja un legendario garantizado la primera vez', () => {
    for (let s = 0; s < 20; s++) {
      const drops = bossDrops(new Rng(s), ['astas_morvhal'], ctx, true);
      expect(drops.some((d) => d.kind === 'item' && d.item.rarity === 'legendary')).toBe(true);
    }
  });
  it('los élites sueltan más que los normales', () => {
    const rng = new Rng(11);
    let normal = 0;
    let rare = 0;
    for (let i = 0; i < 300; i++) {
      normal += monsterDrops(rng, 'normal', ctx).filter((d) => d.kind === 'item').length;
      rare += monsterDrops(rng, 'rare', ctx).filter((d) => d.kind === 'item').length;
    }
    expect(rare).toBeGreaterThan(normal * 3);
  });
  it('los cofres siempre dan oro y algún objeto', () => {
    const d = chestDrops(new Rng(1), ctx, 'normal');
    expect(d.some((x) => x.kind === 'gold')).toBe(true);
    expect(d.some((x) => x.kind === 'item')).toBe(true);
  });
});

describe('Guardado', () => {
  it('migrate repara partidas incompletas y rechaza basura', () => {
    expect(migrate(null)).toBeNull();
    expect(migrate({ version: 99 })).toBeNull();
    const h = migrate({ version: 1, classId: 'hunter', level: 4, inventory: [null] });
    expect(h).not.toBeNull();
    expect(h!.inventory.length).toBe(INVENTORY_SIZE);
    expect(h!.tree).toContain(TREES.hunter.start);
    expect(h!.zones.cleared.length).toBe(5);
  });
  it('una partida serializada vuelve igual', () => {
    const hero = createHero('sorcerer', 'Ana', 'x');
    addItem(hero, generateItem(new Rng(1), { itemLevel: 3 }));
    expect(migrate(JSON.parse(JSON.stringify(hero)))).toEqual(hero);
  });
});
