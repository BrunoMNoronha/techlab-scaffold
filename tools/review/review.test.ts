import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { fields } from '../plan/project.ts';
import { review } from './review.ts';

it('exige revisão atual e invalida aceite com alterações', () => {
  const root = mkdtempSync(join(tmpdir(),'design-'));
  try {
    mkdirSync(join(root,'docs/specs'),{recursive:true});
    mkdirSync(join(root,'design/extra'),{recursive:true});
    writeFileSync(join(root,'PROJECT.md'),fields.map(f => '## '+f+'\nAzul').join('\n'));
    const f = {id:'F-001',titulo:'Cartão',prioridade:'alta',dependencias:[],regras:['Título'],criterios:['Exibir']};
    writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(f)+'\n```');
    mkdirSync(join(root,'docs/decisions'));
    const asset = join(root,'design/extra/tela.svg');
    writeFileSync(asset,'original');
    writeFileSync(join(root,'design/F-001.md'),'Usar quadro azul.\n- [x] tela.svg');
    const first = review(root,f.id);
    expect(first.accepted).toBe(false);
    const approval = {hash:first.hash,name:'Teste'};
    expect(review(root,f.id,approval).accepted).toBe(true);
    expect(() => review(root,f.id,approval)).toThrow();
    writeFileSync(asset,'novo');
    expect(review(root,f.id).accepted).toBe(false);
    expect(() => review(root,f.id,approval)).toThrow('desatualizada');
    writeFileSync(asset,'original');
    f.regras = ['Outra'];
    writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(f)+'\n```');
    expect(review(root,f.id).accepted).toBe(false);
  } finally { rmSync(root,{recursive:true,force:true}); }
});
