export interface HeroSlideItem {
  id: number;
  isBlackFriday: boolean;
  badge: string;
  badgeClass: string;
  highlight: string;
  title: string;
  subtitle: string;
  actionText: string;
  actionCategory: string;
  image: string;
  statText: string;
  statSub: string;
}

export interface CareCategoryItem {
  id: string;
  title: string;
  image: string;
  category: string;
}

export interface HealthServiceItem {
  id: string;
  title: string;
  description: string;
  buttonText: string;
  image: string;
}

export interface EcosystemCardItem {
  id: string;
  title: string;
  description: string;
  image: string;
  buttonText: string;
  actionType: 'prescription' | 'blog' | 'specialties' | 'dose_certa';
}

export interface StoryBubbleItem {
  id: string;
  label: string;
  highlight?: string;
  image: string;
  category: string;
}

export interface SiteSectionsData {
  hero_slides: HeroSlideItem[];
  care_banners: CareCategoryItem[];
  health_services: HealthServiceItem[];
  ecosystem_cards: EcosystemCardItem[];
  story_bubbles: StoryBubbleItem[];
}

export const DEFAULT_SITE_SECTIONS: SiteSectionsData = {
  hero_slides: [
    {
      id: 1,
      isBlackFriday: true,
      badge: 'Promoções do Dia',
      badgeClass: 'bg-[#006837] text-white',
      highlight: '60% OFF',
      title: 'PROMOÇÕES DO DIA: 60% OFF',
      subtitle: 'Ofertas imperdíveis em medicamentos e dermocosméticos com entrega rápida.',
      actionText: 'Ver Ofertas',
      actionCategory: 'ofertas',
      image: '/hero/slide1_blackfriday.jpg',
      statText: 'Ofertas até 60% OFF',
      statSub: 'Vitória • Vila Velha • Serra'
    },
    {
      id: 2,
      isBlackFriday: false,
      badge: 'Dermocosméticos',
      badgeClass: 'bg-emerald-700 text-white',
      highlight: 'Verão Capixaba',
      title: 'Proteção Solar e Cuidados de Verão',
      subtitle: 'As melhores marcas dermatológicas: La Roche-Posay, CeraVe e Vichy.',
      actionText: 'Dermocosméticos',
      actionCategory: 'dermocosmeticos',
      image: '/hero/slide2_dermo.jpg',
      statText: 'Leve 2 Pague 1',
      statSub: 'Protetores selecionados'
    },
    {
      id: 3,
      isBlackFriday: false,
      badge: 'Farmácia Popular',
      badgeClass: 'bg-[#006837] text-white',
      highlight: '100% Gratuito',
      title: 'Medicamentos pelo SUS Grátis',
      subtitle: 'Tratamentos para pressão alta, diabetes e asma sem custos na Green Farmes.',
      actionText: 'Enviar Receita',
      actionCategory: 'prescription',
      image: '/hero/slide3_popular.jpg',
      statText: 'SUS Gratuito',
      statSub: 'Atendimento no WhatsApp'
    },
    {
      id: 4,
      isBlackFriday: false,
      badge: 'Vitaminas & Imunidade',
      badgeClass: 'bg-amber-600 text-white',
      highlight: 'Até 40% OFF',
      title: 'Energia e Imunidade Reforçada',
      subtitle: 'Vitamina C, Zinco, Ômega 3 e multivitamínicos para toda a sua família.',
      actionText: 'Ver Vitaminas',
      actionCategory: 'vitaminas',
      image: '/hero/slide4_vitaminas.jpg',
      statText: 'Imunidade Forte',
      statSub: 'Redoxon, Centrum e mais'
    },
    {
      id: 5,
      isBlackFriday: false,
      badge: 'Mamãe & Bebê',
      badgeClass: 'bg-sky-600 text-white',
      highlight: 'Super Combos',
      title: 'Cuidado Especial para o seu Bebê',
      subtitle: 'Fraldas Pampers, fórmulas Nan Supreme, lenços e pomadas com desconto.',
      actionText: 'Linha Infantil',
      actionCategory: 'mamae-bebe',
      image: '/hero/slide5_bebe.jpg',
      statText: 'Combos Econômicos',
      statSub: 'Fraldas e Fórmulas'
    },
    {
      id: 6,
      isBlackFriday: false,
      badge: 'Genéricos de Confiança',
      badgeClass: 'bg-amber-500 text-slate-900',
      highlight: 'Economize até 70%',
      title: 'Genéricos com Procedência Garantida',
      subtitle: 'A mesma eficácia pelo menor preço: Medley, EMS, Eurofarma e Sanofi.',
      actionText: 'Ver Genéricos',
      actionCategory: 'medicamentos',
      image: '/hero/slide6_genericos.jpg',
      statText: 'Economize até 70%',
      statSub: 'Mesmo princípio ativo'
    },
    {
      id: 7,
      isBlackFriday: false,
      badge: 'Manipulação Green Farmes',
      badgeClass: 'bg-teal-600 text-white',
      highlight: 'Fórmulas Sob Medida',
      title: 'Manipulação com Orçamento Online',
      subtitle: 'Envie a foto da sua receita médica e receba orçamento rápido no WhatsApp.',
      actionText: 'Cotar Fórmula',
      actionCategory: 'prescription',
      image: '/hero/slide7_manipulacao.jpg',
      statText: 'Orçamento Rápido',
      statSub: 'Laboratório Certificado'
    },
    {
      id: 8,
      isBlackFriday: false,
      badge: 'Espaço Mais Saúde',
      badgeClass: 'bg-[#006837] text-white',
      highlight: 'Atendimento Farmacêutico',
      title: 'Testes Rápidos, Vacinas e Cuidados',
      subtitle: 'Aferição de pressão arterial, glicemia, bioimpedância e curativos.',
      actionText: 'Conhecer Serviços',
      actionCategory: 'cuidados',
      image: '/hero/slide8_servicos.jpg',
      statText: 'Farmacêutico Presente',
      statSub: 'Lojas na Grande Vitória'
    }
  ],
  care_banners: [
    { id: 'asiaticos', title: 'Produtos Asiáticos', image: '/categories/asiaticos.jpg', category: 'dermocosmeticos' },
    { id: 'pele', title: 'Cuidados com a Pele', image: '/categories/pele.jpg', category: 'dermocosmeticos' },
    { id: 'inverno', title: 'Cuidados no Inverno', image: '/categories/inverno.jpg', category: 'cuidados' },
    { id: 'perfumes', title: 'Perfumes & Fragrâncias', image: '/categories/perfumes.jpg', category: 'cuidados' },
    { id: 'solar', title: 'Proteção Solar', image: '/categories/solar.jpg', category: 'dermocosmeticos' },
    { id: 'bebe', title: 'Mamãe e Bebê', image: '/categories/bebe.jpg', category: 'mamae-bebe' }
  ],
  health_services: [
    {
      id: 'covid',
      title: 'Testes de COVID-19',
      description: 'Realize seu teste com segurança e rapidez em nossas farmácias.',
      buttonText: 'Agende seu teste',
      image: '/services/covid.jpg'
    },
    {
      id: 'exames',
      title: 'Exames clínicos',
      description: 'Exame de dengue, gravidez, glicemia, colesterol, tireóide e mais.',
      buttonText: 'Conferir exames',
      image: '/services/exames.jpg'
    },
    {
      id: 'servicos',
      title: 'Serviços farma',
      description: 'Bioimpedância, pressão arterial, curativos, aplicação de injetáveis.',
      buttonText: 'Conferir serviços',
      image: '/services/servicos.jpg'
    },
    {
      id: 'telessaude',
      title: 'Telessaúde',
      description: 'Consultas virtuais, diagnósticos à distância e acompanhamento médico.',
      buttonText: 'Agendar consulta',
      image: '/services/telessaude.jpg'
    },
    {
      id: 'vacinas',
      title: 'Vacinas',
      description: 'Vacinas da gripe, pneumonia, HPV, meningite, entre outras.',
      buttonText: 'Conferir vacinas',
      image: '/services/vacinas.jpg'
    }
  ],
  ecosystem_cards: [
    {
      id: 'manipulacao',
      title: 'Manipulação',
      description: 'Farmácia de manipulação fácil e prática, envie a receita, confira o orçamento, compre online e receba onde quiser.',
      image: '/ecosystem/manipulacao.jpg',
      buttonText: 'Conhecer',
      actionType: 'prescription'
    },
    {
      id: 'especialidades',
      title: 'Green Farmes Especialidades',
      description: 'Atua com credibilidade e experiência na comercialização e suporte a medicamentos especiais e de alta complexidade.',
      image: '/ecosystem/especialidades.jpg',
      buttonText: 'Conhecer',
      actionType: 'specialties'
    },
    {
      id: 'dose_certa',
      title: 'Dose Certa',
      description: 'Compre e receba seus medicamentos organizados em sachês individuais separados por dia e horário.',
      image: '/ecosystem/dose_certa.jpg',
      buttonText: 'Conhecer',
      actionType: 'dose_certa'
    }
  ],
  story_bubbles: [
    { id: 'promocoes', label: 'Em Alta nas', highlight: 'promoções do dia', image: '/products/cerave.webp', category: 'ofertas' },
    { id: 'novidades', label: 'Novidades do', highlight: 'momento ✨', image: '/products/redoxon.webp', category: 'vitaminas' },
    { id: 'beleza', label: 'Beleza em', highlight: 'Destaque', image: '/products/anthelios.webp', category: 'dermocosmeticos' },
    { id: 'higiene', label: 'Higiene Pessoal', highlight: 'em oferta', image: '/products/listerine.webp', category: 'cuidados' },
    { id: 'medicamentos', label: 'Medicamentos', highlight: 'e Genéricos', image: '/products/dorflex.webp', category: 'medicamentos' },
    { id: 'bebe', label: 'Mamãe e', highlight: 'Bebê', image: '/products/pampers.webp', category: 'mamae-bebe' }
  ]
};
