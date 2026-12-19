import { CROWN_144_RELIC_ID, goldRelicId, silverRelicId } from '../engine/mastery';
import { CORE_TABLES } from '../engine/types';

export interface TableRelicInfo {
  table: number;
  silverId: string;
  goldId: string;
  title: string;
}

export const TABLE_RELICS: TableRelicInfo[] = CORE_TABLES.map((table) => ({
  table,
  silverId: silverRelicId(table),
  goldId: goldRelicId(table),
  title: `${table}× Table Trophy`,
}));

export const CROWN_OF_144_INFO = {
  id: CROWN_144_RELIC_ID,
  title: 'Crown of 144',
  description: 'Awarded for timed fluency across all 121 core facts (2×–12×).',
};
