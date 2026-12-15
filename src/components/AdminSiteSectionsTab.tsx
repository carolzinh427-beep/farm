import React, { useState, useRef } from 'react';
import {
  Upload,
  Edit3,
  X,
  Save,
  Loader2,
  Image as ImageIcon,
  LayoutTemplate,
  Sparkles,
  HeartPulse,
  Layers,
  CircleDot
} from 'lucide-react';
import { SiteSectionsData } from '../data/siteSections';
import { uploadSiteImage, upsertSiteSectionInSupabase } from '../lib/supabase';

type SectionKey = keyof SiteSectionsData;

interface AdminSiteSectionsTabProps {
  siteSections: SiteSectionsData;
  onSiteSectionsChange: (next: SiteSectionsData) => void;
  onNotify: (msg: string) => void;
}

const SECTION_META: Array<{
  key: SectionKey;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  hint: string;
}> = [
  {
    key: 'hero_slides',
    label: 'Banners Principais (Topo)',
    shortLabel: 'Banners',
    icon: LayoutTemplate,
    hint: 'Imagens de fundo, títulos e descrições dos 8 slides do topo.'
  },
  {
    key: 'ecosystem_cards',
    label: 'Manipulação & Serviços',
    shortLabel: 'Serviços',
    icon: Layers,
    hint: 'Cards de Manipulação, Especialidades e Dose Certa.'
  },
  {
    key: 'health_services',
    label: 'Espaço Mais Saúde',
    shortLabel: 'Mais Saúde',
    icon: HeartPulse,
    hint: 'Cards de exames, testes rápidos, vacinas e telessaúde.'
  },
  {
    key: 'care_banners',
    label: 'Cuidados que você merece',
    shortLabel: 'Cuidados',
    icon: Sparkles,
    hint: 'Banners visuais de categorias de cuidados.'
  },
  {
    key: 'story_bubbles',
    label: 'Círculos do Topo (Stories)',
    shortLabel: 'Círculos',
    icon: CircleDot,
    hint: 'Círculos redondos de destaque logo abaixo da busca.'
  }
];

