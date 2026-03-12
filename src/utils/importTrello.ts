import { BoardColumn, Task, Subtask } from '../store/types';

interface TrelloCheckItem {
  id: string;
  name: string;
  state: 'complete' | 'incomplete';
  pos: number;
}

interface TrelloChecklist {
  id: string;
  name: string;
  idCard: string;
  checkItems: TrelloCheckItem[];
}

interface TrelloCard {
  id: string;
  name: string;
  desc: string;
  idList: string;
  idChecklists: string[];
  pos: number;
  closed: boolean;
}

interface TrelloList {
  id: string;
  name: string;
  closed: boolean;
  pos: number;
}

interface TrelloExport {
  name: string;
  lists: TrelloList[];
  cards: TrelloCard[];
  checklists: TrelloChecklist[];
}

export interface ImportedBoard {
  name: string;
  columns: BoardColumn[];
  tasks: Task[];
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function parseTrelloExport(json: unknown): ImportedBoard {
  const data = json as TrelloExport;

  const openLists = (data.lists ?? [])
    .filter(l => !l.closed)
    .sort((a, b) => a.pos - b.pos);

  const columns: BoardColumn[] = openLists.map((list, index) => ({
    id: generateId(),
    name: list.name,
    order: index,
    _trelloId: list.id,
  } as BoardColumn & { _trelloId: string }));

  const listIdToColumnId = new Map<string, string>();
  openLists.forEach((list, index) => {
    listIdToColumnId.set(list.id, columns[index].id);
  });

  const checklistMap = new Map<string, TrelloChecklist>();
  for (const cl of data.checklists ?? []) {
    checklistMap.set(cl.id, cl);
  }

  const openCards = (data.cards ?? [])
    .filter(c => !c.closed && listIdToColumnId.has(c.idList))
    .sort((a, b) => a.pos - b.pos);

  // Track per-column order
  const columnOrderCounter = new Map<string, number>();

  const tasks: Task[] = openCards.map(card => {
    const columnId = listIdToColumnId.get(card.idList)!;
    const order = columnOrderCounter.get(columnId) ?? 0;
    columnOrderCounter.set(columnId, order + 1);

    const subtasks: Subtask[] = (card.idChecklists ?? [])
      .flatMap(clId => {
        const cl = checklistMap.get(clId);
        if (!cl) return [];
        return [...cl.checkItems]
          .sort((a, b) => a.pos - b.pos)
          .map(item => ({
            id: generateId(),
            label: item.name,
            done: item.state === 'complete',
          }));
      });

    return {
      id: generateId(),
      title: card.name,
      columnId,
      order,
      description: card.desc ?? '',
      subtasks,
      createdAt: Date.now(),
    };
  });

  return {
    name: data.name ?? '',
    columns,
    tasks,
  };
}
