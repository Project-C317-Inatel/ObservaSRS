import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CCCF_INITIATIVES, CITY_MATERIALS, CITY_MILESTONES } from './content';
import { CityPage } from './CityPage';

describe('CityPage', () => {
  it('mostra o título da página e a seção do CCCF', () => {
    render(<CityPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Conheça Santa Rita do Sapucaí' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Cidade criativa, cidade feliz' }),
    ).toBeInTheDocument();
  });

  it('mostra todos os marcos da linha do tempo, em ordem', () => {
    render(<CityPage />);

    const linhaDoTempo = screen.getByRole('complementary', { name: 'Linha do tempo' });
    const itens = within(linhaDoTempo).getAllByRole('listitem');

    expect(itens).toHaveLength(CITY_MILESTONES.length);
    expect(itens[0]).toHaveTextContent('1959');
    expect(itens.at(-1)).toHaveTextContent('2024');
  });

  it('mostra um card para cada iniciativa do CCCF', () => {
    render(<CityPage />);

    for (const iniciativa of CCCF_INITIATIVES) {
      expect(screen.getByRole('heading', { level: 3, name: iniciativa.nome })).toBeInTheDocument();
    }
  });

  it('liga para o álbum de fotos e o livreto em uma nova aba', () => {
    render(<CityPage />);

    const secao = screen.getByRole('region', { name: 'Fotos e materiais da cidade' });
    const links = within(secao).getAllByRole('link');

    expect(links).toHaveLength(CITY_MATERIALS.length);
    expect(within(secao).getByRole('link', { name: /Ver o álbum no Flickr/ })).toHaveAttribute(
      'href',
      'https://www.flickr.com/photos/santaritadosapucai/albums/72177720336320079/',
    );
    expect(within(secao).getByRole('link', { name: /Abrir o livreto/ })).toHaveAttribute(
      'href',
      'https://online.fliphtml5.com/eqiwj/qrfa/index.html',
    );
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).toHaveAccessibleName(/abre em uma nova aba/);
    }
  });
});