export const AdminSiteSectionsTab: React.FC<AdminSiteSectionsTabProps> = ({
  siteSections,
  onSiteSectionsChange,
  onNotify
}) => {
  const [activeSection, setActiveSection] = useState<SectionKey>('hero_slides');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftItem, setDraftItem] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentItems = siteSections[activeSection] as any[];
  const currentMeta = SECTION_META.find((m) => m.key === activeSection)!;

  const openEditor = (index: number) => {
    setEditingIndex(index);
    setDraftItem({ ...currentItems[index] });
  };

  const closeEditor = () => {
    setEditingIndex(null);
    setDraftItem(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draftItem) return;

    setUploading(true);
    try {
      const { url, error } = await uploadSiteImage(file, activeSection);
      if (error || !url) {
        onNotify(
          error
            ? `Erro no upload: ${error}. Verifique se rodou a seção 9 do SQL no Supabase.`
            : 'Falha ao enviar a imagem.'
        );
        return;
      }

      setDraftItem((prev: any) => ({ ...prev, image: url }));
      onNotify('Imagem enviada! Clique em Salvar Alterações.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingIndex === null || !draftItem) return;

    setSaving(true);
    try {
      const updatedItems = currentItems.map((item, idx) =>
        idx === editingIndex ? draftItem : item
      );

      const { error } = await upsertSiteSectionInSupabase(activeSection, updatedItems as any);
      if (error) {
        onNotify(
          `Erro ao salvar no Supabase: ${error}. Verifique se rodou a seção 8 do SQL.`
        );
        return;
      }

      onSiteSectionsChange({
        ...siteSections,
        [activeSection]: updatedItems
      });
      closeEditor();
      onNotify('Imagem e textos atualizados no site!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Sub-navegação de Sessões (Mobile-friendly horizontal pills) */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {SECTION_META.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setActiveSection(sec.key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                  isActive
                    ? 'bg-[#006837] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{sec.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="px-1">
          <h2 className="text-sm font-black text-slate-900">{currentMeta.label}</h2>
          <p className="text-[11px] text-slate-500">{currentMeta.hint}</p>
        </div>
      </div>

      {/* Lista de Itens da Sessão Selecionada */}
      <div className="space-y-2.5">
        {currentItems.map((item, index) => {
          const displayTitle =
            activeSection === 'story_bubbles'
              ? `${item.label} ${item.highlight || ''}`.trim()
              : item.title;
          const displayDesc =
            activeSection === 'hero_slides'
              ? item.subtitle
              : item.description || (item.badge ? `Selo: ${item.badge}` : '');

          return (
            <div
              key={item.id ?? index}
              className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs flex items-center gap-3"
            >
              {/* Miniatura da imagem */}
              <div className="w-20 h-16 sm:w-24 sm:h-18 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={displayTitle}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-300" />
                )}
              </div>

              {/* Texto */}
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#006837] bg-emerald-50 px-2 py-0.5 rounded-full inline-block mb-1">
                  #{index + 1}
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                  {displayTitle}
                </h3>
                {displayDesc && (
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                    {displayDesc}
                  </p>
                )}
              </div>

              {/* Botão Editar */}
              <button
                type="button"
                onClick={() => openEditor(index)}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#006837] hover:bg-[#004D29] text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* MODAL MOBILE-FIRST DE UPLOAD DE IMAGEM E EDIÇÃO DE DESCRIÇÃO */}
      {editingIndex !== null && draftItem && (
        <div className="fixed inset-0 z-[95] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-lg h-[90vh] sm:h-auto sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-[#006837] text-white px-4 py-3.5 flex items-center justify-between border-b-2 border-[#4CC31E] shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold truncate">
                  Editar {currentMeta.shortLabel} #{editingIndex + 1}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Upload de Imagem direto do Celular/PC */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-3">
                <label className="block text-xs font-extrabold text-slate-800">
                  Imagem da Sessão (Upload direto)
                </label>

                <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center">
                  {draftItem.image ? (
                    <img
                      src={draftItem.image}
                      alt="Prévia"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-500" />
                  )}
                  {uploading && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 text-white text-xs font-bold">
                      <Loader2 className="w-6 h-6 animate-spin text-[#6BFF2E]" />
                      <span>Enviando foto...</span>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 rounded-xl bg-[#006837] hover:bg-[#004D29] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{uploading ? 'Enviando imagem...' : 'Fazer Upload de Nova Imagem'}</span>
                </button>
              </div>

              {/* Campos de texto conforme o tipo de sessão */}
              {activeSection === 'story_bubbles' ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Texto Superior
                    </label>
                    <input
                      type="text"
                      required
                      value={draftItem.label || ''}
                      onChange={(e) => setDraftItem({ ...draftItem, label: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Texto em Destaque (Negrito)
                    </label>
                    <input
                      type="text"
                      value={draftItem.highlight || ''}
                      onChange={(e) => setDraftItem({ ...draftItem, highlight: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Título *
                    </label>
                    <input
                      type="text"
                      required
                      value={draftItem.title || ''}
                      onChange={(e) => setDraftItem({ ...draftItem, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                    />
                  </div>

                  {activeSection === 'hero_slides' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                          Descrição / Subtítulo
                        </label>
                        <textarea
                          rows={3}
                          value={draftItem.subtitle || ''}
                          onChange={(e) => setDraftItem({ ...draftItem, subtitle: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Etiqueta (Selo)
                          </label>
                          <input
                            type="text"
                            value={draftItem.badge || ''}
                            onChange={(e) => setDraftItem({ ...draftItem, badge: e.target.value })}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Texto do Botão
                          </label>
                          <input
                            type="text"
                            value={draftItem.actionText || ''}
                            onChange={(e) =>
                              setDraftItem({ ...draftItem, actionText: e.target.value })
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {(activeSection === 'health_services' || activeSection === 'ecosystem_cards') && (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                          Descrição
                        </label>
                        <textarea
                          rows={3}
                          value={draftItem.description || ''}
                          onChange={(e) =>
                            setDraftItem({ ...draftItem, description: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                          Texto do Botão
                        </label>
                        <input
                          type="text"
                          value={draftItem.buttonText || ''}
                          onChange={(e) =>
                            setDraftItem({ ...draftItem, buttonText: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {/* Footer Save */}
              <div className="pt-2 pb-2 sticky bottom-0 bg-white border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="flex-[2] py-3 rounded-xl bg-[#006837] hover:bg-[#004D29] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
