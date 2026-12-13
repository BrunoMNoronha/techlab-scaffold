import { expect, it } from 'vitest';
import { order } from './features.ts';

const a = { id:'F-001', titulo:'Adicionar', prioridade:'baixa', regras:['Título obrigatório'], criterios:['Recusar vazio'], dependencias:[] };
const b = { ...a, id:'F-002', prioridade:'alta', dependencias:[a.id] };
const c = { ...a, id:'F-003', prioridade:'média' };

it('ordena por dependências, prioridade e ID', () => {
  expect(order([b,a,c])).toEqual([c,a,b]);
  expect(order([c,{...a,prioridade:'média'}])[0].id).toBe(a.id);
});
it('identifica o ciclo', () => {
  expect(() => order([{...a,dependencias:[b.id]},b])).toThrow('F-001 → F-002 → F-001');
});
it('identifica dados ausentes e duplicados', () => {
  expect(() => order([b])).toThrow('ausente');
  expect(() => order([a,a])).toThrow('duplicado');
  expect(() => order([{...a, criterios:[]}])).toThrow('criterios');
  expect(() => order([{...a, prioridade:'urgente'}])).toThrow('prioridade');
});
