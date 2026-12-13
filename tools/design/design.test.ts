import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { fields } from '../plan/project.ts';
import { design } from './design.ts';

it('gera três instruções e limita as referências às selecionadas', () => {
  const root = mkdtempSync(join(tmpdir(),'design-'));
  try {
    mkdirSync(join(root,'docs/specs'),{recursive:true});
    mkdirSync(join(root,'design/extra'),{recursive:true});
    writeFileSync(join(root,'PROJECT.md'),fields.map(f => '## '+f+'\nAzul').join('\n'));
    const f = {id:'F-001',titulo:'Cartão',prioridade:'alta',dependencias:[],regras:['Título'],criterios:['Exibir']};
    writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(f)+'\n```');
    expect(() => design(root,'F-999')).toThrow('ID');
    expect(design(root,f.id)).toContain('nenhuma');
    const file = join(root,'design/F-001.md');
    writeFileSync(file,'- [x] tela.svg\n- [ ] outra.svg');
    expect(() => design(root,f.id)).toThrow();
    writeFileSync(join(root,'design/extra/tela.svg'),'<svg/>');
    const result = design(root,f.id);
    expect(result.match(/^## /gm)).toHaveLength(3);
    expect(result).toContain('tela.svg');
    expect(result).not.toContain('outra.svg');
    writeFileSync(file,'- [x] ../../PROJECT.md');
    expect(() => design(root,f.id)).toThrow('inválida');
  } finally { rmSync(root,{recursive:true,force:true}); }
});
