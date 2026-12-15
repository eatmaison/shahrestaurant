import { stockRemaining, stockReorder, type StockItem } from "../lib/stock";

export function stockReport(items:readonly StockItem[]) {
  const active = items.filter(item=>!item.archived);
  const empty = active.filter(item=>stockRemaining(item)===0);
  const low = active.filter(stockReorder);
  const flagged = active.filter(item=>item.toOrder);
  // A product can be both empty and marked for purchasing.
  const needs = [...new Set([...empty,...low,...flagged])];
  const units = active.reduce((n,item)=>n+(item.keg ? 0 : item.totalUnits),0);
  const litres = active.reduce((n,item)=>n+(item.keg ? stockRemaining(item) : 0),0)/1000;
  return { total:active.length, empty:empty.length, low:low.length, flagged:flagged.length, needs, units, litres };
}
