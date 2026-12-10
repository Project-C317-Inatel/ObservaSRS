import { describe, expect, it } from 'vitest';

import { formatarCnpjCadastur, formatarPeriodo } from './formatters';

describe('formatarPeriodo', () => {
  it('troca AAAA-MM por MM/AAAA', () => {
    expect(formatarPeriodo('2026-03')).toBe('03/2026');
  });

  it('devolve o texto original se não estiver no formato esperado', () => {
    expect(formatarPeriodo('março')).toBe('março');
  });
});

describe('formatarCnpjCadastur', () => {
  it('coloca a máscara em um CNPJ numérico', () => {
    expect(formatarCnpjCadastur('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('coloca a máscara em um CNPJ alfanumérico', () => {
    expect(formatarCnpjCadastur('12ABC34501DE35')).toBe('12.ABC.345/01DE-35');
  });

  it('mantém outros formatos, como o número do Cadastur', () => {
    expect(formatarCnpjCadastur('26123456')).toBe('26123456');
  });
});
