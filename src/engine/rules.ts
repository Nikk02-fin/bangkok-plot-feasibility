import table from '../../data/rules/y10.json';
import type { RuleId } from './types';

export interface RuleDef {
  id: RuleId;
  label: string;
  value: number;
  unit: string;
  params?: Record<string, number>;
  display: string;
  condition: string;
  clause: string;
  source: string;
  confidence: 'high' | 'medium';
}

export const RULES: readonly RuleDef[] = table.rules as RuleDef[];
const byId = new Map(RULES.map((r) => [r.id, r]));

export function rule(id: RuleId): RuleDef {
  const r = byId.get(id);
  if (!r) throw new Error(`unknown rule id ${id}`);
  return r;
}

export function param(id: RuleId, key: string): number {
  const v = rule(id).params?.[key];
  if (v === undefined) throw new Error(`rule ${id} has no param ${key}`);
  return v;
}

export const PLAN_NAME: string = table.plan;
