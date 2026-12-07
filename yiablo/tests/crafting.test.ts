import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { createHero, MAX_POTIONS } from '../src/characters/HeroData';
import { addItem } from '../src/inventory/Inventory';
import { buyPotion, FORGE_COST, forge, gamble, gamblePrice, potionPrice, salvage, sell, temper } from '../src/items/crafting';
import { generateItem } from '../src/items/generator';
import { RARITIES } from '../src/items/types';

describe('Campamento: comerciante y herrero', () => {
  it('comprar pociones cuesta oro y tiene tope', () => {
    const h = createHero('warrior', 'T', 't');
    h.potions = 0;
    expect(buyPotion(h).ok).toBe(false);
    h.gold = 1e6;
    for (let i = 0; i < 10; i++) buyPotion(h);
    expect(h.potions).toBe(MAX_POTIONS);
    expect(h.gold).toBe(1e6 - potionPrice(h) * MAX_POTIONS);
  });
  it('vender da oro y libera el hueco', () => {
    const h = createHero('warrior', 'T', 't');
    addItem(h, generateItem(new Rng(1), { itemLevel: 5 }));
    expect(sell(h, 0)).toBeGreaterThan(0);
    expect(h.inventory[0]).toBeNull();
  });
  it('despiezar da materiales según la rareza', () => {
    const h = createHero('warrior', 'T', 't');
    addItem(h, generateItem(new Rng(1), { itemLevel: 5, rarity: 'legendary' }));
    salvage(h, 0);
    expect(h.materials.ancient).toBe(1);
    expect(h.inventory[0]).toBeNull();
  });
  it('apostar da como mínimo un objeto mágico', () => {
    const h = createHero('warrior', 'T', 't');
    h.gold = gamblePrice(h) * 10;
    const r = gamble(h, 'ring', new Rng(3));
    expect(r.ok).toBe(true);
    expect(RARITIES.indexOf(r.item!.rarity)).toBeGreaterThanOrEqual(1);
    expect(h.inventory.filter(Boolean).length).toBe(1);
  });
  it('templar cambia un afijo y cobra', () => {
    const h = createHero('warrior', 'T', 't');
    h.gold = 10000;
    h.materials = { common: 10, arcane: 10, ancient: 10 };
    const item = generateItem(new Rng(5), { itemLevel: 10, rarity: 'rare', category: 'ring' });
    const before = JSON.stringify(item.affixes);
    let changed = false;
    for (let i = 0; i < 5 && !changed; i++) {
      expect(temper(h, item, 0, new Rng(100 + i)).ok).toBe(true);
      changed = JSON.stringify(item.affixes) !== before;
    }
    expect(changed).toBe(true);
    expect(h.gold).toBeLessThan(10000);
    expect(new Set(item.affixes.map((a) => a.stat)).size).toBe(item.affixes.length);
  });
  it('forjar exige el recurso de la zona y garantiza la rareza mínima', () => {
    const h = createHero('warrior', 'T', 't');
    h.gold = 1e6;
    expect(forge(h, 0, 'helm', new Rng(1)).ok).toBe(false);
    h.shards.hierba = FORGE_COST;
    const r = forge(h, 0, 'helm', new Rng(1));
    expect(r.ok).toBe(true);
    expect(RARITIES.indexOf(r.item!.rarity)).toBeGreaterThanOrEqual(RARITIES.indexOf('rare'));
    expect(h.shards.hierba).toBe(0);
  });
});
